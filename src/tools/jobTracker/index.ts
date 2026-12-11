import { req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import { adId, browse, fetchAd } from './api';
import { extractAd } from './extract';
import './jobTracker.css';
import { renderCounts, renderDetail, renderFeed, renderTable } from './render';
import { SAMPLE_AD } from './sample';
import { findSkills } from './skills';
import { STATUSES, type Job, type Status, type Step, today } from './types';
import template from './jobTrackerView.html?raw';

const STORAGE_KEY = 'everything:job-tracker:v1';
const MAX_JOBS = 300;

type Tab = 'find' | 'mine';

const blank = (): Job => ({
    id: '', source: 'pasted', added: Date.now(), status: 'saved', history: [{ status: 'saved', date: today() }], notes: '',
    title: '', company: '', location: '', workplace: '', employment: '', hours: '', deadline: '', url: '', applyUrl: '', pay: '',
    experience: '', education: '', languages: [], licence: '', must: [], nice: [], mentioned: [], either: [], requirements: [],
    merits: [], duties: [], perks: [], about: '', companySize: '', posted: '', interest: '', occupation: '', orgNumber: '', companyUrl: ''
});

const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const isStatus = (v: unknown): v is Status => STATUSES.some(s => s.id === v);

/** A saved job read back from storage, with anything missing filled in. */
function revive(raw: unknown): Job | null {
    if (typeof raw !== 'object' || raw === null) return null;
    const r = raw as Record<string, unknown>;
    if (!text(r['id'])) return null;
    const base = blank();
    const out: Record<string, unknown> = { ...base };
    for (const [key, fallback] of Object.entries(base)) {
        const from = r[key];
        if (typeof fallback === 'string' && typeof from === 'string') out[key] = from;
        else if (Array.isArray(fallback) && key !== 'history' && key !== 'either') out[key] = list(from);
    }
    const job = out as unknown as Job;
    job.either = Array.isArray(r['either']) ? r['either'].map(list).filter(g => g.length > 1) : [];
    job.source = r['source'] === 'platsbanken' ? 'platsbanken' : 'pasted';
    job.added = typeof r['added'] === 'number' ? r['added'] : Date.now();
    const steps: Step[] = (Array.isArray(r['history']) ? (r['history'] as unknown[]) : []).flatMap(s => {
        const step = (typeof s === 'object' && s !== null ? s : {}) as Record<string, unknown>;
        return isStatus(step['status']) && text(step['date']) ? [{ status: step['status'], date: text(step['date']) }] : [];
    });
    job.history = steps.length ? steps : [{ status: isStatus(r['status']) ? r['status'] : 'saved', date: new Date(job.added).toLocaleDateString('sv-SE') }];
    job.status = job.history[job.history.length - 1]?.status ?? 'saved';
    return job;
}

export function initJobTracker(view: HTMLElement): void {
    view.innerHTML = template;

    const stored = readRecord(STORAGE_KEY);
    let jobs: Job[] = (Array.isArray(stored['jobs']) ? (stored['jobs'] as unknown[]) : []).map(revive).filter((j): j is Job => j !== null).slice(0, MAX_JOBS);
    const known = list(stored['known']);
    const profile = { role: text(stored['role']), place: text(stored['place']) };
    let selected = text(stored['selected']);
    let tab: Tab = stored['tab'] === 'mine' && jobs.length ? 'mine' : 'find';
    let filter = text(stored['filter']) || 'all';

    let feed: Job[] = [];
    let feedTotal = 0;
    let feedSelected = '';
    let busy = false;

    const roleInput = req<HTMLInputElement>('#jt-role', view);
    const placeInput = req<HTMLInputElement>('#jt-place', view);
    const msg = req('#jt-msg', view);
    const paste = req<HTMLTextAreaElement>('#jt-paste', view);
    const linkInput = req<HTMLInputElement>('#jt-link', view);
    const moreBtn = req<HTMLButtonElement>('#jt-more-feed', view);

    const save = (): void => {
        writeJson(STORAGE_KEY, { jobs, known, ...profile, selected, tab, filter });
    };
    const say = (t: string, isError = false): void => {
        msg.textContent = t;
        msg.classList.toggle('is-error', isError);
    };
    const knownSet = (): Set<string> => new Set(known.map(k => k.toLowerCase()));
    const savedIds = (): Set<string> => new Set(jobs.map(j => j.id));
    const saved = (id: string): Job | undefined => jobs.find(j => j.id === id);
    const lastUpdate = (j: Job): string => j.history[j.history.length - 1]?.date ?? '';

    /** The job the open detail shows: your saved copy when there is one, so edits are not lost. */
    const active = (): { job: Job; isSaved: boolean } | null => {
        const id = tab === 'mine' ? selected : feedSelected;
        const mine = saved(id);
        if (mine) return { job: mine, isSaved: true };
        const fromFeed = feed.find(j => j.id === id);
        return tab === 'find' && fromFeed ? { job: fromFeed, isSaved: false } : null;
    };

    function setStatus(job: Job, status: Status): void {
        if (job.status === status) return;
        job.history.push({ status, date: today() });
        job.status = status;
    }

    // ---- drawing ------------------------------------------------------------------------------

    function draw(): void {
        for (const b of view.querySelectorAll<HTMLElement>('#jt-tabs button')) b.classList.toggle('active', b.dataset['tab'] === tab);
        for (const p of view.querySelectorAll<HTMLElement>('.jt-pane')) p.hidden = p.dataset['pane'] !== tab;
        req('#jt-mine-count', view).textContent = jobs.length ? String(jobs.length) : '';
        const set = knownSet();

        if (tab === 'find') {
            const hasProfile = Boolean(profile.role || profile.place);
            req('#jt-feed', view).innerHTML = renderFeed(feed, feedSelected, savedIds(), set);
            req('#jt-total', view).textContent = feed.length
                ? `${String(feedTotal)} jobs${profile.role ? ` for “${profile.role}”` : ''}${profile.place ? ` in ${profile.place}` : ''}`
                : hasProfile
                  ? busy
                      ? 'Looking for jobs…'
                      : 'No jobs found. Try a broader title, or another place.'
                  : 'Say what you are looking for, and the jobs show up here.';
            moreBtn.hidden = feed.length === 0 || feed.length >= feedTotal;
            const open = active();
            req('#jt-feed-detail', view).innerHTML = open
                ? renderDetail(open.job, set, open.isSaved, jobs.filter(j => j.company && j.company === open.job.company).length)
                : '<p class="jt-empty">Pick a job on the left to read it here, without opening the ad.</p>';
            return;
        }

        const shown = jobs.filter(j => filter === 'all' || j.status === filter).sort((a, b) => lastUpdate(b).localeCompare(lastUpdate(a)) || b.added - a.added);
        req('#jt-counts', view).innerHTML = renderCounts(jobs, filter);
        req('#jt-table', view).innerHTML = renderTable(shown, selected, set);
        const open = active();
        const detail = req('#jt-detail', view);
        detail.hidden = !open;
        detail.innerHTML = open ? renderDetail(open.job, set, true, jobs.filter(j => j.company && j.company === open.job.company).length) : '';
    }

    const refresh = (): void => {
        draw();
        save();
    };

    // ---- finding jobs -------------------------------------------------------------------------

    async function loadFeed(reset: boolean): Promise<void> {
        const role = roleInput.value.trim();
        const where = placeInput.value.trim();
        if (!role && !where) {
            say('Type a job title or a place first.', true);
            return;
        }
        if (busy) return;
        busy = true;
        profile.role = role;
        profile.place = where;
        say('');
        if (reset) {
            feed = [];
            feedTotal = 0;
        }
        refresh();
        try {
            const found = await browse(role, where, reset ? 0 : feed.length);
            const have = new Set(feed.map(j => j.id));
            feed = [...feed, ...found.jobs.filter(j => !have.has(j.id))];
            feedTotal = found.total;
            if (reset) feedSelected = feed[0]?.id ?? '';
        } catch (e) {
            say(e instanceof Error ? e.message : 'Could not load jobs. Check your connection.', true);
        }
        busy = false;
        refresh();
    }

    function setTab(next: Tab): void {
        tab = next;
        refresh();
        if (next === 'find' && !feed.length && (profile.role || profile.place) && !busy) void loadFeed(true);
    }

    // ---- adding by link or paste --------------------------------------------------------------

    /** Saves a job and shows it in My jobs. */
    function put(job: Job): void {
        if (saved(job.id)) {
            selected = job.id;
            say('That job is already in My jobs.');
        } else if (jobs.length >= MAX_JOBS) {
            say(`You can keep ${String(MAX_JOBS)} jobs: remove some first.`, true);
            return;
        } else {
            jobs.unshift(job);
            selected = job.id;
            say('');
        }
        filter = 'all';
        tab = 'mine';
        refresh();
        req('#jt-detail', view).scrollIntoView({ block: 'nearest' });
    }

    async function addAd(id: string): Promise<void> {
        if (busy) return;
        busy = true;
        say('Fetching the ad…');
        try {
            put(await fetchAd(id));
            linkInput.value = '';
        } catch (e) {
            say(e instanceof Error ? e.message : 'Could not fetch the ad.', true);
        }
        busy = false;
    }

    function addPasted(body: string, title: string, company: string, url: string): void {
        if (body.trim().length < 80) {
            say('Paste the whole ad first: it is too short to read.', true);
            return;
        }
        const read = extractAd(body);
        put({
            ...blank(),
            ...read,
            id: crypto.randomUUID(),
            title: title.trim() || read.title,
            company: company.trim() || read.company,
            url: /^https?:\/\//i.test(url.trim()) ? url.trim() : ''
        });
        paste.value = '';
    }

    function addFromLink(): void {
        const id = adId(linkInput.value);
        if (id) void addAd(id);
        else say('Paste a Platsbanken link (…/platsbanken/annonser/12345678) or just the ad number.', true);
    }

    function remove(id: string): void {
        const job = saved(id);
        if (!job || !window.confirm(`Remove “${job.title || 'this job'}” from My jobs?`)) return;
        jobs = jobs.filter(j => j.id !== id);
        if (selected === id) selected = '';
        refresh();
    }

    // ---- events -------------------------------------------------------------------------------

    req('#jt-go', view).addEventListener('click', () => void loadFeed(true));
    for (const input of [roleInput, placeInput]) {
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') void loadFeed(true);
        });
    }
    moreBtn.addEventListener('click', () => void loadFeed(false));
    req('#jt-add-link', view).addEventListener('click', addFromLink);
    linkInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') addFromLink();
    });
    req('#jt-add-paste', view).addEventListener('click', () => {
        addPasted(
            paste.value,
            req<HTMLInputElement>('#jt-p-title', view).value,
            req<HTMLInputElement>('#jt-p-company', view).value,
            req<HTMLInputElement>('#jt-p-url', view).value
        );
    });
    req('#jt-sample', view).addEventListener('click', () => {
        paste.value = SAMPLE_AD;
        req<HTMLInputElement>('#jt-p-company', view).value = 'Nordlys Logistik';
        say('Example loaded: press “Add pasted ad”.');
    });
    for (const b of view.querySelectorAll<HTMLElement>('#jt-tabs button')) {
        b.addEventListener('click', () => {
            setTab(b.dataset['tab'] as Tab);
        });
    }

    view.addEventListener('click', e => {
        const t = e.target as HTMLElement;
        const feedId = t.closest<HTMLElement>('[data-feed]')?.dataset['feed'];
        if (feedId) {
            feedSelected = feedId;
            draw();
            return;
        }
        const removeId = t.closest<HTMLElement>('[data-remove]')?.dataset['remove'];
        if (removeId) {
            remove(removeId);
            return;
        }
        const filterId = t.closest<HTMLElement>('[data-filter]')?.dataset['filter'];
        if (filterId) {
            filter = filterId;
            refresh();
            return;
        }
        const skill = t.closest<HTMLElement>('[data-skill]')?.dataset['skill'];
        if (skill) {
            // A recognised skill keeps its proper spelling
            const name = findSkills(skill)[0] ?? skill;
            const at = known.findIndex(k => k.toLowerCase() === name.toLowerCase());
            if (at >= 0) known.splice(at, 1);
            else known.push(name);
            refresh();
            return;
        }
        const delStep = t.closest<HTMLElement>('[data-del-step]')?.dataset['delStep'];
        const open = active();
        if (delStep !== undefined && open?.isSaved) {
            if (open.job.history.length > 1) open.job.history.splice(Number(delStep), 1);
            open.job.status = open.job.history[open.job.history.length - 1]?.status ?? 'saved';
            refresh();
            return;
        }
        if (t.closest('#jt-save') && open && !open.isSaved) {
            put(open.job);
            return;
        }
        if (t.closest('#jt-delete') && open?.isSaved) {
            remove(open.job.id);
            return;
        }
        const row = t.closest<HTMLElement>('tr[data-job]')?.dataset['job'];
        if (row && !t.closest('select')) {
            selected = row;
            refresh();
            req('#jt-detail', view).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    });

    view.addEventListener('change', e => {
        const t = e.target as HTMLInputElement | HTMLSelectElement;
        const rowId = t.dataset['rowStatus'];
        if (rowId) {
            const job = saved(rowId);
            if (job) setStatus(job, t.value as Status);
            refresh();
            return;
        }
        const open = active();
        if (!open?.isSaved) return;
        if (t.id === 'jt-state') setStatus(open.job, t.value as Status);
        else if (t.dataset['step'] !== undefined) {
            const step = open.job.history[Number(t.dataset['step'])];
            if (step && /^\d{4}-\d{2}-\d{2}$/.test(t.value)) step.date = t.value;
        } else if (t.dataset['field']) (open.job as unknown as Record<string, string>)[t.dataset['field']] = t.value.trim();
        else return;
        refresh();
    });

    view.addEventListener('input', e => {
        const t = e.target as HTMLTextAreaElement;
        const open = active();
        if (t.id === 'jt-notes' && open?.isSaved) {
            open.job.notes = t.value;
            save();
        }
    });

    roleInput.value = profile.role;
    placeInput.value = profile.place;
    if (!jobs.some(j => j.id === selected)) selected = '';
    setTab(tab);
}

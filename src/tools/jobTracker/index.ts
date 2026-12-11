import { req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import { adId, browse, fetchAd } from './api';
import { extractAd } from './extract';
import './jobTracker.css';
import { type SkillView, renderCounts, renderDetail, renderFeed, renderSkills, renderTable } from './render';
import { SAMPLE_AD } from './sample';
import { findSkills } from './skills';
import { STATUSES, type Job, type Status, type Step, today } from './types';
import template from './jobTrackerView.html?raw';

const STORAGE_KEY = 'everything:job-tracker:v1';
const MAX_JOBS = 300;

type Tab = 'find' | 'mine' | 'skills';

const blank = (): Job => ({
    id: '', source: 'pasted', added: Date.now(), status: 'saved', history: [{ status: 'saved', date: today() }], notes: '',
    title: '', company: '', location: '', workplace: '', employment: '', hours: '', deadline: '', url: '', applyUrl: '', pay: '',
    experience: '', education: '', languages: [], licence: '', must: [], nice: [], mentioned: [], either: [], requirements: [],
    merits: [], duties: [], perks: [], about: '', companySize: '', posted: '', interest: '', occupation: '', orgNumber: '', companyUrl: '', text: ''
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
    const open = new Set<string>();
    const savedTab = stored['tab'];
    let tab: Tab = (savedTab === 'mine' || savedTab === 'skills') && jobs.length ? savedTab : 'find';
    const sk: SkillView = { scope: 'active', group: 'all', q: '', missing: false };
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
        writeJson(STORAGE_KEY, { jobs, known, ...profile, tab, filter });
    };
    const say = (t: string, isError = false): void => {
        msg.textContent = t;
        msg.classList.toggle('is-error', isError);
    };
    const knownSet = (): Set<string> => new Set(known.map(k => k.toLowerCase()));
    const savedIds = (): Set<string> => new Set(jobs.map(j => j.id));
    const saved = (id: string): Job | undefined => jobs.find(j => j.id === id);
    const lastUpdate = (j: Job): string => j.history[j.history.length - 1]?.date ?? '';

    /** The job a detail belongs to: your saved copy when there is one, so edits are not lost. */
    const jobById = (id: string): { job: Job; isSaved: boolean } | null => {
        const mine = saved(id);
        if (mine) return { job: mine, isSaved: true };
        const fromFeed = feed.find(j => j.id === id);
        return fromFeed ? { job: fromFeed, isSaved: false } : null;
    };
    const jobFor = (t: HTMLElement): { job: Job; isSaved: boolean } | null => jobById(t.closest<HTMLElement>('.jt-detail')?.dataset['id'] ?? '');
    const sameCompany = (j: Job): number => jobs.filter(o => o.company && o.company === j.company).length;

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
            const current = jobById(feedSelected);
            req('#jt-feed-detail', view).innerHTML = current
                ? renderDetail(current.job, set, current.isSaved, sameCompany(current.job))
                : '<p class="jt-empty">Pick a job on the left to read it here, without opening the ad.</p>';
            return;
        }

        if (tab === 'skills') {
            req('#jt-sk-out', view).innerHTML = renderSkills(jobs, known, sk);
            return;
        }

        const shown = jobs.filter(j => filter === 'all' || j.status === filter).sort((a, b) => lastUpdate(b).localeCompare(lastUpdate(a)) || b.added - a.added);
        req('#jt-counts', view).innerHTML = renderCounts(jobs, filter);
        req('#jt-table', view).innerHTML = renderTable(shown, jobs, open, set);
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
            say('That job is already in My jobs.');
        } else if (jobs.length >= MAX_JOBS) {
            say(`You can keep ${String(MAX_JOBS)} jobs: remove some first.`, true);
            return;
        } else {
            jobs.unshift(job);
            say('');
        }
        open.add(job.id);
        filter = 'all';
        tab = 'mine';
        refresh();
        view.querySelector(`tr[data-job="${job.id}"]`)?.scrollIntoView({ block: 'nearest' });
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
            text: body.trim().slice(0, 12000),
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
        open.delete(id);
        refresh();
    }

    // ---- events -------------------------------------------------------------------------------

    req('#jt-go', view).addEventListener('click', () => void loadFeed(true));
    for (const input of [roleInput, placeInput]) {
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') void loadFeed(true);
        });
    }
    const skAdd = req<HTMLInputElement>('#jt-sk-add', view);
    const addKnown = (): void => {
        const raw = skAdd.value.trim();
        if (!raw) return;
        // A recognised skill keeps its proper spelling
        const name = findSkills(raw)[0] ?? raw;
        if (!known.some(k => k.toLowerCase() === name.toLowerCase())) known.push(name);
        skAdd.value = '';
        refresh();
    };
    req('#jt-sk-add-btn', view).addEventListener('click', addKnown);
    skAdd.addEventListener('keydown', e => {
        if (e.key === 'Enter') addKnown();
    });
    req<HTMLInputElement>('#jt-sk-q', view).addEventListener('input', e => {
        sk.q = (e.target as HTMLInputElement).value;
        draw();
    });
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
        const skGroup = t.closest<HTMLElement>('[data-sk-group]')?.dataset['skGroup'];
        if (skGroup !== undefined) {
            sk.group = skGroup;
            draw();
            return;
        }
        const skScope = t.closest<HTMLElement>('[data-sk-scope]')?.dataset['skScope'];
        if (skScope) {
            sk.scope = skScope === 'all' ? 'all' : 'active';
            draw();
            return;
        }
        if (t.closest('[data-sk-missing]')) {
            sk.missing = !sk.missing;
            draw();
            return;
        }
        const goto = t.closest<HTMLElement>('[data-goto]')?.dataset['goto'];
        if (goto) {
            open.add(goto);
            filter = 'all';
            tab = 'mine';
            refresh();
            view.querySelector(`tr[data-job="${goto}"]`)?.scrollIntoView({ block: 'nearest' });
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
        const target = jobFor(t);
        if (delStep !== undefined && target?.isSaved) {
            if (target.job.history.length > 1) target.job.history.splice(Number(delStep), 1);
            target.job.status = target.job.history[target.job.history.length - 1]?.status ?? 'saved';
            refresh();
            return;
        }
        const next = t.closest<HTMLElement>('[data-set-status]')?.dataset['setStatus'];
        if (next && target?.isSaved && isStatus(next)) {
            setStatus(target.job, next);
            refresh();
            return;
        }
        if (t.closest('#jt-save') && target && !target.isSaved) {
            put(target.job);
            return;
        }
        if (t.closest('#jt-delete') && target?.isSaved) {
            remove(target.job.id);
            return;
        }
        const row = t.closest<HTMLElement>('tr[data-job]')?.dataset['job'];
        if (row) {
            if (!open.delete(row)) open.add(row);
            refresh();
        }
    });

    view.addEventListener('change', e => {
        const t = e.target as HTMLInputElement | HTMLSelectElement;
        const target = jobFor(t);
        if (!target?.isSaved) return;
        if (t.dataset['step'] !== undefined) {
            const step = target.job.history[Number(t.dataset['step'])];
            if (step && /^\d{4}-\d{2}-\d{2}$/.test(t.value)) step.date = t.value;
        } else if (t.dataset['field']) (target.job as unknown as Record<string, string>)[t.dataset['field']] = t.value.trim();
        else return;
        refresh();
    });

    view.addEventListener('input', e => {
        const t = e.target as HTMLTextAreaElement;
        const target = jobFor(t);
        if (t.id === 'jt-notes' && target?.isSaved) {
            target.job.notes = t.value;
            save();
        }
    });

    roleInput.value = profile.role;
    placeInput.value = profile.place;
    setTab(tab);
}

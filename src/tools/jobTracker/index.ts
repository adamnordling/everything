import { localDateKey } from '../../core/dates';
import { req } from '../../core/dom';
import { readJson, readRecord, readText, writeJson, writeText } from '../../core/storage';
import { MAX_TEXT, adId, browse, fetchAd, saveFeed, savedFeed } from './api';
import { extractAd } from './extract';
import { mountCv } from './cv/cv';
import './jobTracker.css';
import {
    type SkillView,
    renderCounts,
    renderDetail,
    renderFeed,
    renderPicked,
    ANYWHERE,
    renderSkills,
    renderSuggestions,
    renderTable,
    renderCompanies
} from './render';
import { nearby, PLACES } from './places';
import { searchTerms, suggest, TITLES } from './roles';
import { attachSuggest } from './suggest';
import { SAMPLE_AD } from './sample';
import { findSkills } from './skills';
import { STATUSES, type Job, type Status, type Step, today } from './types';
import template from './jobTrackerView.html?raw';

const STORAGE_KEY = 'everything:job-tracker:v1';
/** The open tab and filter, apart from the jobs, which can be megabytes of ad text. */
const VIEW_KEY = 'everything:job-tracker:view:v1';
const MAX_JOBS = 300;

type Tab = 'find' | 'mine' | 'skills' | 'companies' | 'cv';

const blank = (): Job => ({
    id: '',
    source: 'pasted',
    added: Date.now(),
    status: 'saved',
    history: [{ status: 'saved', date: today() }],
    notes: '',
    title: '',
    company: '',
    location: '',
    workplace: '',
    employment: '',
    hours: '',
    deadline: '',
    url: '',
    applyUrl: '',
    pay: '',
    experience: '',
    education: '',
    languages: [],
    licence: '',
    must: [],
    nice: [],
    mentioned: [],
    either: [],
    requirements: [],
    merits: [],
    duties: [],
    perks: [],
    about: '',
    companySize: '',
    posted: '',
    interest: '',
    occupation: '',
    orgNumber: '',
    contactName: '',
    contact: '',
    companyUrl: '',
    text: ''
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
        return isStatus(step['status']) && text(step['date'])
            ? [{ status: step['status'], date: text(step['date']) }]
            : [];
    });
    job.history = steps.length
        ? steps
        : [
              {
                  status: isStatus(r['status']) ? r['status'] : 'saved',
                  date: localDateKey(new Date(job.added))
              }
          ];
    job.status = job.history[job.history.length - 1]?.status ?? 'saved';
    return job;
}

const readJobs = (stored: Record<string, unknown>): Job[] =>
    (Array.isArray(stored['jobs']) ? (stored['jobs'] as unknown[]) : [])
        .map(revive)
        .filter((j): j is Job => j !== null)
        .slice(0, MAX_JOBS);

/** Older saves kept a single title and place as text. */
const readProfile = (stored: Record<string, unknown>): { roles: string[]; cities: string[] } => ({
    roles: stored['roles'] === undefined ? [text(stored['role'])].filter(Boolean) : list(stored['roles']),
    cities: stored['cities'] === undefined ? [text(stored['place'])].filter(Boolean) : list(stored['cities'])
});

export function initJobTracker(view: HTMLElement): void {
    view.innerHTML = template;

    // An unreadable save would be overwritten by the next one, so keep a copy of it first
    const raw = readText(STORAGE_KEY);
    if (raw && readJson(STORAGE_KEY) === null) writeText(`${STORAGE_KEY}:unreadable`, raw);
    const stored = readRecord(STORAGE_KEY);
    let jobs = readJobs(stored);
    const known = list(stored['known']);
    const profile = readProfile(stored);
    const open = new Set<string>();
    let groups: string[][] = [];
    // Older saves kept these with the jobs
    const lastView = { ...stored, ...readRecord(VIEW_KEY) };
    const savedTab = lastView['tab'];
    let tab: Tab =
        savedTab === 'cv' || ((savedTab === 'mine' || savedTab === 'skills' || savedTab === 'companies') && jobs.length)
            ? savedTab
            : 'find';
    let cvPane: ReturnType<typeof mountCv> | null = null;
    const sk: SkillView = { scope: 'active', group: 'all', q: '', missing: false };
    let filter = text(lastView['filter']) || 'all';
    let companyQuery = '';
    /** Cards you have open, so a redraw leaves them as they were. */
    const openCompanies = new Set<string>();

    let feed: Job[] = [];
    let feedMore = false;
    let feedPage = 0;
    let run = 0;
    let feedSelected = '';
    let isPicked = false;
    let busy = false;
    let feedLoading = false;
    /** The feed of the last visit is only looked for once. */
    let isRestored = false;

    const roleInput = req<HTMLInputElement>('#jt-role', view);
    const placeInput = req<HTMLInputElement>('#jt-place', view);
    const msg = req('#jt-msg', view);
    const paste = req<HTMLTextAreaElement>('#jt-paste', view);
    const linkInput = req<HTMLInputElement>('#jt-link', view);
    const moreBtn = req<HTMLButtonElement>('#jt-more-feed', view);

    const save = (): void => {
        const state = { jobs, known, ...profile };
        if (writeJson(STORAGE_KEY, state)) return;
        // Storage is full: the original ad texts are the bulky part, and the sections already hold what they said
        if (writeJson(STORAGE_KEY, { ...state, jobs: jobs.map(j => ({ ...j, text: '' })) })) {
            say(
                'Browser storage is nearly full, so the original ad texts were left out of the save. Download a backup from the dashboard.',
                true
            );
        } else
            say(
                'Could not save: browser storage is full or blocked. Download a backup from the dashboard before closing this page.',
                true
            );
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
    const jobFor = (t: HTMLElement): { job: Job; isSaved: boolean } | null =>
        jobById(t.closest<HTMLElement>('.jt-detail')?.dataset['id'] ?? '');
    const sameCompany = (j: Job): number => jobs.filter(o => o.company && o.company === j.company).length;

    function setStatus(job: Job, status: Status): void {
        if (job.status === status) return;
        job.history.push({ status, date: today() });
        job.status = status;
    }

    // ---- drawing ------------------------------------------------------------------------------

    const painted = new Map<string, string>();
    /** Rewritten only on change, so bubbles do not animate again every time the page is drawn. */
    function paint(selector: string, html: string, label = ''): void {
        const box = req(selector, view);
        box.dataset['label'] = html ? label : '';
        if (painted.get(selector) === html) return;
        painted.set(selector, html);
        box.innerHTML = html;
    }

    function draw(): void {
        for (const b of view.querySelectorAll<HTMLElement>('#jt-tabs button'))
            b.classList.toggle('active', b.dataset['tab'] === tab);
        for (const p of view.querySelectorAll<HTMLElement>('.jt-pane')) p.hidden = p.dataset['pane'] !== tab;
        req('#jt-mine-count', view).textContent = jobs.length ? String(jobs.length) : '';
        const set = knownSet();

        if (tab === 'find') {
            paint('#jt-picked', renderPicked('data-role', profile.roles));
            paint(
                '#jt-sugg',
                renderSuggestions('data-role', suggest(profile.roles, groups)),
                profile.roles.length ? 'Similar jobs' : 'Browse a whole field'
            );
            paint('#jt-cities-picked', renderPicked('data-city', profile.cities));
            paint(
                '#jt-cities',
                profile.cities.length ? renderSuggestions('data-city', nearby(profile.cities)) : ANYWHERE,
                profile.cities.length ? 'Nearby' : ''
            );
            paint('#jt-feed', renderFeed(feed, savedIds(), set));
            for (const item of view.querySelectorAll<HTMLElement>('#jt-feed .jt-item'))
                item.classList.toggle('is-selected', item.dataset['feed'] === feedSelected);
            const what = profile.roles.length ? profile.roles.join(', ') : 'any job';
            const where = profile.cities.length ? ` in ${profile.cities.join(', ')}` : '';
            req('#jt-total', view).textContent = feed.length
                ? `${String(feed.length)}${feedMore || feedLoading ? '+' : ''} jobs: ${what}${where}`
                : feedLoading
                  ? 'Looking for jobs…'
                  : searchable()
                    ? 'No jobs found. Try another title, or another place.'
                    : 'Pick a job title or a place, and the jobs show up here.';
            moreBtn.hidden = !feedMore;
            const current = jobById(feedSelected);
            req('#jt-feed-detail', view).innerHTML = current
                ? renderDetail(current.job, set, current.isSaved, sameCompany(current.job))
                : '<p class="jt-empty">Pick a job on the left to read it here, without opening the ad.</p>';
            return;
        }

        if (tab === 'cv') {
            cvPane ??= mountCv(req('[data-pane="cv"]', view));
            cvPane.setJobs(jobs);
            return;
        }

        if (tab === 'companies') {
            req('#jt-co-out', view).innerHTML = renderCompanies(jobs, set, companyQuery, openCompanies);
            return;
        }

        if (tab === 'skills') {
            req('#jt-sk-out', view).innerHTML = renderSkills(jobs, known, sk);
            return;
        }

        const shown = jobs
            .filter(j => filter === 'all' || j.status === filter)
            .sort((a, b) => lastUpdate(b).localeCompare(lastUpdate(a)) || b.added - a.added);
        req('#jt-counts', view).innerHTML = renderCounts(jobs, filter);
        req('#jt-table', view).innerHTML = renderTable(shown, jobs, open, set);
        showLatestSteps();
    }

    function showLatestSteps(): void {
        for (const w of view.querySelectorAll<HTMLElement>('.jt-path')) w.scrollTop = w.scrollHeight;
    }

    const refresh = (): void => {
        draw();
        save();
    };

    /** After a change of tab or filter alone. */
    const refreshView = (): void => {
        draw();
        writeJson(VIEW_KEY, { tab, filter });
    };

    // ---- finding jobs -------------------------------------------------------------------------

    const searchable = (): boolean => profile.roles.length > 0 || profile.cities.length > 0;
    /** One search per title and place pair: the API has no "or". */
    const queries = (): string[][] => {
        const places = profile.cities.length ? profile.cities : [''];
        const titles = profile.roles.length ? profile.roles.flatMap(searchTerms) : [['']];
        return titles.flatMap(terms => places.map(p => terms.map(t => `${t} ${p}`.trim()))).slice(0, 18);
    };

    let isQueued = false;
    /** Searches that answer together are drawn together. */
    const drawSoon = (): void => {
        if (isQueued) return;
        isQueued = true;
        requestAnimationFrame(() => {
            isQueued = false;
            draw();
        });
    };

    const byDate = (found: Job[]): Job[] =>
        [...new Map(found.map(j => [j.id, j])).values()].sort((a, b) => b.posted.localeCompare(a.posted));

    /** Keeps the job being read, while the list still has it; until one is picked that is the newest. */
    const show = (found: Job[]): void => {
        feed = found;
        if (!isPicked || !feed.some(j => j.id === feedSelected)) feedSelected = feed[0]?.id ?? '';
    };

    async function loadFeed(reset: boolean): Promise<void> {
        const mine = ++run;
        if (reset) {
            feed = [];
            isPicked = false;
            feedPage = 0;
            feedMore = false;
        }
        feedLoading = searchable();
        say('');
        draw();
        if (!feedLoading) return;
        const asked = queries();
        const search = JSON.stringify(asked);
        const before = feed;
        if (!isRestored) {
            isRestored = true;
            const old = (await savedFeed(search)).map(revive).filter((j): j is Job => j !== null);
            if (mine !== run) return;
            show(old.filter(j => !j.deadline || j.deadline >= today()));
            if (feed.length) draw();
        }
        // The last visit's jobs stay until all the new ones are in, so that the list does not shrink first
        const isOld = reset && feed.length > 0;
        const parts: Job[] = [];
        try {
            const found = await browse(asked, reset ? 0 : feedPage + 1, jobsFound => {
                if (mine !== run || !reset || isOld) return;
                parts.push(...jobsFound);
                show(byDate(parts));
                drawSoon();
            });
            if (mine !== run) return;
            if (!reset) feedPage += 1;
            show(byDate([...before, ...found.jobs]));
            feedMore = found.more;
            if (found.missed) say('Some searches did not answer, so a few ads may be missing. Try again in a moment.');
            if (reset && !found.missed) void saveFeed(search, feed);
        } catch (e) {
            if (mine !== run) return;
            say(e instanceof Error ? e.message : 'Could not load jobs. Check your connection.', true);
        }
        feedLoading = false;
        draw();
    }

    /** Titles and places change in quick succession as bubbles are pressed, so search once they settle. */
    let timer = 0;
    const research = (): void => {
        refresh();
        window.clearTimeout(timer);
        timer = window.setTimeout(() => void loadFeed(true), 200);
    };
    const toggle = (items: string[], value: string): void => {
        const at = items.findIndex(i => i.toLowerCase() === value.toLowerCase());
        if (at >= 0) items.splice(at, 1);
        else items.push(value);
    };

    function setTab(next: Tab): void {
        tab = next;
        refreshView();
        if (next === 'find' && !feed.length && !feedLoading && searchable()) void loadFeed(true);
    }

    // ---- adding by link or paste --------------------------------------------------------------

    /** Saves a job and shows it in My jobs. False when there is no room for it. */
    function put(job: Job): boolean {
        if (saved(job.id)) {
            say('That job is already in My jobs.');
        } else if (jobs.length >= MAX_JOBS) {
            say(`You can keep ${String(MAX_JOBS)} jobs: remove some first.`, true);
            return false;
        } else {
            jobs.unshift(job);
            say('');
        }
        open.add(job.id);
        filter = 'all';
        tab = 'mine';
        save();
        refreshView();
        view.querySelector(`tr[data-job="${job.id}"]`)?.scrollIntoView({ block: 'nearest' });
        return true;
    }

    async function addAd(id: string): Promise<void> {
        if (busy) return;
        busy = true;
        say('Fetching the ad…');
        try {
            if (put(await fetchAd(id))) linkInput.value = '';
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
        const added = put({
            ...blank(),
            ...read,
            id: crypto.randomUUID(),
            title: title.trim() || read.title,
            company: company.trim() || read.company,
            text: body.trim().slice(0, MAX_TEXT),
            url: /^https?:\/\//i.test(url.trim()) ? url.trim() : ''
        });
        if (added) paste.value = '';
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

    // Two thousand Swedish job titles, one related group per line, loaded when first needed
    let titles: Promise<string[]> | undefined;
    const allTitles = (): Promise<string[]> =>
        (titles ??= import('./occupations.txt?raw')
            .then(file => {
                groups = file.default
                    .split(/\r?\n/)
                    .filter(Boolean)
                    .map(line => line.split('|'));
                return [...new Set([...TITLES, ...groups.flat()])];
            })
            .catch(() => {
                titles = undefined; // so that the next use tries again
                return TITLES;
            }));
    // Saved picks need the groups for their neighbours
    if (profile.roles.length) void allTitles().then(draw);
    for (const [input, items, source] of [
        [roleInput, profile.roles, allTitles],
        [placeInput, profile.cities, (): Promise<string[]> => Promise.resolve(PLACES)]
    ] as const) {
        attachSuggest(input, source, value => {
            if (!items.some(i => i.toLowerCase() === value.toLowerCase())) items.push(value);
            research();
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
    req<HTMLInputElement>('#jt-co-q', view).addEventListener('input', e => {
        companyQuery = (e.target as HTMLInputElement).value;
        draw();
    });
    // "toggle" does not bubble, so it is caught on the way down
    req('#jt-co-out', view).addEventListener(
        'toggle',
        e => {
            const card = e.target as HTMLDetailsElement;
            const name = card.dataset['company'];
            if (!name) return;
            if (card.open) openCompanies.add(name);
            else openCompanies.delete(name);
        },
        true
    );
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
        const role = t.closest<HTMLElement>('[data-role]')?.dataset['role'];
        if (role) {
            toggle(profile.roles, role);
            research();
            return;
        }
        const city = t.closest<HTMLElement>('[data-city]')?.dataset['city'];
        if (city !== undefined) {
            if (city) toggle(profile.cities, city);
            else profile.cities.length = 0;
            research();
            return;
        }
        const feedId = t.closest<HTMLElement>('[data-feed]')?.dataset['feed'];
        if (feedId) {
            feedSelected = feedId;
            isPicked = true;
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
            refreshView();
            view.querySelector(`tr[data-job="${goto}"]`)?.scrollIntoView({ block: 'nearest' });
            return;
        }
        const filterId = t.closest<HTMLElement>('[data-filter]')?.dataset['filter'];
        if (filterId) {
            filter = filterId;
            refreshView();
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
        const target = jobFor(t);
        if (t.closest('#jt-undo') && target?.isSaved) {
            if (target.job.history.length > 1) target.job.history.pop();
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
            // A copy, since the feed can show the same ad again later
            put(structuredClone(target.job));
            return;
        }
        if (t.closest('#jt-delete') && target?.isSaved) {
            remove(target.job.id);
            return;
        }
        const row = t.closest<HTMLElement>('tr[data-job]')?.dataset['job'];
        if (row) {
            if (!open.delete(row)) open.add(row);
            draw();
        }
    });

    view.addEventListener('change', e => {
        const t = e.target as HTMLInputElement | HTMLSelectElement;
        const target = jobFor(t);
        if (!target?.isSaved) return;
        if (t.dataset['field']) (target.job as unknown as Record<string, string>)[t.dataset['field']] = t.value.trim();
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

    // Hover card for the steps of a job, in the style of the dashboard's
    let card = document.querySelector<HTMLElement>('#jt-tip');
    if (!card) {
        card = document.createElement('div');
        card.id = 'jt-tip';
        card.className = 'jt-tip';
        card.setAttribute('role', 'tooltip');
        document.body.append(card);
    }
    const tip = card;
    const hideTip = (): void => {
        tip.classList.remove('is-shown');
    };
    view.addEventListener('pointerover', e => {
        if (e.pointerType !== 'mouse') return;
        const node = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-tip]') : null;
        if (!node) {
            hideTip();
            return;
        }
        tip.replaceChildren(
            ...(node.dataset['tip'] ?? '').split('\n').map(line => {
                const [name = '', date = ''] = line.split('\t');
                const row = document.createElement('div');
                const label = document.createElement('b');
                label.textContent = name;
                const when = document.createElement('span');
                when.textContent = date;
                row.append(label, when);
                return row;
            })
        );
        const box = node.getBoundingClientRect();
        const left = Math.max(8, Math.min(box.left, window.innerWidth - tip.offsetWidth - 8));
        const above = box.bottom + 8 + tip.offsetHeight > window.innerHeight;
        tip.style.left = `${String(left)}px`;
        tip.style.top = `${String(above ? box.top - tip.offsetHeight - 8 : box.bottom + 8)}px`;
        tip.style.setProperty('--arrow', `${String(Math.min(box.left + 24, box.right) - left)}px`);
        tip.classList.toggle('is-above', above);
        tip.classList.add('is-shown');
    });
    view.addEventListener('pointerleave', hideTip);
    view.addEventListener('click', hideTip);
    window.addEventListener('scroll', hideTip, { passive: true, capture: true });

    // Saved in another tab: without its changes, the next save here would undo them.
    // Only draws, since two tabs that save in answer to each other would never stop
    window.addEventListener('storage', e => {
        if (e.key !== STORAGE_KEY) return;
        const next = readRecord(STORAGE_KEY);
        jobs = readJobs(next);
        known.splice(0, known.length, ...list(next['known']));
        const picks = readProfile(next);
        if (JSON.stringify(picks) !== JSON.stringify(profile)) {
            profile.roles.splice(0, profile.roles.length, ...picks.roles);
            profile.cities.splice(0, profile.cities.length, ...picks.cities);
            // The jobs found belong to the old picks
            run++;
            feed = [];
            feedMore = false;
            feedLoading = false;
            window.clearTimeout(timer);
            if (tab === 'find') timer = window.setTimeout(() => void loadFeed(true), 350);
        }
        draw();
    });

    // Drawn while out of sight, the lists had no height to scroll by
    const table = req('#jt-table', view);
    const shownFirst = new ResizeObserver(() => {
        if (!table.clientWidth) return;
        shownFirst.disconnect();
        showLatestSteps();
    });
    shownFirst.observe(table);

    setTab(tab);
}

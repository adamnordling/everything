import { escapeHtml as esc, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import { type AdHit, adId, fetchAd, searchAds } from './api';
import { extractAd } from './extract';
import './jobTracker.css';
import { daysLeft, matchOf, renderCompanies, renderCompare, renderDetail, renderList, renderSkills } from './render';
import { SAMPLE_AD } from './sample';
import { type Group, findSkills } from './skills';
import { STATUSES, type Job, type Status } from './types';
import template from './jobTrackerView.html?raw';

const STORAGE_KEY = 'everything:job-tracker:v1';
const MAX_JOBS = 200;

type Tab = 'jobs' | 'compare' | 'skills';
type Sort = 'added' | 'deadline' | 'match' | 'fit';

const GROUP_NAMES: Array<Group | 'Other'> = [
    'Languages', 'Frontend', 'Backend', 'Data & AI', 'Cloud & DevOps', 'Tools', 'Testing', 'Practices', 'Soft skills', 'Other'
];

const blank = (): Job => ({
    id: '', source: 'pasted', added: Date.now(), status: 'saved', fit: 0, notes: '', title: '', company: '', location: '',
    workplace: '', employment: '', hours: '', deadline: '', url: '', applyUrl: '', pay: '', experience: '', education: '',
    languages: [], licence: '', must: [], nice: [], mentioned: [], either: [], requirements: [], merits: [], duties: [], perks: [],
    about: '', companySize: '', posted: '', interest: '', occupation: '', orgNumber: '', companyUrl: ''
});

const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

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
        else if (Array.isArray(fallback)) out[key] = list(from);
    }
    const job = out as unknown as Job;
    job.either = Array.isArray(r['either']) ? r['either'].map(list).filter(g => g.length > 1) : [];
    job.id = text(r['id']);
    job.source = r['source'] === 'platsbanken' ? 'platsbanken' : 'pasted';
    job.added = typeof r['added'] === 'number' ? r['added'] : Date.now();
    job.fit = typeof r['fit'] === 'number' ? Math.min(5, Math.max(0, Math.round(r['fit']))) : 0;
    job.status = STATUSES.some(s => s.id === r['status']) ? (r['status'] as Status) : 'saved';
    return job;
}

export function initJobTracker(view: HTMLElement): void {
    view.innerHTML = template;

    const saved = readRecord(STORAGE_KEY);
    let jobs: Job[] = (Array.isArray(saved['jobs']) ? (saved['jobs'] as unknown[]) : [])
        .map(revive)
        .filter((j): j is Job => j !== null)
        .slice(0, MAX_JOBS);
    let known = list(saved['known']);
    let selected = text(saved['selected']);
    let tab: Tab = ['jobs', 'compare', 'skills'].includes(text(saved['tab'])) ? (text(saved['tab']) as Tab) : 'jobs';
    let filter = text(saved['filter']) || 'all';
    let sort: Sort = ['added', 'deadline', 'match', 'fit'].includes(text(saved['sort'])) ? (text(saved['sort']) as Sort) : 'added';
    let busy = false;

    const linkInput = req<HTMLInputElement>('#jt-link', view);
    const msg = req('#jt-msg', view);
    const listEl = req('#jt-list', view);
    const detail = req('#jt-detail', view);
    const filterSelect = req<HTMLSelectElement>('#jt-filter', view);
    const sortSelect = req<HTMLSelectElement>('#jt-sort', view);
    const rejected = req<HTMLInputElement>('#jt-rejected', view);
    const groupSelect = req<HTMLSelectElement>('#jt-group', view);
    const onlyMissing = req<HTMLInputElement>('#jt-missing', view);
    const paste = req<HTMLTextAreaElement>('#jt-paste', view);

    const save = (): void => {
        writeJson(STORAGE_KEY, { jobs, known, selected, tab, filter, sort });
    };
    const say = (t: string, isError = false): void => {
        msg.textContent = t;
        msg.classList.toggle('is-error', isError);
    };
    const knownSet = (): Set<string> => new Set(known.map(k => k.toLowerCase()));
    const current = (): Job | undefined => jobs.find(j => j.id === selected);

    function visible(): Job[] {
        const set = knownSet();
        const shown = jobs.filter(j => filter === 'all' || j.status === filter);
        const closing = (j: Job): number => {
            const left = daysLeft(j.deadline);
            return left === null || left < 0 ? Infinity : left;
        };
        return shown.sort((a, b) => {
            if (sort === 'deadline') return closing(a) - closing(b);
            if (sort === 'match') return (matchOf(b, set).pct ?? -1) - (matchOf(a, set).pct ?? -1);
            if (sort === 'fit') return b.fit - a.fit;
            return b.added - a.added;
        });
    }

    function renderDetailPane(): void {
        const job = current();
        if (!job) {
            detail.innerHTML = `<div class="jt-welcome"><h2>Find out what a job really asks for</h2>
                <ol>
                    <li>Paste a <strong>Platsbanken</strong> link or ad number on the left, or search Platsbanken from there.</li>
                    <li>For LinkedIn and other sites, copy the whole ad and use <strong>Paste an ad</strong>.</li>
                    <li>Each job shows the requirements, what you would work with, the company, and exactly which skills you still need to learn.</li>
                </ol>
                <button type="button" class="btn-action-primary" id="jt-try">Try it with an example ad</button></div>`;
            return;
        }
        detail.innerHTML = renderDetail(job, knownSet(), jobs.filter(j => j.company && j.company === job.company).length);
    }

    function renderPanes(): void {
        const set = knownSet();
        if (tab === 'compare') {
            const compared = jobs.filter(j => rejected.checked || j.status !== 'rejected');
            req('#jt-compare', view).innerHTML = renderCompare(compared, set);
            req('#jt-companies', view).innerHTML = renderCompanies(jobs);
        }
        if (tab === 'skills') {
            const active = jobs.filter(j => j.status !== 'rejected');
            req('#jt-skills', view).innerHTML = renderSkills(active, set, { group: groupSelect.value, onlyMissing: onlyMissing.checked });
            req('#jt-known', view).innerHTML = known.length
                ? known
                      .map(k => `<button type="button" class="jt-skill is-have" data-skill="${esc(k)}" title="Click to remove">✓ ${esc(k)}</button>`)
                      .join('')
                : '<p class="jt-note">Nothing yet. Mark skills you know and each job shows how well you match.</p>';
        }
    }

    function refresh(): void {
        listEl.innerHTML = renderList(visible(), selected, knownSet());
        renderDetailPane();
        renderPanes();
        save();
    }

    function setTab(next: Tab): void {
        tab = next;
        for (const b of view.querySelectorAll<HTMLElement>('#jt-tabs button')) b.classList.toggle('active', b.dataset['tab'] === next);
        for (const p of view.querySelectorAll<HTMLElement>('.jt-pane')) p.hidden = p.dataset['pane'] !== next;
        renderPanes();
        save();
    }

    // ---- adding ---------------------------------------------------------------------------------

    function put(job: Job): void {
        if (jobs.some(j => j.id === job.id)) {
            selected = job.id;
            say('That job is already saved.');
        } else {
            if (jobs.length >= MAX_JOBS) {
                say(`You can keep ${String(MAX_JOBS)} jobs: delete some first.`, true);
                return;
            }
            jobs.unshift(job);
            selected = job.id;
            say(`Saved “${job.title || 'job'}”.`);
        }
        filter = 'all';
        filterSelect.value = 'all';
        refresh();
        detail.scrollIntoView({ block: 'nearest' });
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

    function showHits(hits: AdHit[], total: number): void {
        req('#jt-hits', view).innerHTML = hits.length
            ? `${hits
                  .map(
                      h => `<li><div><strong>${esc(h.title)}</strong><span>${esc([h.company, h.city, h.deadline && `until ${h.deadline}`].filter(Boolean).join(' · '))}</span></div>
                        <button type="button" class="btn-text-link" data-add-ad="${esc(h.id)}">Add</button></li>`
                  )
                  .join('')}<li class="jt-none">${String(total)} ads match; showing ${String(hits.length)}.</li>`
            : '<li class="jt-none">No ads found.</li>';
    }

    async function search(): Promise<void> {
        const q = req<HTMLInputElement>('#jt-q', view).value.trim();
        if (!q || busy) return;
        busy = true;
        say('Searching Platsbanken…');
        try {
            const found = await searchAds(q);
            showHits(found.hits, found.total);
            say('');
        } catch (e) {
            say(e instanceof Error ? e.message : 'Search failed.', true);
        }
        busy = false;
    }

    // ---- events ---------------------------------------------------------------------------------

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
    req('#jt-search', view).addEventListener('click', () => void search());
    req('#jt-q', view).addEventListener('keydown', e => {
        if (e.key === 'Enter') void search();
    });

    view.addEventListener('click', e => {
        const t = e.target as HTMLElement;
        const jobId = t.closest<HTMLElement>('[data-job]')?.dataset['job'];
        if (jobId) {
            selected = jobId;
            if (tab !== 'jobs') setTab('jobs');
            refresh();
            return;
        }
        const adToAdd = t.closest<HTMLElement>('[data-add-ad]')?.dataset['addAd'];
        if (adToAdd) {
            void addAd(adToAdd);
            return;
        }
        const skill = t.closest<HTMLElement>('[data-skill]')?.dataset['skill'];
        if (skill) {
            const at = known.findIndex(k => k.toLowerCase() === skill.toLowerCase());
            if (at >= 0) known.splice(at, 1);
            else known.push(skill);
            refresh();
            return;
        }
        if (t.closest('#jt-try')) {
            addPasted(SAMPLE_AD, '', 'Nordlys Logistik', '');
            return;
        }
        if (t.closest('#jt-delete')) {
            const job = current();
            if (job && window.confirm(`Delete “${job.title || 'this job'}”?`)) {
                jobs = jobs.filter(j => j.id !== job.id);
                selected = '';
                refresh();
            }
        }
    });

    view.addEventListener('change', e => {
        const t = e.target as HTMLInputElement | HTMLSelectElement;
        const job = current();
        if (t.id === 'jt-state' && job) job.status = t.value as Status;
        else if (t.id === 'jt-fit' && job) job.fit = Number(t.value);
        else if (t.dataset['field'] && job) {
            (job as unknown as Record<string, string>)[t.dataset['field']] = t.value.trim();
        } else return;
        listEl.innerHTML = renderList(visible(), selected, knownSet());
        save();
        if (t.id !== 'jt-state' && t.id !== 'jt-fit') renderDetailPane();
    });

    view.addEventListener('input', e => {
        const t = e.target as HTMLTextAreaElement;
        const job = current();
        if (t.id === 'jt-notes' && job) {
            job.notes = t.value;
            save();
        }
    });

    filterSelect.innerHTML = `<option value="all">All jobs</option>${STATUSES.map(s => `<option value="${s.id}">${s.label}</option>`).join('')}`;
    filterSelect.value = filter;
    filterSelect.addEventListener('change', () => {
        filter = filterSelect.value;
        refresh();
    });
    sortSelect.value = sort;
    sortSelect.addEventListener('change', () => {
        sort = sortSelect.value as Sort;
        refresh();
    });
    rejected.addEventListener('change', renderPanes);
    groupSelect.innerHTML = `<option value="all">All skill groups</option>${GROUP_NAMES.map(g => `<option>${g}</option>`).join('')}`;
    groupSelect.addEventListener('change', renderPanes);
    onlyMissing.addEventListener('change', renderPanes);

    const addSkill = (): void => {
        const input = req<HTMLInputElement>('#jt-new-skill', view);
        const name = input.value.trim().slice(0, 40);
        if (name && !knownSet().has(name.toLowerCase())) {
            // A recognised skill gets its proper spelling; anything else is kept as typed
            known.push(findSkills(name)[0] ?? name);
            refresh();
        }
        input.value = '';
    };
    req('#jt-add-skill', view).addEventListener('click', addSkill);
    req('#jt-new-skill', view).addEventListener('keydown', e => {
        if (e.key === 'Enter') addSkill();
    });
    for (const b of view.querySelectorAll<HTMLElement>('#jt-tabs button')) {
        b.addEventListener('click', () => {
            setTab(b.dataset['tab'] as Tab);
        });
    }

    if (!jobs.some(j => j.id === selected)) selected = visible()[0]?.id ?? '';
    setTab(tab);
    refresh();
}

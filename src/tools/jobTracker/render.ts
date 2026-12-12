// Turns jobs into HTML. Pure: the controller in index.ts owns state and events.
import { escapeHtml as esc } from '../../core/dom';
import { BROAD, CITIES, suggest } from './roles';
import { groupOf, isSoft } from './skills';
import { travelOf } from './travel';
import { STATUSES, type Job, type Status } from './types';

type Kind = 'must' | 'nice' | 'mentioned';

/** One thing the ad needs: a single skill, or several where any one will do. */
interface Unit {
    names: string[];
    kind: Kind;
}

export interface Match {
    have: number;
    total: number;
    /** Share of what the ad needs that you know; null when it names nothing. */
    pct: number | null;
    todo: Unit[];
}

const isKnown = (known: Set<string>, name: string): boolean => known.has(name.toLowerCase());
const labelOf = (status: Status): string => STATUSES.find(s => s.id === status)?.label ?? status;

/** An ad that never says what is required still lists what it mentions. */
function unitsOf(job: Job): Unit[] {
    const kind: Kind = job.must.length ? 'must' : 'mentioned';
    const base = (job.must.length ? job.must : job.mentioned).filter(s => !isSoft(s));
    const grouped = new Set(job.either.flat());
    const groups = job.must.length ? job.either.map(g => g.filter(s => !isSoft(s))).filter(g => g.length > 1) : [];
    return [
        ...base.filter(s => !grouped.has(s)).map(s => ({ names: [s], kind })),
        ...groups.map(names => ({ names, kind }))
    ];
}

export function matchOf(job: Job, known: Set<string>): Match {
    const units = unitsOf(job);
    const todo = units.filter(u => !u.names.some(n => isKnown(known, n)));
    const have = units.length - todo.length;
    return { have, total: units.length, pct: units.length ? Math.round((have / units.length) * 100) : null, todo };
}

export function daysLeft(deadline: string): number | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null;
    const end = new Date(`${deadline}T23:59:59`);
    return Math.ceil((end.getTime() - Date.now()) / 86400000);
}

function deadlineText(deadline: string): string {
    const left = daysLeft(deadline);
    if (left === null) return deadline;
    if (left < 0) return `${deadline} (closed)`;
    return `${deadline} (${left === 0 ? 'today' : left === 1 ? '1 day left' : `${String(left)} days left`})`;
}

/** "3 Dec": enough to read a timeline at a glance. */
function shortDate(iso: string): string {
    const date = new Date(`${iso}T12:00:00`);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const linkBtn = (href: string, text: string, cls: string): string =>
    /^https?:\/\//i.test(href)
        ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`
        : '';

const link = (href: string, text: string): string =>
    /^https?:\/\//i.test(href)
        ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`
        : '';

const learnLinks = (skill: string): string =>
    `${link(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} tutorial`)}`, 'Videos')}
     ${link(`https://www.google.com/search?q=${encodeURIComponent(`learn ${skill}`)}`, 'Guides')}`;

/** Cut at a word, not mid-way through one; for table cells only. */
function shorten(text: string, max: number): string {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20))}…`;
}

const list = (items: string[]): string =>
    items.length ? `<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '';

function chip(skill: string, kind: Kind, known: Set<string>): string {
    const have = isKnown(known, skill);
    return `<button type="button" class="jt-skill is-${kind}${have ? ' is-have' : ''}" data-skill="${esc(skill)}" aria-pressed="${String(have)}" title="${have ? 'You know this: click to undo' : 'Click if you know this'}">${have ? '✓ ' : ''}${esc(skill)}</button>`;
}

const fact = (name: string, value: string): string =>
    `<div><dt>${name}</dt><dd>${value ? esc(value) : '<span class="jt-unknown">Not stated</span>'}</dd></div>`;

const place = (job: Job): string => [job.company, job.location].filter(Boolean).join(' · ');

// ---- find jobs ----

/** `icon` sits before the label when it is "+" and after it otherwise. */
const bubble = (attr: string, value: string, label: string, on: boolean, icon = ''): string =>
    `<button type="button" class="jt-bub${on ? ' is-on' : ''}" ${attr}="${esc(value)}" aria-pressed="${String(on)}">${icon === '+' ? `<i aria-hidden="true">+</i>` : ''}${esc(label)}${icon && icon !== '+' ? `<i aria-hidden="true">${icon}</i>` : ''}</button>`;

/** The titles chosen so far; pressing one takes it out again. */
export const renderPicked = (roles: string[]): string => roles.map(r => bubble('data-role', r, r, true, '×')).join('');

/** Titles next to what is picked, or a way in when nothing is. */
export const renderSuggestions = (roles: string[]): string =>
    [...Object.keys(BROAD).filter(b => !roles.includes(b)), ...suggest(roles)]
        .map(r => bubble('data-role', r, r, false, '+'))
        .join('');

export const renderPlaces = (cities: string[]): string =>
    [...CITIES, ...cities.filter(c => !CITIES.includes(c))]
        .map(c => bubble('data-city', c, c, cities.includes(c), cities.includes(c) ? '✓' : ''))
        .join('') + bubble('data-city', '', 'Anywhere in Sweden', cities.length === 0);

export function renderFeed(jobs: Job[], selected: string, saved: Set<string>, known: Set<string>): string {
    return jobs
        .map(job => {
            const match = matchOf(job, known);
            const left = daysLeft(job.deadline);
            return `<li><button type="button" class="jt-item${job.id === selected ? ' is-selected' : ''}" data-feed="${esc(job.id)}">
                <span class="jt-item-title">${esc(job.title || 'Untitled job')}${saved.has(job.id) ? '<span class="jt-saved">✓ Saved</span>' : ''}</span>
                <span class="jt-item-sub">${esc(place(job))}</span>
                <span class="jt-item-meta">
                    ${job.posted ? `<span>Posted ${esc(shortDate(job.posted))}</span>` : ''}
                    ${left !== null ? `<span class="${left >= 0 && left <= 5 ? 'is-soon' : ''}">${left < 0 ? 'Closed' : `${String(left)}d left`}</span>` : ''}
                    ${job.workplace ? `<span>${esc(job.workplace)}</span>` : ''}
                    ${travelOf(job).short ? `<span class="${travelOf(job).level === 'none' ? 'is-desk' : 'is-road'}">${esc(travelOf(job).short)}</span>` : ''}
                    ${match.pct !== null && known.size ? `<span>${String(match.pct)}% match</span>` : ''}
                </span>
            </button></li>`;
        })
        .join('');
}

// ---- my jobs ------------------------------------------------------------------------------------

/** Every step, oldest first, in a one-line window that rests on the latest; scroll up for earlier ones. */
function path(job: Job): string {
    const tip = job.history.map(s => `${labelOf(s.status)}\t${shortDate(s.date)}`).join('\n');
    return `<div class="jt-path${job.history.length > 1 ? ' is-multi' : ''}" data-tip="${esc(tip)}">${job.history
        .map(s => `<span class="jt-step"><b>${esc(labelOf(s.status))}</b> ${esc(shortDate(s.date))}</span>`)
        .join('')}</div>`;
}

export function renderCounts(jobs: Job[], filter: string): string {
    const chips = [
        { id: 'all', label: 'All', n: jobs.length },
        ...STATUSES.map(s => ({ id: s.id, label: s.label, n: jobs.filter(j => j.status === s.id).length }))
    ].filter(c => c.id === 'all' || c.n > 0 || c.id === filter);
    return chips
        .map(
            c =>
                `<button type="button" class="jt-count is-${c.id}${c.id === filter ? ' is-on' : ''}" data-filter="${c.id}">${esc(c.label)} <b>${String(c.n)}</b></button>`
        )
        .join('');
}

/** One job per line, coloured by how far it got: the sheet. */
export function renderTable(jobs: Job[], all: Job[], open: Set<string>, known: Set<string>): string {
    const showMatch = known.size > 0;
    if (!jobs.length)
        return '<p class="jt-empty">Nothing here yet. Save a job from Find jobs, or add one with a link or a pasted ad.</p>';
    const rows = jobs.map(job => {
        const match = matchOf(job, known);
        const left = daysLeft(job.deadline);
        const isOpen = open.has(job.id);
        const same = all.filter(o => o.company && o.company === job.company).length;
        return `<tr class="is-${job.status}${isOpen ? ' is-selected' : ''}" data-job="${esc(job.id)}">
            <td class="jt-c-job"><button type="button" class="jt-toggle" aria-expanded="${String(isOpen)}"><span class="jt-chev" aria-hidden="true">${isOpen ? '▾' : '▸'}</span><span><strong>${esc(job.title || 'Untitled job')}</strong><small>${esc(job.company)}</small></span></button></td>
            <td>${esc(job.location)}</td>
            <td>${job.pay ? esc(shorten(job.pay, 40)) : '<span class="jt-unknown">–</span>'}</td>
            <td${left !== null && left >= 0 && left <= 5 && job.status === 'saved' ? ' class="is-soon"' : ''}>${job.deadline ? esc(shortDate(job.deadline)) : '<span class="jt-unknown">–</span>'}</td>
            <td><span class="jt-pill is-${job.status}">${esc(labelOf(job.status))}</span></td>
            <td class="jt-c-path">${path(job)}</td>
            ${showMatch ? `<td>${match.pct !== null ? `${String(match.pct)}%` : '<span class="jt-unknown">–</span>'}</td>` : ''}
            <td class="jt-c-x"><button type="button" class="jt-x" data-remove="${esc(job.id)}" aria-label="Remove ${esc(job.title)}" title="Remove this job">&times;</button></td>
        </tr>${isOpen ? `<tr class="jt-open-row is-${job.status}"><td colspan="${showMatch ? 8 : 7}">${renderDetail(job, known, true, same)}</td></tr>` : ''}`;
    });
    return `<div class="jt-sheet-wrap"><table class="jt-sheet"><thead><tr><th>Job</th><th>Place</th><th>Pay</th><th>Apply by</th><th>Status</th><th>How far it got</th>${showMatch ? '<th>Match</th>' : ''}<th class="jt-c-x"></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

// ---- one job ------------------------------------------------------------------------------------

function companyLinks(job: Job): string {
    const name = encodeURIComponent(job.company);
    return [
        link(job.companyUrl, 'Website'),
        link(
            `https://www.allabolag.se/what/${job.orgNumber ? job.orgNumber.replace('-', '') : name}`,
            'Allabolag (finances)'
        ),
        link(`https://www.linkedin.com/search/results/companies/?keywords=${name}`, 'LinkedIn'),
        link(`https://www.google.com/search?q=${name}+arbetsgivare+omdömen`, 'Reviews'),
        link(`https://www.google.com/search?q=${name}+nyheter`, 'News')
    ]
        .filter(Boolean)
        .join('');
}

function learnRow(unit: Unit): string {
    const label = { must: 'Required', nice: 'A plus', mentioned: 'Mentioned' }[unit.kind];
    if (unit.names.length > 1) {
        return `<li class="is-pick"><span class="jt-learn-name">Pick one</span><span class="jt-learn-kind is-${unit.kind}">${label}</span>
            <span class="jt-alts">${unit.names.map(n => `<span class="jt-alt">${chip(n, unit.kind, new Set())}${learnLinks(n)}</span>`).join('')}</span></li>`;
    }
    const name = unit.names[0] ?? '';
    return `<li><span class="jt-learn-name">${esc(name)}</span><span class="jt-learn-kind is-${unit.kind}">${label}</span><span class="jt-learn-group">${esc(groupOf(name))}</span><span class="jt-learn-links">${learnLinks(name)}<button type="button" class="btn-text-link" data-skill="${esc(name)}">I know this</button></span></li>`;
}

/** Saved jobs get tracking (status, timeline, notes); ads from the feed get a Save button. */
function tracking(job: Job): string {
    return `<section class="jt-block jt-track"><h3>Your progress</h3>
        <div class="jt-row jt-status-row" role="group" aria-label="Status">
            ${STATUSES.map(s => `<button type="button" class="jt-sbtn is-${s.id}${s.id === job.status ? ' is-on' : ''}" data-set-status="${s.id}" aria-pressed="${String(s.id === job.status)}">${s.label}</button>`).join('')}
        </div>
        <p class="jt-note">Press where you are now. Today's date is saved and shown under “How far it got”.</p>
        <textarea id="jt-notes" rows="3" spellcheck="true" aria-label="Notes" placeholder="Notes: who you spoke to, what to ask, how it went…">${esc(job.notes)}</textarea>
        <div class="jt-row">
            ${job.history.length > 1 ? '<button type="button" class="btn-text-link" id="jt-undo">Undo last step</button>' : ''}
            <button type="button" class="btn-text-link" id="jt-delete">Remove this job</button>
        </div>
    </section>`;
}

export function renderDetail(job: Job, known: Set<string>, saved: boolean, sameCompany: number): string {
    const match = matchOf(job, known);
    const taken = new Set(match.todo.flatMap(u => u.names));
    const extra: Unit[] = [
        ...job.nice
            .filter(s => !isSoft(s) && !isKnown(known, s) && !taken.has(s))
            .map(s => ({ names: [s], kind: 'nice' as const })),
        ...(job.must.length
            ? job.mentioned
                  .filter(s => !isSoft(s) && !isKnown(known, s) && !taken.has(s))
                  .map(s => ({ names: [s], kind: 'mentioned' as const }))
            : [])
    ];
    const toLearn = [...match.todo, ...extra].slice(0, 12);
    const covered = [...job.must, ...job.nice, ...job.mentioned].filter(s => !isSoft(s) && isKnown(known, s));
    const road = travelOf(job);
    const tags = [
        job.workplace,
        job.employment,
        job.hours,
        job.deadline ? `Apply by ${deadlineText(job.deadline)}` : ''
    ].filter(Boolean);
    const payHint = job.pay
        ? ''
        : `<a href="https://www.google.com/search?q=${encodeURIComponent(`lön ${job.occupation || job.title} Sverige`)}" target="_blank" rel="noopener noreferrer">Look up typical pay</a>`;

    return `<article class="jt-detail" data-id="${esc(job.id)}">
        <header class="jt-d-head">
            <div>
                <h2>${esc(job.title || 'Untitled job')}</h2>
                <p class="jt-d-co">${esc(place(job))}</p>
            </div>
            <div class="jt-d-links">${linkBtn(job.url, 'Open the ad', 'btn-action-pill')}${linkBtn(job.applyUrl, 'Apply', 'btn-action-primary')}</div>
        </header>
        <div class="jt-tags">${tags.map(t => `<span>${esc(t)}</span>`).join('')}<span class="is-${road.level}">${esc(road.label)}</span></div>

        ${saved ? tracking(job) : '<div class="jt-save"><button type="button" class="btn-action-primary" id="jt-save">Save to My jobs</button><span class="jt-note">Then you can track whether you applied, got an interview and so on.</span></div>'}

        <dl class="jt-facts">
            ${fact('Office or driving', road.why.length ? `${road.label}: ${road.why.join(', ')}` : road.label)}
            ${fact('Pay', job.pay)}${fact('Experience', job.experience)}${fact('Education', job.education)}
            ${fact('Languages', job.languages.join(', '))}${fact('Licence', job.licence)}${fact('Posted', job.posted)}${fact('Contact', job.contact)}
        </dl>
        ${payHint ? `<p class="jt-note">${payHint}</p>` : ''}

        ${job.duties.length ? `<section class="jt-block"><h3>What you will do</h3>${list(job.duties)}</section>` : ''}
        ${job.requirements.length ? `<section class="jt-block"><h3>What they require</h3>${list(job.requirements)}</section>` : ''}
        ${job.merits.length ? `<section class="jt-block"><h3>A plus</h3>${list(job.merits)}</section>` : ''}
        ${
            (!job.duties.length || !job.requirements.length) && job.text
                ? `<section class="jt-block"><h3>The ad</h3><p class="jt-text">${esc(job.text)}</p></section>`
                : ''
        }

        ${
            toLearn.length || covered.length
                ? `<section class="jt-block"><h3>What to learn${match.total ? ` <span class="jt-count-note">you cover ${String(match.have)} of ${String(match.total)}</span>` : ''}</h3>
            ${toLearn.length ? `<ul class="jt-learn">${toLearn.map(learnRow).join('')}</ul>` : '<p class="jt-note">You know every skill this ad mentions.</p>'}
            ${covered.length ? `<div class="jt-chips">${covered.map(s => chip(s, 'must', known)).join('')}</div>` : ''}</section>`
                : ''
        }

        <section class="jt-block"><h3>About ${esc(job.company || 'the company')}</h3>
            ${job.about ? `<p class="jt-summary">${esc(job.about)}</p>` : '<p class="jt-note">The ad has no company section. Use the links below.</p>'}
            ${job.companySize ? `<dl class="jt-facts">${fact('Size', job.companySize)}</dl>` : ''}
            ${job.perks.length ? `<h4>What they offer</h4>${list(job.perks)}` : ''}
            ${sameCompany > 1 ? `<p class="jt-note">You have saved ${String(sameCompany)} jobs at this company.</p>` : ''}
            ${job.company ? `<div class="jt-links">${companyLinks(job)}</div>` : ''}
        </section>

        ${
            saved
                ? `<details class="jt-edit"><summary>Fix or add details</summary>
            <div class="jt-edit-grid">
                ${(
                    [
                        ['title', 'Title'],
                        ['company', 'Company'],
                        ['location', 'Location'],
                        ['workplace', 'Remote / hybrid / on site'],
                        ['employment', 'Contract'],
                        ['hours', 'Hours'],
                        ['pay', 'Pay'],
                        ['experience', 'Experience'],
                        ['education', 'Education'],
                        ['deadline', 'Apply by (YYYY-MM-DD)'],
                        ['url', 'Link to the ad']
                    ] as const
                )
                    .map(
                        ([key, name]) =>
                            `<label class="jt-field"><span>${name}</span><input type="text" class="handbook-input" data-field="${key}" value="${esc(job[key])}"></label>`
                    )
                    .join('')}
            </div></details>`
                : ''
        }
    </article>`;
}

// ---- skills across your jobs ----------------------------------------------------------------------

export interface SkillView {
    /** "active" leaves out jobs you have rejected, declined or never heard back from. */
    scope: 'active' | 'all';
    group: string;
    q: string;
    missing: boolean;
}

const DEAD: Status[] = ['rejected', 'declined', 'noanswer'];

interface SkillRow {
    name: string;
    group: string;
    need: Job[];
    plus: Job[];
}

function skillRows(pool: Job[]): SkillRow[] {
    const rows = new Map<string, SkillRow>();
    for (const job of pool) {
        for (const name of new Set([...job.must, ...job.nice, ...job.mentioned].filter(s => !isSoft(s)))) {
            const row = rows.get(name) ?? { name, group: groupOf(name), need: [], plus: [] };
            (job.must.includes(name) ? row.need : row.plus).push(job);
            rows.set(name, row);
        }
    }
    const total = (r: SkillRow): number => r.need.length + r.plus.length;
    return [...rows.values()].sort(
        (a, b) => total(b) - total(a) || b.need.length - a.need.length || a.name.localeCompare(b.name)
    );
}

const chipBtn = (attr: string, value: string, label: string, on: boolean, n?: number): string =>
    `<button type="button" class="jt-count${on ? ' is-on' : ''}" ${attr}="${esc(value)}" aria-pressed="${String(on)}">${esc(label)}${n === undefined ? '' : ` <b>${String(n)}</b>`}</button>`;

/** What the jobs you saved have in common, counted by company so two ads from one employer count once. */
export function renderSkills(jobs: Job[], known: string[], view: SkillView): string {
    const pool = jobs.filter(j => view.scope === 'all' || !DEAD.includes(j.status));
    const have = new Set(known.map(k => k.toLowerCase()));
    const isHave = (name: string): boolean => have.has(name.toLowerCase());
    const scope = `<div class="jt-counts">${chipBtn('data-sk-scope', 'active', 'Jobs still open', view.scope === 'active')}${chipBtn('data-sk-scope', 'all', 'All saved jobs', view.scope === 'all')}</div>`;
    const mine = known.length
        ? `<div class="jt-chips">${[...known]
              .sort((a, b) => a.localeCompare(b))
              .map(
                  k =>
                      `<button type="button" class="jt-skill is-have" data-skill="${esc(k)}" title="Click to remove">✓ ${esc(k)}</button>`
              )
              .join('')}</div>`
        : '<p class="jt-note">Nothing yet. Add what you already know, and every job shows how close you are.</p>';
    const knownBlock = `<section class="jt-block"><h3>Skills you know <span class="jt-count-note">${String(known.length)}</span></h3>${mine}</section>`;

    const all = skillRows(pool);
    if (!all.length) {
        return `${scope}<p class="jt-empty">${jobs.length ? 'No skills found in these jobs.' : 'Save a few jobs and this page shows which skills they share.'}</p>${knownBlock}`;
    }

    const groups = [...new Set(all.map(r => r.group))];
    const q = view.q.trim().toLowerCase();
    const shown = all.filter(
        r =>
            (view.group === 'all' || r.group === view.group) &&
            (!view.missing || !isHave(r.name)) &&
            (!q || r.name.toLowerCase().includes(q))
    );
    const total = companiesOf(pool).length;

    const rows = shown
        .map(r => {
            const names = companiesOf([...r.need, ...r.plus]).map(c => c.name);
            const required = companiesOf(r.need).length;
            return `<li class="${isHave(r.name) ? 'is-have' : ''}">
                <span class="jt-sk-name"><strong>${esc(r.name)}</strong><small>${esc(r.group)}</small></span>
                <span class="jt-sk-demand"><span class="jt-bar" aria-hidden="true"><i style="width:${String(Math.round((names.length / total) * 100))}%"></i></span>
                    <small>${String(names.length)} of ${String(total)} companies${required ? ` · ${String(required)} require it` : ''}</small></span>
                <span class="jt-sk-jobs" title="${esc(names.join(', '))}">${esc(names.slice(0, 3).join(', '))}${names.length > 3 ? ` +${String(names.length - 3)}` : ''}</span>
                <span class="jt-sk-act">${
                    isHave(r.name)
                        ? `<button type="button" class="jt-skill is-have" data-skill="${esc(r.name)}" title="Click to undo">✓ You know</button>`
                        : `${learnLinks(r.name)}<button type="button" class="btn-text-link" data-skill="${esc(r.name)}">I know this</button>`
                }</span></li>`;
        })
        .join('');

    return `${scope}
        <section class="jt-block"><h3>All skills</h3>
            <div class="jt-counts">${chipBtn('data-sk-group', 'all', 'All', view.group === 'all', all.length)}${groups.map(g => chipBtn('data-sk-group', g, g, view.group === g, all.filter(r => r.group === g).length)).join('')}${chipBtn('data-sk-missing', '1', 'Only what I am missing', view.missing)}</div>
            ${shown.length ? `<ul class="jt-sk-list">${rows}</ul>` : '<p class="jt-empty">No skills match.</p>'}
        </section>${knownBlock}`;
}

// ---- companies ----------------------------------------------------------------------------------

/** Saved jobs grouped by employer, the one most recently added first. */
function companiesOf(jobs: Job[]): { name: string; jobs: Job[] }[] {
    const found = new Map<string, { name: string; jobs: Job[] }>();
    for (const job of [...jobs].sort((a, b) => b.added - a.added)) {
        const name = job.company.trim() || job.title || 'Unnamed company';
        const entry = found.get(name.toLowerCase()) ?? { name, jobs: [] };
        entry.jobs.push(job);
        found.set(name.toLowerCase(), entry);
    }
    return [...found.values()];
}

const distinct = (values: string[]): string[] => [...new Set(values.map(v => v.trim()).filter(Boolean))];

function companyCard(name: string, jobs: Job[], known: Set<string>, open: boolean): string {
    const all = (pick: (j: Job) => string): string => distinct(jobs.map(pick)).join(' · ');
    const about = jobs.map(j => j.about).sort((a, b) => b.length - a.length)[0] ?? '';
    const skills = distinct(jobs.flatMap(j => [...j.must, ...j.nice, ...j.mentioned]).filter(s => !isSoft(s)));
    const perks = distinct(jobs.flatMap(j => j.perks));
    const roles = jobs
        .map(
            j => `<div class="jt-company-job">
                <p><button type="button" class="btn-text-link" data-goto="${esc(j.id)}">${esc(j.title || 'Untitled job')}</button>
                    <span class="jt-pill is-${j.status}">${esc(labelOf(j.status))}</span>
                    ${j.deadline ? `<small>Apply by ${esc(shortDate(j.deadline))}</small>` : ''}</p>
                ${j.duties.length ? `<h4>What you would do</h4>${list(j.duties)}` : ''}
                ${j.requirements.length ? `<h4>What they require</h4>${list(j.requirements)}` : ''}
                ${j.merits.length ? `<h4>Nice to have</h4>${list(j.merits)}` : ''}
                ${j.notes ? `<h4>Your notes</h4><p class="jt-summary">${esc(j.notes)}</p>` : ''}
                ${j.text ? `<details class="jt-company-ad"><summary>The whole ad</summary><p>${esc(j.text)}</p></details>` : ''}
            </div>`
        )
        .join('');
    const linked = jobs.find(j => j.companyUrl) ?? jobs.find(j => j.orgNumber) ?? jobs[0];

    return `<details class="jt-company" data-company="${esc(name)}"${open ? ' open' : ''}>
        <summary><strong>${esc(name)}</strong><small>${esc([all(j => j.location), `${String(jobs.length)} saved ${jobs.length === 1 ? 'job' : 'jobs'}`].filter(Boolean).join(' · '))}</small></summary>
        <dl class="jt-facts">
            ${fact(
                'Contact',
                all(j => j.contact)
            )}${fact(
                'Where',
                all(j => j.location)
            )}
            ${fact(
                'Workplace',
                all(j => j.workplace)
            )}${fact('Office or driving', distinct(jobs.map(j => travelOf(j).label)).join(' · '))}
            ${fact(
                'Employment',
                all(j => j.employment)
            )}${fact(
                'Pay',
                all(j => j.pay)
            )}
            ${fact(
                'Size',
                all(j => j.companySize)
            )}${fact(
                'Org. number',
                all(j => j.orgNumber)
            )}
        </dl>
        <section class="jt-block"><h4>About them</h4>${about ? `<p class="jt-summary">${esc(about)}</p>` : '<p class="jt-note">No company section in the ad. Try the links.</p>'}
            ${perks.length ? `<h4>What they offer</h4>${list(perks)}` : ''}
            ${linked?.company ? `<div class="jt-links">${companyLinks(linked)}</div>` : ''}</section>
        ${skills.length ? `<section class="jt-block"><h4>Skills they ask for</h4><div class="jt-chips">${skills.map(s => chip(s, 'mentioned', known)).join('')}</div></section>` : ''}
        <section class="jt-block">${roles}</section>
    </details>`;
}

export function renderCompanies(jobs: Job[], known: Set<string>, q: string, open: Set<string>): string {
    const wanted = q.trim().toLowerCase();
    const shown = companiesOf(jobs).filter(
        c =>
            !wanted ||
            [c.name, ...c.jobs.flatMap(j => [j.location, j.title, j.contact])].join(' ').toLowerCase().includes(wanted)
    );
    if (!shown.length) {
        return `<p class="jt-empty">${jobs.length ? 'No company matches.' : 'Save a job and its company shows up here.'}</p>`;
    }
    return shown.map(c => companyCard(c.name, c.jobs, known, open.has(c.name))).join('');
}

// Turns jobs into HTML. Pure: the controller in index.ts owns state and events.
import { escapeHtml as esc } from '../../core/dom';
import { groupOf, isSoft } from './skills';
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
    return [...base.filter(s => !grouped.has(s)).map(s => ({ names: [s], kind })), ...groups.map(names => ({ names, kind }))];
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

const link = (href: string, text: string): string =>
    /^https?:\/\//i.test(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : '';

const learnLinks = (skill: string): string =>
    `${link(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} tutorial`)}`, 'Videos')}
     ${link(`https://www.google.com/search?q=${encodeURIComponent(`learn ${skill}`)}`, 'Guides')}`;

/** Cut at a word, not mid-way through one. */
function shorten(text: string, max: number): string {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20))}…`;
}

const list = (items: string[]): string => (items.length ? `<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '');

/** A few short points, with the full wording one click away so nothing has to be read twice. */
function points(items: string[]): string {
    const top = items.slice(0, 5);
    const short = top.map(i => shorten(i, 110));
    const more = items.length > top.length || short.some((s, i) => s !== top[i]);
    return `<ul>${short.map(i => `<li>${esc(i)}</li>`).join('')}</ul>${
        more ? `<details class="jt-full"><summary>Show the full wording (${String(items.length)})</summary>${list(items)}</details>` : ''
    }`;
}

function chip(skill: string, kind: Kind, known: Set<string>): string {
    const have = isKnown(known, skill);
    return `<button type="button" class="jt-skill is-${kind}${have ? ' is-have' : ''}" data-skill="${esc(skill)}" aria-pressed="${String(have)}" title="${have ? 'You know this: click to undo' : 'Click if you know this'}">${have ? '✓ ' : ''}${esc(skill)}</button>`;
}

const fact = (name: string, value: string): string =>
    `<div><dt>${name}</dt><dd>${value ? esc(value) : '<span class="jt-unknown">Not stated</span>'}</dd></div>`;

const place = (job: Job): string => [job.company, job.location].filter(Boolean).join(' · ');

// ---- find jobs ----------------------------------------------------------------------------------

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
                    ${match.pct !== null && known.size ? `<span>${String(match.pct)}% match</span>` : ''}
                </span>
            </button></li>`;
        })
        .join('');
}

// ---- my jobs ------------------------------------------------------------------------------------

/** "Applied 3 Dec › Interview 10 Dec": how far each job got. */
function path(job: Job): string {
    const steps = job.history.filter(s => s.status !== 'saved');
    return (steps.length ? steps : job.history.slice(0, 1)).map(s => `<span><b>${esc(labelOf(s.status))}</b> ${esc(shortDate(s.date))}</span>`).join('<i>›</i>');
}

export function renderCounts(jobs: Job[], filter: string): string {
    const chips = [{ id: 'all', label: 'All', n: jobs.length }, ...STATUSES.map(s => ({ id: s.id, label: s.label, n: jobs.filter(j => j.status === s.id).length }))].filter(
        c => c.id === 'all' || c.n > 0 || c.id === filter
    );
    return chips
        .map(c => `<button type="button" class="jt-count is-${c.id}${c.id === filter ? ' is-on' : ''}" data-filter="${c.id}">${esc(c.label)} <b>${String(c.n)}</b></button>`)
        .join('');
}

/** One job per line, coloured by how far it got: the sheet. */
export function renderTable(jobs: Job[], selected: string, known: Set<string>): string {
    if (!jobs.length) return '<p class="jt-empty">Nothing here yet. Save a job from Find jobs, or add one with a link or a pasted ad.</p>';
    const rows = jobs.map(job => {
        const match = matchOf(job, known);
        const left = daysLeft(job.deadline);
        return `<tr class="is-${job.status}${job.id === selected ? ' is-selected' : ''}" data-job="${esc(job.id)}">
            <td class="jt-c-job"><strong>${esc(job.title || 'Untitled job')}</strong><small>${esc(job.company)}</small></td>
            <td>${esc(job.location)}</td>
            <td>${job.pay ? esc(shorten(job.pay, 40)) : '<span class="jt-unknown">–</span>'}</td>
            <td${left !== null && left >= 0 && left <= 5 && job.status === 'saved' ? ' class="is-soon"' : ''}>${job.deadline ? esc(shortDate(job.deadline)) : '<span class="jt-unknown">–</span>'}</td>
            <td><select class="jt-pill is-${job.status}" data-row-status="${esc(job.id)}" aria-label="Status of ${esc(job.title)}">${STATUSES.map(s => `<option value="${s.id}"${s.id === job.status ? ' selected' : ''}>${s.label}</option>`).join('')}</select></td>
            <td class="jt-c-path">${path(job)}</td>
            <td>${match.pct !== null && known.size ? `${String(match.pct)}%` : '<span class="jt-unknown">–</span>'}</td>
            <td><button type="button" class="jt-x" data-remove="${esc(job.id)}" aria-label="Remove ${esc(job.title)}" title="Remove this job">&times;</button></td>
        </tr>`;
    });
    return `<div class="jt-sheet-wrap"><table class="jt-sheet"><thead><tr><th>Job</th><th>Place</th><th>Pay</th><th>Apply by</th><th>Status</th><th>How far it got</th><th>Match</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

// ---- one job ------------------------------------------------------------------------------------

function companyLinks(job: Job): string {
    const name = encodeURIComponent(job.company);
    return [
        link(job.companyUrl, 'Website'),
        link(`https://www.allabolag.se/what/${job.orgNumber ? job.orgNumber.replace('-', '') : name}`, 'Allabolag (finances)'),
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
        <div class="jt-row">
            <label class="jt-field"><span>Move to</span>
                <select class="select-studio" id="jt-state">${STATUSES.map(s => `<option value="${s.id}"${s.id === job.status ? ' selected' : ''}>${s.label}</option>`).join('')}</select></label>
            <button type="button" class="btn-text-link" id="jt-delete">Remove this job</button>
        </div>
        <ol class="jt-steps">${job.history
            .map(
                (s, i) => `<li><span class="jt-pill is-${s.status}">${esc(labelOf(s.status))}</span>
                <input type="date" class="handbook-input" value="${esc(s.date)}" data-step="${String(i)}" aria-label="Date for ${esc(labelOf(s.status))}">
                <button type="button" class="jt-x" data-del-step="${String(i)}" aria-label="Remove this step" title="Remove this step">&times;</button></li>`
            )
            .join('')}</ol>
        <textarea id="jt-notes" rows="3" spellcheck="true" aria-label="Notes" placeholder="Notes: who you spoke to, what to ask, how it went…">${esc(job.notes)}</textarea>
    </section>`;
}

export function renderDetail(job: Job, known: Set<string>, saved: boolean, sameCompany: number): string {
    const match = matchOf(job, known);
    const taken = new Set(match.todo.flatMap(u => u.names));
    const extra: Unit[] = [
        ...job.nice.filter(s => !isSoft(s) && !isKnown(known, s) && !taken.has(s)).map(s => ({ names: [s], kind: 'nice' as const })),
        ...(job.must.length ? job.mentioned.filter(s => !isSoft(s) && !isKnown(known, s) && !taken.has(s)).map(s => ({ names: [s], kind: 'mentioned' as const })) : [])
    ];
    const toLearn = [...match.todo, ...extra].slice(0, 12);
    const covered = [...job.must, ...job.nice, ...job.mentioned].filter(s => !isSoft(s) && isKnown(known, s));
    const tags = [job.workplace, job.employment, job.hours, job.deadline ? `Apply by ${deadlineText(job.deadline)}` : ''].filter(Boolean);
    const payHint = job.pay
        ? ''
        : `<a href="https://www.google.com/search?q=${encodeURIComponent(`lön ${job.occupation || job.title} Sverige`)}" target="_blank" rel="noopener noreferrer">Look up typical pay</a>`;

    return `<article class="jt-detail">
        <header class="jt-d-head">
            <div>
                <h2>${esc(job.title || 'Untitled job')}</h2>
                <p class="jt-d-co">${esc(place(job))}</p>
            </div>
            <div class="jt-d-links">${link(job.url, 'Open the ad')}${link(job.applyUrl, 'Apply')}</div>
        </header>
        ${tags.length ? `<div class="jt-tags">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}

        ${saved ? tracking(job) : '<div class="jt-save"><button type="button" class="btn-action-primary" id="jt-save">Save to My jobs</button><span class="jt-note">Then you can track whether you applied, got an interview and so on.</span></div>'}

        <dl class="jt-facts">
            ${fact('Pay', job.pay)}${fact('Experience', job.experience)}${fact('Education', job.education)}
            ${fact('Languages', job.languages.join(', '))}${fact('Licence', job.licence)}${fact('Posted', job.posted)}
        </dl>
        ${payHint ? `<p class="jt-note">${payHint}</p>` : ''}

        ${job.duties.length ? `<section class="jt-block"><h3>What you will do</h3>${points(job.duties)}</section>` : ''}
        ${job.requirements.length ? `<section class="jt-block"><h3>What they require</h3>${points(job.requirements)}</section>` : ''}
        ${job.merits.length ? `<section class="jt-block"><h3>A plus</h3>${points(job.merits)}</section>` : ''}
        ${!job.duties.length && !job.requirements.length ? '<p class="jt-note">This ad has no clear sections, so the points above could not be sorted out. Use “Open the ad”.</p>' : ''}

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
            ${job.perks.length ? `<h4>What they offer</h4>${points(job.perks)}` : ''}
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
                    .map(([key, name]) => `<label class="jt-field"><span>${name}</span><input type="text" class="handbook-input" data-field="${key}" value="${esc(job[key])}"></label>`)
                    .join('')}
            </div></details>`
                : ''
        }
    </article>`;
}

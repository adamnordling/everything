// Turns jobs into HTML. Pure: the controller in index.ts owns state and events.
import { escapeHtml as esc } from '../../core/dom';
import { groupOf } from './skills';
import { STATUSES, type Job } from './types';

export interface Match {
    have: string[];
    missing: string[];
    /** Share of the required skills you know; null when the ad names none. */
    pct: number | null;
}

/** An ad that never says what is required still lists what it mentions. */
export const requiredOf = (job: Job): string[] => (job.must.length ? job.must : job.mentioned);

export function matchOf(job: Job, known: Set<string>): Match {
    const need = requiredOf(job);
    const have = need.filter(s => known.has(s.toLowerCase()));
    return {
        have,
        missing: need.filter(s => !known.has(s.toLowerCase())),
        pct: need.length ? Math.round((have.length / need.length) * 100) : null
    };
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

const link = (href: string, text: string): string =>
    /^https?:\/\//i.test(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : '';

const learnLinks = (skill: string): string =>
    `${link(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} tutorial`)}`, 'Videos')}
     ${link(`https://www.google.com/search?q=${encodeURIComponent(`learn ${skill}`)}`, 'Guides')}`;

const list = (items: string[]): string => (items.length ? `<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '');

function chip(skill: string, kind: 'must' | 'nice' | 'mentioned', known: Set<string>): string {
    const have = known.has(skill.toLowerCase());
    return `<button type="button" class="jt-skill is-${kind}${have ? ' is-have' : ''}" data-skill="${esc(skill)}" aria-pressed="${String(have)}" title="${have ? 'You know this: click to undo' : 'Click if you know this'}">${have ? '✓ ' : ''}${esc(skill)}</button>`;
}

export function renderList(jobs: Job[], selected: string, known: Set<string>): string {
    if (!jobs.length) return '<li class="jt-none">No jobs here yet.</li>';
    return jobs
        .map(job => {
            const match = matchOf(job, known);
            const left = daysLeft(job.deadline);
            const status = STATUSES.find(s => s.id === job.status)?.label ?? '';
            return `<li><button type="button" class="jt-item${job.id === selected ? ' is-selected' : ''}" data-job="${esc(job.id)}">
                <span class="jt-item-title">${esc(job.title || 'Untitled job')}</span>
                <span class="jt-item-sub">${esc([job.company, job.location].filter(Boolean).join(' · '))}</span>
                <span class="jt-item-meta">
                    <span class="jt-status is-${job.status}">${esc(status)}</span>
                    ${left !== null ? `<span class="${left >= 0 && left <= 5 ? 'is-soon' : ''}">${left < 0 ? 'Closed' : `${String(left)}d left`}</span>` : ''}
                    ${match.pct !== null ? `<span>${String(match.pct)}% match</span>` : ''}
                    ${job.fit ? `<span>${'★'.repeat(job.fit)}</span>` : ''}
                </span>
            </button></li>`;
        })
        .join('');
}

const fact = (name: string, value: string): string =>
    `<div><dt>${name}</dt><dd>${value ? esc(value) : '<span class="jt-unknown">Not stated</span>'}</dd></div>`;

function companyLinks(job: Job): string {
    const name = encodeURIComponent(job.company);
    return [
        link(job.companyUrl, 'Website'),
        job.orgNumber ? link(`https://www.allabolag.se/what/${job.orgNumber.replace('-', '')}`, 'Allabolag (finances)') : link(`https://www.allabolag.se/what/${name}`, 'Allabolag (finances)'),
        link(`https://www.linkedin.com/search/results/companies/?keywords=${name}`, 'LinkedIn'),
        link(`https://www.google.com/search?q=${name}+arbetsgivare+omdömen`, 'Reviews'),
        link(`https://www.google.com/search?q=${name}+nyheter`, 'News')
    ]
        .filter(Boolean)
        .join('');
}

export function renderDetail(job: Job, known: Set<string>, sameCompany: number): string {
    const match = matchOf(job, known);
    const required = requiredOf(job);
    const wanted = [...job.must, ...job.mentioned.filter(s => !job.must.length || !job.must.includes(s)), ...job.nice].filter(
        (s, i, all) => all.indexOf(s) === i
    );
    const toLearn = wanted.filter(s => !known.has(s.toLowerCase()));
    const kindOf = (s: string): 'must' | 'nice' | 'mentioned' => (job.must.includes(s) ? 'must' : job.nice.includes(s) ? 'nice' : 'mentioned');
    const kindLabel = { must: 'Required', nice: 'A plus', mentioned: 'Mentioned' } as const;

    const salary = job.pay
        ? ''
        : `<a href="https://www.google.com/search?q=${encodeURIComponent(`lön ${job.occupation || job.title} Sverige`)}" target="_blank" rel="noopener noreferrer">Look up typical pay</a>`;

    return `<article class="jt-detail">
        <header class="jt-d-head">
            <div>
                <h2>${esc(job.title || 'Untitled job')}</h2>
                <p class="jt-d-co">${esc([job.company, job.location].filter(Boolean).join(' · '))}</p>
            </div>
            <div class="jt-d-links">${link(job.url, 'Open the ad')}${link(job.applyUrl, 'Apply')}</div>
        </header>
        <div class="jt-tags">${[job.workplace, job.employment, job.hours, job.deadline ? `Apply by ${deadlineText(job.deadline)}` : '']
            .filter(Boolean)
            .map(t => `<span>${esc(t)}</span>`)
            .join('')}</div>

        <div class="jt-controls">
            <label class="jt-field"><span>Status</span>
                <select class="select-studio" id="jt-state">${STATUSES.map(s => `<option value="${s.id}"${s.id === job.status ? ' selected' : ''}>${s.label}</option>`).join('')}</select></label>
            <label class="jt-field"><span>How much you want it</span>
                <select class="select-studio" id="jt-fit">${[0, 1, 2, 3, 4, 5].map(n => `<option value="${String(n)}"${n === job.fit ? ' selected' : ''}>${n ? '★'.repeat(n) : 'Not rated'}</option>`).join('')}</select></label>
            <button type="button" class="btn-text-link" id="jt-delete">Delete</button>
        </div>

        ${
            match.pct === null
                ? ''
                : `<section class="jt-block"><h3>Your match</h3>
            <div class="jt-bar" role="img" aria-label="${String(match.pct)} percent of the required skills known"><span style="width:${String(match.pct)}%"></span></div>
            <p class="jt-note">You know <strong>${String(match.have.length)} of ${String(required.length)}</strong> ${job.must.length ? 'required' : 'mentioned'} skills.${known.size === 0 ? ' Click skills below, or on the Skills tab, to mark what you already know.' : ''}</p></section>`
        }

        ${
            toLearn.length
                ? `<section class="jt-block"><h3>What to learn for this job</h3>
            <ul class="jt-learn">${toLearn
                .slice(0, 14)
                .map(
                    s => `<li><span class="jt-learn-name">${esc(s)}</span><span class="jt-learn-kind is-${kindOf(s)}">${kindLabel[kindOf(s)]}</span><span class="jt-learn-group">${esc(groupOf(s))}</span><span class="jt-learn-links">${learnLinks(s)}<button type="button" class="btn-text-link" data-skill="${esc(s)}">I know this</button></span></li>`
                )
                .join('')}</ul></section>`
                : wanted.length
                  ? '<section class="jt-block"><h3>What to learn for this job</h3><p class="jt-note">You know every skill this ad mentions.</p></section>'
                  : ''
        }

        <section class="jt-block"><h3>The job</h3>
            <dl class="jt-facts">
                ${fact('Pay', job.pay)}${fact('Experience', job.experience)}${fact('Education', job.education)}
                ${fact('Languages', job.languages.join(', '))}${fact('Licence', job.licence)}${fact('Field', job.occupation)}
            </dl>
            ${salary ? `<p class="jt-note">${salary}</p>` : ''}
            ${job.summary ? `<p class="jt-summary">${esc(job.summary)}</p>` : ''}
        </section>

        ${job.duties.length ? `<section class="jt-block"><h3>What you will do</h3>${list(job.duties)}</section>` : ''}
        ${job.requirements.length ? `<section class="jt-block"><h3>What they require</h3>${list(job.requirements)}</section>` : ''}
        ${job.merits.length ? `<section class="jt-block"><h3>A plus</h3>${list(job.merits)}</section>` : ''}

        ${
            wanted.length
                ? `<section class="jt-block"><h3>Skills</h3><div class="jt-chips">${job.must.map(s => chip(s, 'must', known)).join('')}${job.nice.map(s => chip(s, 'nice', known)).join('')}${job.mentioned.map(s => chip(s, 'mentioned', known)).join('')}</div>
            <p class="jt-note">Strong = required, outlined = a plus, plain = only mentioned. Click one you already know.</p></section>`
                : ''
        }

        <section class="jt-block"><h3>About ${esc(job.company || 'the company')}</h3>
            ${job.about ? `<p class="jt-summary">${esc(job.about)}</p>` : '<p class="jt-note">The ad has no company section. Use the links below, and paste what you find into your notes.</p>'}
            ${job.perks.length ? `<h4>What they offer</h4>${list(job.perks)}` : ''}
            ${sameCompany > 1 ? `<p class="jt-note">You have saved ${String(sameCompany)} jobs at this company.</p>` : ''}
            ${job.company ? `<div class="jt-links">${companyLinks(job)}</div>` : ''}
        </section>

        <section class="jt-block"><h3>Your notes</h3>
            <textarea id="jt-notes" rows="4" spellcheck="true" aria-label="Notes" placeholder="Questions to ask, who you know there, what stood out…">${esc(job.notes)}</textarea>
        </section>

        <details class="jt-edit"><summary>Fix or add details</summary>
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
            </div>
        </details>
    </article>`;
}

export function renderCompare(jobs: Job[], known: Set<string>): string {
    if (jobs.length < 1) return '<p class="jt-empty">Save a few jobs and they line up here, side by side.</p>';
    const rows: Array<[string, (j: Job) => string]> = [
        ['Company', j => j.company],
        ['Location', j => j.location],
        ['Remote / on site', j => j.workplace],
        ['Contract', j => j.employment],
        ['Hours', j => j.hours],
        ['Pay', j => j.pay],
        ['Experience', j => j.experience],
        ['Education', j => j.education],
        ['Languages', j => j.languages.join(', ')],
        ['Apply by', j => (j.deadline ? deadlineText(j.deadline) : '')],
        ['Status', j => STATUSES.find(s => s.id === j.status)?.label ?? ''],
        ['Your match', j => { const m = matchOf(j, known); return m.pct === null ? '' : `${String(m.pct)}%`; }],
        ['Still to learn', j => matchOf(j, known).missing.slice(0, 6).join(', ')],
        ['Required skills', j => j.must.join(', ')],
        ['A plus', j => j.nice.join(', ')]
    ];
    return `<div class="jt-table-wrap"><table class="jt-table"><thead><tr><th></th>${jobs
        .map(j => `<th scope="col"><button type="button" class="btn-text-link" data-job="${esc(j.id)}">${esc(j.title || 'Untitled')}</button></th>`)
        .join('')}</tr></thead><tbody>${rows
        .map(([name, get]) => `<tr><th scope="row">${name}</th>${jobs.map(j => `<td>${get(j) ? esc(get(j)) : '<span class="jt-unknown">–</span>'}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></div>`;
}

export interface SkillOptions {
    group: string;
    onlyMissing: boolean;
}

/** How many saved jobs want each skill, weighted by how much: required counts most. */
export function demand(jobs: Job[]): Array<{ name: string; jobs: number; weight: number; required: number }> {
    const found = new Map<string, { name: string; jobs: number; weight: number; required: number }>();
    for (const job of jobs) {
        const add = (names: string[], weight: number, isRequired: boolean): void => {
            for (const name of names) {
                const entry = found.get(name) ?? { name, jobs: 0, weight: 0, required: 0 };
                entry.jobs++;
                entry.weight += weight;
                if (isRequired) entry.required++;
                found.set(name, entry);
            }
        };
        add(job.must, 3, true);
        add(job.mentioned, 2, false);
        add(job.nice, 1, false);
    }
    return [...found.values()].sort((a, b) => b.weight - a.weight || b.jobs - a.jobs);
}

export function renderSkills(jobs: Job[], known: Set<string>, options: SkillOptions): string {
    const all = demand(jobs);
    if (!all.length) return '<p class="jt-empty">Save a few jobs and this ranks the skills they ask for, with what you still need to learn.</p>';
    const top = all[0]?.weight ?? 1;
    const rows = all.filter(s => (options.group === 'all' || groupOf(s.name) === options.group) && (!options.onlyMissing || !known.has(s.name.toLowerCase())));
    const body = rows.length
        ? rows
              .slice(0, 60)
              .map(s => {
                  const have = known.has(s.name.toLowerCase());
                  return `<li class="jt-demand${have ? ' is-have' : ''}">
                    <span class="jt-demand-name">${esc(s.name)}<small>${esc(groupOf(s.name))}</small></span>
                    <span class="jt-demand-bar" role="img" aria-label="${String(s.jobs)} of ${String(jobs.length)} jobs"><span style="width:${String(Math.max(6, Math.round((s.weight / top) * 100)))}%"></span></span>
                    <span class="jt-demand-count">${String(s.jobs)} of ${String(jobs.length)} jobs${s.required ? ` · ${String(s.required)} required` : ''}</span>
                    <span class="jt-demand-actions">${have ? '' : learnLinks(s.name)}<button type="button" class="btn-text-link" data-skill="${esc(s.name)}">${have ? '✓ Known' : 'I know this'}</button></span>
                </li>`;
              })
              .join('')
        : '<li class="jt-none">Nothing matches this filter.</li>';
    return `<ul class="jt-demand-list">${body}</ul>`;
}

export function renderCompanies(jobs: Job[]): string {
    const byName = new Map<string, number>();
    for (const j of jobs) if (j.company) byName.set(j.company, (byName.get(j.company) ?? 0) + 1);
    if (!byName.size) return '';
    return `<h3>Companies</h3><div class="jt-links">${[...byName]
        .sort((a, b) => b[1] - a[1])
        .map(([name, n]) => `<span class="jt-company">${esc(name)}<small>${String(n)}</small></span>`)
        .join('')}</div>`;
}

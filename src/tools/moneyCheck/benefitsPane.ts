import { readRecord, writeJson } from '../../core/storage';
import { el, req } from '../../core/dom';
import { COUNTRIES, WORK, type Answers, type Benefit, type Status, type Work } from './benefits';

const STORAGE_KEY = 'everything:salary-budget:benefits:v1';
const LABELS: Record<Status, string> = { yes: 'Likely', maybe: 'They decide', no: 'Not now' };
const ORDER: Record<Status, number> = { yes: 0, maybe: 1, no: 2 };
/** Below this age, pensions are not worth a question or a row. */
const PENSION_AGE_SHOWN = 40;
/** The highest number each field takes; those with `shown` print it after the box. */
const LIMITS: Partial<Record<Field, { max: number; shown?: boolean }>> = {
    age: { max: 120 },
    workedMonths: { max: 12, shown: true },
    studyWeeks: { max: 240, shown: true }
};

const NUMBERS = {
    age: 'Your age',
    income: 'Your income before tax, kr a month',
    housing: 'Housing cost, kr a month',
    savings: 'Savings and other assets, kr',
    workedMonths: 'Months with at least 11 000 kr earned, of the last 12 (before any studies)',
    akassaMonths: 'Months as an a-kassa member',
    studyWeeks: 'Weeks of studiemedel (CSN) used at university level'
} as const;

const CHECKS = {
    hasChildren: 'I have children at home',
    partner: 'I live with a partner',
    hasIncome: 'I have some income, such as a job on the side or a-kassa',
    afterStudies: 'I just finished or quit full-time studies',
    otherParentAway: 'A child’s other parent lives elsewhere',
    expecting: 'Expecting a child',
    illness: 'Long-term illness or disability',
    childDisability: 'A child with a disability or long illness',
    newInSweden: 'Moved to Sweden in 2027 or later, under 5 years ago',
    longCareer: 'I have worked at least 8 of the last 14 years',
    hasCompensation: 'I already get sickness or activity compensation',
    heavyJob: 'My job is physically heavy or risky',
    relativeIll: 'Someone close to me is life-threateningly ill'
} as const;

type Field = keyof typeof NUMBERS | 'partnerIncome' | 'children';
type Saved = { country: string; work: Work; text: Partial<Record<Field, string>> } & Partial<
    Record<keyof typeof CHECKS, boolean>
>;

const number = (text: string | undefined): number => {
    const value = Number((text ?? '').replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(value) && value > 0 ? value : 0;
};

function loadSaved(salary: string): Saved {
    const raw = readRecord(STORAGE_KEY) as Partial<Saved>;
    // Only text may come through: anything else in storage would break the form
    const text: Saved['text'] = Object.fromEntries(
        Object.entries((raw.text ?? {}) as Record<string, unknown>).filter(
            (entry): entry is [string, string] => typeof entry[1] === 'string'
        )
    );
    const saved: Saved = {
        country: COUNTRIES.find(c => c.id === raw.country)?.id ?? 'se',
        work: (Object.keys(WORK) as Work[]).find(w => w === raw.work) ?? 'working',
        // The salary already typed in is the natural first guess for income
        text: { age: '30', income: salary, ...text }
    };
    for (const key of Object.keys(CHECKS) as Array<keyof typeof CHECKS>) saved[key] = raw[key] === true;
    // Ages typed in before the question existed
    if (raw.hasChildren === undefined && text.children) saved.hasChildren = true;
    return saved;
}

/** Without work or during studies, income is nothing unless the person says otherwise. */
const asksIncome = (saved: Saved): boolean =>
    saved.hasIncome === true || (saved.work !== 'unemployed' && saved.work !== 'student');

function answers(saved: Saved): Answers {
    const n = (field: Field): number => number(saved.text[field]);
    // Whatever a hidden question holds does not count
    const kids = saved.hasChildren === true;
    const unemployed = saved.work === 'unemployed';
    return {
        age: n('age'),
        work: saved.work,
        partner: saved.partner === true,
        children: kids ? ((saved.text.children ?? '').match(/\d+/g) ?? []).map(Number).slice(0, 15) : [],
        otherParentAway: kids && saved.otherParentAway === true,
        expecting: saved.expecting === true,
        heavyJob: saved.expecting === true && saved.heavyJob === true,
        income: asksIncome(saved) ? n('income') : 0,
        partnerIncome: n('partnerIncome'),
        housing: n('housing'),
        savings: n('savings'),
        workedMonths: unemployed ? Math.min(12, n('workedMonths')) : 0,
        akassaMonths: unemployed ? n('akassaMonths') : 0,
        afterStudies: unemployed && saved.afterStudies === true,
        studyWeeks: unemployed || saved.work === 'student' ? n('studyWeeks') : 0,
        illness: saved.illness === true,
        hasCompensation: saved.illness === true && saved.hasCompensation === true,
        longCareer: saved.longCareer === true,
        relativeIll: saved.relativeIll === true,
        childDisability: kids && saved.childDisability === true,
        newInSweden: saved.newInSweden === true
    };
}

export function initBenefits(root: HTMLElement, salary: string): void {
    const pane = req('[data-pane="benefits"]', root);
    const form = req('#mc-questions', pane);
    const list = req('#mc-benefits', pane);
    const country = req<HTMLSelectElement>('#mc-country', pane);
    const saved = loadSaved(salary);
    let showOthers = false;
    /** Kept open while the answers change. */
    const openSteps = new Set<string>();

    const changed = (): void => {
        writeJson(STORAGE_KEY, saved);
        render();
    };

    function textField(field: Field, label: string, placeholder = '0'): HTMLElement {
        const input = el('input', field === 'children' ? 'mc-input mc-name' : 'mc-input');
        input.value = saved.text[field] ?? '';
        input.placeholder = placeholder;
        input.inputMode = field === 'children' ? 'text' : 'numeric';
        const limit = LIMITS[field];
        input.addEventListener('input', () => {
            if (limit && number(input.value) > limit.max) input.value = String(limit.max);
            saved.text[field] = input.value;
            changed();
        });
        const wrap = el('label', undefined, label);
        wrap.append(input);
        if (limit?.shown) wrap.append(`/ ${limit.max}`);
        return wrap;
    }

    const work = el('select', 'mc-select');
    work.replaceChildren(...Object.entries(WORK).map(([id, name]) => new Option(name, id)));
    work.value = saved.work;
    work.addEventListener('change', () => {
        saved.work = work.value as Work;
        changed();
    });
    const workLabel = el('label', undefined, 'You are');
    workLabel.append(work);

    const check = (id: keyof typeof CHECKS): HTMLElement => {
        const box = el('input', 'task-check-custom');
        box.type = 'checkbox';
        box.checked = saved[id] === true;
        box.addEventListener('change', () => {
            saved[id] = box.checked;
            changed();
        });
        const wrap = el('label');
        wrap.append(box, ` ${CHECKS[id]}`);
        return wrap;
    };
    const line = (...items: HTMLElement[]): HTMLElement => {
        const row = el('div', 'mc-line');
        row.append(...items);
        return row;
    };
    /** A titled step of the form; it leaves with its last question. */
    const step = (title: string, ...lines: HTMLElement[]): HTMLElement => {
        const block = el('section', 'mc-step');
        block.append(el('h2', undefined, title), ...lines);
        return block;
    };

    const income = textField('income', NUMBERS.income);
    const hasIncome = check('hasIncome');
    const partnerIncome = textField('partnerIncome', 'Partner’s income before tax, kr a month');
    const children = textField('children', 'Their ages', 'e.g. 2, 9');
    const childChecks = [check('otherParentAway'), check('childDisability')];
    const expecting = check('expecting');
    const afterStudies = check('afterStudies');
    const workedMonths = textField('workedMonths', NUMBERS.workedMonths);
    const akassaMonths = textField('akassaMonths', NUMBERS.akassaMonths);
    const studyWeeks = textField('studyWeeks', NUMBERS.studyWeeks);
    const heavyJob = check('heavyJob');
    const longCareer = check('longCareer');
    const hasCompensation = check('hasCompensation');
    const steps = [
        step(
            'About you',
            line(textField('age', NUMBERS.age), workLabel),
            line(check('illness'), hasCompensation),
            line(check('relativeIll'), check('newInSweden'))
        ),
        step(
            'Work and studies',
            line(afterStudies),
            line(workedMonths, akassaMonths),
            line(studyWeeks),
            line(longCareer)
        ),
        step('Money', line(hasIncome, income), line(textField('savings', NUMBERS.savings))),
        step(
            'Home and household',
            line(textField('housing', NUMBERS.housing)),
            line(check('partner'), partnerIncome),
            line(check('hasChildren'), children, ...childChecks),
            line(expecting, heavyJob)
        )
    ];
    form.replaceChildren(...steps);

    /** Only the questions whose answer can change a result. */
    function showQuestions(given: Answers): void {
        const unemployed = saved.work === 'unemployed';
        const studying = saved.work === 'student';
        afterStudies.hidden = !unemployed;
        workedMonths.hidden = !unemployed;
        // The membership only sets the level, so it waits for enough months of work
        akassaMonths.hidden = !unemployed || given.workedMonths < 4;
        studyWeeks.hidden = (!unemployed && !studying) || given.age > 60;
        hasIncome.hidden = !unemployed && !studying;
        income.hidden = !asksIncome(saved);
        partnerIncome.hidden = !saved.partner;
        for (const item of [children, ...childChecks]) item.hidden = !saved.hasChildren;
        expecting.hidden = given.age > 55;
        heavyJob.hidden = expecting.hidden || !saved.expecting;
        longCareer.hidden = given.age < 27 || given.age > 62 || saved.work === 'retired';
        hasCompensation.hidden = !saved.illness;
        const retired = [...work.options].find(o => o.value === 'retired');
        if (retired) retired.hidden = given.age < PENSION_AGE_SHOWN && saved.work !== 'retired';
        for (const block of steps) {
            for (const row of block.querySelectorAll<HTMLElement>('.mc-line')) {
                row.hidden = [...row.children].every(item => (item as HTMLElement).hidden);
            }
            block.hidden = [...block.querySelectorAll<HTMLElement>('.mc-line')].every(row => row.hidden);
        }
    }

    const points = (tag: 'ol' | 'ul', texts: readonly string[]): HTMLElement => {
        const items = el(tag);
        items.append(...texts.map(text => el('li', undefined, text)));
        return items;
    };

    function card(benefit: Benefit, status: Status, reason: string): HTMLElement {
        const item = el('li', `mc-benefit is-${status}`);
        const link = el('a', undefined, benefit.name);
        link.href = benefit.url;
        link.target = '_blank';
        link.rel = 'noopener';
        const head = el('div', 'mc-benefit-head');
        head.append(el('span', 'mc-badge', LABELS[status]), link, el('small', undefined, benefit.english));
        const how = el('details');
        how.open = openSteps.has(benefit.name);
        how.addEventListener('toggle', () => {
            if (how.open) openSteps.add(benefit.name);
            else openSteps.delete(benefit.name);
        });
        how.append(
            el('summary', undefined, 'How to get and keep it'),
            el('strong', undefined, 'Apply'),
            points('ol', benefit.apply),
            el('strong', undefined, 'What you must do'),
            points('ul', benefit.duties),
            el('strong', undefined, 'With other support'),
            el('p', undefined, benefit.together)
        );
        item.append(head, el('p', undefined, reason), el('small', undefined, benefit.amount), how);
        return item;
    }

    /** Answers outright whether the results shown can be had at once. */
    function showTogether(names: string[], clashes: (typeof COUNTRIES)[number]['clashes']): void {
        const box = req('#mc-together', pane);
        box.hidden = names.length < 2;
        if (box.hidden) return;
        // The first word of a long name is enough in a sentence
        const short = (name: string): string => name.split(',')[0] ?? name;
        const limited = clashes.some(c => c.pickOne === true && c.of.filter(name => names.includes(name)).length > 1);
        const notes = clashes.flatMap(({ of, note }) => {
            const found = of.filter(name => names.includes(name));
            if (found.length < 2) return [];
            return [`${found.map(short).join(' and ')}: ${note}`];
        });
        // Social assistance never rules anything out, it shrinks by whatever else is paid
        const others = names.filter(name => name !== 'Försörjningsstöd');
        if (others.length < names.length) {
            const what = others.length === 1 ? short(others[0] ?? '') : 'The others';
            notes.push(
                `Försörjningsstöd is a top-up. ${what} counts as your income first, and you get only what is still missing for rent and living costs. If nothing is missing, you get none.`
            );
        }
        const every = names.length === 2 ? 'both' : `all ${names.length}`;
        const list = el('ul');
        list.append(...notes.map(note => el('li', undefined, note)));
        box.replaceChildren(
            el(
                'strong',
                undefined,
                limited ? 'No, not all of these at the same time.' : `Yes, you can have ${every}, if they are granted.`
            ),
            list
        );
        box.classList.toggle('is-limited', limited);
    }

    function render(): void {
        const given = answers(saved);
        showQuestions(given);
        const { benefits, clashes } = COUNTRIES.find(c => c.id === saved.country) ?? COUNTRIES[0];
        const checked = benefits.map(benefit => {
            let [status, reason] = benefit.check(given);
            if (benefit.qualify && given.newInSweden && status !== 'no') {
                status = 'maybe';
                reason = `${reason}. New in Sweden: you first need 20 850 kr a month for 12 of 24 months, or 40 032 kr for 6 in a row`;
            }
            return { benefit, status, reason };
        });

        const count = (status: Status): number => checked.filter(c => c.status === status).length;
        req('#mc-tally', pane).textContent = `${count('yes')} likely, ${count('maybe')} for the agency to decide`;

        const cards = (items: typeof checked): HTMLElement => {
            const grid = el('ul', 'mc-grid');
            grid.append(
                ...items.sort((a, b) => ORDER[a.status] - ORDER[b.status]).map(c => card(c.benefit, c.status, c.reason))
            );
            return grid;
        };
        const open = checked.filter(c => c.status !== 'no');
        const groups = [...new Set(open.map(c => c.benefit.group))];
        showTogether(
            open.map(c => c.benefit.name),
            clashes
        );
        const rest = checked.filter(
            c =>
                c.status === 'no' &&
                !(given.age < PENSION_AGE_SHOWN && /pension/i.test(c.benefit.name + c.benefit.group))
        );
        // Ruled out, but still there to read
        const others = el('details');
        others.open = showOthers;
        others.addEventListener('toggle', () => {
            showOthers = others.open;
        });
        others.append(el('summary', undefined, `Not with your answers (${rest.length})`), cards(rest));
        list.replaceChildren(
            ...groups.flatMap(group => [
                el('h2', undefined, group),
                cards(open.filter(c => c.benefit.group === group))
            ]),
            others
        );
    }

    country.replaceChildren(...COUNTRIES.map(c => new Option(c.name, c.id)));
    country.value = saved.country;
    country.addEventListener('change', () => {
        saved.country = country.value;
        changed();
    });
    render();
}

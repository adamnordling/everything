import { readRecord, writeJson } from '../../core/storage';
import { el, req } from '../../core/dom';
import { COUNTRIES, WORK, type Answers, type Benefit, type Status, type Work } from './benefits';

const STORAGE_KEY = 'everything:salary-budget:benefits:v1';
const LABELS: Record<Status, string> = { yes: 'Likely', maybe: 'Maybe', no: 'Not now' };
const ORDER: Record<Status, number> = { yes: 0, maybe: 1, no: 2 };

const NUMBERS = {
    age: 'Your age',
    income: 'Your income before tax, kr a month',
    housing: 'Housing cost, kr a month',
    savings: 'Savings and other assets, kr',
    workedMonths: 'Months of the last 12 with at least 11 000 kr earned',
    akassaMonths: 'Months as an a-kassa member'
} as const;

const CHECKS = {
    partner: 'I live with a partner',
    otherParentAway: 'A child’s other parent lives elsewhere',
    expecting: 'Expecting a child',
    illness: 'Long-term illness or disability',
    childDisability: 'A child with a disability or long illness',
    newInSweden: 'Moved to Sweden in 2027 or later, under 5 years ago'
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
    const text = typeof raw.text === 'object' && raw.text !== null ? raw.text : {};
    const saved: Saved = {
        country: COUNTRIES.find(c => c.id === raw.country)?.id ?? 'se',
        work: (Object.keys(WORK) as Work[]).find(w => w === raw.work) ?? 'working',
        // The salary already typed in is the natural first guess for income
        text: { age: '30', income: salary, ...text }
    };
    for (const key of Object.keys(CHECKS) as Array<keyof typeof CHECKS>) saved[key] = raw[key] === true;
    return saved;
}

function answers(saved: Saved): Answers {
    const n = (field: Field): number => number(saved.text[field]);
    return {
        age: n('age'),
        work: saved.work,
        partner: saved.partner === true,
        children: (String(saved.text.children ?? '').match(/\d+/g) ?? []).map(Number).slice(0, 15),
        otherParentAway: saved.otherParentAway === true,
        expecting: saved.expecting === true,
        income: n('income'),
        partnerIncome: n('partnerIncome'),
        housing: n('housing'),
        savings: n('savings'),
        workedMonths: Math.min(12, n('workedMonths')),
        akassaMonths: n('akassaMonths'),
        illness: saved.illness === true,
        childDisability: saved.childDisability === true,
        newInSweden: saved.newInSweden === true
    };
}

export function initBenefits(root: HTMLElement, salary: string): void {
    const pane = req('[data-pane="benefits"]', root);
    const form = req('#sb-questions', pane);
    const list = req('#sb-benefits', pane);
    const country = req<HTMLSelectElement>('#sb-country', pane);
    const saved = loadSaved(salary);

    const changed = (): void => {
        writeJson(STORAGE_KEY, saved);
        render();
    };

    function textField(field: Field, label: string, placeholder = '0'): HTMLElement {
        const input = el('input', field === 'children' ? 'sb-input sb-name' : 'sb-input');
        input.value = String(saved.text[field] ?? '');
        input.placeholder = placeholder;
        input.inputMode = field === 'children' ? 'text' : 'numeric';
        input.addEventListener('input', () => {
            saved.text[field] = input.value;
            changed();
        });
        const wrap = el('label', undefined, label);
        wrap.append(input);
        return wrap;
    }

    const work = el('select', 'sb-select');
    work.replaceChildren(...Object.entries(WORK).map(([id, name]) => new Option(name, id)));
    work.value = saved.work;
    work.addEventListener('change', () => {
        saved.work = work.value as Work;
        changed();
    });
    const workLabel = el('label', undefined, 'You are');
    workLabel.append(work);

    const partnerIncome = textField('partnerIncome', 'Partner’s income before tax, kr a month');
    const checks = Object.entries(CHECKS).map(([key, label]) => {
        const box = el('input', 'task-check-custom');
        box.type = 'checkbox';
        const id = key as keyof typeof CHECKS;
        box.checked = saved[id] === true;
        box.addEventListener('change', () => {
            saved[id] = box.checked;
            changed();
        });
        const wrap = el('label');
        wrap.append(box, ` ${label}`);
        return wrap;
    });

    const line = (...items: HTMLElement[]): HTMLElement => {
        const row = el('div', 'sb-line');
        row.append(...items);
        return row;
    };
    form.replaceChildren(
        line(textField('age', NUMBERS.age), workLabel),
        line(textField('children', 'Ages of children at home', 'e.g. 2, 9')),
        line(textField('income', NUMBERS.income), partnerIncome),
        line(textField('housing', NUMBERS.housing), textField('savings', NUMBERS.savings)),
        line(
            textField('workedMonths', NUMBERS.workedMonths),
            textField('akassaMonths', NUMBERS.akassaMonths)
        ),
        line(...checks)
    );

    function card(benefit: Benefit, status: Status, reason: string): HTMLElement {
        const item = el('li', `sb-benefit is-${status}`);
        const link = el('a', undefined, benefit.name);
        link.href = benefit.url;
        link.target = '_blank';
        link.rel = 'noopener';
        const head = el('div', 'sb-benefit-head');
        head.append(el('span', 'sb-badge', LABELS[status]), link, el('small', undefined, benefit.english));
        item.append(head, el('p', undefined, reason), el('small', undefined, benefit.amount));
        return item;
    }

    function render(): void {
        const given = answers(saved);
        partnerIncome.hidden = !given.partner;
        const { benefits } = COUNTRIES.find(c => c.id === saved.country) ?? COUNTRIES[0];
        const checked = benefits.map(benefit => {
            let [status, reason] = benefit.check(given);
            if (benefit.qualify && given.newInSweden && status !== 'no') {
                status = 'maybe';
                reason = `${reason}. New in Sweden: you first need 20 850 kr a month for 12 of 24 months, or 40 032 kr for 6 in a row`;
            }
            return { benefit, status, reason };
        });

        const count = (status: Status): number => checked.filter(c => c.status === status).length;
        req('#sb-tally', pane).textContent =
            `${count('yes')} likely, ${count('maybe')} maybe, ${count('no')} not with these answers`;

        const groups = [...new Set(benefits.map(b => b.group))];
        list.replaceChildren(
            ...groups.flatMap(group => {
                const items = el('ul');
                items.append(
                    ...checked
                        .filter(c => c.benefit.group === group)
                        .sort((a, b) => ORDER[a.status] - ORDER[b.status])
                        .map(c => card(c.benefit, c.status, c.reason))
                );
                return [el('h2', undefined, group), items];
            })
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

/** National benefits and who can get them. A rough guide: the agency decides, on far more than is asked here. */

export const WORK = {
    working: 'Working',
    unemployed: 'Unemployed',
    student: 'Studying',
    sick: 'On long sick leave',
    retired: 'Retired'
} as const;
export type Work = keyof typeof WORK;

export interface Answers {
    age: number;
    work: Work;
    partner: boolean;
    /** Ages of the children at home. */
    children: number[];
    otherParentAway: boolean;
    expecting: boolean;
    /** Before tax, per month. */
    income: number;
    partnerIncome: number;
    housing: number;
    savings: number;
    /** Months out of the last 12 with at least 11 000 kr earned. */
    workedMonths: number;
    akassaMonths: number;
    /** Full-time studies just finished or quit. */
    afterStudies: boolean;
    /** Weeks of studiemedel already used above upper secondary level. */
    studyWeeks: number;
    illness: boolean;
    childDisability: boolean;
    /** Moved to Sweden in 2027 or later and not yet here five years. */
    newInSweden: boolean;
}

/** `yes`: these answers meet the main rules. `maybe`: it turns on something not asked. */
export type Status = 'yes' | 'maybe' | 'no';
export type Verdict = [Status, string];

export interface Benefit {
    name: string;
    english: string;
    group: 'Children and family' | 'Housing' | 'Work and study' | 'Sickness and disability' | 'Pension' | 'Last resort';
    amount: string;
    url: string;
    /** One of those that newcomers have to qualify for from 2027. */
    qualify?: boolean;
    check(a: Answers): Verdict;
}

const kr = (value: number): string => `${Math.round(value).toLocaleString('sv-SE')} kr`;
const under = (a: Answers, age: number): number => a.children.filter(c => c < age).length;
/** Children still at home for support purposes: under 16, or in upper secondary school. */
const supported = (a: Answers): number => a.children.filter(c => c <= 20).length;

const FK = 'https://www.forsakringskassan.se/privatperson';
const CSN = 'https://www.csn.se';
const PENSION = 'https://www.pensionsmyndigheten.se';

/** Child allowance with the large-family supplement, by number of children. */
const FAMILY_TOTAL = [0, 1250, 2650, 4480, 6740];
const familyTotal = (n: number): number => FAMILY_TOTAL[n] ?? 6740 + (n - 4) * 2500;

const childAllowance = (a: Answers): number => {
    const school = a.children.filter(c => c >= 16 && c <= 20).length;
    return familyTotal(supported(a)) - school * 1250;
};

const maintenance = (a: Answers): number =>
    a.children.filter(c => c < 18).reduce((sum, c) => sum + (c < 7 ? 1673 : c < 15 ? 1823 : 2223), 0);

/** Days of unemployment insurance by months with enough income. */
const akassaDays = (months: number): number => (months >= 11 ? 300 : months >= 8 ? 200 : months >= 4 ? 100 : 0);

/** The most studiemedel above upper secondary level: about six years full time. */
const STUDY_WEEKS = 240;

/** Savings above this count in part as income when housing support is worked out. */
const countedAssets = (a: Answers, free: number): number => Math.max(0, a.savings - free) * 0.15;

const retiredAge = (a: Answers): boolean => a.age >= 67;

export const SWEDEN: readonly Benefit[] = [
    {
        name: 'Barnbidrag',
        english: 'Child allowance',
        group: 'Children and family',
        amount: '1 250 kr per child a month, more for two or more',
        url: `${FK}/familj-och-barn/barnbidrag-och-flerbarnstillagg`,
        qualify: true,
        check: a =>
            under(a, 16)
                ? ['yes', `About ${kr(childAllowance(a))} a month, paid without applying`]
                : ['no', 'Needs a child under 16']
    },
    {
        name: 'Studiebidrag',
        english: 'Study allowance at upper secondary school',
        group: 'Children and family',
        amount: '1 250 kr a month, ten months a year',
        url: CSN,
        check: a =>
            a.children.some(c => c >= 16 && c <= 20) || (a.work === 'student' && a.age >= 16 && a.age <= 20)
                ? ['maybe', 'For full-time upper secondary studies, until the spring of the year turning 20']
                : ['no', 'For 16–20 year olds at upper secondary school']
    },
    {
        name: 'Föräldrapenning',
        english: 'Parental benefit',
        group: 'Children and family',
        amount: '480 days per child, up to 1 259 kr a day',
        url: FK,
        qualify: true,
        check: a =>
            a.expecting || under(a, 4)
                ? ['yes', 'Days depend on how many are already used']
                : under(a, 12)
                  ? ['maybe', 'Only saved days, and few can be kept after the child turns four']
                  : ['no', 'Needs a young child or one on the way']
    },
    {
        name: 'Tillfällig föräldrapenning (vab)',
        english: 'Care of a sick child',
        group: 'Children and family',
        amount: 'Part of your pay for the days you stay home',
        url: FK,
        check: a =>
            under(a, 12) && a.work !== 'retired'
                ? ['yes', 'When you miss work or job seeking because a child is ill']
                : under(a, 16) && a.childDisability
                  ? ['maybe', 'Older children can count when ill or disabled']
                  : ['no', 'Mainly for children under 12']
    },
    {
        name: 'Graviditetspenning',
        english: 'Pregnancy benefit',
        group: 'Children and family',
        amount: 'Close to sick pay, for the last weeks',
        url: FK,
        check: a =>
            a.expecting
                ? ['maybe', 'If the job is physically heavy or risky and cannot be adapted']
                : ['no', 'Only during pregnancy']
    },
    {
        name: 'Underhållsstöd',
        english: 'Maintenance support',
        group: 'Children and family',
        amount: '1 673 to 2 223 kr per child a month',
        url: FK,
        check: a =>
            a.otherParentAway && a.children.some(c => c < 18)
                ? ['yes', `Up to ${kr(maintenance(a))} a month if the other parent does not pay`]
                : ['no', 'Needs a child whose other parent lives elsewhere']
    },
    {
        name: 'Bostadsbidrag för unga',
        english: 'Housing allowance, 18–28 without children',
        group: 'Housing',
        amount: 'Up to about 1 300 kr a month',
        url: `${FK}/arbetssokande/bostadsbidrag/bostadsbidrag-till-unga-under-29-ar`,
        qualify: true,
        check: a => {
            const limit = a.partner ? 103_720 : 86_720;
            const year = (a.income + (a.partner ? a.partnerIncome : 0)) * 12 + countedAssets(a, 100_000);
            if (a.children.length) return ['no', 'With children, see the family allowance'];
            if (a.age < 18 || a.age > 28) return ['no', 'Only for ages 18–28'];
            if (year > limit) return ['no', `Income, with part of savings over 100 000 kr, is above ${kr(limit)} a year`];
            if (a.housing <= 1800) return ['no', 'Housing has to cost more than 1 800 kr a month'];
            return ['yes', `Your income is within ${kr(limit)} a year`];
        }
    },
    {
        name: 'Bostadsbidrag för barnfamiljer',
        english: 'Housing allowance for families',
        group: 'Housing',
        amount: 'Depends on children, rent and income',
        url: `${FK}/familj-och-barn/bostadsbidrag-for-barnfamiljer`,
        qualify: true,
        check: a => {
            if (!supported(a)) return ['no', 'Needs a child at home'];
            // Reduced above 150 000 kr a year, or 75 000 kr each for a couple
            const limit = a.partner ? 6250 : 12_500;
            const over =
                Math.max(0, a.income + countedAssets(a, 100_000) / 12 - limit) +
                (a.partner ? Math.max(0, a.partnerIncome - limit) : 0);
            if (!over) return ['yes', 'Your income is low enough for no reduction'];
            return over * 0.2 < 4000
                ? ['maybe', `Reduced by about ${kr(over * 0.2)} a month for your income`]
                : ['no', 'The income reduction is likely larger than the allowance'];
        }
    },
    {
        name: 'Bostadstillägg för pensionärer',
        english: 'Housing supplement for pensioners',
        group: 'Housing',
        amount: 'Up to 7 290 kr a month, tax-free',
        url: PENSION,
        qualify: true,
        check: a => {
            if (!retiredAge(a)) return ['no', 'From age 67'];
            const counted = countedAssets(a, a.partner ? 200_000 : 100_000);
            return [
                'maybe',
                counted
                    ? `Depends on pension and housing cost. ${kr(counted)} a year of your savings counts as income`
                    : 'Depends on pension, other income and housing cost. You have to apply'
            ];
        }
    },
    {
        name: 'Bostadstillägg vid sjuk- eller aktivitetsersättning',
        english: 'Housing supplement with sickness or activity compensation',
        group: 'Housing',
        amount: 'Part of the housing cost',
        url: `${FK}/vuxen-med-funktionsnedsattning/bostadstillagg-for-dig-med-aktivitetsersattning-eller-sjukersattning`,
        qualify: true,
        check: a =>
            a.illness && a.age >= 19 && a.age < 67
                ? ['maybe', 'Only if you are granted sickness or activity compensation']
                : ['no', 'Needs sickness or activity compensation']
    },
    {
        name: 'A-kassa',
        english: 'Unemployment insurance',
        group: 'Work and study',
        amount: '50 to 80 % of earlier income, at most about 27 200 kr a month',
        url: 'https://www.sverigesakassor.se',
        check: a => {
            if (a.work !== 'unemployed') return ['no', 'When unemployed and registered at Arbetsförmedlingen'];
            if (a.age >= 67) return ['no', 'Not after 66'];
            const days = akassaDays(a.workedMonths);
            if (!days) {
                return [
                    'no',
                    a.afterStudies
                        ? 'Studies give no right in themselves. Needs 4 months with 11 000 kr in the year before them'
                        : 'Needs at least 4 months with 11 000 kr or more in the last 12'
                ];
            }
            const share = a.akassaMonths >= 12 ? 80 : a.akassaMonths >= 6 ? 60 : 50;
            // The full rule also asks for 120 000 kr in total; four months in a row gives 66 days
            const rule = `${share} % at first, up to ${days} days, if you earned 120 000 kr over the year (else 66 days may apply)`;
            // Full-time studies can be skipped over, so that work from before them still counts
            return a.afterStudies
                ? ['maybe', `${rule}. Work before your studies counts if you finished them after 25, or had worked full time first`]
                : ['yes', rule];
        }
    },
    {
        name: 'Aktivitetsstöd, utvecklingsersättning, etableringsersättning',
        english: 'Pay while in an Employment Service programme',
        group: 'Work and study',
        amount: 'Depends on age and a-kassa',
        url: `${FK}/arbetssokande/aktivitetsstod-eller-utvecklingsersattning-nar-du-deltar-i-arbetsformedlingens-program`,
        check: a =>
            a.work === 'unemployed' && a.age < 67
                ? ['maybe', 'If Arbetsförmedlingen places you in a programme']
                : ['no', 'For job seekers in a programme']
    },
    {
        name: 'Studiemedel',
        english: 'Student grant and loan',
        group: 'Work and study',
        amount: 'About 13 600 kr per four weeks full time, of which about 4 100 kr is grant',
        url: CSN,
        check: a => {
            const left = Math.max(0, STUDY_WEEKS - a.studyWeeks);
            const weeks = `${left} of ${STUDY_WEEKS} weeks left above upper secondary level`;
            if (a.work === 'unemployed' && a.age <= 60) {
                return left ? ['maybe', `If you go back to studying: ${weeks}`] : ['no', `All ${STUDY_WEEKS} weeks are used`];
            }
            if (a.work !== 'student') return ['no', 'For students'];
            if (!left) return ['no', `All ${STUDY_WEEKS} weeks above upper secondary level are used`];
            if (a.age < 20) return ['maybe', 'Below 20 it is usually studiebidrag, except at university'];
            if (a.age > 60) return ['no', 'Not after 60'];
            // 114 676 kr per half year
            if (a.income > 19_100) return ['maybe', 'Your income may pass the free amount and lower it'];
            return ['yes', `${a.age > 50 ? 'The loan part shrinks with age' : 'For approved studies, at least half time'}. ${weeks}`];
        }
    },
    {
        name: 'Tilläggsbidrag',
        english: 'Extra grant for students with children',
        group: 'Work and study',
        amount: 'Grows with the number of children',
        url: CSN,
        check: a =>
            a.work === 'student' && supported(a)
                ? ['yes', 'Apply together with your studiemedel']
                : ['no', 'For students with children']
    },
    {
        name: 'Omställningsstudiestöd',
        english: 'Transition study support',
        group: 'Work and study',
        amount: 'Up to about 80 % of earlier pay',
        url: CSN,
        check: a =>
            a.age >= 27 && a.age <= 62 && a.work !== 'retired'
                ? ['maybe', 'Needs about 8 working years out of the last 14']
                : ['no', 'For ages 27–62 with long work experience']
    },
    {
        name: 'Sjukpenning',
        english: 'Sickness benefit',
        group: 'Sickness and disability',
        amount: 'Up to 1 259 kr a day',
        url: FK,
        check: a => {
            if (a.work === 'retired' && a.income === 0) return ['no', 'Needs income from work'];
            return a.work === 'sick' || a.illness
                ? ['maybe', 'When illness lowers your ability to work by at least a quarter']
                : ['maybe', 'If you fall ill and have an income or are registered as a job seeker'];
        }
    },
    {
        name: 'Aktivitetsersättning',
        english: 'Activity compensation',
        group: 'Sickness and disability',
        amount: 'Guarantee level about 12 200–13 500 kr a month, at most 23 939 kr',
        url: `${FK}/vuxen-med-funktionsnedsattning/aktivitetsersattning-for-unga-vuxna`,
        check: a =>
            a.illness && a.age >= 19 && a.age <= 29
                ? ['maybe', 'If you cannot work full time for at least a year']
                : ['no', 'Ages 19–29 with long-term illness or disability']
    },
    {
        name: 'Sjukersättning',
        english: 'Sickness compensation',
        group: 'Sickness and disability',
        amount: 'At most 23 939 kr a month',
        url: FK,
        check: a =>
            a.illness && a.age >= 30 && a.age < 67
                ? ['maybe', 'If your ability to work is permanently lowered']
                : ['no', 'Ages 30–66 with a permanent loss of work ability (from 19 in rare cases)']
    },
    {
        name: 'Omvårdnadsbidrag',
        english: 'Care allowance for a child with a disability',
        group: 'Sickness and disability',
        amount: '3 083 to 12 333 kr a month',
        url: FK,
        qualify: true,
        check: a =>
            a.childDisability && a.children.some(c => c <= 18)
                ? ['maybe', 'If the child needs much more care than others of the same age, for at least six months']
                : ['no', 'Needs a child with a disability']
    },
    {
        name: 'Merkostnadsersättning',
        english: 'Extra costs from a disability',
        group: 'Sickness and disability',
        amount: '1 480 to 3 453 kr a month',
        url: FK,
        qualify: true,
        check: a =>
            a.illness || a.childDisability
                ? ['maybe', 'If the disability costs you extra, at least about 15 000 kr a year']
                : ['no', 'Needs a disability']
    },
    {
        name: 'Assistansersättning och bilstöd',
        english: 'Personal assistance and car support',
        group: 'Sickness and disability',
        amount: 'Decided case by case',
        url: FK,
        check: a =>
            a.illness || a.childDisability
                ? ['maybe', 'For serious, lasting disability affecting daily life or travel']
                : ['no', 'Needs a serious disability']
    },
    {
        name: 'Närståendepenning',
        english: 'Care of a seriously ill relative',
        group: 'Sickness and disability',
        amount: 'Up to 100 days, about 80 % of pay',
        url: FK,
        check: a =>
            a.work === 'working' || a.work === 'unemployed'
                ? ['maybe', 'If someone close to you is gravely ill and you stay with them']
                : ['no', 'For those who give up work or job seeking to be there']
    },
    {
        name: 'Garantipension',
        english: 'Guarantee pension',
        group: 'Pension',
        amount: 'At most about 12 000 kr a month before tax',
        url: PENSION,
        check: a =>
            retiredAge(a)
                ? ['maybe', 'For a low earned pension, reduced for fewer than 40 years in Sweden']
                : ['no', 'From age 67']
    },
    {
        name: 'Äldreförsörjningsstöd',
        english: 'Maintenance support for the elderly',
        group: 'Pension',
        amount: 'Tops your money up to a set level',
        url: PENSION,
        qualify: true,
        check: a =>
            retiredAge(a)
                ? ['maybe', 'If pension and housing supplement are not enough to live on']
                : ['no', 'From age 67']
    },
    {
        name: 'Försörjningsstöd',
        english: 'Social assistance from your municipality',
        group: 'Last resort',
        amount: '5 170 kr a month for one adult (9 260 kr for two) plus children, rent and electricity (2027)',
        url: 'https://www.socialstyrelsen.se/kunskapsstod-och-regler/omraden/ekonomiskt-bistand/',
        check: a => {
            const norm = a.partner ? 9260 : 5170;
            // Children vary by age; 3 000 kr each and 25 % tax are rough stand-ins
            const need = norm + a.children.length * 3000 + a.housing;
            const money = (a.income + (a.partner ? a.partnerIncome : 0)) * 0.75;
            if (a.work === 'student') return ['no', 'Students are expected to live on studiemedel, with rare exceptions'];
            if (a.savings >= norm) return ['no', 'Savings have to be used first'];
            if (money >= need) return ['no', 'Your income looks enough for the national standard'];
            return ['maybe', 'After all other benefits, and you have to do what the municipality asks to support yourself'];
        }
    }
];

export const COUNTRIES = [{ id: 'se', name: 'Sweden', benefits: SWEDEN }] as const;

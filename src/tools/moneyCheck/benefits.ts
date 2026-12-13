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
    /** Expecting, with work that is physically heavy or risky. */
    heavyJob: boolean;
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
    /** Has worked at least 8 of the last 14 years. */
    longCareer: boolean;
    illness: boolean;
    /** Already granted sickness or activity compensation. */
    hasCompensation: boolean;
    childDisability: boolean;
    /** Someone close is life-threateningly ill. */
    relativeIll: boolean;
    /** Moved to Sweden in 2027 or later and not yet here five years. */
    newInSweden: boolean;
}

/** `yes`: these answers meet the main rules. `maybe`: the agency has to assess the case. */
export type Status = 'yes' | 'maybe' | 'no';
export type Verdict = [Status, string];

export interface Benefit {
    name: string;
    english: string;
    group: 'Children and family' | 'Housing' | 'Work and study' | 'Sickness and disability' | 'Pension' | 'Last resort';
    amount: string;
    url: string;
    /** How to get it, one step per line. */
    apply: string[];
    /** What has to be done to keep it. */
    duties: string[];
    /** How it goes with other support. */
    together: string;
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

/** Extra study grant per four weeks full time in 2027, by number of children under 18. */
const STUDY_SUPPLEMENT = [0, 784, 1284, 1544, 1804, 2064];

/** Days of unemployment insurance by months with enough income. */
const akassaDays = (months: number): number => (months >= 11 ? 300 : months >= 8 ? 200 : months >= 4 ? 100 : 0);

/** The most studiemedel above upper secondary level: about six years full time. */
const STUDY_WEEKS = 240;

/** Savings above this count in part as income when housing support is worked out. */
const countedAssets = (a: Answers, free: number): number => Math.max(0, a.savings - free) * 0.15;

const retiredAge = (a: Answers): boolean => a.age >= 67;

/** Disability benefits are always assessed one by one. */
const assessed = (a: Answers, reason: string): Verdict =>
    a.illness || a.childDisability ? ['maybe', reason] : ['no', 'Needs a serious, lasting disability'];

export const SWEDEN: readonly Benefit[] = [
    {
        name: 'Barnbidrag',
        english: 'Child allowance',
        group: 'Children and family',
        amount: '1 250 kr per child a month; 2 650 kr for two, 4 480 kr for three',
        url: `${FK}/familj-och-barn/barnbidrag-och-flerbarnstillagg`,
        duties: [
            'Nothing to do. Report if you or the child move abroad.',
        ],
        together: 'Can be had with everything else.',
        apply: [
            'No application: it is paid automatically once the child is registered in Sweden.',
            'Parents who share custody can change who gets it on Försäkringskassan’s Mina sidor.'
        ],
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
        url: `${CSN}/bidrag-och-lan/bidrag-for-gymnasiestudier-i-sverige.html`,
        duties: [
            'Attend: unexcused absence stops the payment.',
        ],
        together: 'Takes over from barnbidrag. Not at the same time as studiemedel.',
        apply: [
            'No application for upper secondary school: CSN pays it from the term after turning 16.',
            'Extra supplement (household income under 125 000 kr a school year) and lodging supplement are applied for at CSN.'
        ],
        check: a =>
            a.children.some(c => c >= 16 && c <= 20) || (a.work === 'student' && a.age >= 16 && a.age <= 20)
                ? ['yes', 'For full-time upper secondary studies, until the spring of the year turning 20']
                : ['no', 'For 16–20 year olds at upper secondary school']
    },
    {
        name: 'Föräldrapenning',
        english: 'Parental benefit',
        group: 'Children and family',
        amount: '480 days per child, 250–1 259 kr a day by your income',
        url: `${FK}/familj-och-barn/foraldrapenning`,
        duties: [
            'Stay home with the child for the days you claim.',
            'Claim within 90 days.',
        ],
        together: 'Not for the same time as sick pay, a-kassa or work.',
        apply: [
            'Before the birth you can get it from 60 days ahead: send a pregnancy certificate.',
            'Plan and apply on Mina sidor or in Försäkringskassan’s app.',
            'Apply at the latest 90 days after the first day at home.'
        ],
        qualify: true,
        check: a =>
            a.expecting || under(a, 4)
                ? ['yes', 'Your unused days are shown on Mina sidor']
                : under(a, 12)
                  ? ['yes', 'Only days you saved, and at most 96 can be kept after the child turns four']
                  : ['no', 'Needs a young child or one on the way']
    },
    {
        name: 'Tillfällig föräldrapenning (vab)',
        english: 'Care of a sick child',
        group: 'Children and family',
        amount: 'Just under 80 % of your pay, up to 7.5 price base amounts a year',
        url: `${FK}/familj-och-barn/vab-for-barn-under-12-ar`,
        duties: [
            'Claim only for time you really stayed home.',
            'Send a doctor’s certificate if asked, or after many days.',
        ],
        together: 'Not for the same hours as pay, sick pay or parental benefit.',
        apply: [
            'Tell your employer and stay home with the child.',
            'Apply afterwards in the app or on Mina sidor.',
            'If you are unemployed, always mark that on the application.'
        ],
        check: a =>
            under(a, 12) && a.work !== 'retired'
                ? ['yes', 'When you miss work or job seeking because a child is ill']
                : under(a, 16) && a.childDisability
                  ? ['maybe', 'For older children a doctor’s certificate has to show the extra need']
                  : ['no', 'Mainly for children under 12']
    },
    {
        name: 'Graviditetspenning',
        english: 'Pregnancy benefit',
        group: 'Children and family',
        amount: 'About 80 % of your pay, at most 944 kr a day',
        url: `${FK}/familj-och-barn/gravid-och-kan-inte-jobba-graviditetspenning`,
        duties: [
            'Report if you go back to work or your duties change.',
        ],
        together: 'Not for the same days as sick pay or parental benefit.',
        apply: [
            'Ask your employer whether the work can be changed or you can be moved.',
            'Get a certificate from the midwife or doctor, and apply on Mina sidor.',
            'A decision usually takes 30 days. Then confirm which days you did not work.'
        ],
        check: a => {
            if (!a.expecting) return ['no', 'Only during pregnancy'];
            return a.heavyJob
                ? ['yes', 'If your employer cannot adapt the work or move you']
                : ['no', 'Only for physically heavy or risky work'];
        }
    },
    {
        name: 'Underhållsstöd',
        english: 'Maintenance support',
        group: 'Children and family',
        amount: 'Per child a month: 1 673 kr under 7, 1 823 kr to 15, then 2 223 kr',
        url: `${FK}/familj-och-barn/foraldrar-som-inte-lever-ihop/om-den-som-ska-betala-underhall-inte-kan-eller-vill-betala`,
        duties: [
            'Report if you move in with the other parent or the child moves.',
            'The paying parent owes the money back to Försäkringskassan.',
        ],
        together: 'Lowers social assistance, as it counts as income.',
        apply: [
            'Try to agree on maintenance with the other parent first.',
            'Apply in Försäkringskassan’s e-service or with form 5012.',
            'Försäkringskassan writes to the other parent before deciding.'
        ],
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
        duties: [
            'Report changes in income, household or home at once, or you may have to pay back.',
            'Apply again after at most 12 months.',
        ],
        together: 'Not together with a housing supplement: that one replaces it.',
        apply: [
            'Have your lease or housing documents ready as files.',
            'Apply on Mina sidor; a partner logs in and signs the same application.',
            'Upload the documents at the latest 7 days after applying.'
        ],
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
        amount: 'Depends on children, housing cost and income',
        url: `${FK}/familj-och-barn/bostadsbidrag-for-barnfamiljer`,
        duties: [
            'Report changes in income, household or home at once, or you may have to pay back.',
            'Apply again after at most 12 months.',
        ],
        together: 'Counts as income for social assistance. Ask before combining it with a housing supplement.',
        apply: [
            'Have your housing documents and monthly incomes ready.',
            'Apply on Mina sidor; a partner signs the same application.',
            'From 2027 it is worked out from your income month by month.'
        ],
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
                ? ['yes', `Reduced by about ${kr(over * 0.2)} a month because of your income`]
                : ['no', 'The income reduction is likely larger than the allowance'];
        }
    },
    {
        name: 'Bostadstillägg för pensionärer',
        english: 'Housing supplement for pensioners',
        group: 'Housing',
        amount: 'Up to 7 290 kr a month, tax-free',
        url: `${PENSION}/bostadstillagg`,
        duties: [
            'Report changes in income, household or home at once, or you may have to pay back.',
        ],
        together: 'Replaces housing allowance. Goes with pension and elderly support.',
        apply: [
            'Take out your whole public pension first.',
            'Apply in Pensionsmyndigheten’s e-service or on paper, with housing cost, income and assets.',
            'It can be paid up to three months back, so do not wait.'
        ],
        qualify: true,
        check: a => {
            if (!retiredAge(a)) return ['no', 'From age 67'];
            if (!a.housing) return ['no', 'Needs a housing cost'];
            const counted = countedAssets(a, a.partner ? 200_000 : 100_000);
            return [
                'maybe',
                counted
                    ? `Depends on your pension. ${kr(counted)} a year of your savings counts as income`
                    : 'Depends on your pension and other income: apply to find out'
            ];
        }
    },
    {
        name: 'Bostadstillägg vid sjuk- eller aktivitetsersättning',
        english: 'Housing supplement with sickness or activity compensation',
        group: 'Housing',
        amount: 'Part of the housing cost',
        url: `${FK}/vuxen-med-funktionsnedsattning/bostadstillagg-for-dig-med-aktivitetsersattning-eller-sjukersattning`,
        duties: [
            'Report changes in income, household or home at once, or you may have to pay back.',
            'Apply again when asked.',
        ],
        together: 'Only with sickness or activity compensation. Replaces the youth housing allowance.',
        apply: [
            'Get sickness or activity compensation first.',
            'Have documents about your home ready.',
            'Apply in the e-service or with form 5199; couples who are not both able to sign use paper.'
        ],
        qualify: true,
        check: a =>
            a.hasCompensation && a.housing && a.age < 67
                ? ['yes', 'You have the compensation that it goes with']
                : ['no', 'Needs sickness or activity compensation and a housing cost']
    },
    {
        name: 'A-kassa',
        english: 'Unemployment insurance',
        group: 'Work and study',
        amount: '50 to 80 % of earlier income, at most about 27 200 kr a month before tax',
        url: 'https://www.sverigesakassor.se/sv/sok-ersattning/villkor-for-ersattning',
        duties: [
            'Stay registered at Arbetsförmedlingen and follow your action plan.',
            'Apply for suitable jobs: at least 6 a month unless your plan says another number.',
            'Send the activity report between the 1st and 14th, about the month before. Keep proof for three months.',
            'Accept suitable work. Missed reports, too few applications or a refused job can give a warning or lost days.',
            'File your a-kassa time report as often as your a-kassa asks.',
        ],
        together: 'Not for the same time as programme pay, sick pay, parental benefit or full-time studies.',
        apply: [
            'Register at Arbetsförmedlingen on your first day without work: earlier days are never paid.',
            'Apply to your a-kassa, or to Alfa-kassan if you are not a member of one.',
            'Ask your employers for an employer’s certificate.'
        ],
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
        amount: '365–1 236 kr a day; under 25 without a-kassa it can be 57 or 206 kr a day',
        url: `${FK}/arbetssokande/aktivitetsstod-eller-utvecklingsersattning-nar-du-deltar-i-arbetsformedlingens-program`,
        duties: [
            'Take part in the programme as planned and report sickness the same day.',
            'Send the monthly activity report to Arbetsförmedlingen, even if you need not apply for jobs.',
            'Apply to Försäkringskassan every month.',
        ],
        together: 'Replaces a-kassa while you are in the programme.',
        apply: [
            'Register at Arbetsförmedlingen and ask your handler which programme could fit: you cannot just sign up.',
            'A programme can be training, work experience, help to start a business, or a job guarantee after a long time without work.',
            'Apply to Försäkringskassan the month after, for the month you took part.',
            'Apply between the 1st and 7th to be paid the same month (e-service or form 7114).'
        ],
        check: a => {
            if (a.work !== 'unemployed' || a.age >= 67) return ['no', 'For job seekers in a programme'];
            let pay = 'the basic level, 365 kr a day before tax';
            if (akassaDays(a.workedMonths)) pay = 'by your earlier income, 365 to 1 236 kr a day';
            else if (a.age < 25) pay = 'utvecklingsersättning, 57 or 206 kr a day tax-free';
            return ['maybe', `If Arbetsförmedlingen places you in a programme, you would get ${pay}`];
        }
    },
    {
        name: 'Studiemedel',
        english: 'Student grant and loan',
        group: 'Work and study',
        amount: 'About 13 600 kr per four weeks full time, of which about 4 100 kr is grant',
        url: `${CSN}/bidrag-och-lan/studiemedel.html`,
        duties: [
            'Pass enough of your courses, or new payments stop.',
            'Report if you study less or quit.',
            'Stay under the free income amount.',
            'Pay back the loan part later.',
        ],
        together: 'Not with a-kassa. Not for the same time as sick pay from work.',
        apply: [
            'Get admitted to an approved school first.',
            'Apply on CSN’s Mina sidor; you choose grant only, or grant and loan.',
            'Apply early: the school reports that you study before the first payment.'
        ],
        check: a => {
            const left = Math.max(0, STUDY_WEEKS - a.studyWeeks);
            const weeks = `${left} of ${STUDY_WEEKS} weeks left above upper secondary level`;
            if (a.age > 60) return ['no', 'Not after 60'];
            if (a.work === 'unemployed') {
                return ['no', left ? `Only while studying. If you go back: ${weeks}` : `All ${STUDY_WEEKS} weeks are used`];
            }
            if (a.work !== 'student') return ['no', 'For students'];
            if (!left) return ['no', `All ${STUDY_WEEKS} weeks above upper secondary level are used`];
            // 114 676 kr per half year
            if (a.income > 19_100) return ['maybe', 'Your income may pass the free amount and lower it'];
            let note = a.age > 50 ? 'The loan part shrinks with age' : 'At least half time';
            if (a.age < 20) note = 'Below 20 only for university studies';
            return ['yes', `${note}. ${weeks}`];
        }
    },
    {
        name: 'Tilläggsbidrag',
        english: 'Extra grant for students with children',
        group: 'Work and study',
        amount: 'Per four weeks full time (2027): 784 kr for one child, 1 284 kr for two, 1 544 kr for three',
        url: `${CSN}/bidrag-och-lan/studiemedel/tillaggsbidrag.html`,
        duties: [
            'Report if the child no longer is in your custody.',
            'Same study results as for studiemedel.',
        ],
        together: 'Comes on top of studiemedel.',
        apply: [
            'Apply in the same studiemedel service on CSN’s Mina sidor.',
            'You must have custody of the child; only one guardian can get it.'
        ],
        check: a => {
            const count = under(a, 19);
            if (a.work !== 'student' || !count) return ['no', 'For students with children'];
            return ['yes', `${kr(STUDY_SUPPLEMENT[Math.min(count, 5)] ?? 0)} per four weeks full time`];
        }
    },
    {
        name: 'Omställningsstudiestöd',
        english: 'Transition study support',
        group: 'Work and study',
        amount: 'Up to about 80 % of earlier pay',
        url: `${CSN}/bidrag-och-lan/omstallningsstudiestod-for-dig-mitt-i-arbetslivet.html`,
        duties: [
            'Study as granted and pass your courses.',
            'Do not work more than you were granted leave for.',
        ],
        together: 'Not together with studiemedel for the same time.',
        apply: [
            'Choose a course that makes you stronger on the labour market.',
            'Apply at CSN on the set application dates: places are limited.',
            'A transition organisation may be asked to give a statement about the course.'
        ],
        check: a => {
            if (a.age < 27 || a.age > 62 || a.work === 'retired') return ['no', 'For ages 27–62'];
            return a.longCareer
                ? ['maybe', 'You meet the work rule; CSN picks among applicants']
                : ['no', 'Needs about 8 years of work in the last 14'];
        }
    },
    {
        name: 'Sjukpenning',
        english: 'Sickness benefit',
        group: 'Sickness and disability',
        amount: 'About 80 % of your pay, at most 1 259 kr a day',
        url: `${FK}/sjuk-eller-skadad/ersattning-nar-du-ar-sjuk-eller-skadad-sjukpenning`,
        duties: [
            'Send a doctor’s certificate and follow the rehabilitation plan.',
            'Report if you start working or travel abroad.',
        ],
        together: 'Not for the same time as a-kassa or parental benefit.',
        apply: [
            'Employed: report sick to your employer, who pays the first two weeks.',
            'Unemployed: report sick to Försäkringskassan from the first day.',
            'Get a doctor’s certificate from the eighth day, then apply on Mina sidor.'
        ],
        check: a =>
            a.work === 'sick'
                ? ['yes', 'While illness lowers your ability to work by at least a quarter']
                : ['no', 'Only while you are ill: choose “On long sick leave” if you are']
    },
    {
        name: 'Aktivitetsersättning',
        english: 'Activity compensation',
        group: 'Sickness and disability',
        amount: 'Guarantee level 12 235–13 468 kr a month by age, at most 23 939 kr',
        url: `${FK}/vuxen-med-funktionsnedsattning/aktivitetsersattning-for-unga-vuxna`,
        duties: [
            'Report if you start working or studying, or your health changes.',
            'It is time limited: apply again before it ends.',
        ],
        together: 'Goes with a housing supplement and merkostnadsersättning. Not with sjukersättning.',
        apply: [
            'Ask your doctor for a medical statement.',
            'Apply in the e-service or with form 5007.',
            'Försäkringskassan assesses whether your work ability is lowered for at least a year.'
        ],
        check: a =>
            a.illness && a.age >= 19 && a.age <= 29
                ? ['maybe', 'If a doctor expects you cannot work full time for at least a year']
                : ['no', 'Ages 19–29 with long-term illness or disability']
    },
    {
        name: 'Sjukersättning',
        english: 'Sickness compensation',
        group: 'Sickness and disability',
        amount: 'About 65 % of earlier average income, at most 23 939 kr a month',
        url: `${FK}/vuxen-med-funktionsnedsattning/sjukersattning-resten-av-arbetslivet-sjukpension`,
        duties: [
            'Report work, studies and other income.',
        ],
        together: 'Goes with a housing supplement. Ends when pension starts.',
        apply: [
            'Ask your doctor for a medical statement.',
            'Apply in the e-service or with form 3030.',
            'Försäkringskassan talks with you and assesses the lasting loss of work ability.'
        ],
        check: a =>
            a.illness && a.age >= 30 && a.age < 67
                ? ['maybe', 'Only if your ability to work is lowered for the foreseeable future']
                : ['no', 'Ages 30–66 with a permanent loss of work ability (from 19 in rare cases)']
    },
    {
        name: 'Omvårdnadsbidrag',
        english: 'Care allowance for a child with a disability',
        group: 'Sickness and disability',
        amount: '3 083, 6 167, 9 250 or 12 333 kr a month before tax',
        url: `${FK}/familj-och-barn/barn-med-funktionsnedsattning-eller-behov-av-extra-stod/omvardnadsbidrag`,
        duties: [
            'Report if the child’s needs change or the child stays elsewhere.',
        ],
        together: 'Can be had with merkostnadsersättning.',
        apply: [
            'Get a medical certificate about the child.',
            'Describe the child’s extra needs day by day in the e-service.',
            'Both parents can apply together.'
        ],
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
        amount: '1 480 to 3 453 kr a month, by the size of the costs',
        url: `${FK}/vuxen-med-funktionsnedsattning/sa-har-fungerar-merkostnadsersattning`,
        duties: [
            'Keep receipts and report if the costs change a lot.',
        ],
        together: 'Can be had with omvårdnadsbidrag or activity compensation.',
        apply: [
            'List the extra costs the disability causes over twelve months, with receipts.',
            'Get a medical certificate.',
            'Apply in the e-service.'
        ],
        qualify: true,
        check: a => assessed(a, 'If the disability costs you at least about 15 000 kr extra a year')
    },
    {
        name: 'Assistansersättning',
        english: 'Personal assistance',
        group: 'Sickness and disability',
        amount: 'About 348 kr per granted hour',
        url: `${FK}/vuxen-med-funktionsnedsattning/assistansersattning`,
        duties: [
            'Account for the hours used, and report hospital stays.',
        ],
        together: 'May lower omvårdnadsbidrag for the same needs.',
        apply: [
            'Under 20 hours a week of basic needs: apply to your municipality.',
            'More than that: apply to Försäkringskassan with a medical certificate.'
        ],
        check: a => assessed(a, 'For help with basic needs such as eating, dressing and hygiene')
    },
    {
        name: 'Bilstöd',
        english: 'Car support',
        group: 'Sickness and disability',
        amount: 'Grants to buy a car (partly by income) and to adapt it',
        url: `${FK}/vuxen-med-funktionsnedsattning/kopa-eller-anpassa-bil-for-vuxen`,
        duties: [
            'Own and use the car. It may have to be repaid if sold early.',
        ],
        together: 'A one-off grant beside monthly support.',
        apply: [
            'Apply to Försäkringskassan before you buy or adapt the car.',
            'Attach a medical certificate about your difficulty getting around.'
        ],
        check: a => assessed(a, 'If a lasting disability makes travel very hard')
    },
    {
        name: 'Närståendepenning',
        english: 'Care of a seriously ill relative',
        group: 'Sickness and disability',
        amount: 'Just under 80 % of pay, up to 100 days; job seekers at most 543 kr a day',
        url: `${FK}/sjuk-eller-skadad/stodja-en-svart-sjuk-narstaende`,
        duties: [
            'Claim only days you gave up work or job seeking.',
        ],
        together: 'Not for the same hours as sick pay or parental benefit.',
        apply: [
            'The ill person has to agree, and a doctor writes a certificate.',
            'Apply within 3 months of the first day, for days already passed.'
        ],
        check: a => {
            if (!a.relativeIll) return ['no', 'Needs someone close with a life-threatening illness'];
            return a.work === 'working' || a.work === 'unemployed'
                ? ['yes', 'For the days you give up work or job seeking to be there']
                : ['no', 'For those who give up work or job seeking to be there'];
        }
    },
    {
        name: 'Garantipension',
        english: 'Guarantee pension',
        group: 'Pension',
        amount: 'At most about 12 000 kr a month before tax',
        url: `${PENSION}/garantipension`,
        duties: [
            'Report if you move abroad or your civil status changes.',
        ],
        together: 'Goes with a housing supplement.',
        apply: [
            'No separate application: apply for your public pension.',
            'Pensionsmyndigheten works out the guarantee part automatically.'
        ],
        check: a =>
            retiredAge(a)
                ? ['maybe', 'Worked out from your earned pension and your years in Sweden']
                : ['no', 'From age 67']
    },
    {
        name: 'Äldreförsörjningsstöd',
        english: 'Maintenance support for the elderly',
        group: 'Pension',
        amount: 'Tops you up to 7 576 kr a month alone (6 094 kr each as a couple) after housing',
        url: `${PENSION}/for-pensionarer/ekonomiskt-stod/ansok-om-aldreforsorjningsstod`,
        duties: [
            'Report changes in income, household or home at once, or you may have to pay back.',
            'Claim all pensions you can first.',
            'Report stays abroad.',
        ],
        together: 'Comes on top of pension and housing supplement.',
        apply: [
            'Apply for your public pension and any other pension first.',
            'Send the form online or on paper, with income and housing cost.',
            'It is paid from the month the application arrives.'
        ],
        qualify: true,
        check: a => {
            if (!retiredAge(a)) return ['no', 'From age 67'];
            // Couples are counted as half each; 25 % tax is a rough stand-in
            const money = (a.partner ? (a.income + a.partnerIncome) / 2 : a.income) * 0.75;
            const home = a.partner ? Math.min(a.housing / 2, 3750) : Math.min(a.housing, 7500);
            const need = (a.partner ? 6094 : 7576) + home;
            return money < need
                ? ['yes', `Your money looks about ${kr(need - money)} a month short of the level`]
                : ['no', 'Your income looks above the level'];
        }
    },
    {
        name: 'Försörjningsstöd',
        english: 'Social assistance from your municipality',
        group: 'Last resort',
        amount: '5 170 kr a month for one adult (9 260 kr for two) plus children, rent and electricity (2027)',
        url: 'https://www.socialstyrelsen.se/kunskapsstod-och-regler/omraden/ekonomiskt-bistand/',
        duties: [
            'Apply again every month with statements and receipts.',
            'Do what socialtjänsten plans with you. After three months, activities are normally full time.',
            'Stay registered at Arbetsförmedlingen and follow your action plan.',
            'Look for work as agreed, and use your savings and all other support first.',
        ],
        together: 'The last resort: nearly all other money counts against it.',
        apply: [
            'Contact socialtjänsten in your municipality and ask for ekonomiskt bistånd.',
            'Bring bank statements, proof of income, your lease and bills.',
            'Apply for every other benefit first, and join the activities they ask for.'
        ],
        check: a => {
            const norm = a.partner ? 9260 : 5170;
            // Children vary by age; 3 000 kr each and 25 % tax are rough stand-ins
            const need = norm + a.children.length * 3000 + a.housing;
            const money = (a.income + (a.partner ? a.partnerIncome : 0)) * 0.75;
            if (a.work === 'student') return ['no', 'Students are expected to live on studiemedel, with rare exceptions'];
            if (a.savings >= norm) return ['no', 'Savings have to be used first'];
            if (money >= need) return ['no', 'Your income looks enough for the national standard'];
            return ['maybe', `You look about ${kr(need - money)} a month short; other benefits are counted first`];
        }
    }
];

/** Support that affects other support, when two or more of the names are in the results. */
const SWEDEN_CLASHES: ReadonlyArray<{ of: readonly string[]; note: string; pickOne?: boolean }> = [
    {
        of: [
            'A-kassa',
            'Aktivitetsstöd, utvecklingsersättning, etableringsersättning',
            'Sjukpenning',
            'Föräldrapenning',
            'Tillfällig föräldrapenning (vab)',
            'Graviditetspenning',
            'Närståendepenning'
        ],
        note: 'only one of them is paid for any given day.',
        pickOne: true
    },
    { of: ['Studiemedel', 'Studiebidrag'], note: 'one or the other for the same studies.', pickOne: true },
    { of: ['Studiemedel', 'Omställningsstudiestöd'], note: 'only one for the same time.', pickOne: true },
    { of: ['A-kassa', 'Studiemedel'], note: 'a-kassa is not paid while you study full time.', pickOne: true },
    {
        of: ['Bostadsbidrag för unga', 'Bostadstillägg vid sjuk- eller aktivitetsersättning'],
        note: 'you keep only the housing supplement.',
        pickOne: true
    },
    {
        of: ['Bostadsbidrag för barnfamiljer', 'Bostadstillägg för pensionärer'],
        note: 'ask before counting on both, the supplement usually replaces the allowance.'
    },
    { of: ['Omvårdnadsbidrag', 'Assistansersättning'], note: 'you can have both, but one can lower the other.' }
];

export const COUNTRIES = [{ id: 'se', name: 'Sweden', benefits: SWEDEN, clashes: SWEDEN_CLASHES }] as const;

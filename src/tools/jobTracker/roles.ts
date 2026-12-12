// Job titles grouped by what sits next to what, so picking one suggests its neighbours.

/** Titles that are close to each other; a title can sit in several groups. */
const CLUSTERS: string[][] = [
    [
        'IT security specialist',
        'Security engineer',
        'Penetration tester',
        'Security analyst',
        'SOC analyst',
        'Application security engineer',
        'Cybersecurity consultant',
        'Network engineer',
        'Cloud engineer'
    ],
    [
        'Security engineer',
        'DevOps engineer',
        'Platform engineer',
        'Site reliability engineer',
        'Software developer',
        'Backend developer',
        'Application security engineer'
    ],
    [
        'Network engineer',
        'Network technician',
        'Systems administrator',
        'IT security specialist',
        'Cloud engineer',
        'Site reliability engineer'
    ],
    [
        'Software developer',
        'Backend developer',
        'Frontend developer',
        'Full stack developer',
        'Mobile developer',
        'Embedded developer',
        'Web developer',
        'Cloud engineer',
        'DevOps engineer',
        'Data engineer'
    ],
    [
        'Cloud engineer',
        'DevOps engineer',
        'Platform engineer',
        'Site reliability engineer',
        'Systems administrator',
        'Network engineer',
        'IT security specialist',
        'Software developer'
    ],
    [
        'Data engineer',
        'Data analyst',
        'Data scientist',
        'BI developer',
        'Machine learning engineer',
        'Database administrator',
        'Backend developer'
    ],
    [
        'Software tester',
        'Test automation engineer',
        'Software architect',
        'Tech lead',
        'Scrum master',
        'Product owner',
        'IT project manager',
        'Software developer'
    ],
    ['IT support', 'Service desk', 'IT technician', 'Systems administrator', 'Network technician', 'IT consultant'],
    ['Project manager', 'IT project manager', 'Product owner', 'Business analyst', 'Scrum master', 'Administrator'],
    ['Nurse', 'Assistant nurse', 'Care assistant', 'Doctor', 'Physiotherapist', 'Occupational therapist'],
    ['Teacher', 'Preschool teacher', 'Teaching assistant', 'Special educator', 'School counsellor'],
    ['Electrician', 'Plumber', 'Carpenter', 'Mechanic', 'Welder', 'Painter', 'Service technician'],
    ['Warehouse worker', 'Forklift driver', 'Truck driver', 'Delivery driver', 'Logistics coordinator'],
    ['Accountant', 'Economist', 'Payroll specialist', 'Administrator', 'HR specialist', 'Receptionist'],
    ['Sales', 'Account manager', 'Customer service', 'Receptionist', 'Marketing specialist'],
    ['Cook', 'Chef', 'Waiter', 'Barista', 'Kitchen assistant']
];

/** Platsbanken is mostly Swedish, so titles without an English use get their Swedish word searched. */
const SWEDISH: Record<string, string> = {
    Nurse: 'sjuksköterska',
    'Assistant nurse': 'undersköterska',
    'Care assistant': 'vårdbiträde',
    Doctor: 'läkare',
    Physiotherapist: 'fysioterapeut',
    'Occupational therapist': 'arbetsterapeut',
    Teacher: 'lärare',
    'Preschool teacher': 'förskollärare',
    'Teaching assistant': 'elevassistent',
    'Special educator': 'specialpedagog',
    'School counsellor': 'skolkurator',
    Electrician: 'elektriker',
    Plumber: 'rörmokare',
    Carpenter: 'snickare',
    Mechanic: 'mekaniker',
    Welder: 'svetsare',
    Painter: 'målare',
    'Service technician': 'servicetekniker',
    'Warehouse worker': 'lagerarbetare',
    'Forklift driver': 'truckförare',
    'Truck driver': 'lastbilschaufför',
    'Delivery driver': 'distributionschaufför',
    'Logistics coordinator': 'logistiker',
    Accountant: 'redovisningsekonom',
    Economist: 'ekonom',
    'Payroll specialist': 'lönespecialist',
    Administrator: 'administratör',
    'HR specialist': 'HR-specialist',
    Receptionist: 'receptionist',
    Sales: 'säljare',
    'Account manager': 'account manager',
    'Customer service': 'kundtjänst',
    'Marketing specialist': 'marknadsförare',
    Cook: 'kock',
    Chef: 'kökschef',
    Waiter: 'servitör',
    Barista: 'barista',
    'Kitchen assistant': 'köksbiträde',
    'Project manager': 'projektledare',
    'Business analyst': 'verksamhetsutvecklare'
};

/** Where to begin when nothing is picked, and what a first visit searches: software and security, the owner's field. */
export const START: string[] = [
    'Software developer',
    'Backend developer',
    'Security engineer',
    'Cloud engineer',
    'DevOps engineer',
    'IT security specialist',
    'Penetration tester',
    'Network engineer',
    'Security analyst',
    'Site reliability engineer',
    'Software architect',
    'Data engineer'
];
export const DEFAULT_ROLES: string[] = ['Software developer', 'Security engineer'];

/** Swedish names the search does not treat as the same title, so they are searched as well. */
const ALSO: Record<string, string[]> = {
    'Software developer': ['mjukvaruutvecklare', 'mjukvaruingenjör'],
    'Backend developer': ['backendutvecklare'],
    'Frontend developer': ['frontendutvecklare'],
    'Full stack developer': ['fullstackutvecklare'],
    'Mobile developer': ['apputvecklare'],
    'Cloud engineer': ['molnutvecklare', 'molntekniker'],
    'DevOps engineer': ['devopsingenjör'],
    'Security engineer': ['säkerhetsingenjör', 'IT-säkerhet'],
    'IT security specialist': ['IT-säkerhet', 'informationssäkerhet'],
    'Penetration tester': ['penetrationstestare', 'säkerhetstestare'],
    'Security analyst': ['säkerhetsanalytiker', 'informationssäkerhetsanalytiker'],
    'SOC analyst': ['säkerhetsanalytiker'],
    'Network engineer': ['nätverkstekniker', 'nätverksingenjör'],
    'Systems administrator': ['systemadministratör', 'systemtekniker'],
    'Software tester': ['testare', 'testingenjör'],
    'Software architect': ['mjukvaruarkitekt', 'systemarkitekt'],
    'Data engineer': ['dataingenjör'],
    'IT consultant': ['IT-konsult'],
    'Tech lead': ['teknisk ledare']
};

/** Whole Platsbanken categories, for looking without choosing a title. '#' marks a filter rather than words. */
export const BROAD: Record<string, string> = {
    'All IT jobs': '#occupation-field=apaJ_2ja_LuF',
    'All software jobs': '#occupation-group=DJh5_yyF_hEM'
};

/** Places around the default one; anything else can be typed in. */
export const CITIES: string[] = ['Växjö', 'Ljungby', 'Alvesta', 'Älmhult', 'Kalmar', 'Jönköping', 'Malmö'];
export const DEFAULT_CITY = 'Växjö';

const GENERIC = new Set([
    'engineer',
    'developer',
    'specialist',
    'manager',
    'technician',
    'assistant',
    'worker',
    'driver',
    'coordinator',
    'administrator',
    'analyst',
    'consultant',
    'architect',
    'lead',
    'owner'
]);

/**
 * The searches for a title, each a list of wordings with the most exact first. The search wants every word in one ad,
 * so "Cloud engineer" can find nothing where "cloud" alone finds Cloud Developer: the distinctive words are the fallback.
 * Swedish names that are not synonyms of the title are searches of their own.
 */
export function searchTerms(role: string): string[][] {
    const broad = BROAD[role];
    if (broad) return [[broad]];
    const base = SWEDISH[role] ?? role;
    const words = base.split(/\s+/).filter(w => w.length > 2 && !GENERIC.has(w.toLowerCase()));
    return [[...new Set([base, ...(base.includes(' ') ? words : [])])], ...(ALSO[role] ?? []).map(t => [t])];
}

/** Titles worth trying next: those that share a group with what is picked, the most shared first. */
export function suggest(picked: string[]): string[] {
    const have = new Set(picked.map(p => p.toLowerCase()));
    const score = new Map<string, number>();
    for (const group of CLUSTERS) {
        if (!group.some(t => have.has(t.toLowerCase()))) continue;
        for (const title of group) if (!have.has(title.toLowerCase())) score.set(title, (score.get(title) ?? 0) + 1);
    }
    if (!score.size) return START.filter(t => !have.has(t.toLowerCase()));
    return [...score.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([title]) => title)
        .slice(0, 12);
}

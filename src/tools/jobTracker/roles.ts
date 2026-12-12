// Job titles grouped by what sits next to what, so picking one suggests its neighbours.

/** Titles that are close to each other; a title can sit in several groups. */
const CLUSTERS: string[][] = [
    ['Software developer', 'Backend developer', 'Frontend developer', 'Full stack developer', 'Mobile developer', 'Embedded developer', 'Web developer', 'Cloud engineer', 'DevOps engineer', 'Data engineer'],
    ['Cloud engineer', 'DevOps engineer', 'Platform engineer', 'Site reliability engineer', 'Systems administrator', 'Network engineer', 'IT security specialist', 'Software developer'],
    ['Data engineer', 'Data analyst', 'Data scientist', 'BI developer', 'Machine learning engineer', 'Database administrator', 'Backend developer'],
    ['Software tester', 'Test automation engineer', 'Software architect', 'Tech lead', 'Scrum master', 'Product owner', 'IT project manager', 'Software developer'],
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

/** Where to begin when nothing is picked: one door into each field. */
export const START: string[] = [
    'Software developer',
    'Data analyst',
    'IT support',
    'Project manager',
    'Sales',
    'Customer service',
    'Accountant',
    'Nurse',
    'Teacher',
    'Electrician',
    'Warehouse worker',
    'Cook'
];

/** Places around the default one; anything else can be typed in. */
export const CITIES: string[] = ['Växjö', 'Ljungby', 'Alvesta', 'Älmhult', 'Kalmar', 'Jönköping', 'Malmö'];
export const DEFAULT_CITY = 'Växjö';

const GENERIC = new Set(['engineer', 'developer', 'specialist', 'manager', 'technician', 'assistant', 'worker', 'driver', 'coordinator', 'administrator', 'analyst', 'consultant', 'architect', 'lead', 'owner']);

/**
 * What to search for a title, most exact first. The search wants every word in one ad, so "Cloud engineer" can find
 * nothing where "cloud" alone finds Cloud Developer: the distinctive words are the fallback.
 */
export function searchTerms(role: string): string[] {
    const base = SWEDISH[role] ?? role;
    const words = base.split(/\s+/).filter(w => w.length > 2 && !GENERIC.has(w.toLowerCase()));
    return [...new Set([base, ...(base.includes(' ') ? words : [])])];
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
    return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([title]) => title).slice(0, 12);
}

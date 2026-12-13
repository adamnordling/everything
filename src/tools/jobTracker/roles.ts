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
    ['Cook', 'Chef', 'Waiter', 'Barista', 'Kitchen assistant', 'Bartender', 'Baker', 'Butcher'],
    [
        'Java developer',
        'Python developer',
        '.NET developer',
        'C# developer',
        'C++ developer',
        'Backend developer',
        'System developer',
        'Integration developer',
        'Software engineer'
    ],
    [
        'JavaScript developer',
        'TypeScript developer',
        'React developer',
        'Frontend developer',
        'Web developer',
        'Full stack developer',
        'UX designer',
        'UI designer'
    ],
    [
        'iOS developer',
        'Android developer',
        'Mobile developer',
        'Game developer',
        'Software developer',
        'Software engineer'
    ],
    [
        'Cloud developer',
        'Cloud architect',
        'Cloud engineer',
        'Solution architect',
        'Enterprise architect',
        'Software architect',
        'DevOps engineer'
    ],
    ['AI engineer', 'Machine learning engineer', 'Data scientist', 'Data analyst', 'Data engineer', 'Python developer'],
    [
        'UX designer',
        'UI designer',
        'Product designer',
        'Graphic designer',
        'Art director',
        'Photographer',
        'Product manager'
    ],
    [
        'Product manager',
        'Product owner',
        'Project manager',
        'Agile coach',
        'Scrum master',
        'Business analyst',
        'Management consultant'
    ],
    ['Nurse', 'Midwife', 'Paramedic', 'Dentist', 'Dental nurse', 'Dental hygienist', 'Pharmacist', 'Veterinarian'],
    ['Psychologist', 'Social worker', 'Personal assistant', 'Care assistant', 'School counsellor', 'Youth leader'],
    ['Lecturer', 'Researcher', 'PhD student', 'Librarian', 'Teacher', 'Translator'],
    [
        'Carpenter',
        'Bricklayer',
        'Roofer',
        'Construction worker',
        'Site manager',
        'Painter',
        'Civil engineer',
        'Architect'
    ],
    ['Machine operator', 'CNC operator', 'Industrial worker', 'Assembler', 'Welder', 'Car mechanic', 'Mechanic'],
    [
        'Mechanical engineer',
        'Electrical engineer',
        'Civil engineer',
        'Chemical engineer',
        'Production engineer',
        'Automation engineer',
        'Quality engineer',
        'Process engineer'
    ],
    ['Truck driver', 'Bus driver', 'Taxi driver', 'Train driver', 'Pilot', 'Delivery driver', 'Purchaser'],
    [
        'Accountant',
        'Accounting assistant',
        'Auditor',
        'Financial controller',
        'Financial analyst',
        'Bank advisor',
        'Economist',
        'Lawyer',
        'Recruiter'
    ],
    [
        'Sales',
        'Sales assistant',
        'Store manager',
        'Telemarketer',
        'Key account manager',
        'Real estate agent',
        'Marketing coordinator',
        'Communications officer',
        'Journalist'
    ],
    ['Cleaner', 'Janitor', 'Security guard', 'Police officer', 'Firefighter', 'Hairdresser', 'Gardener', 'Farm worker']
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
    'Business analyst': 'verksamhetsutvecklare',
    'Software engineer': 'mjukvaruingenjör',
    'Web developer': 'webbutvecklare',
    'iOS developer': 'iOS-utvecklare',
    'Android developer': 'Android-utvecklare',
    'Java developer': 'Javautvecklare',
    'Python developer': 'Pythonutvecklare',
    '.NET developer': '.NET-utvecklare',
    'C# developer': 'C#-utvecklare',
    'C++ developer': 'C++-utvecklare',
    'JavaScript developer': 'JavaScript-utvecklare',
    'TypeScript developer': 'TypeScript-utvecklare',
    'React developer': 'Reactutvecklare',
    'Game developer': 'spelutvecklare',
    'Embedded developer': 'utvecklare inbyggda system',
    'Database developer': 'databasutvecklare',
    'System developer': 'systemutvecklare',
    'Integration developer': 'integrationsutvecklare',
    'Cloud developer': 'molnutvecklare',
    'Cloud architect': 'molnarkitekt',
    'Solution architect': 'lösningsarkitekt',
    'Enterprise architect': 'verksamhetsarkitekt',
    'Data analyst': 'dataanalytiker',
    'BI developer': 'BI-utvecklare',
    'AI engineer': 'AI-utvecklare',
    'Database administrator': 'databasadministratör',
    'Cybersecurity consultant': 'cybersäkerhetskonsult',
    'Network technician': 'nätverkstekniker',
    'IT technician': 'IT-tekniker',
    'IT support': 'IT-support',
    'Service desk': 'servicedesk',
    'IT project manager': 'IT-projektledare',
    'Test automation engineer': 'testautomatiserare',
    'UX designer': 'UX-designer',
    'UI designer': 'UI-designer',
    'Product designer': 'produktdesigner',
    'Graphic designer': 'grafisk formgivare',
    'Art director': 'art director',
    'Product manager': 'produktchef',
    'Product owner': 'produktägare',
    'Agile coach': 'agil coach',
    'Management consultant': 'managementkonsult',
    Dentist: 'tandläkare',
    'Dental nurse': 'tandsköterska',
    'Dental hygienist': 'tandhygienist',
    Midwife: 'barnmorska',
    Psychologist: 'psykolog',
    'Social worker': 'socialsekreterare',
    'Personal assistant': 'personlig assistent',
    Pharmacist: 'apotekare',
    Veterinarian: 'veterinär',
    Paramedic: 'ambulanssjuksköterska',
    Lecturer: 'adjunkt',
    Researcher: 'forskare',
    'PhD student': 'doktorand',
    Librarian: 'bibliotekarie',
    'Youth leader': 'fritidsledare',
    'Car mechanic': 'fordonsmekaniker',
    Bricklayer: 'murare',
    Roofer: 'takläggare',
    'Construction worker': 'byggnadsarbetare',
    'Site manager': 'platschef',
    'Machine operator': 'maskinoperatör',
    'CNC operator': 'CNC-operatör',
    'Industrial worker': 'industriarbetare',
    Assembler: 'montör',
    'Mechanical engineer': 'maskiningenjör',
    'Electrical engineer': 'elingenjör',
    'Civil engineer': 'byggingenjör',
    'Chemical engineer': 'kemiingenjör',
    'Production engineer': 'produktionstekniker',
    'Automation engineer': 'automationsingenjör',
    'Quality engineer': 'kvalitetsingenjör',
    'Process engineer': 'processingenjör',
    Architect: 'arkitekt',
    'Bus driver': 'bussförare',
    'Taxi driver': 'taxiförare',
    'Train driver': 'lokförare',
    Pilot: 'pilot',
    Purchaser: 'inköpare',
    'Accounting assistant': 'ekonomiassistent',
    Auditor: 'revisor',
    'Financial controller': 'controller',
    'Financial analyst': 'finansanalytiker',
    'Bank advisor': 'bankrådgivare',
    Recruiter: 'rekryterare',
    Lawyer: 'jurist',
    'Sales assistant': 'butikssäljare',
    'Store manager': 'butikschef',
    Telemarketer: 'telefonförsäljare',
    'Key account manager': 'key account manager',
    'Real estate agent': 'fastighetsmäklare',
    'Marketing coordinator': 'marknadskoordinator',
    'Communications officer': 'kommunikatör',
    Journalist: 'journalist',
    Translator: 'översättare',
    Photographer: 'fotograf',
    Bartender: 'bartender',
    Baker: 'bagare',
    Butcher: 'styckare',
    Cleaner: 'lokalvårdare',
    Janitor: 'vaktmästare',
    'Security guard': 'väktare',
    'Police officer': 'polis',
    Firefighter: 'brandman',
    Hairdresser: 'frisör',
    Gardener: 'trädgårdsarbetare',
    'Farm worker': 'lantarbetare'
};

/** English titles offered while typing, the most sought first within each field. */
export const TITLES: string[] = [
    'Software developer',
    'Software engineer',
    'Backend developer',
    'Frontend developer',
    'Full stack developer',
    'Web developer',
    'Mobile developer',
    'iOS developer',
    'Android developer',
    'Java developer',
    'Python developer',
    '.NET developer',
    'C# developer',
    'C++ developer',
    'JavaScript developer',
    'TypeScript developer',
    'React developer',
    'Game developer',
    'Embedded developer',
    'Database developer',
    'System developer',
    'Integration developer',
    'Cloud developer',
    'Cloud engineer',
    'Cloud architect',
    'DevOps engineer',
    'Platform engineer',
    'Site reliability engineer',
    'Software architect',
    'Solution architect',
    'Enterprise architect',
    'Tech lead',
    'Data engineer',
    'Data analyst',
    'Data scientist',
    'BI developer',
    'Machine learning engineer',
    'AI engineer',
    'Database administrator',
    'Security engineer',
    'Security analyst',
    'SOC analyst',
    'Penetration tester',
    'Application security engineer',
    'Cybersecurity consultant',
    'IT security specialist',
    'Network engineer',
    'Network technician',
    'Systems administrator',
    'IT technician',
    'IT support',
    'Service desk',
    'IT consultant',
    'IT project manager',
    'Software tester',
    'Test automation engineer',
    'UX designer',
    'UI designer',
    'Product designer',
    'Graphic designer',
    'Art director',
    'Product manager',
    'Product owner',
    'Project manager',
    'Scrum master',
    'Agile coach',
    'Business analyst',
    'Management consultant',
    'Nurse',
    'Assistant nurse',
    'Care assistant',
    'Doctor',
    'Dentist',
    'Dental nurse',
    'Dental hygienist',
    'Midwife',
    'Psychologist',
    'Social worker',
    'Personal assistant',
    'Physiotherapist',
    'Occupational therapist',
    'Pharmacist',
    'Veterinarian',
    'Paramedic',
    'Teacher',
    'Preschool teacher',
    'Teaching assistant',
    'Special educator',
    'School counsellor',
    'Lecturer',
    'Researcher',
    'PhD student',
    'Librarian',
    'Youth leader',
    'Electrician',
    'Plumber',
    'Carpenter',
    'Mechanic',
    'Car mechanic',
    'Welder',
    'Painter',
    'Bricklayer',
    'Roofer',
    'Construction worker',
    'Site manager',
    'Machine operator',
    'CNC operator',
    'Industrial worker',
    'Assembler',
    'Service technician',
    'Mechanical engineer',
    'Electrical engineer',
    'Civil engineer',
    'Chemical engineer',
    'Production engineer',
    'Automation engineer',
    'Quality engineer',
    'Process engineer',
    'Architect',
    'Warehouse worker',
    'Forklift driver',
    'Truck driver',
    'Delivery driver',
    'Bus driver',
    'Taxi driver',
    'Train driver',
    'Pilot',
    'Logistics coordinator',
    'Purchaser',
    'Accountant',
    'Accounting assistant',
    'Auditor',
    'Financial controller',
    'Economist',
    'Financial analyst',
    'Bank advisor',
    'Payroll specialist',
    'Administrator',
    'HR specialist',
    'Recruiter',
    'Lawyer',
    'Receptionist',
    'Sales',
    'Sales assistant',
    'Store manager',
    'Telemarketer',
    'Account manager',
    'Key account manager',
    'Real estate agent',
    'Customer service',
    'Marketing specialist',
    'Marketing coordinator',
    'Communications officer',
    'Journalist',
    'Translator',
    'Photographer',
    'Cook',
    'Chef',
    'Waiter',
    'Barista',
    'Bartender',
    'Kitchen assistant',
    'Baker',
    'Butcher',
    'Cleaner',
    'Janitor',
    'Security guard',
    'Police officer',
    'Firefighter',
    'Hairdresser',
    'Gardener',
    'Farm worker'
];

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
    'All healthcare jobs': '#occupation-field=NYW6_mP6_vwf',
    'All education jobs': '#occupation-field=MVqp_eS8_kDZ',
    'All construction jobs': '#occupation-field=j7Cq_ZJe_GkT',
    'All sales jobs': '#occupation-field=RPTn_bxG_ExZ',
    'All software jobs': '#occupation-group=DJh5_yyF_hEM'
};

/** The whole fields offered before anything is picked. */
const FIELDS = ['All IT jobs', 'All healthcare jobs', 'All education jobs', 'All construction jobs', 'All sales jobs'];

/** A title to find neighbours for when a whole field is what is picked. */
const FIELD_TITLE: Record<string, string> = {
    'All IT jobs': 'Software developer',
    'All healthcare jobs': 'Nurse',
    'All education jobs': 'Teacher',
    'All construction jobs': 'Carpenter',
    'All sales jobs': 'Sales',
    'All software jobs': 'Software developer'
};

const ENGLISH_ADS = /developer|engineer|architect|designer/i;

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
    // The taxonomy writes two names for one job as "A/B", and the search rejects the slash
    const [base = role, ...other] = (SWEDISH[role] ?? role).replaceAll(',', '').split('/');
    const words = base.split(/\s+/).filter(w => w.length > 2 && !GENERIC.has(w.toLowerCase()));
    return [
        [...new Set([base, ...other, ...(base.includes(' ') ? words : [])])],
        // Ads for these are often written in English, so the English title is searched too
        ...(ALSO[role] ?? (SWEDISH[role] && ENGLISH_ADS.test(role) ? [role] : [])).map(t => [t])
    ];
}

/**
 * Up to eight titles like the picked ones, or whole fields when nothing is picked. `groups` are the taxonomy's
 * occupation groups, which cover the Swedish titles.
 */
export function suggest(picked: string[], groups: string[][]): string[] {
    if (!picked.length) return FIELDS;
    const roles = picked.map(p => FIELD_TITLE[p] ?? p);
    const have = new Set([...picked, ...roles].map(p => p.toLowerCase()));
    const wanted = new Set(roles.flatMap(r => [r, SWEDISH[r] ?? r]).map(r => r.toLowerCase()));
    const score = new Map<string, number>();
    const add = (title: string, points: number): void => {
        if (!have.has(title.toLowerCase())) score.set(title, (score.get(title) ?? 0) + points);
    };
    // The hand-picked groups weigh more than the taxonomy's, which list their titles in no useful order
    for (const [list, points] of [
        [CLUSTERS, 2],
        [groups, 1]
    ] as const) {
        for (const group of list) {
            if (group.some(t => wanted.has(t.toLowerCase())))
                group.forEach(t => {
                    add(t, points);
                });
        }
    }
    // Words of your own are in no group, so titles that share one stand in
    if (score.size < 5) {
        const words = [...wanted].flatMap(r => r.split(/\s+/)).filter(w => w.length > 2);
        for (const title of [...TITLES, ...groups.flat()]) {
            if (words.some(w => title.toLowerCase().includes(w))) add(title, 0);
        }
    }
    return [...score.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([title]) => title)
        .slice(0, 8);
}

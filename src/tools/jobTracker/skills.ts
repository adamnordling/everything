// What the reader can recognise in an ad. A leading "=" makes an alias case-sensitive, for words that are
// also ordinary English or Swedish ("REST", "Spring", "Rust").

export type Group =
    | 'Languages'
    | 'Frontend'
    | 'Backend'
    | 'Data & AI'
    | 'Cloud & DevOps'
    | 'Tools'
    | 'Testing'
    | 'Practices'
    | 'Soft skills';

type Entry = string | [name: string, ...aliases: string[]];

interface Skill {
    name: string;
    group: Group;
    ci: RegExp | null;
    cs: RegExp | null;
}

const RAW: Array<[Group, Entry[]]> = [
    [
        'Languages',
        [
            ['JavaScript', 'JavaScript', '=JS'],
            'TypeScript',
            'Python',
            ['Java', 'Java'],
            'C#',
            'C++',
            'PHP',
            ['Ruby', '=Ruby'],
            'Kotlin',
            ['Swift', '=Swift'],
            ['Rust', '=Rust'],
            'Scala',
            'SQL',
            ['Bash', 'Bash', 'Shell scripting', 'Shell-script'],
            'PowerShell',
            ['Dart', '=Dart'],
            ['Go', 'Golang'],
            'Objective-C',
            'Perl',
            'Haskell',
            'Elixir',
            'COBOL',
            ['VB.NET', 'VB.NET', 'Visual Basic']
        ]
    ],
    [
        'Frontend',
        [
            'React',
            'React Native',
            'Angular',
            ['Vue', 'Vue', 'Vue.js', 'Vuejs'],
            'Svelte',
            ['Next.js', 'Next.js', 'NextJS'],
            'Nuxt',
            ['HTML', 'HTML', 'HTML5'],
            ['CSS', 'CSS', 'CSS3'],
            ['Sass', 'Sass', 'SCSS'],
            ['Tailwind CSS', 'Tailwind'],
            'Redux',
            'jQuery',
            'Webpack',
            ['Vite', '=Vite'],
            'Flutter',
            ['Accessibility', 'WCAG', 'tillgänglighet', 'tillgänglighetsanpassning'],
            ['Figma', 'Figma'],
            ['UX/UI', '=UX', '=UI/UX', '=UX/UI', 'användarupplevelse']
        ]
    ],
    [
        'Backend',
        [
            ['.NET', '.NET', 'dotnet', 'ASP.NET'],
            ['Spring', 'Spring Boot', '=Spring'],
            ['Node.js', 'Node.js', 'NodeJS'],
            ['Express', 'Express.js', 'ExpressJS'],
            'Django',
            'Flask',
            'FastAPI',
            'Laravel',
            ['Ruby on Rails', 'Ruby on Rails', '=Rails'],
            ['REST', '=REST', '=RESTful', 'REST API', 'REST-API'],
            'GraphQL',
            'gRPC',
            ['Microservices', 'microservices', 'mikrotjänster', 'mikroservices'],
            'Kafka',
            'RabbitMQ',
            'Entity Framework',
            ['Event-driven', 'event-driven', 'event driven', 'händelsestyrd']
        ]
    ],
    [
        'Data & AI',
        [
            ['PostgreSQL', 'PostgreSQL', 'Postgres'],
            'MySQL',
            ['SQL Server', 'SQL Server', 'MSSQL'],
            'Oracle',
            'MongoDB',
            'Redis',
            'Elasticsearch',
            'Snowflake',
            'Databricks',
            ['Spark', 'Apache Spark', '=Spark'],
            'Power BI',
            'Tableau',
            'Pandas',
            ['Machine learning', 'machine learning', 'maskininlärning', '=ML'],
            ['LLM', '=LLM', '=LLM:er', 'large language model', 'språkmodeller'],
            ['Data modelling', 'datamodellering', 'data modeling', 'data modelling'],
            ['Generative AI', 'generative AI', 'GenAI', 'generativ AI', 'AI-verktyg', 'AI tools'],
            ['Data engineering', 'data engineering', 'dataingenjör', 'data engineer'],
            ['Data pipelines', 'data pipelines', 'datapipelines', 'data pipeline'],
            ['Data visualisation', 'data visualization', 'data visualisation', 'datavisualisering'],
            ['ETL', '=ETL'],
            'TensorFlow',
            'PyTorch'
        ]
    ],
    [
        'Cloud & DevOps',
        [
            ['AWS', '=AWS', 'Amazon Web Services'],
            'Azure',
            ['Google Cloud', 'Google Cloud', '=GCP'],
            'Docker',
            ['Kubernetes', 'Kubernetes', 'K8s'],
            'Terraform',
            'Ansible',
            ['CI/CD', 'CI/CD', 'CI/CD-pipelines', 'continuous integration', 'kontinuerlig integration'],
            'GitHub Actions',
            'Jenkins',
            'GitLab',
            'Linux',
            'Azure DevOps',
            ['Helm', '=Helm'],
            'Prometheus',
            'Grafana',
            ['Git', 'Git'],
            ['DevOps', 'DevOps']
        ]
    ],
    [
        'Tools',
        [
            'Jira',
            'Confluence',
            ['Excel', '=Excel'],
            ['SAP', '=SAP'],
            'Salesforce',
            'Postman',
            'Visual Studio',
            ['Microsoft 365', 'Microsoft 365', 'Office 365', '=M365'],
            'SharePoint',
            'Power Automate',
            'ServiceNow',
            'Active Directory',
            'Windows Server',
            'VMware',
            'Cisco',
            'Citrix'
        ]
    ],
    [
        'Testing',
        [
            ['Unit testing', 'enhetstester', 'enhetstestning', 'unit test', 'unit tests', 'unit testing'],
            ['Test automation', 'testautomatisering', 'testautomation', 'test automation'],
            'Selenium',
            'Cypress',
            'Playwright',
            ['Jest', '=Jest'],
            ['JUnit', 'JUnit'],
            ['TDD', '=TDD', 'test-driven', 'testdriven']
        ]
    ],
    [
        'Practices',
        [
            ['Agile', 'agile', 'agil', 'agila'],
            'Scrum',
            'Kanban',
            ['Domain-driven design', 'domain-driven', '=DDD'],
            ['Clean code', 'clean code', 'ren kod'],
            ['Code review', 'code review', 'code reviews', 'kodgranskning', 'kodgranskningar'],
            ['Software architecture', 'systemarkitektur', 'mjukvaruarkitektur', 'software architecture'],
            ['Security', 'IT-säkerhet', 'cybersäkerhet', 'informationssäkerhet', 'cyber security', 'cybersecurity'],
            ['GDPR', '=GDPR'],
            ['ITIL', '=ITIL']
        ]
    ],
    [
        'Soft skills',
        [
            [
                'Teamwork',
                'samarbete',
                'samarbetsvillig',
                'samarbetsförmåga',
                'team player',
                'teamwork',
                'lagspelare',
                'collaboration',
                'collaborative'
            ],
            ['Communication', 'kommunikativ', 'kommunikationsförmåga', 'communication skills', 'kommunicera'],
            [
                'Problem solving',
                'problemlösning',
                'problemlösare',
                'lösningsorienterad',
                'problem solving',
                'problem-solving',
                'analytisk'
            ],
            ['Ownership', 'ansvarstagande', 'självgående', 'drivande', 'ownership', 'proaktiv', 'självständig'],
            ['Customer focus', 'kundfokus', 'kundorienterad', 'serviceinriktad', 'customer focus'],
            ['Leadership', 'ledarskap', 'leadership', 'coachande', 'mentor', 'mentoring', 'mentorskap'],
            ['Curiosity', 'nyfiken', 'nyfikenhet', 'curious', 'lärande']
        ]
    ]
];

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const compile = (aliases: string[]): RegExp | null =>
    aliases.length
        ? // Not inside a longer word ("Java" in "JavaScript") or a dotted name ("Node" in "Node.js")
          new RegExp(`(?<![A-Za-z0-9+#])(?:${aliases.map(escape).join('|')})(?![A-Za-z0-9#]|\\+\\+|\\.[A-Za-z0-9])`)
        : null;

const SKILLS: Skill[] = RAW.flatMap(([group, entries]) =>
    entries.map(entry => {
        const [name, ...aliases] = typeof entry === 'string' ? [entry, entry] : entry;
        const all = aliases.length ? aliases : [name];
        const ci = compile(all.filter(a => !a.startsWith('=')));
        const cs = compile(all.filter(a => a.startsWith('=')).map(a => a.slice(1)));
        return {
            name,
            group,
            ci: ci && new RegExp(ci.source, 'i'),
            cs
        };
    })
);

/** Skills named in the text, in the order of the list above. */
export function findSkills(text: string): string[] {
    let found = seen.get(text);
    if (!found) {
        found = SKILLS.filter(s => s.ci?.test(text) || s.cs?.test(text)).map(s => s.name);
        // Typing makes a new text each keystroke, so the cache is emptied rather than left to grow
        if (seen.size > 500) seen.clear();
        seen.set(text, found);
    }
    return [...found];
}

const seen = new Map<string, string[]>();

const GROUPS = new Map(SKILLS.map(s => [s.name.toLowerCase(), s.group]));

/** Traits ("collaborative") are worth knowing about but not something to look up a tutorial for. */
export const isSoft = (name: string): boolean => GROUPS.get(name.toLowerCase()) === 'Soft skills';

/** The group of a known skill; anything you typed yourself is "Other". */
export const groupOf = (name: string): Group | 'Other' => GROUPS.get(name.toLowerCase()) ?? 'Other';

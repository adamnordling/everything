import type { CvData, CvLang } from './cvDocument';

type Example = Pick<CvData, 'fields' | 'experience' | 'education' | 'projects'>;

/** A filled-in CV, so every template can be tried before typing anything. Contact details are placeholders. */
const contact = {
    name: 'Adam Nordling',
    email: 'adam@example.com',
    phone: '070-000 0000',
    city: 'Växjö, SE',
    links: 'linkedin.com/in/adamnordling\ngithub.com/adamnordling\nadamnordling.se'
};

const project = (title: string, org: string, period: string, text: string): CvData['projects'][number] => ({
    title,
    org,
    place: '',
    period,
    gpa: '',
    text
});

const degree = (
    title: string,
    org: string,
    place: string,
    period: string,
    text: string,
    gpa = ''
): CvData['education'][number] => ({ title, org, place, period, gpa, text });

export const EXAMPLES: Record<CvLang, Example> = {
    sv: {
        fields: {
            ...contact,
            headline: 'Fullstackutvecklare',
            summary:
                'Nyutexaminerad med masterexamen i programvaruteknik och en grund inom webbutveckling, maskininlärning och IT-säkerhet. Söker en roll som utvecklare där jag kan bygga och driftsätta robusta fullstack-applikationer i ett agilt team.',
            skills: 'Programmering: Python, JavaScript/TypeScript, Java, C++, SQL, Bash\nWebb: Node.js, Express, Angular, Flask, MongoDB, MySQL, REST API, WebSockets\nAI: TensorFlow, Keras, Scikit-Learn, Pandas, NumPy, Optuna\nDrift och säkerhet: Docker, GitLab CI/CD, Linux, Wireshark, OWASP',
            languages: 'Svenska (modersmål), engelska (flytande)',
            license: '',
            references: '',
            company: 'Exempelbolaget AB',
            role: 'Fullstackutvecklare',
            greeting: '',
            body: 'Jag söker tjänsten som fullstackutvecklare eftersom jag vill bygga system som människor använder varje dag, och ta ansvar för dem hela vägen till drift.\n\nUnder utbildningen har jag utvecklat webbapplikationer med Node.js, Express och Angular, med databas, inloggning och realtidschatt. Som Scrum Master planerade jag sprintar och satte upp CI/CD i GitLab för teamet.\n\nI mitt examensarbete byggde jag ett ramverk i Python för att jämföra 5 strategier för dataaugmentering. Det lärde mig att arbeta systematiskt och mäta innan jag drar slutsatser.\n\nJag berättar gärna mer vid ett samtal.',
            closing: ''
        },
        experience: [
            {
                title: 'Developer (sommarjobb)',
                org: 'Exempel IT',
                place: 'Växjö',
                period: 'Juni 2025 – Aug. 2025',
                gpa: '',
                text: 'Byggde en intern rapportvy i Angular som används av 40 kollegor\nSkrev tester som halverade antalet återkommande fel i en dataimport'
            }
        ],
        education: [
            degree('Masterexamen i programvaruteknik (120 hp)', 'Linnéuniversitetet', 'Växjö', 'Aug. 2023 – Jun. 2026', 'Examensarbete om strategier för dataaugmentering vid träning av maskininlärningsmodeller'),
            degree('Kandidatexamen i nätverkssäkerhet (180 hp)', 'Linnéuniversitetet', 'Växjö', 'Aug. 2020 – Jun. 2023', 'Kurser i nätverkssäkerhet, kryptografi och systemadministration')
        ],
        projects: [
            project(
                'Webbapplikationer',
                'Node.js, Express, MongoDB',
                '2022',
                'Byggde en skrivbordsliknande single page-applikation med fönsterhantering och realtidschatt via WebSockets\nUtvecklade backend med sessioner, CRUD och inloggning via OAuth'
            ),
            project(
                'Rörelseanalys (Scrum Master)',
                'Angular, Flask, TensorFlow.js',
                '2024',
                'Ledde sprintplaneringen och satte upp versionshantering och CI/CD i GitLab\nIntegrerade modeller som klassificerar träningsövningar från Kinect- och MoveNet-data'
            ),
            project(
                'Dataaugmentering (examensarbete)',
                'Python, Scikit-Learn, Optuna',
                '2026',
                'Byggde ett ramverk som systematiskt jämför 5 strategier för dataaugmentering\nAnalyserade datan med UMAP och optimerade hyperparametrar med Optuna'
            ),
            project(
                'IT-säkerhet och drift',
                'Linux, Docker, Bash',
                '2022',
                'Satte upp webb- och databasservrar (Apache2, MariaDB) i Docker och automatiserade med Bash\nUtförde sårbarhetsanalyser enligt OWASP Top 10 och analyserade nätverkstrafik'
            )
        ]
    },
    en: {
        fields: {
            ...contact,
            city: 'Austin, TX',
            phone: '(512) 555-0100',
            headline: 'Full-stack developer',
            summary:
                'Recent M.Sc. graduate in software technology with a grounding in web development, machine learning and IT security. Looking for a developer role building and deploying robust full-stack applications in an agile team.',
            skills: 'Programming: Python, JavaScript/TypeScript, Java, C++, SQL, Bash\nWeb: Node.js, Express, Angular, Flask, MongoDB, MySQL, REST APIs, WebSockets\nAI: TensorFlow, Keras, Scikit-Learn, Pandas, NumPy, Optuna\nOperations and security: Docker, GitLab CI/CD, Linux, Wireshark, OWASP',
            languages: 'Swedish (native), English (fluent)',
            license: '',
            references: '',
            company: 'Example Ltd',
            role: 'Full-stack developer',
            greeting: '',
            body: 'I am applying for the full-stack developer role because I want to build systems people use every day, and to own them all the way into production.\n\nAt university I built web applications with Node.js, Express and Angular, with a database, sign-in and real-time chat. As Scrum Master I planned the sprints and set up CI/CD in GitLab for the team.\n\nFor my thesis I built a Python framework comparing 5 data augmentation strategies. It taught me to work systematically and to measure before drawing conclusions.\n\nI would be glad to tell you more.',
            closing: ''
        },
        experience: [
            {
                title: 'Developer (summer job)',
                org: 'Example IT',
                place: 'Austin, TX',
                period: 'June 2025 – Aug. 2025',
                gpa: '',
                text: 'Built an internal reporting view in Angular, used by 40 colleagues\nWrote tests that halved the recurring errors in a data import'
            }
        ],
        education: [
            degree('M.Sc. Software Technology (120 credits)', 'Linnaeus University', 'Vaxjo', 'Aug. 2023 – Jun. 2026', 'Thesis on data augmentation strategies for training machine learning models', '3.7/4.0'),
            degree('B.Sc. Network Security (180 credits)', 'Linnaeus University', 'Vaxjo', 'Aug. 2020 – Jun. 2023', 'Coursework in network security, cryptography and system administration', '3.5/4.0')
        ],
        projects: [
            project(
                'Web applications',
                'Node.js, Express, MongoDB',
                '2022',
                'Built a desktop-like single page application with window management and real-time chat over WebSockets\nDeveloped the backend with sessions, CRUD and OAuth sign-in'
            ),
            project(
                'Movement analysis (Scrum Master)',
                'Angular, Flask, TensorFlow.js',
                '2024',
                'Led sprint planning and set up version control and CI/CD in GitLab\nIntegrated models that classify exercises from Kinect and MoveNet data'
            ),
            project(
                'Data augmentation (thesis)',
                'Python, Scikit-Learn, Optuna',
                '2026',
                'Built a framework that systematically compares 5 data augmentation strategies\nAnalysed the data with UMAP and tuned hyperparameters with Optuna'
            ),
            project(
                'IT security and operations',
                'Linux, Docker, Bash',
                '2022',
                'Set up web and database servers (Apache2, MariaDB) in Docker and automated them with Bash\nRan vulnerability analyses against the OWASP Top 10 and analysed network traffic'
            )
        ]
    }
};

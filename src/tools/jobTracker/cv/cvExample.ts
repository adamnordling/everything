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
            recipient: 'Anna Berg',
            greeting: '',
            body: 'Ni söker en fullstackutvecklare som vill ta ansvar hela vägen till drift. Det är precis det arbete jag vill göra, och därför söker jag tjänsten hos Exempelbolaget.\n\nFörra sommaren byggde jag en intern rapportvy i Angular som 40 kollegor använder. Jag märkte att samma importfel kom tillbaka vecka efter vecka, skrev tester för de värsta fallen och halverade antalet återkommande fel. Under utbildningen har jag dessutom byggt webbapplikationer med Node.js och MongoDB, och som Scrum Master satte jag upp CI/CD i GitLab så att hela teamet kunde leverera oftare.\n\nExempelbolaget lockar mig eftersom ni bygger verktyg som människor använder i sitt dagliga arbete, och för att ni i annonsen beskriver små team som äger sina tjänster. Där tror jag att min bredd gör nytta: jag kan röra mig mellan gränssnitt, databas och driftsättning, och min bakgrund inom nätverkssäkerhet gör att jag tänker på säkerheten från början.\n\nJag berättar gärna mer i ett samtal om hur jag kan bidra i ert team.',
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
            degree(
                'Masterexamen i programvaruteknik (120 hp)',
                'Linnéuniversitetet',
                'Växjö',
                'Aug. 2023 – Jun. 2026',
                'Examensarbete om strategier för dataaugmentering vid träning av maskininlärningsmodeller'
            ),
            degree(
                'Kandidatexamen i nätverkssäkerhet (180 hp)',
                'Linnéuniversitetet',
                'Växjö',
                'Aug. 2020 – Jun. 2023',
                'Kurser i nätverkssäkerhet, kryptografi och systemadministration'
            )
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
                'Djupinlärning och parallellprogrammering',
                'C++, CUDA, TensorFlow',
                '2025',
                'Skrev och optimerade flertrådade, GPU-accelererade algoritmer med fokus på minneshantering och synkronisering\nDesignade, tränade och utvärderade neurala nätverk (CNN, RNN, LSTM) från grunden'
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
            company: 'Example Inc.',
            role: 'Full-stack developer',
            recipient: 'Sarah Miller',
            greeting: '',
            body: 'You are looking for a full-stack developer who wants to own their work all the way into production. That is the work I want to do, and why I am applying to Example Inc.\n\nLast summer I built an internal reporting view in Angular that 40 colleagues now use. I noticed the same import errors coming back week after week, wrote tests for the worst cases and halved the recurring failures. At university I also built web applications with Node.js and MongoDB, and as Scrum Master I set up CI/CD in GitLab so the whole team could ship more often.\n\nExample Inc. appeals to me because you build tools that people rely on in their daily work, and because your ad describes small teams that own their services. I believe my range is useful there: I can move between the interface, the database and deployment, and my background in network security means I think about safety from the start.\n\nI would welcome the chance to talk about how I can contribute to your team.',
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
            degree(
                'M.Sc. Software Technology (120 credits)',
                'Linnaeus University',
                'Vaxjo',
                'Aug. 2023 – Jun. 2026',
                'Thesis on data augmentation strategies for training machine learning models',
                '3.7/4.0'
            ),
            degree(
                'B.Sc. Network Security (180 credits)',
                'Linnaeus University',
                'Vaxjo',
                'Aug. 2020 – Jun. 2023',
                'Coursework in network security, cryptography and system administration',
                '3.5/4.0'
            )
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
                'Deep learning and parallel programming',
                'C++, CUDA, TensorFlow',
                '2025',
                'Wrote and optimised multithreaded, GPU-accelerated algorithms with a focus on memory management and synchronisation\nDesigned, trained and evaluated neural networks (CNN, RNN, LSTM) from scratch'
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

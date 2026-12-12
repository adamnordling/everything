import type { CvData, CvLang } from './cvDocument';
import { PROFILE } from './defaults/profile';

type Example = Pick<CvData, 'fields' | 'experience' | 'education' | 'projects'>;

/** A filled-in CV, so every template can be tried before typing anything. Contact details are placeholders. */
const contact = {
    name: 'Adam Nordling',
    email: 'adam@example.com',
    phone: '070-000 0000',
    city: 'Växjö, SE',
    links: 'linkedin.com/in/adamnordling\ngithub.com/adamnordling\nadamnordling.se'
};

/** The title, tools and sentences must match the files in defaults/, so the two are recognised as the same. */
const project = (title: string, org: string, ...lines: string[]): CvData['projects'][number] => ({
    title,
    org,
    place: '',
    period: '',
    gpa: '',
    text: lines.join('\n')
});

export const EXAMPLES: Record<CvLang, Example> = {
    sv: {
        fields: {
            ...contact,
            headline: PROFILE.sv.headline,
            summary: PROFILE.sv.summary,
            skills: PROFILE.sv.skills,
            languages: PROFILE.sv.languages,
            license: '',
            references: '',
            company: 'Exempelbolaget AB',
            role: 'Mjukvaruutvecklare',
            recipient: 'Anna Berg',
            greeting: '',
            body: 'Ni söker en mjukvaruutvecklare som vill ta ansvar hela vägen till drift. Det är precis det arbete jag vill göra, och därför söker jag tjänsten hos Exempelbolaget.\n\nI projektet Everything har jag byggt och driftsatt en webbsvit med över 25 verktyg i strikt TypeScript, där bilder och PDF-filer konverteras lokalt med WebAssembly. I mitt examensarbete byggde jag ett ramverk som utvärderar fem urvalsstrategier för dataaugmentering över mer än 200 GB data.\n\nExempelbolaget lockar mig eftersom ni bygger verktyg som människor använder i sitt dagliga arbete, och för att ni i annonsen beskriver små team som äger sina tjänster. Där tror jag att min bredd gör nytta: jag kan röra mig mellan gränssnitt, databas och driftsättning, och min bakgrund inom nätverkssäkerhet gör att jag tänker på säkerheten från början.\n\nJag berättar gärna mer i ett samtal om hur jag kan bidra i ert team.',
            closing: ''
        },
        experience: [],
        education: PROFILE.sv.education,
        projects: [
            {
                ...project(
                    'Examensarbete om dataaugmentering av trajektorier',
                    'Python, Optuna, UMAP, PyArrow',
                    'Byggt ett ramverk som utvärderar fem urvalsstrategier för geospatial dataaugmentering.',
                    'Använt en automatiserad Optuna HPO-loop och topologisk UMAP-analys över 200GB+ trajektoriedata.',
                    'Hanterat I/O med PyArrow Feather-format.'
                ),
                period: '2026'
            },
            {
                ...project(
                    'Everything',
                    'TypeScript, Vite, WebAssembly, Web APIs',
                    'Byggt och driftsatt en webbsvit med över 25 verktyg som körs helt i webbläsaren, skriven i strikt TypeScript utan ramverk.',
                    'Löst bild- och PDF-konvertering lokalt med WebAssembly, så att filerna aldrig lämnar datorn.',
                    'Delat upp koden så att varje verktyg laddas först när det används.'
                ),
                period: '2026'
            },
            {
                ...project(
                    'System för rörelseanalys',
                    'Angular, Flask, TensorFlow.js, Git, GitLab CI/CD, Scrum',
                    'Lett sprintarbetet som Scrum Master och medutvecklat ett fullstacksystem i Angular och Flask som klassificerar träningsövningar från Kinect- och MoveNet-data i realtid.',
                    'Satt upp versionshantering och CI/CD i GitLab för det agila teamet.'
                ),
                period: '2024'
            },
            {
                ...project(
                    'System för visuell analys',
                    'Python, Dash, Docker, Machine Learning',
                    'Byggt en visual analytics-applikation på VAST Challenge-data som kopplar statistisk analys och maskininlärning till interaktiva webbdashboards.',
                    'Dockeriserat systemet och genomfört en användarstudie.'
                ),
                period: '2025'
            }
        ]
    },
    en: {
        fields: {
            ...contact,
            city: 'Austin, TX',
            phone: '(512) 555-0100',
            headline: PROFILE.en.headline,
            summary: PROFILE.en.summary,
            skills: PROFILE.en.skills,
            languages: PROFILE.en.languages,
            license: '',
            references: '',
            company: 'Example Inc.',
            role: 'Software developer',
            recipient: 'Sarah Miller',
            greeting: '',
            body: 'You are looking for a software developer who wants to own their work all the way into production. That is the work I want to do, and why I am applying to Example Inc.\n\nIn my project Everything, I built and deployed a web suite of more than 25 tools in strict TypeScript, where images and PDF files are converted on the device with WebAssembly. In my thesis, I built a framework evaluating five trajectory selection strategies for data augmentation across more than 200 GB of data.\n\nExample Inc. appeals to me because you build tools that people rely on in their daily work, and because your ad describes small teams that own their services. I believe my range is useful there: I can move between the interface, the database and deployment, and my background in network security means I think about safety from the start.\n\nI would welcome the chance to talk about how I can contribute to your team.',
            closing: ''
        },
        experience: [],
        education: PROFILE.en.education,
        projects: [
            {
                ...project(
                    "Master's Thesis Trajectory Augmentation",
                    'Python, Optuna, UMAP, PyArrow',
                    'Built a framework evaluating five trajectory selection strategies for geospatial data augmentation.',
                    'Used an automated Optuna HPO loop and UMAP topological analysis across 200GB+ of trajectory data.',
                    'Handled I/O with the PyArrow Feather format.'
                ),
                period: '2026'
            },
            {
                ...project(
                    'Everything',
                    'TypeScript, Vite, WebAssembly, Web APIs',
                    'Built and deployed a web suite of more than 25 tools that run entirely in the browser, written in strict TypeScript without a framework.',
                    'Converted images and PDFs on the device with WebAssembly, so files never leave the computer.',
                    'Split the code so that each tool loads only when it is used.'
                ),
                period: '2026'
            },
            {
                ...project(
                    'Movement Analysis System',
                    'Angular, Flask, TensorFlow.js, Git, GitLab CI/CD, Scrum',
                    'Led the sprints as Scrum Master and co-developed a full-stack system in Angular and Flask that classifies physical exercises from Kinect and MoveNet data in real time.',
                    'Set up version control and CI/CD in GitLab for the agile team.'
                ),
                period: '2024'
            },
            {
                ...project(
                    'Visual Analytics System',
                    'Python, Dash, Docker, Machine Learning',
                    'Built a visual analytics application on VAST Challenge data, connecting statistical analysis and machine learning to interactive web dashboards.',
                    'Containerized it in Docker and ran a user study.'
                ),
                period: '2025'
            }
        ]
    }
};

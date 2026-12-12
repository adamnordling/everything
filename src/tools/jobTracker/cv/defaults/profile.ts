/** The profile and education that go with the default lists. */
import type { CvData, CvLang, Entry } from '../cvDocument';

const school = (title: string, org: string, period: string, text: string): Entry => ({
    title,
    org,
    place: 'Växjö',
    period,
    gpa: '',
    text
});

/** Kept whole for every job: a tailored CV only changes the order within a line. */
const skills = (lines: string[][]): string => lines.map(([name = '', list = '']) => `${name}: ${list}`).join('\n');

export const PROFILE: Record<
    CvLang,
    { headline: string; summary: string; skills: string; languages: string; education: Entry[] }
> = {
    sv: {
        headline: 'Mjukvaruutvecklare',
        languages: 'Svenska (modersmål), engelska (flytande)',
        skills: skills([
            ['Programmering', 'TypeScript, JavaScript, Python, Java, C++, C, SQL, Bash'],
            ['Webb och backend', 'HTML, CSS, Node.js, Express, Angular, Flask, REST API, WebSockets, MongoDB, MySQL'],
            ['AI och data', 'TensorFlow, Keras, Scikit-Learn, Pandas, NumPy, Optuna, CUDA'],
            ['Drift och system', 'Linux, Git, Docker, GitLab CI/CD, GitHub Actions, Cloudflare'],
            ['Säkerhet', 'Nätverkssäkerhet, OWASP, kryptografi, brandväggar, Wireshark, digital forensik'],
            ['Arbetssätt', 'Scrum, UML, designmönster, enhetstestning (JUnit)']
        ]),
        summary:
            'Utvecklare som gillar att ta något hela vägen från idé till driftsatt system. Har byggt allt från min egen portfoliowebbplats och webbverktyg i TypeScript till parallella GPU-beräkningar, med säkerhet i åtanke från start. Söker ett team där jag får ta ansvar och fortsätta lära mig.',
        education: [
            school(
                'Masterexamen i programvaruteknik (M.Sc., 120 hp)',
                'Linnéuniversitetet',
                'Aug. 2023 – Jun. 2026',
                'Examensarbete om dataaugmentering av trajektorier. Kurser i parallellprogrammering, djup maskininlärning, modellbaserad utveckling och dataintensiva system.'
            ),
            school(
                'Kandidatexamen i nätverkssäkerhet (B.Sc., 180 hp)',
                'Linnéuniversitetet',
                'Aug. 2020 – Jun. 2023',
                'Examensarbete om säkerhet i edge computing för IoT. Kurser i datornätverk, kryptografi, digital forensik och systemadministration.'
            )
        ]
    },
    en: {
        headline: 'Software developer',
        languages: 'Swedish (native), English (fluent)',
        skills: skills([
            ['Programming', 'TypeScript, JavaScript, Python, Java, C++, C, SQL, Bash'],
            ['Web and backend', 'HTML, CSS, Node.js, Express, Angular, Flask, REST APIs, WebSockets, MongoDB, MySQL'],
            ['AI and data', 'TensorFlow, Keras, Scikit-Learn, Pandas, NumPy, Optuna, CUDA'],
            ['Operations and systems', 'Linux, Git, Docker, GitLab CI/CD, GitHub Actions, Cloudflare'],
            ['Security', 'Network security, OWASP, cryptography, firewalls, Wireshark, digital forensics'],
            ['Ways of working', 'Scrum, UML, design patterns, unit testing (JUnit)']
        ]),
        summary:
            'Developer who likes taking things all the way from idea to a deployed system. I have built everything from my own portfolio site and web tools in TypeScript to parallel GPU computations, with security in mind from the start. Looking for a team where I can take responsibility and keep learning.',
        education: [
            school(
                'Master of Science in Software Technology (120 credits)',
                'Linnaeus University',
                'Aug. 2023 – Jun. 2026',
                'Thesis on data augmentation of trajectories. Courses in parallel computing, deep machine learning, model-based development and data-intensive systems.'
            ),
            school(
                'Bachelor of Science in Network Security (180 credits)',
                'Linnaeus University',
                'Aug. 2020 – Jun. 2023',
                'Degree project on edge computing security for IoT. Courses in computer networks, cryptography, digital forensics and systems administration.'
            )
        ]
    }
};

export function applyProfile(data: CvData): void {
    data.fields.summary = PROFILE[data.lang].summary;
    // Replaces an empty headline or one of the defaults, never one you wrote
    const titles = [...Object.values(PROFILE).map(p => p.headline), 'Fullstackutvecklare', 'Full-stack developer'];
    if (!data.fields.headline || titles.includes(data.fields.headline))
        data.fields.headline = PROFILE[data.lang].headline;
    data.fields.skills = PROFILE[data.lang].skills;
    // A languages line you wrote yourself is left alone
    const standard = Object.values(PROFILE).some(p => p.languages === data.fields.languages);
    if (standard || !data.fields.languages) data.fields.languages = PROFILE[data.lang].languages;
    data.education = structuredClone(PROFILE[data.lang].education);
}

/** True while the profile text is the default one, so a language switch can swap in the other language's. */
export const hasProfile = (data: CvData): boolean => data.fields.summary === PROFILE[data.lang].summary;

export const defaultSkills = (lang: CvLang): string => PROFILE[lang].skills;
export const hasDefaultSkills = (data: CvData): boolean =>
    Object.values(PROFILE).some(p => p.skills === data.fields.skills);

/** How your letters open: the reason when the ad names nothing you have, and a broad picture to go with it. */
export const PITCH: Record<CvLang, { reason: string; overview: string }> = {
    sv: {
        reason: 'jag gillar att lösa tekniska problem och har en bred grund inom IT',
        overview:
            'Under mina studier har jag arbetat brett: programmerat i Python, Java, C++ och TypeScript, byggt webbapplikationer och databaser, satt upp och säkrat Linux-servrar och tränat maskininlärningsmodeller. Den bredden gör att jag har lätt för att sätta mig in i nya områden.'
    },
    en: {
        reason: 'I enjoy solving technical problems and have a broad grounding in IT',
        overview:
            'My studies were broad: I have programmed in Python, Java, C++ and TypeScript, built web applications and databases, set up and secured Linux servers and trained machine learning models. That breadth makes it easy for me to get into new areas.'
    }
};

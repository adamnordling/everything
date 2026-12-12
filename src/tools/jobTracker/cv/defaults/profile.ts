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

const PROFILE: Record<CvLang, { summary: string; skills: string; languages: string; education: Entry[] }> = {
    sv: {
        languages: 'Svenska (modersmål), engelska (flytande)',
        skills: skills([
            ['Programmering', 'TypeScript, JavaScript, Python, Java, C++, C, SQL, Bash'],
            ['Webb och backend', 'Node.js, Express, Angular, Flask, REST API, WebSockets, MongoDB, MySQL'],
            ['AI och data', 'TensorFlow, Keras, Scikit-Learn, Pandas, NumPy, Optuna, CUDA'],
            ['Drift och system', 'Linux, Git, Docker, GitLab CI/CD, GitHub Actions, Cloudflare'],
            ['Säkerhet', 'Nätverkssäkerhet, OWASP, kryptografi, brandväggar, Wireshark, digital forensik'],
            ['Arbetssätt', 'Scrum, UML, designmönster, enhetstestning (JUnit)']
        ]),
        summary:
            'Mjukvaruutvecklare med masterexamen i programvaruteknik och kandidatexamen i nätverkssäkerhet. Har byggt allt från en kompilator i Java och GPU-beräkningar i C++ och CUDA till webbapplikationer i Node.js och maskininlärning i Python. Söker en utvecklarroll där jag får bygga, testa och driftsätta system tillsammans med ett team.',
        education: [
            school(
                'Masterexamen i programvaruteknik (120 hp)',
                'Linnéuniversitetet',
                'Aug. 2023 – Jun. 2026',
                'Examensarbete om dataaugmentering av trajektorier. Kurser i parallellprogrammering, djup maskininlärning, modellbaserad utveckling och dataintensiva system.'
            ),
            school(
                'Kandidatexamen i nätverkssäkerhet (180 hp)',
                'Linnéuniversitetet',
                'Aug. 2020 – Jun. 2023',
                'Examensarbete om säkerhet i edge computing för IoT. Kurser i datornätverk, kryptografi, digital forensik och systemadministration.'
            )
        ]
    },
    en: {
        languages: 'Swedish (native), English (fluent)',
        skills: skills([
            ['Programming', 'TypeScript, JavaScript, Python, Java, C++, C, SQL, Bash'],
            ['Web and backend', 'Node.js, Express, Angular, Flask, REST APIs, WebSockets, MongoDB, MySQL'],
            ['AI and data', 'TensorFlow, Keras, Scikit-Learn, Pandas, NumPy, Optuna, CUDA'],
            ['Operations and systems', 'Linux, Git, Docker, GitLab CI/CD, GitHub Actions, Cloudflare'],
            ['Security', 'Network security, OWASP, cryptography, firewalls, Wireshark, digital forensics'],
            ['Ways of working', 'Scrum, UML, design patterns, unit testing (JUnit)']
        ]),
        summary:
            'Software developer with an M.Sc. in software technology and a bachelor’s degree in network security. I have built everything from a compiler in Java and GPU computations in C++ and CUDA to web applications in Node.js and machine learning in Python. Looking for a developer role where I can build, test and deploy systems as part of a team.',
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

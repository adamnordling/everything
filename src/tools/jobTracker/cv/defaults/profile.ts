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

const PROFILE: Record<CvLang, { summary: string; education: Entry[] }> = {
    sv: {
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
    data.education = structuredClone(PROFILE[data.lang].education);
}

/** True while the profile text is the default one, so a language switch can swap in the other language's. */
export const hasProfile = (data: CvData): boolean => data.fields.summary === PROFILE[data.lang].summary;

/** A made-up person, so the templates and the import list can be tried before typing anything of your own. */
import type { BankItem, BankKind } from './bank';
import type { CvData, CvLang } from './cvDocument';

type Example = Pick<CvData, 'fields' | 'experience' | 'education' | 'projects'>;
type Both = Record<CvLang, string>;

const item = (kind: BankKind, title: Both, sv: string, en: string, org = '', period = ''): BankItem => ({
    kind,
    org,
    period,
    title,
    text: { sv, en }
});

export const EXAMPLE_BANK: BankItem[] = [
    item(
        'skill',
        { sv: 'Skribentarbete', en: 'Copywriting' },
        'Skrivit texter till webb, nyhetsbrev och sociala medier för lokala företag.',
        'Wrote copy for websites, newsletters and social media for local businesses.'
    ),
    item(
        'skill',
        { sv: 'Fotografi', en: 'Photography' },
        'Fotograferat produkter och evenemang och redigerat bilderna i Lightroom.',
        'Photographed products and events and edited the pictures in Lightroom.'
    ),
    item(
        'skill',
        { sv: 'Evenemangsplanering', en: 'Event planning' },
        'Planerat schema, budget och leverantörer för evenemang med upp till 300 besökare.',
        'Planned the schedule, budget and suppliers for events with up to 300 visitors.'
    ),
    item(
        'project',
        { sv: 'Matfestival i kvarteret', en: 'Neighbourhood food festival' },
        'Samlat 20 matställen till en endagsfestival. Skött anmälningar, karta och marknadsföring.',
        'Brought 20 food stalls together for a one-day festival. Handled sign-ups, the map and the marketing.',
        'Canva, Google Sheets',
        '2025'
    ),
    item(
        'project',
        { sv: 'Nytt nyhetsbrev', en: 'Newsletter relaunch' },
        'Gjort om föreningens nyhetsbrev. Andelen öppnade utskick ökade från 24 till 41 procent.',
        'Redesigned a club newsletter. The open rate rose from 24 to 41 percent.',
        'Mailchimp',
        '2024'
    ),
    item(
        'project',
        { sv: 'Fotoutställning om hamnen', en: 'Harbour photo exhibition' },
        'Fotograferat 30 porträtt av människor i hamnen. Visat dem på stadsbiblioteket.',
        'Took 30 portraits of people working at the harbour. Exhibited them at the city library.',
        'Lightroom',
        '2024'
    ),
    item(
        'course',
        { sv: 'Konsumentbeteende', en: 'Consumer Behaviour' },
        'Genomfört en intervjustudie om hur studenter väljer matbutik.',
        'Ran an interview study on how students choose where to buy food.'
    ),
    item(
        'course',
        { sv: 'Visuell kommunikation', en: 'Visual Communication' },
        'Tagit fram en grafisk profil med logotyp, färger och typsnitt.',
        'Created a visual identity with a logo, colours and typefaces.'
    ),
    item(
        'course',
        { sv: 'Projektledning', en: 'Project Management' },
        'Lett en grupp på fem från förstudie till slutrapport.',
        'Led a team of five from pre-study to final report.'
    )
];

const projects = (lang: CvLang): CvData['projects'] =>
    EXAMPLE_BANK.filter(i => i.kind === 'project').map(i => ({
        title: i.title[lang],
        org: i.org,
        place: '',
        period: i.period,
        gpa: '',
        text: i.text[lang].split(/(?<=\.)\s+/).join('\n')
    }));

/** Contact details are placeholders. */
const contact = { email: 'example@example.com', links: 'linkedin.com/in/example\nexample.com' };

export const EXAMPLES: Record<CvLang, Example> = {
    sv: {
        fields: {
            ...contact,
            name: 'Exempel Exempelsson',
            phone: '070-000 00 00',
            city: 'Exempelstad',
            headline: 'Marknadskoordinator',
            summary:
                'Kreativ koordinator som gillar att få en idé att hända. Har planerat evenemang, skrivit texter och tagit bilder, och följer upp vad som faktiskt fungerade.',
            skills: 'Innehåll: skribentarbete, fotografi, Lightroom, Canva\nProjekt: evenemangsplanering, budget, leverantörskontakter',
            languages: 'Svenska (modersmål), engelska (flytande)',
            license: '',
            references: '',
            company: 'Exempelbolaget AB',
            role: 'Marknadskoordinator',
            recipient: 'Kim Berg',
            greeting: '',
            body: 'Ni söker en marknadskoordinator som kan ta en kampanj från idé till uppföljning. Det är precis det arbete jag vill göra.\n\nNär jag gjorde om ett nyhetsbrev ökade andelen öppnade utskick från 24 till 41 procent, och jag har samlat 20 matställen till en festival i mitt kvarter.\n\nJag berättar gärna mer i ett samtal om hur jag kan bidra i ert team.',
            closing: ''
        },
        experience: [
            {
                title: 'Butiksmedarbetare',
                org: 'Exempel IT',
                place: 'Exempelstad',
                period: '2022 – 2024',
                gpa: '',
                text: 'Hjälpte kunder att välja rätt produkt.\nSkötte butikens sociala medier.'
            }
        ],
        education: [
            {
                title: 'Kandidatexamen i medie- och kommunikationsvetenskap',
                org: 'Exempeluniversitetet',
                place: 'Exempelstad',
                period: '2021 – 2024',
                gpa: '',
                text: 'Kurser i konsumentbeteende, visuell kommunikation och projektledning.'
            }
        ],
        projects: projects('sv')
    },
    en: {
        fields: {
            ...contact,
            name: 'Example Name',
            phone: '(555) 010-0100',
            city: 'Springfield',
            headline: 'Marketing coordinator',
            summary:
                'Creative coordinator who likes making an idea happen. I have planned events, written copy and taken pictures, and I check what actually worked.',
            skills: 'Content: copywriting, photography, Lightroom, Canva\nProjects: event planning, budgeting, supplier contacts',
            languages: 'English (native), Spanish (conversational)',
            license: '',
            references: '',
            company: 'Example Inc.',
            role: 'Marketing coordinator',
            recipient: 'Sam Miller',
            greeting: '',
            body: 'You are looking for a marketing coordinator who can take a campaign from idea to follow-up. That is exactly the work I want to do.\n\nWhen I redesigned a newsletter, its open rate rose from 24 to 41 percent, and I have brought 20 food stalls together for a festival in my neighbourhood.\n\nI would welcome the chance to talk about how I can contribute to your team.',
            closing: ''
        },
        experience: [
            {
                title: 'Sales assistant',
                org: 'Example IT',
                place: 'Springfield',
                period: '2022 – 2024',
                gpa: '',
                text: 'Helped customers choose the right product.\nRan the shop’s social media.'
            }
        ],
        education: [
            {
                title: 'Bachelor of Arts in Media and Communication',
                org: 'Example University',
                place: 'Springfield',
                period: '2021 – 2024',
                gpa: '',
                text: 'Courses in consumer behaviour, visual communication and project management.'
            }
        ],
        projects: projects('en')
    }
};

/** What protects your money when life goes wrong, in Sweden. A guide, not advice. */

import type { Question, Step } from './earn';

export interface Fund {
    work: string;
    fund: string;
}

const FIND_FUND = 'https://www.sverigesakassor.se/ga-med-i-a-kassan/hitta-din-a-kassa';
const CONDITIONS = 'https://www.sverigesakassor.se/sv/sok-ersattning/villkor-for-ersattning';

/** The usual fund for each kind of work; the fund itself says who it takes. */
export const FUNDS_BY_WORK: readonly Fund[] = [
    { work: 'Not sure, or none of these', fund: 'Alfa-kassan' },
    { work: 'Care, schools or services for a municipality', fund: 'Kommunals a-kassa' },
    { work: 'Office or specialist work at a private company', fund: 'Unionens a-kassa' },
    { work: 'A job that asks for a university degree', fund: 'Akademikernas a-kassa' },
    { work: 'Office or welfare work in the public sector', fund: 'Visions a-kassa' },
    { work: 'Government agency', fund: 'STs a-kassa' },
    { work: 'Teacher', fund: 'Lärarnas a-kassa' },
    { work: 'Manager', fund: 'Ledarnas a-kassa' },
    { work: 'Shop', fund: 'Handels a-kassa' },
    { work: 'Hotel or restaurant', fund: 'Hotell- och restauranganställdas a-kassa' },
    { work: 'Construction', fund: 'Byggnads a-kassa' },
    { work: 'Electrician', fund: 'Elektrikernas a-kassa' },
    { work: 'Property care or cleaning', fund: 'Fastighets a-kassa' },
    { work: 'Industry or metal', fund: 'IF Metalls a-kassa' },
    { work: 'Food production', fund: 'Livsmedelsarbetarnas a-kassa' },
    { work: 'Forestry, wood or printing', fund: 'GS a-kassa' },
    { work: 'Paper and pulp', fund: 'Pappers a-kassa' },
    { work: 'Transport or driving', fund: 'Transports a-kassa' },
    { work: 'Post, telecom or infrastructure', fund: 'Service och kommunikations a-kassa (Seko)' },
    { work: 'Sales', fund: 'Säljarnas a-kassa' },
    { work: 'Banking or insurance', fund: 'Finans- och försäkringsbranschens a-kassa' },
    { work: 'Journalism', fund: 'Journalisternas a-kassa' },
    { work: 'Your own business', fund: 'Småföretagarnas a-kassa' }
];

export const AKASSA: readonly Question[] = [
    {
        question: 'Why join?',
        answer: 'With 12 months of membership you can get up to 80 % of your earlier pay if you lose your job. With less than 6 months, or without joining, it is up to 50 %. Membership costs a small monthly fee, and you have to join before you need it.',
        url: CONDITIONS
    },
    {
        question: 'Why would someone not join?',
        answer: 'To save the fee, or because they cannot meet the work conditions yet. Even then, joining early starts the clock towards the 12 months. If you are under 20 you cannot be paid yet.'
    },
    {
        question: 'What it takes to get paid',
        answer: 'In the last 12 months: at least 120 000 kr in total, with 11 000 kr or more in at least four of the months. Four such months in a row can give a short period even without the total. You must also be registered with Arbetsförmedlingen and be looking for work.',
        url: CONDITIONS
    },
    {
        question: 'How much, and for how long',
        answer: 'Pay above 34 000 kr a month does not count, so the most is 27 200 kr a month before tax. It drops by 10 percentage points after 100 days and 5 more after 200. It lasts up to 300 days, depending on how many months you earned enough.'
    },
    {
        question: 'Does the choice of fund matter?',
        answer: 'The rules and the amounts are the same in every fund. They differ in who they take, the fee and the service, so pick the one for your kind of work and compare the fee.',
        url: FIND_FUND
    }
];

export const LOST_JOB: readonly Step[] = [
    {
        title: 'Before you resign, ask your a-kassa',
        text: 'Quitting without a good reason can cost you days of payment.'
    },
    {
        title: 'Register with Arbetsförmedlingen on your first day without work',
        text: 'Days before you register are usually lost.'
    },
    {
        title: 'Apply at your a-kassa',
        text: 'Send what it asks for, such as your employer’s certificate, and report as often as it says.'
    },
    {
        title: 'Claim your other cover',
        text: 'Income insurance and any transition support through your collective agreement are applied for separately.'
    }
];

export const COVER: readonly Question[] = [
    {
        question: 'Income insurance (inkomstförsäkring)',
        answer: 'Tops up a-kassa if you earn more than 34 000 kr a month. It often comes with a union membership and can also be bought on its own. There is usually a qualifying time, often around a year, so read the terms.'
    },
    {
        question: 'Union (fackförbund)',
        answer: 'Not the same thing as a-kassa: you can be in either or both. A union helps with contracts, pay and disputes with your employer, and many include income insurance.'
    },
    {
        question: 'Home insurance (hemförsäkring)',
        answer: 'Get one, renting or not. It covers your belongings, claims against you if you damage something, some legal costs, the first part of a trip and assault. Cover differs a lot between companies.',
        url: 'https://www.konsumenternas.se/forsakringar/boendeforsakringar/hemforsakringar/vad-ingar/'
    },
    {
        question: 'Occupational pension (tjänstepension)',
        answer: 'Money your employer puts aside for you on top of the state pension. It usually comes with a collective agreement. Ask before you take a job, and without it save that much more yourself.',
        url: 'https://www.minpension.se/'
    },
    {
        question: 'Medicine and care costs (högkostnadsskydd)',
        answer: 'What you pay has a yearly ceiling: 3 800 kr for prescription medicine in 2026, and at most about 1 450 kr for care visits. The amounts can change at new year, and dental care has its own rules.',
        url: 'https://www.1177.se/undersokning-behandling/behandling-med-lakemedel/att-fa-recept-och-att-kopa-lakemedel/lakemedel-pa-recept--kostnader/'
    }
];

/** Banks, accounts, funds and how to start investing in Sweden. A guide, not personal advice. */

import type { Question, Step } from './earn';

export interface BankType {
    name: string;
    examples: string;
    bestFor: string;
    watchOut: string;
}

export const ORDER: readonly Step[] = [
    {
        title: 'Have an everyday account',
        text: 'Any big bank or app bank gives you BankID, Swish and a card. This is where your salary lands and your bills go out. It does not have to be the same place you save or invest.'
    },
    {
        title: 'Build a buffer first',
        text: 'Keep about 3 to 6 months of living costs in a savings account you can reach in a day. It stops one broken car or lost job from forcing you to sell investments at a bad time. The Budget tab shows what your costs are.'
    },
    {
        title: 'Pay off expensive debt',
        text: 'Consumer loans, credit cards and buy-now-pay-later cost far more in interest than investing can safely earn. Clear them before you invest. A mortgage or student loan at a low rate is a different matter.'
    },
    {
        title: 'Check your pension',
        text: 'Your employer’s tjänstepension and the state pension build up on their own. See what you have at minPension.se. If you can choose funds for your pension (PPM), the same advice as below applies.'
    },
    {
        title: 'Open an ISK at a low-fee broker',
        text: 'For most beginners an ISK (investeringssparkonto) is the simplest account, because it has no tax return and no tax on each sale. Avanza and Nordnet are the common choices, and it can be a different bank from your everyday one. Open it with BankID in a few minutes.'
    },
    {
        title: 'Set a monthly saving into a global index fund',
        text: 'Pick one broad, cheap fund that holds companies from all over the world, and let a monthly standing order (sparande) buy it on the same day each month. You do not have to pick the right moment.'
    },
    {
        title: 'Leave it alone and raise it with your pay',
        text: 'The fall will come. People lose money by selling in a panic, not by the fall itself. Look once or twice a year and increase the amount when your pay goes up.'
    },
    {
        title: 'Only then, consider individual shares',
        text: 'If you want to pick stocks, use a small part of your money (say 10 % at most) and keep the main part in the index fund. Most professionals fail to beat the index over time.'
    }
];

export const BANKS: readonly BankType[] = [
    {
        name: 'Big full-service bank',
        examples: 'Swedbank, SEB, Handelsbanken, Nordea',
        bestFor: 'Everyday account and card, a mortgage, and help in person.',
        watchOut: 'Their own funds are often pricier than index funds, and savings rates are low.'
    },
    {
        name: 'Broker bank',
        examples: 'Avanza, Nordnet',
        bestFor: 'An ISK and funds at low fees, with a huge choice of funds.',
        watchOut: 'Not meant for everyday life, and it is easy to trade too much.'
    },
    {
        name: 'App bank',
        examples: 'ICA Banken, Lunar',
        bestFor: 'Everyday banking with few or no fees, all in an app.',
        watchOut: 'Fewer services, and a mortgage may not be offered.'
    },
    {
        name: 'Travel and currency app',
        examples: 'Wise, Revolut',
        bestFor: 'Paying abroad and receiving foreign money at a fair exchange rate.',
        watchOut: 'A payment tool, not a place to save: check how your balance is protected.'
    }
];

export const PICKS: readonly Question[] = [
    {
        question: 'What should I compare?',
        answer: 'Account and card fees, the savings rate, the yearly fund fee and the mortgage rate if you want one. Prices change, so use the current numbers.',
        url: 'https://www.konsumenternas.se'
    },
    {
        question: 'Is my money safe in a bank?',
        answer: 'Savings and everyday accounts in a Swedish bank are covered by the deposit guarantee, currently 1 050 000 kr per person and bank. Funds are not deposits: they are yours, but their value goes up and down.'
    }
];

export const ACCOUNTS: readonly Question[] = [
    {
        question: 'ISK: the usual choice',
        answer: 'No tax return and no tax when you sell. You pay a small yearly tax on the account’s value instead, roughly 1 % of it, and the first 300 000 kr is tax-free from 2026. Check the current rate with Skatteverket.'
    },
    {
        question: 'AF: aktie- och fondkonto',
        answer: 'You pay 30 % tax on the profit when you sell and report it in your tax return. It can suit large sums or years with a low return.'
    },
    {
        question: 'Savings account',
        answer: 'Safe and earns interest, but usually less than inflation. Use it for your buffer and for money you need within a few years.'
    },
    {
        question: 'Pension',
        answer: 'Your employer and the state save for you. In some parts you can choose the funds, and the same fee advice applies. Check at minPension.se.',
        url: 'https://www.minpension.se'
    }
];

export const FUNDS: readonly Question[] = [
    {
        question: 'What is a fund?',
        answer: 'A pot of money from many savers, invested in many companies. You own a small piece of all of them, so one company failing hurts little.'
    },
    {
        question: 'Index fund or active fund?',
        answer: 'An index fund copies a market and costs very little. An active fund tries to beat it and costs more. Most active funds trail their index over the long run, so a cheap global index fund is the usual advice.'
    },
    {
        question: 'Why do fees matter so much?',
        answer: 'The yearly fee comes out of the fund’s value and you never see a bill. Saving 2 000 kr a month for 30 years at 7 % gives about 2.4 million kr, but about 2.0 million at 6 %, the same fund with a 1 % higher fee. An illustration, not a forecast.'
    },
    {
        question: 'Fund, ETF or share?',
        answer: 'A fund or ETF holds many companies at once, and an ETF is traded like a share. A share is one company. For most people a broad fund is safer than a few shares.'
    },
    {
        question: 'How risky is it, and for how long?',
        answer: 'Shares can fall 30 to 50 % and take years to recover. Money you need within about 5 years belongs in a savings account. Saving the same amount every month means you never have to guess the right moment.'
    }
];

export const CAREFUL: readonly string[] = [
    'Day trading and hot stock tips: most people who trade often earn less than an index fund.',
    'Crypto: very volatile and full of scams. If at all, a small part with money you can lose.',
    '"Last year’s best fund": it is rarely best again. Look at the fee instead.',
    'Leverage and complicated products: if you cannot explain how you lose, do not buy it.',
    'Advisers and influencers who sell: ask how they are paid.'
];

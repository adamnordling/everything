/** Banks, accounts, funds and how to start investing in Sweden. A guide, not personal advice. */

import type { Question, Step } from './earn';

export interface BankType {
    name: string;
    examples: string;
    /** What it is, in plain words. */
    what: string;
    bestFor: string;
    watchOut: string;
}

export interface Term {
    term: string;
    is: string;
    example: string;
}

export const ORDER: readonly Step[] = [
    {
        title: 'Have an everyday account',
        text: 'Your salary lands here and your bills and card leave from here. Any bank works.'
    },
    {
        title: 'Build a buffer in a savings account',
        text: 'Save 3 to 6 months of living costs. Why first: if the car breaks or you lose your job, you pay from the buffer instead of selling shares at a bad moment. Your costs are in the Budget tab.'
    },
    {
        title: 'Pay off expensive debt',
        text: 'Credit cards, quick loans and buy-now-pay-later often charge 10 % interest or more. No investment reliably earns that, so paying them off is the best "return" you can get.'
    },
    {
        title: 'Check your pension',
        text: 'Your employer and the state already save for you. See how much at minPension.se, so you know what you do not have to cover yourself.'
    },
    {
        title: 'Open an ISK',
        text: 'An ISK is an account made for investing, with simple tax. Open it at a broker such as Avanza or Nordnet with BankID. The Accounts page shows why it is the usual choice.'
    },
    {
        title: 'Save every month into one global index fund',
        text: 'Set up an automatic monthly saving. You buy a little each month, so you never have to guess the right moment. The Funds page shows which kind of fund.'
    },
    {
        title: 'Leave it alone',
        text: 'Prices will fall sometimes. People lose money by selling in panic, not by the fall itself. Look once or twice a year and raise the amount when your pay goes up.'
    }
];

export const GLOSSARY: readonly Term[] = [
    {
        term: 'Savings account',
        is: 'A bank account that pays you interest. The money never loses value and you can take it out any day, but it grows slowly, often less than prices rise.',
        example: 'Right for your buffer and for money you need soon.'
    },
    {
        term: 'Share (aktie)',
        is: 'A tiny piece of ownership in one company. If the company does well the share is usually worth more, and if it does badly it falls, even to zero.',
        example: 'One Volvo share, or one Nvidia share.'
    },
    {
        term: 'Fund (fond)',
        is: 'A basket holding many shares at once. You buy a piece of the basket, so one company failing hurts you little. A company runs it and takes a small yearly fee.',
        example: 'A basket of 1 500 companies, bought as one thing.'
    },
    {
        term: 'Index fund',
        is: 'A fund where nobody picks shares. It copies a ready-made list of companies (an index), so it is cheap. Which list it copies is what differs.',
        example: 'One copies Swedish companies, one American, one the whole world.'
    },
    {
        term: 'Global index fund',
        is: 'An index fund whose list holds companies from all over the world. Your money is spread over many countries and industries, so no single one can sink you.',
        example: 'The usual first fund. Over half of it is American companies, because the biggest ones are.'
    }
];

export const BASICS: readonly Question[] = [
    {
        question: 'Savings account or fund?',
        answer: 'Savings account for money you need within about 5 years: it will not drop. Fund for money you will not touch for 10 years or more: it moves up and down a lot, but over long periods it has grown much more than a savings account.'
    },
    {
        question: 'What happens when I put 1 000 kr into a global index fund?',
        answer: 'It is split over all the companies on the list by size: a few dozen kronor in each of the biggest, a few öre in the smallest. If one fails you lose a tiny part. If the world economy grows, you grow with it.'
    },
    {
        question: 'Why not just a Sweden or a USA fund?',
        answer: 'Sweden is a small market that can do badly for years. USA is many companies, but all in one country. The global fund holds both, plus Europe, Japan and more, so it does not depend on one place.'
    },
    {
        question: 'What is an ETF?',
        answer: 'A fund you buy and sell on the stock market like a share. It works the same as a fund for you, and is often just as cheap.'
    }
];

export const BANKS: readonly BankType[] = [
    {
        name: 'Big full-service bank',
        examples: 'Swedbank, SEB, Handelsbanken, Nordea',
        what: 'Does everything: account, card, loans, mortgage, funds and advice at an office.',
        bestFor: 'Everyday account and card, a mortgage, and help in person.',
        watchOut: 'Its own funds are often pricier than index funds, and its savings interest is low.'
    },
    {
        name: 'Broker bank',
        examples: 'Avanza, Nordnet',
        what: 'A broker is a middleman that lets you buy and sell funds and shares. A broker bank does only that. It holds your investments and gives you the ISK to put them in. Big banks offer ISK too, but a broker usually charges less and has far more funds to choose from.',
        bestFor: 'Your ISK and your funds.',
        watchOut: 'Not for everyday life, and it is easy to trade too much.'
    },
    {
        name: 'App bank',
        examples: 'ICA Banken, Lunar',
        what: 'A bank that runs in an app, with no offices, so fees stay low.',
        bestFor: 'Everyday banking with few or no fees.',
        watchOut: 'Fewer services, and no mortgage at some.'
    },
    {
        name: 'Travel and currency app',
        examples: 'Wise, Revolut',
        what: 'Exchanges money at close to the real rate and gives you a card for abroad.',
        bestFor: 'Paying abroad and receiving foreign money.',
        watchOut: 'Use it to pay, not to save: your money may not be covered by the Swedish deposit guarantee.'
    }
];

export const PICKS: readonly Question[] = [
    {
        question: 'Avanza or Nordnet?',
        answer: 'Almost the same for you. Both charge nothing for an ISK, charge the same low trading fee, and trade free while you have under 50 000 kr saved (offers change). Each has its own cheap global index fund, about 0.1 to 0.2 % a year. Nordnet lists more funds, and Avanza is often praised for its app. Pick either, and check the price list first. You can move the ISK later without selling.'
    },
    {
        question: 'Why not just do it at Swedbank?',
        answer: 'You can, and it is fine if the fund is cheap. Check the yearly fee of the fund they offer. Big banks often steer you to their own funds at 1 % or more, and at a broker the same kind of fund costs a tenth of that.'
    }
];

export const TWO_BANKS: readonly Question[] = [
    {
        question: 'Do I need a new BankID?',
        answer: 'No. Your BankID is not tied to one bank. The one from Swedbank logs you in to Avanza and signs there too.'
    },
    {
        question: 'Does moving money between my banks cost anything?',
        answer: 'No, a transfer between Swedish banks is normally free and arrives the same day or the next banking day.'
    },
    {
        question: 'Is my money safe at both?',
        answer: 'Cash in each bank is covered by the deposit guarantee separately, up to 1 150 000 kr per person and bank (check Riksgälden). Shares and funds are kept apart from the broker’s own money, so they stay yours if it fails, with investor protection up to 250 000 kr on top.',
        url: 'https://www.riksgalden.se'
    }
];

export const TRANSFER: readonly Step[] = [
    {
        title: 'Open the ISK',
        text: 'On avanza.se or nordnet.se, choose to open an ISK and log in with BankID.'
    },
    {
        title: 'Set up autogiro',
        text: 'Under deposit (Insättning), choose autogiro: a monthly transfer from your everyday bank. Enter your account number and sign with BankID. Your everyday bank may ask you to approve it in its app.'
    },
    {
        title: 'Pick amount and day',
        text: 'Choose a day soon after payday and the amount you set aside for Savings in the Budget tab. Start small and raise it later.'
    },
    {
        title: 'Set the monthly saving into the fund',
        text: 'The transfer only puts cash in your ISK. Open the fund, press monthly saving (månadssparande), and pick a day 1 or 2 days after the money arrives. Now it buys the fund by itself.'
    },
    {
        title: 'Check the first month',
        text: 'See that the money arrived and the fund was bought. If autogiro is missing, set up a recurring transfer in your everyday bank to the account and reference the broker shows under deposit.'
    }
];

export const ACCOUNTS: readonly Question[] = [
    {
        question: 'ISK: why it is the usual choice',
        answer: 'On a normal account you pay 30 % tax on every profit and must report each sale. On an ISK you instead pay a small fixed tax on the account’s value, about 1 % a year, and the first 300 000 kr is tax-free (2026). Example: 200 000 kr in an ISK costs 0 kr tax, 500 000 kr costs about 2 100 kr a year. Since the tax does not depend on your profit, you can buy, sell and switch funds with no tax and no paperwork. The catch: you pay it even in a year the account falls.'
    },
    {
        question: 'AF: the normal investment account',
        answer: 'You pay 30 % on the profit when you sell, and report it in your tax return. A 10 000 kr profit costs 3 000 kr. It can beat an ISK for very large sums or in years with a low return.'
    },
    {
        question: 'Savings account',
        answer: 'A bank account that pays interest, with no risk and money you can take out any day. The interest is taxed at 30 %. Use it for your buffer and money you need soon.'
    },
    {
        question: 'Pension',
        answer: 'Your employer and the state save for you automatically. In some parts you can pick the funds, and the same advice applies: a cheap global index fund. Check at minPension.se.',
        url: 'https://www.minpension.se'
    }
];

export const FUNDS: readonly Question[] = [
    {
        question: 'Why does the fee matter so much?',
        answer: 'The yearly fee comes out of the fund’s value and you never see a bill. An index fund costs about 0.1 to 0.2 %, many active funds 1 % or more. Saving 2 000 kr a month for 30 years at 7 % gives about 2.4 million kr, but only about 2.0 million at 6 %, the same fund with a 1 % higher fee. An illustration, not a forecast.'
    },
    {
        question: 'Index fund or active fund?',
        answer: 'An active fund pays managers to pick shares and tries to beat the market. Most do not beat it over the long run, after the fee. So the cheap index fund usually wins.'
    },
    {
        question: 'How risky is it, and for how long?',
        answer: 'A fall of 30 to 50 % happens now and then and can take years to recover. That is why money you need within about 5 years stays in a savings account. If a big fall would make you sell, put part of your money in a savings account.'
    }
];

export const FUND_PICK: readonly Question[] = [
    {
        question: 'Which fund?',
        answer: 'Look for a global index fund: "global" or "world" and "index" in the name, a yearly fee of about 0.1 to 0.3 %, from a large company. Examples people use are Avanza Global, Nordnet Global Index and the Vanguard FTSE All-World ETF. Check each one’s current fee in the app. No stock fund is "safe", but one spread over the whole world is as safe as shares get.'
    },
    {
        question: 'One fund or many?',
        answer: 'One. A global fund already holds over a thousand companies in dozens of countries. Several funds that copy the same list add nothing but paperwork.'
    },
    {
        question: 'Funds or stocks? What about Nvidia?',
        answer: 'Start with the fund. One company can go to zero, a fund of a thousand cannot. Nvidia is one company, so it is a stock, and your global fund already holds a few percent of it, with Apple, Microsoft and the rest. Buying Nvidia alone can come later, with a small part of your money.'
    }
];

export const CAREFUL: readonly string[] = [
    'Day trading and hot tips: most people who trade often earn less than someone who just holds an index fund.',
    'Crypto: very volatile and full of scams. If at all, a small part with money you can lose.',
    '"Last year’s best fund": it is rarely best again. Look at the fee instead.',
    'Complicated products (leverage, certificates): if you cannot explain how you lose, do not buy.',
    'Advisers and influencers who sell: ask how they are paid.'
];

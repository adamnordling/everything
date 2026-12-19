import type { Model } from './data';

/**
 * Flat monthly plans. No API lists these, so they are written down by hand from each vendor's pricing page and
 * dated: check the page before paying.
 */

/** The day the plans were read from the vendors' pages. */
export const PLANS_CHECKED = Date.UTC(2026, 11, 19);

export interface Plan {
    name: string;
    price: number;
    /** `kr` is Swedish kronor as shown to a visitor in Sweden, VAT included. */
    currency: 'USD' | 'kr';
    /** The price is the lowest of several tiers. */
    from?: boolean;
    /** Dollars of usage a month, for a plan that is a pot of money and not an allowance: every request spends it. */
    credits?: number;
    models: string;
    usage: string;
    coding: string;
}

export interface Vendor {
    name: string;
    href: string;
    plans: Plan[];
}

export const VENDORS: Vendor[] = [
    {
        name: 'Claude (Anthropic)',
        href: 'https://claude.com/pricing',
        plans: [
            {
                name: 'Free',
                price: 0,
                currency: 'USD',
                models: 'Sonnet and Haiku',
                usage: 'Limited, reset every 5 hours and every week',
                coding: 'No Claude Code'
            },
            {
                name: 'Pro',
                price: 20,
                currency: 'USD',
                models: 'Opus, Sonnet and Haiku. Fable through usage credits',
                usage: 'More than Free. $17 a month if paid yearly',
                coding: 'Claude Code included'
            },
            {
                name: 'Max',
                price: 100,
                currency: 'USD',
                models: 'Everything, Fable up to half the weekly limit',
                usage: '5× Pro, plus $100 of API credits a month',
                coding: 'Claude Code included'
            },
            {
                name: 'Ultra',
                price: 200,
                currency: 'USD',
                models: 'Everything, Fable up to half the weekly limit',
                usage: '10× Pro weekly, no 5-hour limit for verified accounts, plus $200 of API credits a month',
                coding: 'Claude Code included'
            }
        ]
    },
    {
        name: 'ChatGPT (OpenAI)',
        href: 'https://chatgpt.com/pricing',
        plans: [
            {
                name: 'Free',
                price: 0,
                currency: 'USD',
                models: 'GPT-6 text chats',
                usage: 'Limited uploads, images and voice',
                coding: 'Codex, limited, on desktop'
            },
            {
                name: 'Go',
                price: 85,
                currency: 'kr',
                models: 'Not named on the page',
                usage: 'More messages than Free. May show ads',
                coding: 'Not mentioned'
            },
            {
                name: 'Plus',
                price: 20,
                currency: 'USD',
                models: 'Advanced reasoning models',
                usage: '5-hour and weekly limits, shared between ChatGPT and Codex',
                coding: 'Codex included'
            },
            {
                name: 'Pro',
                price: 100,
                currency: 'USD',
                from: true,
                models: 'The most capable Pro model',
                usage: 'Weekly limit only, three tiers (Pro 100, 200, 500), monthly API credits included',
                coding: 'Codex included, longer sessions'
            }
        ]
    },
    {
        name: 'Google',
        href: 'https://gemini.google/subscriptions/',
        plans: [
            {
                name: 'AI Plus',
                price: 55,
                currency: 'kr',
                models: 'Gemini Helium',
                usage: '2× the free usage, 400 GB storage',
                coding: 'Not listed'
            },
            {
                name: 'AI Pro',
                price: 255,
                currency: 'kr',
                models: 'Gemini Helium and Neon',
                usage: '4× the free usage, 5 TB storage',
                coding: 'Antigravity, lowest agent limits'
            },
            {
                name: 'AI Ultra',
                price: 999,
                currency: 'kr',
                from: true,
                models: 'Gemini Helium, Neon and Carbon',
                usage: '5× Pro limits, or 20× at 2,599 kr',
                coding: 'Antigravity, higher agent limits'
            }
        ]
    },
    {
        name: 'GitHub Copilot',
        href: 'https://github.com/features/copilot/plans',
        plans: [
            {
                name: 'Free',
                price: 0,
                currency: 'USD',
                models: 'The same model list as the paid plans',
                usage: 'Limited chat and agent use, 2,000 completions',
                coding: 'CLI included'
            },
            {
                name: 'Pro',
                price: 10,
                currency: 'USD',
                credits: 15,
                models: 'Claude, GPT, Gemini, Grok and others, each charged against the credits',
                usage: '$15 of credits a month ($10 plus $5), not an allowance per model. Unlimited completions',
                coding: 'Cloud coding agent and CLI'
            },
            {
                name: 'Pro+',
                price: 39,
                currency: 'USD',
                credits: 70,
                models: 'Claude, GPT, Gemini, Grok and others, each charged against the credits',
                usage: '$70 of credits a month ($39 plus $31)',
                coding: 'Coding agent, plus Claude and Codex as agents'
            },
            {
                name: 'Max',
                price: 100,
                currency: 'USD',
                credits: 200,
                models: 'Claude, GPT, Gemini, Grok and others, each charged against the credits',
                usage: '$200 of credits a month ($100 plus $100)',
                coding: 'Coding agent, plus Claude and Codex as agents'
            }
        ]
    },
    {
        name: 'Grok (xAI)',
        href: 'https://grok.com/pricing',
        plans: [
            {
                name: 'Free',
                price: 0,
                currency: 'USD',
                models: 'Not named on the page',
                usage: 'Limited chat requests',
                coding: 'Grok Build, limited'
            },
            {
                name: 'Plus',
                price: 8,
                currency: 'USD',
                models: 'Not named on the page',
                usage: 'A shared usage pool',
                coding: 'Grok Build and API access'
            },
            {
                name: 'Premium',
                price: 30,
                currency: 'USD',
                models: 'Latest Grok models',
                usage: '4× Plus',
                coding: 'Grok Build, code review, cloud agents'
            },
            {
                name: 'Super',
                price: 100,
                currency: 'USD',
                models: 'Latest Grok models',
                usage: '15× Plus',
                coding: 'Everything in Premium, higher limits'
            },
            {
                name: 'Ultra',
                price: 200,
                currency: 'USD',
                models: 'Latest Grok models',
                usage: '50× Plus',
                coding: 'Everything in Super, highest limits'
            }
        ]
    },
    {
        name: 'Mistral (Vibe)',
        href: 'https://mistral.ai/pricing',
        plans: [
            {
                name: 'Free',
                price: 0,
                currency: 'USD',
                models: 'Mistral’s own models',
                usage: 'Limited messages and searches',
                coding: 'Vibe CLI, limited sessions'
            },
            {
                name: 'Pro',
                price: 14.99,
                currency: 'USD',
                models: 'Mistral’s own models',
                usage: 'Higher limits, before tax',
                coding: 'Vibe CLI and IDE, full access'
            }
        ]
    }
];

export function priceLabel(plan: Plan): string {
    if (plan.price === 0) return 'Free';
    const amount = plan.currency === 'USD' ? `$${String(plan.price)}` : `${String(plan.price)} kr`;
    return plan.from ? `from ${amount}` : amount;
}

interface Rule {
    vendor: string;
    plan: string;
    test: (m: Model) => boolean;
}

const words = (m: Model): string => `${m.name} ${m.id}`.toLowerCase();

/**
 * Cheapest plan first within a vendor: the first rule that fits is the one shown. Only what the pages name is matched,
 * and only plans with an allowance of their own: Copilot is a pot of dollars, which is shown on the cost tab.
 */
const RULES: Rule[] = [
    {
        vendor: 'Claude (Anthropic)',
        plan: 'Free',
        test: m => m.vendor === 'Anthropic' && /sonnet|haiku/.test(words(m))
    },
    {
        vendor: 'Claude (Anthropic)',
        plan: 'Pro',
        test: m => m.vendor === 'Anthropic' && /opus|sonnet|haiku/.test(words(m))
    },
    { vendor: 'Claude (Anthropic)', plan: 'Max', test: m => m.vendor === 'Anthropic' && /fable/.test(words(m)) },
    { vendor: 'ChatGPT (OpenAI)', plan: 'Plus', test: m => m.vendor === 'OpenAI' && /gpt-6/.test(words(m)) },
    { vendor: 'Google', plan: 'AI Plus', test: m => m.vendor === 'Google' && /helium/.test(words(m)) },
    { vendor: 'Google', plan: 'AI Pro', test: m => m.vendor === 'Google' && /neon/.test(words(m)) },
    { vendor: 'Google', plan: 'AI Ultra', test: m => m.vendor === 'Google' && /carbon/.test(words(m)) },
    { vendor: 'Grok (xAI)', plan: 'Premium', test: m => m.vendor === 'xAI' && /grok/.test(words(m)) }
];

export interface Included {
    /** Such as "Claude Pro". */
    label: string;
    price: string;
    plan: Plan;
}

/** The cheapest plan of each vendor that includes the model. */
export function plansFor(m: Model): Included[] {
    return RULES.filter(rule => rule.test(m))
        .flatMap(rule => {
            const vendor = VENDORS.find(v => v.name === rule.vendor);
            const plan = vendor?.plans.find(x => x.name === rule.plan);
            return vendor && plan ? [{ vendor, plan }] : [];
        })
        .filter(({ vendor }, i, all) => all.findIndex(o => o.vendor === vendor) === i)
        .map(({ vendor, plan }) => ({
            label: `${vendor.name.split(' (')[0] ?? vendor.name} ${plan.name}`,
            price: priceLabel(plan),
            plan
        }));
}

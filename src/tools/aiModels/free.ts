/** Free models, and what the rate limit terms (RPM, RPD) mean. */

import { dateText, ranked, score, tokens } from './insights';
import { badges, link, modelUrl, node, pinButton, type Hub } from './ui';

/** The date these limits were last read from the providers' own pages. */
const CHECKED = Date.UTC(2026, 11, 19);

const TERMS: [string, string][] = [
    ['RPM', 'Requests per minute: how many calls you may send in one minute.'],
    ['RPD', 'Requests per day: the daily cap. It resets at a fixed time, midnight Pacific for Google.'],
    ['TPM', 'Tokens per minute: the size of what you send and receive counts, not only the number of calls.'],
    ['TPD', 'Tokens per day: the same limit over a day, which some providers use instead of RPD.']
];

interface Provider {
    name: string;
    limits: string[];
    note: string;
    href: string;
}

const PROVIDERS: Provider[] = [
    {
        name: 'OpenRouter free models',
        limits: [
            '20 requests per minute',
            '50 requests per day',
            '1,000 requests per day once you have bought 10 credits'
        ],
        note: 'Applies to every model whose id ends in :free. It does not depend on which free model you use.',
        href: 'https://openrouter.ai/docs/api-reference/limits'
    },
    {
        name: 'Google AI Studio (Gemini API)',
        limits: [
            'Limits differ per model and are shown in AI Studio',
            'Counted per project, not per key',
            'Daily quota resets at midnight Pacific'
        ],
        note: 'Paid tiers unlock by adding billing: Tier 1 with a prepay of about $5, Tier 2 at $100 spent, Tier 3 at $1,000. Preview models are more restricted.',
        href: 'https://aistudio.google.com/rate-limit'
    },
    {
        name: 'Groq',
        limits: ['Free plan limits are per model', 'Requests and tokens, per minute and per day'],
        note: 'The numbers are shown in your account, on the limits page, and not in the public docs.',
        href: 'https://console.groq.com/docs/rate-limits'
    }
];

export function mountFree(root: HTMLElement, hub: Hub): { refresh: () => void } {
    const free = hub.all
        .filter(m => m.free)
        .sort((a, b) => (score(b, 'intelligence') ?? -1) - (score(a, 'intelligence') ?? -1) || b.context - a.context);
    const bestScore = ranked(free, 'intelligence')[0];

    const render = (): void => {
        root.replaceChildren(
            node(
                'section',
                'am-section',
                node('h2', 'am-title', 'Free tiers and their limits'),
                node(
                    'p',
                    'am-sub',
                    `Read from the providers' own pages on ${dateText(CHECKED)}. Limits change often, so follow the link before you build on one.`
                ),
                node(
                    'div',
                    'am-limit-grid',
                    ...PROVIDERS.map(p =>
                        node(
                            'article',
                            'am-limit',
                            node('h3', undefined, p.name),
                            node('ul', 'am-why', ...p.limits.map(text => node('li', undefined, text))),
                            node('p', 'am-limit-note', p.note),
                            link(p.href, 'Official limits ↗')
                        )
                    )
                ),
                node(
                    'dl',
                    'am-terms',
                    ...TERMS.map(([term, text]) =>
                        node('div', undefined, node('dt', undefined, term), node('dd', undefined, text))
                    )
                )
            ),
            node(
                'section',
                'am-section',
                node('h2', 'am-title', `${String(free.length)} free models`),
                node(
                    'p',
                    'am-sub',
                    bestScore
                        ? `Smartest first. The best is ${bestScore.name}. Free usually means rate limited, and the provider may keep your prompts, so read the model's page before sending anything private.`
                        : 'None of them has a score yet.'
                ),
                node(
                    'div',
                    'am-news',
                    ...free.map(m => {
                        const own = score(m, 'intelligence');
                        return node(
                            'div',
                            'am-free-row',
                            node(
                                'span',
                                'am-name',
                                node('strong', undefined, m.name),
                                node('small', undefined, m.vendor),
                                node('span', 'am-badges', ...badges(m))
                            ),
                            node('span', 'am-news-score', own === null ? 'not tested yet' : `${String(own)} pts`),
                            node('span', 'am-cell', `${tokens(m.context)} context`),
                            pinButton(hub, m),
                            link(modelUrl(m), 'Open ↗')
                        );
                    })
                )
            )
        );
    };

    render();
    return { refresh: render };
}

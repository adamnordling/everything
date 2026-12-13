/**
 * The road from beginner to expert for every drill, shown above its technique cards. Static text written by us, so it
 * is safe as HTML.
 */

import type { ModuleId } from './types';

interface ProGuide {
    /** What to do at each stage, in order. */
    beginner: string[];
    intermediate: string[];
    pro: string[];
    /** How strong players think while doing it. */
    mindset: string;
    routine: string;
    mistakes: string;
    links: [label: string, url: string][];
}

const GUIDES: Record<ModuleId, ProGuide> = {
    zetamac: {
        beginner: [
            'Keep the default settings, so your scores can be compared over time.',
            'Know times tables to 12 × 12 without thinking.',
            'Add and subtract left to right: tens first, then ones.'
        ],
        intermediate: [
            'Find your slowest operation in the results and drill only that one for a few days.',
            'Subtract by counting up: 83 − 47 is 3 to 50, then 33, so 36.',
            'Read division as a missing factor: 96 ÷ 8 is “8 times what?”.'
        ],
        pro: [
            'Start typing the first digit while you work out the rest.',
            'Keep your eyes on the next problem, never on what you typed.',
            'Make 2-digit × 1-digit instant: it is where the time goes.'
        ],
        mindset:
            'Nobody calculates faster as much as they hesitate less. One method per operation, used every time, so there is nothing to choose.',
        routine:
            '1 warm-up, 3 real runs, then 2 minutes on the weakest operation. Around 40–60 is good and 70+ very strong, by what candidates report.',
        mistakes:
            'Changing settings to get a better score, fixing a method mid-run, and playing twenty tired runs in a row.',
        links: [
            ['Zetamac tips and score bands', 'https://quantvault.org/zetamac-practice.html'],
            ['How to get better at Zetamac', 'https://wallstmath.com/resources/how-to-get-better-at-zetamac'],
            ['Speed training guide', 'https://quantquestions.app/blog/zetamac-mental-math-guide']
        ]
    },
    'flash-focus': {
        beginner: [
            'Fix your eyes on the centre and leave them there.',
            'Get the centre right first, then add the outer target.',
            'Sit at the same distance from the screen every time.'
        ],
        intermediate: [
            'Widen your attention to the whole ring before the flash.',
            'If unsure where it was, go with the first impression.',
            'Blink just before you start a round, not during it.'
        ],
        pro: [
            'Keep shoulders and eyes relaxed: straining narrows attention.',
            'Let the answer arrive instead of replaying the flash.',
            'Stop while still sharp; tired rounds teach guessing.'
        ],
        mindset:
            'You are not looking harder, you are spreading attention wider. The centre is where the eyes are; the ring is noticed, not searched.',
        routine: '10 minutes, a few times a week. Note the flash time where you stay accurate, not your single best.',
        mistakes: 'Darting your eyes to the outer target: the flash is over before they arrive.',
        links: [
            ['Useful field of view', 'https://en.wikipedia.org/wiki/Useful_field_of_view'],
            ['Speed-of-processing training trial', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3641082/']
        ]
    },
    'dual-n-back': {
        beginner: [
            'Stay on 2-back until you are around 80% right.',
            'Say the letters silently as a short rolling list.',
            'Picture the positions; do not name them.'
        ],
        intermediate: [
            'Keep two separate tracks: sound in the voice, position in the eye.',
            'After a mistake, drop it and rebuild on the next beat.',
            'Watch for near misses: the same item one step too early or late.'
        ],
        pro: [
            'Update on the beat: add the new one, let the oldest fall.',
            'Answer only what you know, without guessing patterns.',
            'At a plateau, rest a day rather than grind.'
        ],
        mindset:
            'Calm rhythm beats effort. Experienced players disagree on strategy: some rehearse and chunk, others refuse shortcuts to keep it hard.',
        routine:
            'About 20 minutes, three to five times a week. It makes you better at the task; wider gains are disputed.',
        mistakes: 'Jumping up a level too early, and panicking after one miss so the next three go too.',
        links: [
            ['Training tips', 'https://dual-nback.pages.dev/en/articles/dual-n-back-tips'],
            ['A player’s guide to the N-back hill', 'https://groups.google.com/g/brain-training/c/cqot4v33Xt8'],
            ['What research says', 'https://en.wikipedia.org/wiki/N-back']
        ]
    },
    'spatial-grid': {
        beginner: [
            'Look at the whole grid before tracing any order.',
            'Trace the path with your eyes as it is shown.',
            'Group tiles in threes.'
        ],
        intermediate: [
            'See each group as a shape: a line, an L, a triangle.',
            'Join the shapes by where one ends and the next starts.',
            'Use the board’s corners and edges as landmarks.'
        ],
        pro: [
            'Remember one drawing, not a list of squares.',
            'For reverse order, hold the shapes and walk them backwards.',
            'Click in a steady rhythm; long pauses let it fade.'
        ],
        mindset:
            'A span of 5 to 7 blocks is typical. Higher spans come from packing more into each shape, more than from holding more shapes.',
        routine: '5–10 minutes. Push one step past your comfortable span, then finish on an easier one.',
        mistakes: 'Naming rows and columns, and clicking the first tile before you have the whole path.',
        links: [
            ['The Corsi block test', 'https://en.wikipedia.org/wiki/Corsi_block-tapping_test'],
            ['Try the research version', 'https://www.psytoolkit.org/library/corsi.html']
        ]
    },
    stroop: {
        beginner: [
            'Say the rule to yourself before you start: ink, not word.',
            'Get accuracy to 95% before chasing speed.',
            'Rest your fingers on the answer keys.'
        ],
        intermediate: [
            'Look at one part of one letter, so the word is harder to read.',
            'Learn the key for each colour until you never look down.',
            'Keep the same pace through hard and easy ones.'
        ],
        pro: [
            'Think of each answer as a colour patch going to a finger.',
            'Ease off just enough after a miss, then speed back up.',
            'In task switching, read the rule first, every time.'
        ],
        mindset:
            'Reading is automatic and will not switch off. Good players give it less to read and keep their eyes on colour.',
        routine: '3–5 short rounds. Compare the gap between matching and clashing items, not only the total.',
        mistakes: 'Rushing after a good streak, and relearning key positions each day.',
        links: [
            ['The Stroop effect', 'https://www.apa.org/research-practice/conduct-research/stroop-effect'],
            [
                'Why colour and words clash',
                'https://www.scientificamerican.com/article/seeing-science-exploring-color-perception-with-the-stroop-effect/'
            ]
        ]
    },
    reaction: {
        beginner: [
            'Finger resting on the key or button, not hovering.',
            'Watch the centre and do not try to predict the signal.',
            'Compare medians, never your single fastest.'
        ],
        intermediate: [
            'Use the same screen, mouse and time of day.',
            'Set your monitor to its highest refresh rate.',
            'Close heavy apps that make the screen stutter.'
        ],
        pro: [
            'Stay loose: a tense hand starts later.',
            'For go / no-go, wait to be sure it is “go”.',
            'Treat a slow day as a sign to sleep, not to grind.'
        ],
        mindset:
            'Practice trims little from raw reaction time. The wins are consistency, sleep and less delay in your hardware.',
        routine: 'One run a day is enough. It works best as a check on how rested you are.',
        mistakes: 'Comparing with scores from other hardware, and guessing the signal.',
        links: [
            [
                'How to lower system latency',
                'https://www.nvidia.com/en-gb/geforce/guides/system-latency-optimization-guide/'
            ]
        ]
    },
    wordle: {
        beginner: [
            'Open with five different common letters.',
            'Do not reuse grey letters.',
            'Try yellow letters in a new place.'
        ],
        intermediate: [
            'Have a second word ready that tests five new letters.',
            'Think about letter pairs and endings, not single letters.',
            'Remember letters can repeat.'
        ],
        pro: [
            'Pick the guess that splits the remaining words best, even if it cannot be the answer.',
            'Before _ATCH-style traps, play one word testing several first letters.',
            'With two guesses left and two options, just guess one.'
        ],
        mindset: 'Each guess is a question. The best one gets the most information, not the most greens.',
        routine: 'The daily word, then look back: which guess removed the fewest options?',
        mistakes: 'Chasing the answer on guess two, and guessing rare words early.',
        links: [
            ['3Blue1Brown: Wordle and information theory', 'https://www.3blue1brown.com/lessons/wordle'],
            [
                'The best starting words',
                'https://www.scientificamerican.com/article/information-theory-finds-the-best-wordle-starting-words/'
            ]
        ]
    },
    logic: {
        beginner: [
            'Learn the rule families in the cards below.',
            'Solve one property at a time and strike out options.',
            'Use Practice and read the rule after every answer.'
        ],
        intermediate: [
            'Check in a fixed order: number, shape, fill, turn, position, lines.',
            'If rows give nothing, read the columns.',
            'Say the rule in a few words before picking.'
        ],
        pro: [
            'Eliminate from the options: two rules often leave one answer.',
            'Set a limit per item and guess when it is up.',
            'Take the simplest rule that fits both full rows.'
        ],
        mindset:
            'It is a search, not inspiration. Strong solvers test a short list of rules quickly and drop the ones that fail.',
        routine: '10 minutes of Practice on your weakest type, then the daily test with the clock.',
        mistakes: 'Spending five minutes on one item, and patching a rule with exceptions.',
        links: [['Free Swedish logic tests', 'https://logiktester.se/en/']]
    },
    'aim-precision': {
        beginner: [
            'Turn mouse acceleration off and keep one sensitivity.',
            'Aim for clean hits before fast ones.',
            'Look at the target, not at the cursor.'
        ],
        intermediate: [
            'Flick most of the way, then make one small correction.',
            'Use the arm for long moves, wrist and fingers for fine ones.',
            'Train clicking, tracking and switching separately.'
        ],
        pro: [
            'Move your eyes to the next target as you click this one.',
            'Keep a light grip; tension makes tracking shaky.',
            'Alternate a speed run that misses with a calm, accurate one.'
        ],
        mindset:
            'Accuracy is trained first and speed is added to it. Serious players follow a routine and benchmarks, and do not just replay their favourite.',
        routine: '15–20 minutes: warm up, one focus, one benchmark. Daily beats long weekend sessions.',
        mistakes: 'Changing sensitivity after a bad day, and grinding with a sore wrist.',
        links: [
            ['Getting started with Voltaic', 'https://voltaic.medium.com/getting-started-with-voltaic-20fa06c65342'],
            [
                'Voltaic benchmarks',
                'https://docs.google.com/document/d/1vHiQRZMBJlmI69-SgHm3i0eS5ALfq2hEu-ZPyvC6ycE/mobilebasic'
            ],
            ['Aim training explained', 'https://www.pcgamer.com/aim-training']
        ]
    },
    'type-racer': {
        beginner: [
            'Touch type from the home row, using all fingers.',
            'Never look at the keys, even if it is slow at first.',
            'Hold 95–97% accuracy before pushing speed.'
        ],
        intermediate: [
            'Read one or two words ahead.',
            'Type common words and endings as single movements.',
            'Drill the letter pairs and symbols that trip you.'
        ],
        pro: [
            'Roll: press the next key before releasing the last.',
            'Think in phrases and read further ahead.',
            'Mix push runs above your speed with clean ones below it.'
        ],
        mindset:
            'Fast typists are smooth more than frantic: an even rhythm, few corrections. Long plateaus above 100 WPM are normal.',
        routine: '15 minutes a day: 5 on weak keys, 5 pushing speed, 5 for accuracy.',
        mistakes: 'Restarting at every typo, and practising only the words you already type well.',
        links: [
            ['Reaching 150+ WPM', 'https://keyhero.com/practice-typing/how-to-type-faster-150-wpm-average'],
            ['How to become a faster typist', 'https://www.daskeyboard.com/blog/how-to-become-a-faster-typist/']
        ]
    }
};

const stage = (level: string, title: string, steps: string[]): string =>
    `<div class="bt-pro-stage is-${level}"><h4>${title}</h4><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol></div>`;

const note = (title: string, text: string): string => `<p><strong>${title}</strong>${text}</p>`;

export function proGuideHtml(id: ModuleId): string {
    const g = GUIDES[id];
    const links = g.links
        .map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`)
        .join('');
    return `<div class="bt-pro">
        <div class="bt-pro-road">
            ${stage('beginner', '1 · Beginner', g.beginner)}
            ${stage('intermediate', '2 · Getting good', g.intermediate)}
            ${stage('pro', '3 · Like a pro', g.pro)}
        </div>
        <div class="bt-pro-notes">
            ${note('How pros think', g.mindset)}
            ${note('Routine', g.routine)}
            ${note('Avoid', g.mistakes)}
        </div>
        <div class="bt-pro-links"><span>Read more</span>${links}</div>
        <h3 class="bt-pro-heading">Techniques</h3>
    </div>`;
}

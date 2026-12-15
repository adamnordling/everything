/** The green and red lines under each option: what turning it on gains and what it costs, without repeating its description. Keyed by option id. */

export interface Notes {
    pro: string;
    con: string;
}

export const NOTES: Readonly<Record<string, Notes>> = {
    // Behaviour
    'no-attribution': {
        pro: 'Your history looks like your own work.',
        con: 'Nothing shows which commits Claude helped with, which some teams and projects require.'
    },
    'no-git-instructions': {
        pro: 'Saves tokens at the start of every session.',
        con: 'Claude no longer sees your branch or changed files by itself, and follows only your own commit rules.'
    },
    'no-bundled-skills': {
        pro: 'Fewer skill descriptions in every request, so more room for your code.',
        con: 'Claude stops suggesting those workflows on its own.'
    },
    'no-synced-skills': {
        pro: 'The setup behaves the same on every machine, and nothing is downloaded behind your back.',
        con: 'Skills you made on claude.ai are missing in the terminal.'
    },
    'no-connectors': {
        pro: 'Saves tokens, since each connector adds its tool descriptions to every request.',
        con: 'Drive, Gmail and the like cannot be reached from Claude Code.'
    },
    'no-artifacts': {
        pro: 'One less tool in the context, and nothing is published by accident.',
        con: 'Claude cannot share a result as a page.'
    },
    'no-memory': {
        pro: 'A stale or wrong note can never steer Claude, and nothing is saved about you.',
        con: 'You repeat your preferences every session, and it re-learns the project each time.'
    },
    'no-tips': {
        pro: 'A calmer terminal while Claude works.',
        con: 'You stop discovering new commands from the tips.'
    },
    'thinking-summaries': {
        pro: 'Helps you catch a wrong approach early.',
        con: 'More text on screen, and it is a short account, not the full thinking.'
    },
    'no-suggestions': {
        pro: 'Saves tokens and quota: each guess is a background request that re-sends the conversation.',
        con: 'You lose the one-key shortcut for an obvious next prompt.'
    },
    'no-recap': {
        pro: 'Saves tokens and quota: the recap is an extra request that re-sends the conversation.',
        con: 'After a break you must scroll back to remember where you were.'
    },
    'no-idle-compact': {
        pro: 'No background summary spending your quota while you are away.',
        con: 'A long conversation stays full size, so your next request costs more until you run /compact.'
    },
    'no-duration': {
        pro: 'Less clutter after each reply.',
        con: 'No way to compare how long tasks take.'
    },
    'reduced-motion': {
        pro: 'Easier on the eyes, and friendlier to screen readers and slow connections.',
        con: 'Less visual sign that Claude is still working.'
    },
    'no-auto-compact': {
        pro: 'You decide when the history is summarised, so nothing is condensed without your say.',
        con: 'When the context fills up, work stops until you run /compact, which can cut off a long task.'
    },
    'no-remote': {
        pro: 'Closes a way in: nothing can steer this computer from outside.',
        con: 'You cannot continue a session from your phone or another browser.'
    },

    // Environment
    'tool-search': {
        pro: 'Saves tokens on every request.',
        con: 'The first use of a tool in a session takes one extra step.'
    },
    'no-fast-mode': {
        pro: 'You never pay its higher price by accident.',
        con: 'No faster output when you actually want it.'
    },
    'no-survey': {
        pro: 'No interruptions while you work.',
        con: 'Anthropic gets less feedback about what goes wrong for you.'
    },
    'no-cron': {
        pro: 'Nothing can run in the background and use up your quota.',
        con: 'Recurring checks, such as watching a deploy, must be done by hand.'
    },
    'no-summaries': {
        pro: 'Saves tokens and quota.',
        con: 'You see less of what a running subagent is doing until it finishes.'
    },
    'glob-gitignore': {
        pro: 'Cleaner results, and fewer tokens spent on files you never edit.',
        con: 'Claude will not find a file you have git-ignored, such as local notes, unless you name it exactly.'
    },
    'no-telemetry': {
        pro: 'The most private setting: nothing about your use leaves your computer.',
        con: 'Anthropic cannot see crashes you hit, so bugs may take longer to be fixed.'
    },

    // Permissions
    'allow-git-read': {
        pro: 'Faster: no stopping to ask, and none of these commands change your files.',
        con: 'A big diff or log is read into the context and costs tokens.'
    },
    'ask-delete': {
        pro: 'A deletion never happens unseen.',
        con: 'More prompts when Claude cleans up many files.'
    },
    'deny-recursive-delete': {
        pro: 'One wrong path cannot wipe a whole folder.',
        con: 'Claude cannot clear a build folder itself, so you run those commands.'
    },
    'deny-git-write': {
        pro: 'You alone decide what goes into history.',
        con: 'Claude cannot commit or branch for you, even for a tiny fix.'
    },
    'deny-js': {
        pro: 'Nothing is installed or changed behind your back, and you pick when checks run.',
        con: 'Claude cannot run your tests or type check to confirm its own change works, so errors reach you later. It also blocks the ctx7 npx mode.'
    },
    'deny-python': {
        pro: 'The environment stays as you left it.',
        con: 'Claude cannot test its own Python changes.'
    },
    'deny-native': {
        pro: 'Nothing compiles or downloads without you.',
        con: 'Claude cannot confirm that its Rust and Go changes build.'
    },
    'deny-unused-tools': {
        pro: 'Saves tokens: these tool descriptions are left out of every request.',
        con: 'Anything that needs one of them, such as a notebook or a long-running process, is up to you.'
    },
    'deny-secrets': {
        pro: 'Keys and passwords cannot leak into a prompt or a log.',
        con: 'Claude cannot debug inside a secret file, and a shell command could still print one.'
    },
    'deny-lockfiles': {
        pro: 'Saves a lot of tokens: lock files are huge and machine-written, and Claude rarely gains from them.',
        con: 'Claude cannot check an exact dependency version, though it can still read package.json. The *.lock rule also hides Cargo.lock.'
    },
    'deny-noise': {
        pro: 'Saves tokens and time on files that add nothing.',
        con: 'Claude cannot look inside a library to see how it works. Point it at a copy instead.'
    },
    'block-outside-writes': {
        pro: 'An edit cannot land in another project or a system folder by mistake.',
        con: 'Editing a file elsewhere means changing folder first.'
    },
    'no-bypass': {
        pro: 'Nobody can skip every check, even in a hurry.',
        con: 'No fully hands-off session, even inside a container built for one.'
    },

    // Choices
    model: {
        pro: 'Sonnet is cheap and fast for most work. Opus is for hard problems, Haiku for quick jobs.',
        con: 'Smaller models make more mistakes on large or tricky changes.'
    },
    effortLevel: {
        pro: 'Medium keeps answers quick and your quota lasting.',
        con: 'Lower effort can miss a subtle bug.'
    },
    'permissions.defaultMode': {
        pro: 'Plan first lets you read what Claude intends before anything changes.',
        con: 'One extra step per task. Auto is faster but approves more by itself.'
    },
    theme: {
        pro: 'Colours that are easy to read against your terminal.',
        con: 'A theme that clashes with the terminal background hides some text.'
    },
    autoUpdatesChannel: {
        pro: 'Stable is calmer for work code.',
        con: 'Latest gets new features and fixes first, but can ship a bug that stable avoids.'
    },
    cleanupPeriodDays: {
        pro: 'Longer lets you resume or search old sessions.',
        con: 'Longer keeps more conversation text on disk, including anything you typed.'
    },
    tui: {
        pro: 'Steadier with long output.',
        con: 'Fullscreen takes over the terminal, so normal scrolling and selecting behave differently.'
    },
    viewMode: {
        pro: 'Focus shows only what matters, and Verbose shows every detail.',
        con: 'Focus hides steps you might want to see.'
    },
    editorMode: {
        pro: 'Vim keys are fast if you already know them.',
        con: 'Confusing if you do not: keys act as commands until you press i.'
    },
    language: {
        pro: 'Explanations in the language you think in.',
        con: 'Code and commit messages may mix languages, and answers can be a little less precise outside English.'
    },
    timeFormat: {
        pro: 'Times look the way you expect.',
        con: 'Only the display changes, nothing else.'
    },
    'env.EDITOR': {
        pro: 'Long prompts open with your editor’s spellcheck and shortcuts.',
        con: 'The editor must be on your PATH and wait for you, or the prompt comes back empty.'
    },

    // CLAUDE.md rules
    comments: {
        pro: 'Code stays readable.',
        con: 'Fewer explanations for a beginner reading the code.'
    },
    'no-checks': {
        pro: 'Saves time and tokens, and nothing starts long processes in your environment.',
        con: 'Claude cannot catch its own mistakes, so errors reach you first.'
    },
    'no-localhost': {
        pro: 'No stray requests or windows on your machine.',
        con: 'Claude cannot confirm that a page loads or looks right unless you ask.'
    },
    radar: {
        pro: 'You hear about risks without Claude quietly changing things.',
        con: 'Issues pile up until you act on them.'
    },
    'commit-message': {
        pro: 'Saves time: a consistent message ready to paste.',
        con: 'A line on every coding reply, even when you will not commit.'
    }
};

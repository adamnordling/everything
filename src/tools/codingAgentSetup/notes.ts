/**
 * The green and red lines under each option: what turning it on gives you in plain terms (speed, tokens, safety) and
 * what it costs. They add to the description instead of repeating it. Keyed by option id.
 */

export interface Notes {
    pro: string;
    con: string;
}

export const NOTES: Readonly<Record<string, Notes>> = {
    // Behaviour
    'no-attribution': {
        pro: 'Commits and pull requests carry only your name, with no “Co-Authored-By: Claude” line to delete by hand.',
        con: 'Nobody reading the history can tell Claude helped, which some employers and open-source projects require you to disclose.'
    },
    'no-git-instructions': {
        pro: 'Saves tokens in every session: Claude is not sent a long rulebook for commits and a snapshot of your repository.',
        con: 'Claude starts without knowing your branch or changed files. It writes commit messages in its own style unless your CLAUDE.md says otherwise. Costs you nothing if you do git yourself.'
    },
    'no-bundled-skills': {
        pro: 'Each built-in skill (a ready-made workflow) has a description sent with every request. Removing them frees space, so replies cost a little less and long sessions last longer.',
        con: 'Claude stops using or suggesting those workflows by itself. You can still type their commands.'
    },
    'no-synced-skills': {
        pro: 'Skills from your claude.ai account are no longer downloaded, so their descriptions stop taking space in every request.',
        con: 'Those skills are missing in Claude Code, and ones already synced are moved to a trash folder.'
    },
    'no-connectors': {
        pro: 'Each connector (Drive, Gmail, Slack and so on) adds its tools to every request. Off saves tokens, and Claude cannot touch those accounts by accident.',
        con: 'Claude cannot read or act on anything in those services. Leave it unticked if you use them from the terminal.'
    },
    'no-artifacts': {
        pro: 'Removes one tool from every request, and nothing can be published to a web page by accident.',
        con: 'Claude cannot turn a result, such as a report, into a shareable page.'
    },
    'no-memory': {
        pro: 'Every session starts clean from your files, so an old or wrong note Claude saved cannot mislead it, and nothing about you is stored.',
        con: 'Claude forgets what it learned about you and the project, so you explain your preferences again each session. This is the biggest cost of the setting.'
    },
    'no-tips': {
        pro: 'A quieter line while Claude works. Purely cosmetic: no effect on speed or tokens.',
        con: 'You miss hints about features you may not know.'
    },
    'thinking-summaries': {
        pro: 'Shows why Claude chose an approach, so you can stop a wrong one early instead of after it finishes.',
        con: 'More text to read, and it is a short summary, not Claude’s full reasoning.'
    },
    'no-suggestions': {
        pro: 'Each grey guess is a hidden request that re-sends your whole conversation. Off saves tokens and quota, most in long sessions.',
        con: 'You lose the one-key shortcut for an obvious next prompt like “run the tests”. Typing it yourself takes a few seconds.'
    },
    'no-recap': {
        pro: 'Coming back from a break triggers a hidden request that re-sends the conversation just to write a one-line recap. Off saves that each time.',
        con: 'After a break you read back through the screen yourself to remember where you stopped.'
    },
    'no-idle-compact': {
        pro: 'Idle compaction shrinks a long chat into a summary in the background while you are away, which spends quota you did not ask to spend.',
        con: 'A long chat stays full size, so your next message costs more than after a summary, until you type /compact (it shrinks the chat) yourself. Short chats are unaffected.'
    },
    'no-duration': {
        pro: 'One line less after each reply. No effect on speed or tokens.',
        con: 'You cannot see how long a task took.'
    },
    'reduced-motion': {
        pro: 'Calmer on the eyes and better if you are sensitive to motion. No effect on speed or tokens.',
        con: 'You lose the visual sign that Claude is working, so a slow step can look frozen.'
    },
    'no-auto-compact': {
        pro: 'Normally, when the chat nears its size limit, Claude shrinks it into a summary by itself (called compacting). Off, nothing is summarised without you, and no summary request is spent.',
        con: 'When the limit is reached, Claude stops in the middle of the task until you type /compact (shrinks the chat) or /clear (starts over). If you do not know these commands, leave this unticked.'
    },
    'no-remote': {
        pro: 'No one with your claude.ai login can start or steer sessions on this computer from a browser or the phone app.',
        con: 'You cannot continue a session from your phone or another device.'
    },

    statusline: {
        pro: 'You see at a glance which model is active and how much of your 5-hour and weekly quota is used, so you can slow down before hitting a limit. It runs locally and costs no tokens.',
        con: 'Needs Node installed. The limits only appear on Pro and Max plans, after the first reply. It is a file in ~/.claude that you maintain.'
    },
    'model-effort': {
        pro: 'Switching between Sonnet and Opus keeps medium effort, so quota is not drained by a higher default.',
        con: 'Hard tasks may need /effort raised by hand. A level you saved with /effort still wins.'
    },

    // Environment
    'tool-search': {
        pro: 'Claude loads an MCP tool’s full description only when it needs it. With several MCP servers installed, that saves a lot of tokens in every request.',
        con: 'The first use of each tool in a session takes one extra step. Recent versions already do this, so ticking it often changes nothing.'
    },
    'no-fast-mode': {
        pro: 'Fast mode answers quicker at a higher price. Blocking it means you cannot switch it on by accident and pay more.',
        con: 'You cannot use fast mode when you are in a hurry.'
    },
    'no-survey': {
        pro: 'No “How is Claude doing?” pop-ups breaking your flow.',
        con: 'Anthropic gets less feedback on how Claude works for you.'
    },
    'no-cron': {
        pro: 'Claude cannot schedule prompts to run later or on a loop, which could spend your quota while you are away.',
        con: 'Repeated jobs, such as re-running a check every few minutes, must be done by hand.'
    },
    'no-summaries': {
        pro: 'When Claude runs helper agents (subagents), it makes extra requests to write progress updates. Off saves those tokens.',
        con: 'You see less of what a subagent is doing while it runs, only its final result.'
    },
    'glob-gitignore': {
        pro: 'File searches skip what is in .gitignore, such as node_modules and build output, so results stay relevant and fewer tokens are wasted.',
        con: 'Claude will not find files you have git-ignored, such as private notes or local config, unless you give the exact path.'
    },
    'no-powershell-tool': {
        pro: 'One shell for every command, so Claude does not mix Bash and PowerShell syntax. Only matters on Windows.',
        con: 'Claude cannot use PowerShell-only commands or cmdlets.'
    },
    'no-telemetry': {
        pro: 'Nothing about how you use Claude Code, and no crash reports, are sent to Anthropic.',
        con: 'Anthropic cannot see crashes you hit, so your bugs may take longer to be fixed.'
    },

    // Permissions
    'allow-git-read': {
        pro: 'Claude can check what changed without asking every time, so it works faster and you click fewer prompts. None of these commands change your files.',
        con: 'In a large repository a big diff or log is pulled into Claude’s memory and uses tokens.'
    },
    'ask-delete': {
        pro: 'Claude must ask before removing files, so a wrong delete is caught by you first.',
        con: 'More confirmation prompts when it tidies up many files, which slows those tasks down.'
    },
    'deny-recursive-delete': {
        pro: 'Blocks the commands that erase a whole folder in one go. One wrong path can destroy a project.',
        con: 'Claude cannot clear out a folder itself, such as rebuilding from scratch. You run those commands.'
    },
    'deny-windows-delete': {
        pro: 'Closes the Windows ways of erasing files, in Bash and PowerShell alike, so a wrong path cannot delete anything.',
        con: 'Claude cannot clean up files itself. It tells you which to delete. Bash rm is not covered.'
    },
    'protect-settings': {
        pro: 'Claude cannot loosen its own permissions by rewriting settings.json.',
        con: 'You edit settings yourself, including when Claude suggests a change. The pattern also blocks any command whose text mentions settings.json.'
    },
    'deny-git-write': {
        pro: 'You decide exactly what enters your history, and nothing is pushed or reset by accident.',
        con: 'Claude cannot save work for you, even a tiny fix, and tasks that need git, like opening a branch, are done by hand.'
    },
    'deny-js': {
        pro: 'Claude cannot install packages or run your build, tests or type checker. Nothing downloads or changes unexpectedly, and replies finish sooner without long test output.',
        con: 'Claude cannot test its own work, so mistakes reach you first. It also breaks the ctx7 npx mode.'
    },
    'deny-python': {
        pro: 'Only matters in Python projects. Claude cannot install Python packages or run the tests and linter, so it never changes your Python setup on its own. Each task finishes sooner, with less test output to pay for.',
        con: 'Claude normally runs tests or ruff after an edit to check itself. Blocked, it cannot see its own errors, so bugs a test run would have caught reach you instead. Pointless if you do not use Python.'
    },
    'deny-native': {
        pro: 'Only matters in Rust or Go projects. Stops builds and downloads you did not choose, and skips slow compiler output, so tasks finish sooner.',
        con: 'Claude cannot compile to see if its change builds, so errors reach you first.'
    },
    'deny-unused-tools': {
        pro: 'Each tool’s description is sent with every request. Removing seven you rarely use saves tokens every time.',
        con: 'Claude cannot edit notebooks, watch background processes, send notifications or read MCP resources. Irrelevant unless you use those.'
    },
    'deny-secrets': {
        pro: 'Passwords, keys and certificates cannot be read into the conversation, where they would be sent to Anthropic and could end up in logs.',
        con: 'Claude cannot help debug a problem inside those files. It only blocks file reading, so a shell command like cat could still show one.'
    },
    'deny-lockfiles': {
        pro: 'Lock files (the exact version lists that npm, pnpm and yarn write) are huge and meant for machines. One read can cost thousands of tokens and tells Claude almost nothing.',
        con: 'Claude cannot check an exact installed version, but package.json still works. The *.lock rule also hides Cargo.lock and similar files.'
    },
    'deny-noise': {
        pro: 'Skips folders with thousands of generated files, saving many tokens and time on every search.',
        con: 'Claude cannot read library code to see how it works. Give it the source or the docs instead.'
    },
    'block-outside-writes': {
        pro: 'Stops Claude editing files outside your project folder, such as another project or system files, by mistake.',
        con: 'Editing something elsewhere means starting Claude in that folder. Shell commands can still write outside, so it is not a complete wall.'
    },
    'no-bypass': {
        pro: 'Nobody can switch on the mode that skips every permission question, so a rushed click cannot remove all your guards.',
        con: 'You cannot run Claude fully hands-off, even inside a safe container.'
    },

    // Choices
    model: {
        pro: 'Sonnet is the cheap, fast all-rounder, so your quota lasts longest. Opus thinks hardest but is slower and uses more quota. Haiku is quickest for tiny jobs.',
        con: 'Smaller models make more mistakes on big, tricky changes, so you may redo work. “Account default” lets Anthropic choose for you.'
    },
    effortLevel: {
        pro: 'Sets how long Claude thinks before answering. Medium is a good balance: faster answers and less quota than high.',
        con: 'Lower effort can miss subtle bugs on hard tasks. Higher is slower and uses more quota.'
    },
    'permissions.defaultMode': {
        pro: 'With Plan first, Claude writes out what it will do and waits for your OK before changing anything, which prevents wrong turns.',
        con: 'One extra step per task, which feels slow for small edits. Auto and Accept edits are quicker but approve more by themselves.'
    },
    theme: {
        pro: 'Pick the one that is easy to read on your terminal’s background.',
        con: 'A mismatch, like a dark theme on a light terminal, makes some text hard to see.'
    },
    autoUpdatesChannel: {
        pro: 'Stable is about a week behind and skips releases with big bugs, which is safer for work code.',
        con: 'Stable gets new features a week late. Latest gets them first but can ship a bug that Stable avoids.'
    },
    cleanupPeriodDays: {
        pro: 'How long past sessions stay on your disk. Longer lets you resume and search old sessions.',
        con: 'Longer keeps more of your conversations, including anything you typed or pasted, on disk. Shorter deletes old sessions for good.'
    },
    tui: {
        pro: 'Fullscreen redraws without flicker and has its own scrollback, so long output is easier to follow.',
        con: 'It takes over the terminal window, so mouse selection and scrolling work differently. Classic behaves like a plain terminal.'
    },
    viewMode: {
        pro: 'Focus shows the result without each step. Verbose shows every step and tool call.',
        con: 'Focus hides steps you might want to check, and needs the fullscreen renderer. Verbose gets noisy.'
    },
    editorMode: {
        pro: 'Vim keys let you edit a prompt fast if you already use Vim.',
        con: 'If you do not know Vim, keys act as commands (press i to type), which is confusing.'
    },
    language: {
        pro: 'Claude explains in your language, which helps if English is not your first.',
        con: 'Code, commit messages and technical terms may mix languages, and answers can be slightly less accurate than in English.'
    },
    timeFormat: {
        pro: 'Times in the terminal show the way you read them.',
        con: 'Only changes how times look. No effect on speed or cost.'
    },
    'env.EDITOR': {
        pro: 'Long prompts open in your own editor, with its spellcheck and shortcuts.',
        con: 'The editor must be installed, on your PATH, and wait for you to close it, or the prompt comes back empty.'
    },

    // CLAUDE.md rules
    comments: {
        pro: 'Code stays short and readable: comments only where the reason is not obvious.',
        con: 'A beginner reading the code gets fewer explanations.'
    },
    'no-checks': {
        pro: 'Claude never starts tests, builds or installs, and never hits your dev server or opens browser scripts. Replies finish sooner, use fewer tokens (no long test output) and leave your setup untouched.',
        con: 'Claude cannot check its own work or that a page loads, so mistakes surface only when you run things yourself.'
    },
    radar: {
        pro: 'Problems Claude notices, like dead code or risky patterns, are mentioned in one line instead of silently changed, so your changes stay small.',
        con: 'A line is added to replies, and the issues pile up until you act on them.'
    },
    'commit-message': {
        pro: 'Saves you writing a commit message: one is ready to copy at the end of each change.',
        con: 'An extra line on every reply, even when you will not commit.'
    }
};

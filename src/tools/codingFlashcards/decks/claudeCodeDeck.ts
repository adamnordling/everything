import type { FlashcardDeck, FlashcardItem } from '../types';

const MINT = 'var(--accent-mint)';
const AMBER = 'var(--accent-amber)';
const SKY = 'var(--accent-sky)';
const ROSE = 'var(--accent-rose)';
const BRAND = 'var(--accent-brand)';
const VIOLET = 'var(--accent-violet)';

/** Shortcut / command card: the keycap visual is the answer, so it stays blurred until the card is flipped. */
const key = (
    id: string,
    topic: string,
    prompt: string,
    answer: string,
    keys: string[],
    caption?: string
): FlashcardItem => ({
    id,
    topic,
    prompt,
    answer,
    isHotkey: true,
    visual: { type: 'keys', keys, caption }
});

export const CLAUDE_SHORTCUTS_DECK: FlashcardDeck = {
    id: 'claude-code-shortcuts',
    category: 'ai',
    categoryLabel: 'AI Coding',
    title: 'Claude Code: Shortcuts & Commands',
    subtitle: 'Keyboard shortcuts, prompt prefixes, slash commands and CLI flags',
    cards: [
        key(
            'cc-k1',
            'Modes',
            'Which key cycles Claude Code between default, auto-accept edits and plan mode?',
            '`Shift+Tab` cycles the permission mode. Plan mode makes Claude research and propose before it edits anything.',
            ['Shift', 'Tab'],
            'cycle permission mode'
        ),
        key(
            'cc-k2',
            'Control',
            'How do you stop Claude in the middle of a response or tool call without losing the conversation?',
            '`Esc` interrupts the current action. The context is kept, so you can redirect it right away.',
            ['Esc'],
            'interrupt, keep context'
        ),
        key(
            'cc-k3',
            'Control',
            'How do you jump back to an earlier message to rewrite it or undo what Claude did since?',
            'Press `Esc` twice (or run `/rewind`) to pick an earlier message. You can restore the conversation, the code, or both.',
            ['Esc', 'Esc'],
            'rewind / checkpoints'
        ),
        key(
            'cc-k4',
            'Control',
            'What does Ctrl+C do in Claude Code?',
            'Cancels the current input or generation. Pressing it twice quits the session.',
            ['Ctrl', 'C'],
            'cancel · twice = quit'
        ),
        key(
            'cc-k5',
            'Control',
            'Which shortcut exits Claude Code on an empty prompt?',
            '`Ctrl+D` sends end-of-file and exits the session.',
            ['Ctrl', 'D'],
            'exit'
        ),
        key(
            'cc-k6',
            'Input',
            'How do you clear the terminal screen without clearing the conversation?',
            '`Ctrl+L` redraws a clean screen. The conversation and context are untouched (use `/clear` to reset those).',
            ['Ctrl', 'L'],
            'clear screen only'
        ),
        key(
            'cc-k7',
            'Input',
            'How do you search your previous prompts?',
            '`Ctrl+R` opens reverse search through prompt history. `Up`/`Down` step through it one by one.',
            ['Ctrl', 'R'],
            'search prompt history'
        ),
        key(
            'cc-k8',
            'Input',
            'How do you write a long prompt in your own editor?',
            '`Ctrl+G` opens the prompt in your `$EDITOR`. Save and close to send it back into Claude Code.',
            ['Ctrl', 'G'],
            'edit prompt in $EDITOR'
        ),
        key(
            'cc-k9',
            'Input',
            'How do you add a new line without sending the prompt?',
            '`Shift+Enter` works after `/terminal-setup`; typing `\\` then `Enter` works in every terminal.',
            ['Shift', 'Enter'],
            'or type \\ then Enter'
        ),
        key(
            'cc-k10',
            'Input',
            'How do you paste a screenshot into the prompt?',
            '`Ctrl+V` pastes an image from the clipboard (`Alt+V` on Windows). Claude can then read UI mockups or error screenshots.',
            ['Ctrl', 'V'],
            'paste image'
        ),
        key(
            'cc-k11',
            'Output',
            'How do you see the full tool output and reasoning that is normally collapsed?',
            '`Ctrl+O` toggles the verbose transcript view.',
            ['Ctrl', 'O'],
            'verbose transcript'
        ),
        key(
            'cc-k12',
            'Output',
            'A command Claude started is taking forever. How do you keep working?',
            '`Ctrl+B` moves the running bash command to the background so you can keep prompting.',
            ['Ctrl', 'B'],
            'background a command'
        ),
        key(
            'cc-k13',
            'Prefixes',
            'How do you point Claude at a specific file or folder?',
            'Type `@` and start the path: autocomplete lists matches and the file is added to context.',
            ['@', 'path'],
            'file / folder mention'
        ),
        key(
            'cc-k14',
            'Prefixes',
            'How do you run a shell command yourself and put the output into the conversation?',
            'Start the line with `!`. The command runs immediately in your shell and the output joins the context.',
            ['!', 'git status'],
            'bash mode'
        ),
        key(
            'cc-k15',
            'Prefixes',
            'How do you open the list of commands, skills and custom commands?',
            'Type `/` at the start of the prompt for the command menu.',
            ['/'],
            'slash command menu'
        ),
        key(
            'cc-s1',
            'Slash commands',
            'Which command starts a fresh conversation and frees the whole context window?',
            '`/clear` wipes the conversation. Use it between unrelated tasks.',
            ['/clear'],
            'reset context'
        ),
        key(
            'cc-s2',
            'Slash commands',
            'Which command shrinks a long conversation instead of throwing it away?',
            '`/compact` summarizes the history. Add instructions: `/compact keep the failing test names`.',
            ['/compact'],
            'summarize history'
        ),
        key(
            'cc-s3',
            'Slash commands',
            'Which command writes a starter CLAUDE.md for the repo?',
            '`/init` scans the project and drafts a `CLAUDE.md`. Trim it afterwards; shorter is better.',
            ['/init'],
            'draft CLAUDE.md'
        ),
        key(
            'cc-s4',
            'Slash commands',
            'How do you open your memory files (CLAUDE.md) for editing?',
            '`/memory` lists the loaded memory files and opens one in your editor.',
            ['/memory'],
            'edit CLAUDE.md'
        ),
        key(
            'cc-s5',
            'Slash commands',
            'How do you change allow / ask / deny rules without editing JSON?',
            '`/permissions` shows every rule and lets you add or remove them.',
            ['/permissions'],
            'manage rules'
        ),
        key(
            'cc-s6',
            'Slash commands',
            'How do you switch between Sonnet, Opus and Haiku mid-session?',
            '`/model` picks the model. Use a stronger model for planning and a faster one for routine edits.',
            ['/model'],
            'switch model'
        ),
        key(
            'cc-s7',
            'Slash commands',
            'How do you see how full the context window is?',
            '`/context` breaks down what is using the window; `/cost` shows token usage and spend.',
            ['/context'],
            'context usage'
        ),
        key(
            'cc-s8',
            'Slash commands',
            'Which command lists past conversations so you can continue one?',
            '`/resume` opens the session picker for this project.',
            ['/resume'],
            'reopen a session'
        ),
        key(
            'cc-s9',
            'Slash commands',
            'Where do you create and manage subagents interactively?',
            '`/agents` lists, creates and edits subagents (stored in `.claude/agents/`).',
            ['/agents'],
            'subagents'
        ),
        key(
            'cc-s10',
            'Slash commands',
            'Where do you set up hooks without hand-writing JSON?',
            '`/hooks` shows configured hooks and lets you add them for tool and lifecycle events.',
            ['/hooks'],
            'automation hooks'
        ),
        key(
            'cc-s11',
            'Slash commands',
            'How do you check and manage connected MCP servers?',
            '`/mcp` shows server status, tools and authentication.',
            ['/mcp'],
            'MCP servers'
        ),
        key(
            'cc-s12',
            'Slash commands',
            'Which command fixes Shift+Enter and other terminal quirks?',
            '`/terminal-setup` installs the key bindings for supported terminals.',
            ['/terminal-setup'],
            'newline key binding'
        ),
        key(
            'cc-s13',
            'Slash commands',
            'Something feels broken. Which command checks your installation?',
            '`/doctor` diagnoses the install, settings and updates.',
            ['/doctor'],
            'diagnose install'
        ),
        key(
            'cc-s14',
            'Slash commands',
            'How do you let Claude work in another folder as well?',
            '`/add-dir <path>` adds an extra working directory to the session.',
            ['/add-dir'],
            'extra directory'
        ),
        key(
            'cc-c1',
            'CLI',
            'How do you run Claude Code once, non-interactively, and print the answer?',
            '`claude -p "prompt"` prints the result and exits. Pipe input in: `git diff | claude -p "review this"`.',
            ['claude', '-p'],
            'print mode / scripts'
        ),
        key(
            'cc-c2',
            'CLI',
            'How do you continue the most recent conversation in this folder?',
            '`claude -c` continues the latest session; `claude -r` lets you pick one to resume.',
            ['claude', '-c'],
            'continue last session'
        )
    ]
};

export const CLAUDE_CODE_DECK: FlashcardDeck = {
    id: 'claude-code-concepts',
    category: 'ai',
    categoryLabel: 'AI Coding',
    title: 'Claude Code: Concepts & Workflow',
    subtitle: 'Memory, settings, permissions, plan mode, subagents, skills, hooks, MCP and good habits',
    cards: [
        {
            id: 'cc-1',
            topic: 'Memory',
            prompt: 'Where does Claude Code read CLAUDE.md from, and in what scope?',
            answer: 'User: `~/.claude/CLAUDE.md` (all projects). Project: `./CLAUDE.md` or `.claude/CLAUDE.md` (shared via git). Subfolder files load on demand when Claude works there. Personal project notes go in `CLAUDE.local.md`.',
            visual: {
                type: 'triad',
                label: 'CLAUDE.md scopes',
                items: [
                    { title: 'User', sub: '~/.claude', color: SKY },
                    { title: 'Project', sub: './CLAUDE.md', color: MINT },
                    { title: 'Subfolder', sub: 'loads on demand', color: AMBER }
                ]
            }
        },
        {
            id: 'cc-2',
            topic: 'Memory',
            prompt: 'What makes a good CLAUDE.md?',
            answer: 'Short and specific: real commands, architecture notes and rules Claude cannot guess from the code. Under ~200 lines. Move detail to `.claude/rules/` files or `@imports` so it only loads when needed.',
            visual: {
                type: 'compare',
                label: 'Good vs bad CLAUDE.md',
                left: { title: 'Bloated', lines: ['500 lines, vague advice', 'Claude ignores half'], color: ROSE },
                right: { title: 'Focused', lines: ['Commands + gotchas', 'Detail in rules/'], color: MINT }
            }
        },
        {
            id: 'cc-3',
            topic: 'Settings',
            prompt: 'Which settings.json wins when several exist?',
            answer: 'More specific beats more general: managed policy > command-line flags > `.claude/settings.local.json` (yours, git-ignored) > `.claude/settings.json` (team, committed) > `~/.claude/settings.json` (user defaults).',
            visual: {
                type: 'pipeline',
                label: 'Settings precedence',
                steps: [
                    { title: 'User', sub: '~/.claude', color: SKY },
                    { title: 'Project', sub: 'committed', color: MINT },
                    { title: 'Local', sub: 'git-ignored', color: AMBER }
                ]
            }
        },
        {
            id: 'cc-4',
            topic: 'Permissions',
            prompt: 'How do allow, ask and deny rules combine?',
            answer: 'Deny always wins, then ask, then allow. Patterns look like `Bash(npm run *)` or `Read(**/.env)`. Anything not matched falls back to the current permission mode.',
            visual: {
                type: 'triad',
                label: 'Permission rule order',
                items: [
                    { title: 'deny', sub: 'checked first', color: ROSE },
                    { title: 'ask', sub: 'prompts you', color: AMBER },
                    { title: 'allow', sub: 'runs silently', color: MINT }
                ]
            }
        },
        {
            id: 'cc-5',
            topic: 'Permissions',
            prompt: 'How do you stop Claude from ever reading secrets such as .env files?',
            answer: 'Add deny rules: `"deny": ["Read(**/.env)", "Read(**/.env.*)", "Read(**/*.pem)"]`. Rules block the tool call itself, which is stronger than asking nicely in CLAUDE.md.',
            visual: {
                type: 'compare',
                label: 'Instruction vs deny rule',
                left: { title: 'CLAUDE.md note', lines: ['"Do not read .env"', 'Can be ignored'], color: AMBER },
                right: { title: 'deny rule', lines: ['Read(**/.env)', 'Enforced by the tool'], color: MINT }
            }
        },
        {
            id: 'cc-6',
            topic: 'Modes',
            prompt: 'What are the permission modes?',
            answer: '`default` asks before edits and commands. `acceptEdits` auto-approves file edits. `plan` is read-only: Claude researches and proposes. `bypassPermissions` skips every prompt and is only safe in a sandbox or container.',
            visual: {
                type: 'grid4',
                label: 'Permission modes',
                items: [
                    { title: 'default', sub: 'asks first', color: SKY },
                    { title: 'acceptEdits', sub: 'edits auto-approved', color: MINT },
                    { title: 'plan', sub: 'read-only, proposes', color: AMBER },
                    { title: 'bypass', sub: 'sandbox only!', color: ROSE }
                ]
            }
        },
        {
            id: 'cc-7',
            topic: 'Workflow',
            prompt: 'What is the reliable loop for a non-trivial change?',
            answer: 'Explore (read the code), Plan (plan mode, review it), Implement (let it edit), Verify (run tests/lint), then commit. Skipping the plan is how you get confident changes in the wrong place.',
            visual: {
                type: 'pipeline',
                label: 'Explore, plan, build, verify',
                steps: [
                    { title: 'Explore', sub: 'read code', color: SKY },
                    { title: 'Plan', sub: 'approve it', color: AMBER },
                    { title: 'Build', sub: 'edit', color: BRAND },
                    { title: 'Verify', sub: 'tests', color: MINT }
                ]
            }
        },
        {
            id: 'cc-8',
            topic: 'Workflow',
            prompt: 'What should every prompt for a feature or bug contain?',
            answer: 'A goal, the constraints (files, patterns, what not to touch), and a way to check success: a failing test, a command, an expected output. Claude works best when it can verify itself.',
            visual: {
                type: 'triad',
                label: 'Prompt anatomy',
                items: [
                    { title: 'Goal', sub: 'what and why', color: SKY },
                    { title: 'Constraints', sub: 'scope, style', color: AMBER },
                    { title: 'Verify', sub: 'test / command', color: MINT }
                ]
            }
        },
        {
            id: 'cc-9',
            topic: 'Context',
            prompt: '/clear vs /compact: when do you use which?',
            answer: '`/clear` between unrelated tasks (fresh context, nothing carried over). `/compact` mid-task to keep the thread but shrink it; give it instructions about what must survive.',
            visual: {
                type: 'compare',
                label: 'clear vs compact',
                left: { title: '/clear', lines: ['New task, empty context', 'Fast and cheap'], color: SKY },
                right: { title: '/compact', lines: ['Same task, summarized', 'Keeps key decisions'], color: MINT }
            }
        },
        {
            id: 'cc-10',
            topic: 'Context',
            prompt: 'Why do long sessions get worse?',
            answer: 'The context window fills with old output, failed attempts and file dumps. Quality drops and cost rises. Keep sessions to one task, clear often, and delegate noisy research to subagents.',
            visual: {
                type: 'pipeline',
                label: 'Context fills up',
                steps: [
                    { title: 'Fresh', sub: 'sharp', color: MINT },
                    { title: 'Busy', sub: 'noisy', color: AMBER },
                    { title: 'Full', sub: 'forgets', color: ROSE }
                ]
            }
        },
        {
            id: 'cc-11',
            topic: 'Subagents',
            prompt: 'What is a subagent and why use one?',
            answer: 'A specialist with its own context window, prompt and tool list, defined in `.claude/agents/name.md`. It does the noisy work (search, review) and returns only a summary, keeping your main context clean.',
            visual: {
                type: 'compare',
                label: 'Main agent vs subagent',
                left: { title: 'Main session', lines: ['Your conversation', 'Gets the summary'], color: BRAND },
                right: { title: 'Subagent', lines: ['Own fresh context', 'Reads 50 files, reports'], color: VIOLET }
            }
        },
        {
            id: 'cc-12',
            topic: 'Skills',
            prompt: 'Skill vs CLAUDE.md: what is the difference?',
            answer: 'CLAUDE.md is always loaded. A skill (`.claude/skills/<name>/SKILL.md`) costs almost nothing until Claude decides it is relevant from its description, then it loads the full instructions and any bundled scripts.',
            visual: {
                type: 'compare',
                label: 'CLAUDE.md vs Skill',
                left: { title: 'CLAUDE.md', lines: ['Loaded every session', 'Always costs tokens'], color: AMBER },
                right: { title: 'Skill', lines: ['Loaded when relevant', 'Description is the trigger'], color: MINT }
            }
        },
        {
            id: 'cc-13',
            topic: 'Skills',
            prompt: 'What is the most important line of a SKILL.md?',
            answer: 'The `description` in the frontmatter. It is how Claude decides to load the skill, so state what it does and when to use it. A vague description means the skill never triggers.',
            visual: {
                type: 'pipeline',
                label: 'Skill loading',
                steps: [
                    { title: 'Request', sub: 'your prompt', color: SKY },
                    { title: 'Match', sub: 'description', color: AMBER },
                    { title: 'Load', sub: 'full SKILL.md', color: MINT }
                ]
            }
        },
        {
            id: 'cc-14',
            topic: 'Hooks',
            prompt: 'What are hooks and how do they differ from instructions?',
            answer: 'Hooks are shell commands run by Claude Code itself on events (PreToolUse, PostToolUse, UserPromptSubmit, Stop, SessionStart). They are deterministic: use them for format-on-save, blocking commands or notifications, not "please remember to".',
            visual: {
                type: 'pipeline',
                label: 'Hook flow',
                steps: [
                    { title: 'Event', sub: 'PostToolUse', color: SKY },
                    { title: 'Match', sub: 'Edit|Write', color: AMBER },
                    { title: 'Command', sub: 'your script', color: BRAND },
                    { title: 'Exit', sub: '2 = block', color: MINT }
                ]
            }
        },
        {
            id: 'cc-15',
            topic: 'Hooks',
            prompt: 'How can a PreToolUse hook block a dangerous command?',
            answer: 'The hook receives the planned tool call as JSON on stdin. Exit with code `2` and print a reason to stderr: the call is blocked and Claude sees the reason.',
            visual: {
                type: 'pipeline',
                label: 'Blocking hook',
                steps: [
                    { title: 'Tool call', sub: 'rm -rf', color: AMBER },
                    { title: 'Hook', sub: 'checks JSON', color: BRAND },
                    { title: 'Exit 2', sub: 'blocked', color: ROSE }
                ]
            }
        },
        {
            id: 'cc-16',
            topic: 'MCP',
            prompt: 'What is MCP and how do you add a server?',
            answer: 'The Model Context Protocol connects Claude to tools and data (docs, browsers, databases). Add one with `claude mcp add <name> -- <command>`; project servers live in `.mcp.json` so the team shares them.',
            visual: {
                type: 'pipeline',
                label: 'MCP connection',
                steps: [
                    { title: 'Claude', sub: 'asks a tool', color: BRAND },
                    { title: 'MCP server', sub: 'local / remote', color: VIOLET },
                    { title: 'Service', sub: 'docs, DB, web', color: MINT }
                ]
            }
        },
        {
            id: 'cc-17',
            topic: 'MCP',
            prompt: 'What are the three MCP scopes?',
            answer: '`local` (just you, this project), `project` (committed in `.mcp.json`, shared with the team), `user` (you, every project). Choose with `claude mcp add --scope`.',
            visual: {
                type: 'triad',
                label: 'MCP scopes',
                items: [
                    { title: 'local', sub: 'you + project', color: SKY },
                    { title: 'project', sub: '.mcp.json', color: MINT },
                    { title: 'user', sub: 'all projects', color: AMBER }
                ]
            }
        },
        {
            id: 'cc-18',
            topic: 'Automation',
            prompt: 'How do you use Claude Code inside scripts and CI?',
            answer: 'Print mode: `claude -p "prompt"` runs once and exits. Add `--output-format json` for machine-readable output and pipe data in with `|`. Restrict it with `--allowedTools` in unattended runs.',
            visual: {
                type: 'pipeline',
                label: 'Headless pipeline',
                steps: [
                    { title: 'git diff', sub: 'input', color: SKY },
                    { title: 'claude -p', sub: 'prompt', color: BRAND },
                    { title: 'JSON', sub: 'output', color: MINT }
                ]
            }
        },
        {
            id: 'cc-19',
            topic: 'Parallel',
            prompt: 'How do you run several Claude sessions on one repo without conflicts?',
            answer: 'Use git worktrees: `git worktree add ../feature-x -b feature-x`, then start `claude` in each folder. Every session edits its own checkout of its own branch.',
            visual: {
                type: 'triad',
                label: 'Worktrees',
                items: [
                    { title: 'main', sub: 'session 1', color: SKY },
                    { title: 'feature-x', sub: 'session 2', color: MINT },
                    { title: 'bugfix-y', sub: 'session 3', color: AMBER }
                ]
            }
        },
        {
            id: 'cc-20',
            topic: 'Safety',
            prompt: 'When is --dangerously-skip-permissions acceptable?',
            answer: 'Only in a throwaway container or VM with no secrets and no access to anything you care about. On your normal machine, prefer allow rules for the exact commands you trust.',
            visual: {
                type: 'compare',
                label: 'Bypass vs allow rules',
                left: { title: 'Skip permissions', lines: ['Everything runs', 'Sandbox only'], color: ROSE },
                right: { title: 'Allow rules', lines: ['Named commands only', 'Safe daily driver'], color: MINT }
            }
        },
        {
            id: 'cc-21',
            topic: 'Safety',
            prompt: 'Claude made a mess of several files. How do you get back?',
            answer: 'Press `Esc` twice or run `/rewind` to restore code and conversation to an earlier checkpoint. For anything bigger, commit often so git is your safety net (checkpoints do not track shell side effects).',
            visual: {
                type: 'pipeline',
                label: 'Undo options',
                steps: [
                    { title: 'Esc Esc', sub: 'checkpoint', color: AMBER },
                    { title: 'git diff', sub: 'review', color: SKY },
                    { title: 'git restore', sub: 'revert', color: MINT }
                ]
            }
        },
        {
            id: 'cc-22',
            topic: 'Models',
            prompt: 'How do you pick a model for the job?',
            answer: 'Use a stronger model (Opus) for architecture, planning and hard debugging, and a faster one (Sonnet or Haiku) for routine edits and searches. Switch any time with `/model`.',
            visual: {
                type: 'triad',
                label: 'Model choice',
                items: [
                    { title: 'Opus', sub: 'plan, hard bugs', color: VIOLET },
                    { title: 'Sonnet', sub: 'daily coding', color: MINT },
                    { title: 'Haiku', sub: 'fast and cheap', color: SKY }
                ]
            }
        },
        {
            id: 'cc-23',
            topic: 'Plugins',
            prompt: 'What is a plugin?',
            answer: 'A shareable bundle of slash commands, subagents, skills, hooks and MCP servers installed from a marketplace with `/plugin`. Use them to share a whole team setup in one install.',
            visual: {
                type: 'grid4',
                label: 'Plugin contents',
                items: [
                    { title: 'Commands', sub: '/your-command', color: SKY },
                    { title: 'Subagents', sub: 'specialists', color: VIOLET },
                    { title: 'Skills + hooks', sub: 'workflows', color: MINT },
                    { title: 'MCP servers', sub: 'tools and data', color: AMBER }
                ]
            }
        },
        {
            id: 'cc-24',
            topic: 'Rules',
            prompt: 'What are .claude/rules files?',
            answer: 'Small markdown files that load alongside CLAUDE.md. Give one a `paths:` frontmatter and it only loads when Claude touches matching files, e.g. testing rules only for `**/*.test.ts`.',
            visual: {
                type: 'compare',
                label: 'Always vs path-scoped',
                left: { title: 'CLAUDE.md', lines: ['Always loaded', 'Keep it short'], color: AMBER },
                right: { title: 'rules/*.md', lines: ['paths: **/*.test.ts', 'Loads only when relevant'], color: MINT }
            }
        }
    ]
};

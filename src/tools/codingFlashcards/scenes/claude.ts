import { art, cols, flow, seq, term, type Scene } from './kit';

export const CLAUDE_SHORTCUT_SCENES: Record<string, Scene> = {
    'cc-k1': art(
        '> add a login page\n  ‹default›: asks before edits',
        '  ‹⏵⏵ accept edits on›',
        '  ‹⏸ plan mode on›: reads and proposes only',
        '  default again'
    ),
    'cc-k2': term(
        '> refactor the parser',
        '● Editing parser.ts …',
        '‹⎿ Interrupted by user›',
        '> keep the old function names',
        '● Understood, continuing with that.'
    ),
    'cc-k3': term(
        '> add auth',
        '● edited 6 files',
        '‹Rewind to…›',
        '  ❯ add auth',
        '‹Restore›: code and conversation',
        '> add auth, using the existing middleware'
    ),
    'cc-k4': term('> a half typed prom', '> ‹▏›                      # input cleared', '‹Press again to exit›', '$ ▏'),
    'cc-k5': term('> ▏                        # prompt is empty', '‹end of input›', 'Goodbye', '$ ▏'),
    'cc-k6': term(
        '● …a very long screen of output…',
        '● …more output…',
        '‹screen redrawn›',
        '> ▏',
        '# Claude still remembers everything'
    ),
    'cc-k7': term(
        '> ▏',
        '‹(reverse-i-search)› "test":',
        '  run the failing test again',
        '‹older match›:',
        '  write tests for the parser'
    ),
    'cc-k8': art(
        '> fix the bu▏',
        '┌ your $EDITOR ──────────────┐\n│ Fix the bug where …        │\n│ - keep the public API      │\n│ - add a test               │\n└────────────────────────────┘',
        '> ‹Fix the bug where …\n  - keep the public API\n  - add a test›'
    ),
    'cc-k9': term('> first line▏', '‹new line, not sent›', '> first line', '  second line▏'),
    'cc-k10': art(
        'clipboard: screenshot of the error',
        '> ‹[Image #1]› why does this happen?',
        '● The dialog shows a null reference in …'
    ),
    'cc-k11': term(
        '● Bash(npm test)',
        '  ⎿  +212 lines (collapsed)',
        '‹verbose transcript›',
        '  ✓ adds two numbers',
        '  ✗ handles empty input …'
    ),
    'cc-k12': term(
        '● Bash(npm run dev)',
        '  Running…',
        '‹⎿ moved to background›',
        '> meanwhile, update the README▏',
        '● Editing README.md'
    ),
    'cc-k13': art(
        '> explain ‹@›',
        '> explain @src/to\n   ‹src/tools/›\n    src/toast.ts',
        '> explain ‹@src/tools/›\n● Read (added to context)'
    ),
    'cc-k14': term('> ‹!›git status', 'On branch main', ' M src/app.ts', '# Claude can now see that output'),
    'cc-k15': art(
        '> ‹/›',
        '> /\n  /clear      /compact\n  /model      /init\n  your skills and commands',
        '> /com‹pact›'
    ),
    'cc-s1': term(
        'context ▓▓▓▓▓▓▓▓░░ 80%',
        '> ‹/clear›',
        'context ░░░░░░░░░░ 0%',
        '# new conversation, CLAUDE.md loads again'
    ),
    'cc-s2': term(
        'context ▓▓▓▓▓▓▓▓░░ 80%',
        '> ‹/compact› keep the failing test names',
        '● summarised',
        'context ▓▓░░░░░░░░ 20%'
    ),
    'cc-s3': term('> ‹/init›', '● reading package.json, src/ …', '● Write(CLAUDE.md)', '# now trim it'),
    'cc-s4': term('> ‹/memory›', '  ❯ ./CLAUDE.md', '    ~/.claude/CLAUDE.md', '# opens in your editor'),
    'cc-s5': term(
        '> ‹/permissions›',
        '  Allow   Bash(npm run test *)',
        '  Ask     Bash(git push *)',
        '  Deny    Read(**/.env)',
        '  + add a new rule…'
    ),
    'cc-s6': term('> ‹/model›', '  ❯ Opus     deeper work', '    Sonnet   everyday', '    Haiku    quick'),
    'cc-s7': term(
        '> ‹/context›',
        '  system + tools  ▓▓',
        '  files read      ▓▓▓▓▓',
        '  messages        ▓▓▓',
        '  free            ░░░░░░░░░░'
    ),
    'cc-s8': term(
        '> ‹/resume›',
        '  ❯ yesterday  fix the flaky test',
        '    Monday     add dark mode',
        '# conversation restored'
    ),
    'cc-s9': term('> ‹/agents›', '  code-reviewer     project', '  + create new agent', '# saved in .claude/agents/'),
    'cc-s10': term('> ‹/hooks›', '  PreToolUse', '  PostToolUse   (format after edit)', '  Stop', '  + add hook'),
    'cc-s11': term('> ‹/mcp›', '  ✔ docs       connected, 3 tools', '  ✖ database   needs login', '  authenticate…'),
    'cc-s12': term(
        '# Shift+Enter sends instead of new line',
        '> ‹/terminal-setup›',
        '● key binding installed',
        '> line one',
        '  line two'
    ),
    'cc-s13': term(
        '> ‹/doctor›',
        '✔ installation',
        '✔ version up to date',
        '✖ invalid settings.json, line 4',
        '# fix and run again'
    ),
    'cc-s14': term(
        '> read ../shared/types.ts',
        '● outside the working directory',
        '> ‹/add-dir› ../shared',
        '● Read(../shared/types.ts) ✔'
    ),
    'cc-c1': term(
        '$ claude ‹-p› "what does this repo do?"',
        'It is a Vite app with …',
        '$ git diff | claude -p "review this"',
        '1. Possible null in …',
        '$ ▏                          # it exited'
    ),
    'cc-c2': term(
        '$ claude ‹-c›',
        '● continuing: “fix the flaky test”',
        '$ claude ‹-r›',
        '  ❯ pick a session from the list'
    )
};

export const CLAUDE_SCENES: Record<string, Scene> = {
    'cc-1': art(
        '~‹/.claude/CLAUDE.md›        you, every project',
        '‹./CLAUDE.md›                team, in git',
        '‹./CLAUDE.local.md›          you, this project',
        '‹./api/CLAUDE.md›            loaded when working there'
    ),
    'cc-2': term(
        '✖ “Write clean, high quality code.”',
        '✔ Test: npm run test -- <file>',
        '✔ Tools live in src/tools/<name>/',
        '✔ Never edit generated/**',
        '# grows too long? → .claude/rules/ or @imports'
    ),
    'cc-3': flow(
        '‹managed policy› | strongest',
        'command line flags |',
        '.claude/settings.local.json | yours, git ignored',
        '.claude/settings.json | team',
        '~/.claude/settings.json | your defaults, weakest'
    ),
    'cc-4': term(
        'allow: Bash(git *)   deny: Bash(git push *)',
        '● Bash(git status)        → ‹allow›',
        '● Bash(git push origin)   → ‹deny wins›',
        'ask: Bash(rm *)',
        '● Bash(rm a.txt)          → ‹asks›',
        '● Bash(curl …)  no rule   → permission mode'
    ),
    'cc-5': term(
        '"deny": ["Read(**/.env)", "Read(**/*.pem)"]',
        '> what is in .env?',
        '● Read(.env)',
        '‹⎿ Blocked by a deny rule›',
        '# a sentence in CLAUDE.md is only a request'
    ),
    'cc-6': cols(
        'Mode|Edits|Commands',
        'default | asks | asks',
        'acceptEdits | ‹auto› | asks',
        'plan | ‹none› | read only',
        'bypassPermissions | ‹auto› | ‹auto›: sandbox only'
    ),
    'cc-7': flow(
        '‹Explore› | “read how auth works, change nothing”',
        '‹Plan› | review it, correct it',
        '‹Implement› |',
        '‹Verify› | tests, lint',
        '‹Commit› |'
    ),
    'cc-8': term(
        '✖ > fix the login bug',
        '✔ > Login fails after token refresh.      ‹goal›',
        '    Only touch src/auth/, keep the API.   ‹limits›',
        '    Done when auth.test.ts passes.        ‹check›',
        '● runs the test, fails, fixes, ‹passes›'
    ),
    'cc-9': art(
        'task A done ▓▓▓▓▓▓▓░░\nstarting unrelated task B → ‹/clear› → ░░░░░░░░░',
        'halfway in a long task ▓▓▓▓▓▓▓▓░\n‹/compact› keep the decisions → ▓▓░░░░░░░',
        'clear = forget\ncompact = shrink, same thread'
    ),
    'cc-10': art(
        'context ▓▓░░░░░░░░   sharp',
        'context ▓▓▓▓▓▓░░░░   old logs, dead ends',
        'context ▓▓▓▓▓▓▓▓▓▓   ‹forgets, confuses, costs›',
        'one task per session\nnoisy search → ‹subagent›'
    ),
    'cc-11': seq(
        'You|Main Claude|Subagent',
        '0>1 where is rate limiting done?',
        '1>2 search the repo',
        '2: reads 40 files in ‹its own› context',
        '2>1 3 line summary',
        '1>0 answer, main context stays small'
    ),
    'cc-12': art(
        'session start\n‹CLAUDE.md› ▓▓▓▓  always loaded\nskills: names + descriptions ░',
        '> deploy this\nmatches the description of ‹deploy›',
        'now load .claude/skills/deploy/‹SKILL.md›\nand its scripts'
    ),
    'cc-13': term(
        '---',
        'name: release-notes',
        'description: ‹Writes release notes from git log.›',
        '  ‹Use when preparing a release.›',
        '---',
        '✖ description: helps with stuff    # never picked'
    ),
    'cc-14': seq(
        'Claude|Claude Code|Your hook',
        '0>1 wants to edit app.ts',
        '1>2 PreToolUse',
        '2>1 ok',
        '1: edit happens',
        '1>2 PostToolUse: prettier app.ts',
        '2: runs ‹every time›, no memory needed'
    ),
    'cc-15': seq(
        'Claude|Claude Code|Hook script',
        '0>1 Bash(rm -rf build/ /)',
        '1>2 JSON on ‹stdin›',
        '2: matches a dangerous pattern',
        '2>1 ‹exit 2› + reason on stderr',
        '1>0 blocked: “rm -rf on / not allowed”',
        '0: picks another way'
    ),
    'cc-16': term(
        '$ claude mcp add docs -- npx docs-server',
        'Added server docs',
        '> /mcp',
        '‹✔ docs› connected: search, fetch',
        '# project servers: .mcp.json, shared in git'
    ),
    'cc-17': cols(
        'Scope|Who|Projects',
        '‹local› | just you | this one',
        '‹project› (.mcp.json) | the team | this one',
        '‹user› | just you | all of them'
    ),
    'cc-18': term(
        '$ claude ‹-p› "list TODOs" ‹--output-format json›',
        '{"type":"result","result":"…"}',
        '$ git diff main | claude -p "review" \\',
        '    ‹--allowedTools› "Read,Grep"',
        '# in CI: runs once, prints, exits'
    ),
    'cc-19': art(
        'repo/            main',
        '$ git worktree add ../feature-x -b feature-x',
        'repo/            main        ‹claude #1›\n../feature-x/    feature-x   ‹claude #2›',
        'two checkouts, one history, no collisions'
    ),
    'cc-20': art(
        'your laptop: keys, mail, photos\n‹--dangerously-skip-permissions› ✖',
        'throwaway container\nno secrets, no network to anything you value\n‹ok›',
        'on the laptop instead:\nallow rules for exact commands'
    ),
    'cc-21': term(
        '● edited 9 files      # not what you wanted',
        '> ‹/rewind›',
        '  restore code and conversation → done',
        '# a command ran a DB migration:',
        'checkpoints ‹cannot undo› that',
        '$ git restore .     # commit often'
    ),
    'cc-22': cols(
        'Task|Model',
        'architecture, planning | ‹Opus›',
        'hard bug | ‹Opus›',
        'routine edits | ‹Sonnet›',
        'searches, small chores | ‹Haiku›'
    ),
    'cc-23': art(
        'commands + agents + skills + hooks + MCP',
        '= one ‹plugin›',
        '> /plugin install team-setup\nthe whole team has the same tools'
    ),
    'cc-24': term(
        '# .claude/rules/testing.md',
        '---',
        'paths: ["**/*.test.ts"]',
        '---',
        'Use describe/it, no snapshots.',
        '# editing app.ts      → not loaded',
        '# editing app.test.ts → ‹loaded›'
    )
};

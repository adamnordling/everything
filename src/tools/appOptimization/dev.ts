// More code editors, to sit beside the five from the old IDE hub.
import { group } from './games';
import type { App } from './apps';

export const MORE_EDITORS: App[] = [
    {
        id: 'sublime',
        category: 'editors',
        name: 'Sublime Text',
        tier: 'A-',
        price: '$99 licence, free to evaluate',
        url: 'https://www.sublimetext.com/',
        verdict:
            'The fastest graphical editor for huge files and quick edits. Language support is thinner than VS Code unless you add packages.',
        usedBy: 'Developers who keep a very light second editor beside an IDE, and anyone who opens logs and data files too big for other editors.',
        good: [
            'Opens enormous files without freezing',
            'Multiple selections and Goto Anything are still best in class',
            'Starts instantly'
        ],
        bad: ['Paid licence', 'Language servers and AI are bolt-on packages', 'Smaller community than VS Code'],
        facts: [
            ['Engine', 'Native C++'],
            ['Idle memory', 'About 100–200 MB'],
            ['Cold start', 'Instant'],
            ['Telemetry', 'Update check only'],
            ['Learning curve', 'Low']
        ],
        settings: () => [
            ...group('Setup', [
                ['Package Control', 'Installed', 'The way to add packages.'],
                ['LSP package and a language server', 'Installed', 'Gives completion and errors for your language.'],
                ['Update check', 'Off if you don’t want it', 'Set "update_check": false.']
            ]),
            ...group('Preferences', [
                ['Trim trailing white space on save', 'all'],
                ['Ensure newline at end of file', 'On'],
                ['Hot exit', 'On', 'Unsaved files return after a crash.']
            ])
        ],
        tips: [
            'Ctrl+P jumps to any file, Ctrl+Shift+P opens the command palette.',
            'Ctrl+D selects the next match, Alt+F3 selects every match.',
            'Ctrl+Shift+F searches the whole project.'
        ],
        config: {
            title: 'Preferences.sublime-settings',
            code: '{\n    "update_check": false,\n    "trim_trailing_white_space_on_save": "all",\n    "ensure_newline_at_eof_on_save": true,\n    "hot_exit": true\n}'
        }
    },
    {
        id: 'helix',
        category: 'editors',
        name: 'Helix',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://helix-editor.com/',
        verdict:
            'A modal terminal editor with language servers and syntax parsing built in. Almost no config, but no plugin system yet.',
        usedBy: 'People who like Vim-style editing but don’t want to maintain a config file.',
        good: [
            'Language servers and tree-sitter work out of the box',
            'Very light and fast',
            'Multiple cursors built in'
        ],
        bad: ['No plugin system yet', 'Selection-first editing differs from Vim', 'Fewer integrations than Neovim'],
        facts: [
            ['Engine', 'Rust, terminal'],
            ['Idle memory', 'About 30–60 MB'],
            ['Cold start', 'Instant'],
            ['Telemetry', 'None'],
            ['Learning curve', 'Steep']
        ],
        settings: () => [
            ...group('Setup', [
                ['Language servers', 'Installed for your languages', 'Run hx --health to see what is missing.'],
                ['Theme', 'One you can read for hours']
            ]),
            ...group('config.toml', [
                ['Relative line numbers', 'On'],
                ['Cursor line', 'On'],
                ['Inlay hints', 'On']
            ])
        ],
        tips: [
            'hx --health lists every missing language server.',
            'Press Space for the command menu.',
            'Run hx --tutor for the built-in tutorial.'
        ],
        config: {
            title: 'config.toml',
            code: 'theme = "catppuccin_mocha"\n\n[editor]\nline-number = "relative"\ncursorline = true\nbufferline = "multiple"\n\n[editor.lsp]\ndisplay-inlay-hints = true'
        }
    },
    {
        id: 'vscodium',
        category: 'editors',
        name: 'VSCodium',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://vscodium.com/',
        verdict:
            'VS Code built from source without Microsoft’s telemetry and branding. Some Microsoft extensions don’t work.',
        usedBy: 'Developers who want VS Code but not its telemetry or licence.',
        good: ['No telemetry or Microsoft branding', 'Same editor and most extensions'],
        bad: [
            'Uses the Open VSX marketplace, which has fewer extensions',
            'Microsoft’s Remote, Pylance and C# Dev Kit extensions are not available'
        ],
        facts: [
            ['Engine', 'Electron'],
            ['Idle memory', 'About 400–700 MB'],
            ['Cold start', 'A few seconds'],
            ['Telemetry', 'None'],
            ['Learning curve', 'Low']
        ],
        settings: () => [
            [
                'Extensions that need the Microsoft marketplace',
                'Replaced',
                'Use basedpyright or Pyright instead of Pylance, clangd instead of Microsoft C/C++.'
            ],
            ['Format on save', 'On'],
            ['Minimap', 'Off'],
            ['Extensions you don’t use', 'Disabled']
        ],
        tips: [
            'Check an extension is on Open VSX before you depend on it.',
            'Settings sync is not available: keep your settings.json in a git repository.'
        ]
    },
    {
        id: 'emacs',
        category: 'editors',
        name: 'Emacs',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://www.gnu.org/software/emacs/',
        verdict:
            'More a programmable environment than an editor. Unmatched for Org mode and Magit, but it takes a long time to learn.',
        usedBy: 'Long-time Unix users, researchers and writers who live in Org mode and Magit.',
        good: ['Org mode and Magit have no equal', 'Changeable while it runs', 'Decades of packages'],
        bad: [
            'Steep learning curve',
            'Slow startup with a big config unless you use the daemon',
            'Unusual key bindings'
        ],
        facts: [
            ['Engine', 'Lisp, native'],
            ['Idle memory', 'About 80–200 MB'],
            ['Cold start', 'Slow with a big config'],
            ['Telemetry', 'None'],
            ['Learning curve', 'Very steep']
        ],
        settings: () => [
            ['Starter configuration', 'Doom Emacs or Spacemacs', 'A tested config beats building one from nothing.'],
            ['Native compilation', 'On', 'Emacs 28 and later compile packages to machine code.'],
            ['Daemon mode', 'emacs --daemon, then emacsclient', 'Makes opening a file instant.'],
            ['Garbage-collection threshold', 'Raised during startup', 'Cuts startup time with a big config.']
        ],
        tips: [
            'Use Org mode for notes and tasks: it is the reason many people stay.',
            'Magit makes git faster than the command line.',
            'C-h k tells you what any key does.'
        ]
    },
    {
        id: 'visualstudio',
        category: 'editors',
        name: 'Visual Studio',
        tier: 'A',
        price: 'Community free, others paid',
        url: 'https://visualstudio.microsoft.com/',
        verdict:
            'The full IDE for C#, .NET and C++ on Windows, with the best debugger in the list and the heaviest install.',
        usedBy: 'C# and .NET developers, C++ and game developers (Unreal, Unity) on Windows.',
        good: ['The best debugger and profiler here', 'Complete .NET and C++ tooling', 'Free Community edition'],
        bad: ['Windows only: the Mac version was retired in 2024', 'Huge install', 'Slow on large solutions'],
        facts: [
            ['Engine', 'Native and .NET'],
            ['Idle memory', 'About 0.5–1.5 GB'],
            ['Cold start', '10–30 seconds'],
            ['Telemetry', 'On by default'],
            ['Learning curve', 'Medium']
        ],
        os: ['windows'],
        minRam: 16,
        settings: () => [
            ...group('Speed', [
                [
                    'Automatically adjust visual experience',
                    'Off on a weak PC',
                    'Tools ➔ Options ➔ Environment ➔ General.'
                ],
                ['CodeLens', 'Off if big solutions lag', 'Tools ➔ Options ➔ Text Editor ➔ All Languages.'],
                ['Install only the workloads you use', 'Yes', 'Each workload adds gigabytes and background work.'],
                [
                    'Source and build folders',
                    'Excluded from Defender scans',
                    'Speeds builds, but weigh the security cost first.'
                ]
            ]),
            ...group('Privacy', [['Telemetry', 'Reduced', 'Help ➔ Privacy ➔ Privacy Settings.']])
        ],
        tips: [
            'Build on an SSD: it matters more than any setting.',
            'Close the solution before big git operations.',
            'For one-off files, VS Code opens in a second.'
        ]
    }
];

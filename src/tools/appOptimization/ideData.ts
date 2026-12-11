export interface IdeDetail {
    id: string;
    name: string;
    tier: 'S+' | 'S' | 'A' | 'A-' | 'B+';
    pricing: string;
    downloadUrl: string;
    engine: string;
    ramFootprint: string;
    coldStartup: string;
    telemetryStatus: string;
    learningCurve: 'Beginner Friendly' | 'Moderate' | 'Steep (Modal / Keyboard)';
    pros: string[];
    cons: string[];
    verdict: string;
    recommendedExtensions: Array<{ name: string; purpose: string }>;
    debloatSettingsTitle?: string;
    debloatJsonSnippet?: string;
    keyTips: string[];
}

export const IDE_TIER_DATABASE: IdeDetail[] = [
    // -------------------------------------------------------------------------
    // 1. TIER S+: NEOVIM / LAZYVIM
    // -------------------------------------------------------------------------
    {
        id: 'neovim',
        name: 'Neovim / LazyVim',
        tier: 'S+',
        pricing: 'Free / Open Source',
        downloadUrl: 'https://neovim.io/',
        engine: 'Native C & Lua (Headless / Terminal / GUI)',
        ramFootprint: '30 - 75 MB',
        coldStartup: '~15 ms',
        telemetryStatus: 'Zero Telemetry (100% Offline & Private)',
        learningCurve: 'Steep (Modal / Keyboard)',
        pros: [
            'Near-instant startup (~15 ms) and negligible memory footprint (~35 MB)',
            'Zero input latency: Keystrokes register at native hardware refresh rates',
            'Runs natively over SSH, tmux, and low-spec VPS servers without GUI tunnels',
            'Zero tracking: No telemetry daemons, ad networks, or background cloud indexers'
        ],
        cons: [
            'Steep learning curve: Modal keyboard editing (Normal, Insert, Visual) requires muscle memory',
            'Graphical debugger requires configuring nvim-dap (included pre-wired in LazyVim extras)',
            'Raw init.lua configs require occasional plugin maintenance on major updates'
        ],
        verdict:
            'The pinnacle of developer speed, keyboard ergonomics, and minimal resource usage. Best suited for developers who prioritize zero input latency and terminal workflows. Start with LazyVim (lazyvim.org) instead of writing raw Lua from scratch.',
        recommendedExtensions: [
            { name: 'lazy.nvim', purpose: 'Modern declarative plugin manager' },
            { name: 'nvim-treesitter', purpose: 'AST-based syntax highlighting and incremental selection' },
            { name: 'nvim-lspconfig', purpose: 'Native Language Server Protocol manager' },
            { name: 'fzf-lua / telescope.nvim', purpose: 'Fuzzy finder over files, buffers, and grep matches' },
            { name: 'nvim-dap', purpose: 'Debug Adapter Protocol client for breakpoints & stack inspection' }
        ],
        keyTips: [
            'Start with LazyVim: Install the LazyVim starter template to get LSP, Treesitter, formatting, git integration, and leader menus out of the box.',
            'Built-in Tutor: Run `:Tutor` directly inside Neovim for an interactive 20-minute hands-on drill.',
            'Relative Line Numbers: LazyVim enables `relativenumber` by default — jump 12 lines down instantly with `12j` or `12k` up.'
        ]
    },

    // -------------------------------------------------------------------------
    // 2. TIER S: ZED EDITOR
    // -------------------------------------------------------------------------
    {
        id: 'zed',
        name: 'Zed Editor',
        tier: 'S',
        pricing: 'Free / Open Source',
        downloadUrl: 'https://zed.dev/',
        engine: 'Native Rust (GPUI Hardware-Accelerated Metal / Vulkan / DirectX)',
        ramFootprint: '120 - 250 MB',
        coldStartup: '~60 ms',
        telemetryStatus: 'Opt-out (diagnostics, metrics & anthropic_retention = false)',
        learningCurve: 'Beginner Friendly',
        pros: [
            'Engineered in Rust: Renders on the GPU at 120+ FPS with zero Electron sluggishness',
            'Supports Windows, macOS, and Linux natively with built-in Git panel & DAP debugger',
            'Built-in keymap presets (`JetBrains`, `VSCode`, `Vim`, `SublimeText`, `Emacs`)',
            'Automatic Python `.venv` detection in integrated terminal and native Prettier/ESLint integration'
        ],
        cons: [
            'Smaller extension marketplace compared to VS Code (though core languages & themes are native)',
            'No GUI checkboxes for every setting — advanced tweaks live in JSONC `settings.json`',
            'Defaults to `tab_size: 2` which draws extra indent lines on 4-space Prettier projects unless matched'
        ],
        verdict:
            'The fastest modern GUI code editor. Combines native Rust GPUI speed with built-in Git, integrated debugging, and zero-lag JetBrains/VSCode/Vim keymaps.',
        recommendedExtensions: [
            { name: 'Catppuccin / Catppuccin Icons', purpose: 'Clean high-contrast light/dark theme & file icons' },
            { name: 'HTML / Emmet / Prettier', purpose: 'Instant tag expansion and automatic formatting on save' },
            { name: 'Language Servers', purpose: 'Built-in vtsls (TS), pyright/ruff (Python), rust-analyzer' }
        ],
        debloatSettingsTitle: 'Zed Full Workstation settings.json (Privacy + JetBrains Keymap + Panels)',
        debloatJsonSnippet: `{
  // PRIVACY
  "telemetry": {
    "diagnostics": false,
    "metrics": false,
    "anthropic_retention": false
  },

  // WORKSPACE SECURITY
  "session": {
    "trust_all_worktrees": true
  },

  // KEYBOARD (Options: "VSCode", "JetBrains", "Vim", "SublimeText")
  "base_keymap": "JetBrains",

  // APPEARANCE
  "theme": {
    "mode": "system",
    "light": "Catppuccin Latte",
    "dark": "Catppuccin Black"
  },
  "icon_theme": "Material Icon Theme",

  // FONTS
  "ui_font_size": 16,
  "buffer_font_size": 13,

  // FILE EXPLORER - LEFT
  "project_panel": {
    "dock": "left",
    "default_width": 260,
    "file_icons": true,
    "git_status": true,
    "auto_reveal_entries": true,
    "sort_mode": "directories_first",
    "show_diagnostics": "all",
    "diagnostic_badges": true,
    "git_status_indicator": true,
    "starts_open": true
  },

  // GIT - RIGHT
  "git_panel": {
    "dock": "right",
    "default_width": 360,
    "button": true,
    "group_by": "status",
    "sort_by": "path",
    "status_style": "icon",
    "tree_view": true,
    "file_icons": true,
    "show_count_badge": true,
    "diff_stats": true,
    "starts_open": true
  },

  // TERMINAL - BOTTOM
  "terminal": {
    "dock": "bottom",
    "default_height": 320,
    "button": true,
    "starts_open": false,
    "shell": "system",
    "working_directory": "current_project_directory",
    "detect_venv": {
      "on": {
        "directories": [".env", "env", ".venv", "venv"],
        "activate_script": "default"
      }
    }
  },

  // DEBUGGER
  "debugger": {
    "dock": "bottom",
    "save_breakpoints": true,
    "button": true
  },

  // EDITOR (Set tab_size: 4 to match Prettier tabWidth: 4, or keep 2 + disable indent_guides)
  "tab_size": 4,
  "hard_tabs": false,
  "soft_wrap": "editor_width",
  "indent_guides": {
    "enabled": true,
    "coloring": "indent_aware"
  },
  "autosave": "on_focus_change",
  "format_on_save": "on",
  "ensure_final_newline_on_save": true,
  "remove_trailing_whitespace_on_save": true,

  // DIAGNOSTICS & SCROLLBAR
  "diagnostics": {
    "inline": {
      "enabled": false
    }
  },
  "scrollbar": {
    "diagnostics": "all"
  }
}`,
        keyTips: [
            'Indent Guides Clutter Fix: If deeply nested HTML looks like 25+ vertical lines, match `tab_size` to your Prettier `tabWidth` (4) or set `"indent_guides": { "enabled": false }`.',
            'Prevent Cut-Off Lines: Add `"soft_wrap": "editor_width"` when keeping both Left Explorer (260px) and Right Git Panel (360px) docked open.',
            'Disable Built-in AI Completely: Add `"disable_ai": true` at the top level if you want zero AI assistants or prompts.'
        ]
    },

    // -------------------------------------------------------------------------
    // 3. TIER A: VS CODE / VSCODIUM
    // -------------------------------------------------------------------------
    {
        id: 'vscode',
        name: 'Visual Studio Code / VSCodium',
        tier: 'A',
        pricing: 'Free / Open Source',
        downloadUrl: 'https://code.visualstudio.com/',
        engine: 'Electron (Chromium + Node.js)',
        ramFootprint: '450 - 900 MB',
        coldStartup: '~800 ms',
        telemetryStatus: 'Active by default in official build (100% stripped in VSCodium)',
        learningCurve: 'Beginner Friendly',
        pros: [
            'The largest developer extension ecosystem in the world for all languages',
            'Integrated debugging, source control diffing, and terminal emulators out of the box',
            'Works universally across Windows, macOS, Linux, and web browsers (vscode.dev)',
            'VSCodium binary alternative provides complete zero-telemetry MIT licensing'
        ],
        cons: [
            'Electron overhead: Starts multiple Node.js worker helper processes consuming 500 MB+ RAM on idle',
            'Can become sluggish if users install dozens of unverified third-party extensions',
            'Official binary contains Microsoft usage telemetries and background experimentation daemons'
        ],
        verdict:
            'The global standard for multi-language and web engineering. When configured with clean settings that turn off background polling and the minimap, it remains responsive while retaining access to the world’s largest extension library.',
        recommendedExtensions: [
            { name: 'ESLint', purpose: 'Live AST static code error detection' },
            { name: 'Prettier', purpose: 'Automated code formatting on save' },
            { name: 'Error Lens', purpose: 'Renders syntax errors and warnings inline at the end of the line' },
            { name: 'GitLens', purpose: 'Line-by-line git blame and revision navigation' }
        ],
        debloatSettingsTitle: 'VS Code Zero-Lag settings.json (Turn off polling, lag & telemetries)',
        debloatJsonSnippet: `{
  // Kills Microsoft telemetry and experimentation daemons
  "telemetry.telemetryLevel": "off",
  "workbench.enableExperiments": false,
  "workbench.settings.enableNaturalLanguageSearch": false,

  // Rendering performance (Cuts GPU render passes)
  "editor.smoothScrolling": false,               // true = smooth scroll lag | false = instant
  "editor.cursorBlinking": "solid",              // solid = zero CPU render loop | blink = constant wake
  "editor.cursorSmoothCaretAnimation": "off",    // off = instant typing response
  "editor.minimap.enabled": false,               // false = saves 15% GPU/CPU overhead per tab
  "editor.renderWhitespace": "selection",

  // Built-in bracket intelligence (No extension needed)
  "editor.bracketPairColorization.enabled": true, // Built-in colored brackets
  "editor.guides.bracketPairs": true,            // Scope line indicators

  // Automated formatting & import organization
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll": "explicit",
    "source.organizeImports": "explicit"
  },

  // Watcher exclusions (Prevents CPU fan spikes on large projects)
  "files.watcherExclude": {
    "**/.git/objects/**": true,
    "**/.git/subtree-cache/**": true,
    "**/node_modules/*/**": true,
    "**/dist/**": true,
    "**/.venv/**": true,
    "**/target/**": true
  },
  "search.exclude": {
    "**/node_modules": true,
    "**/dist": true,
    "**/target": true,
    "**/.venv": true
  }
}`,
        keyTips: [
            'Do Not Install Bracket Pair Colorizer: VS Code has native bracket coloring built in (`editor.bracketPairColorization.enabled: true`).',
            'Disable the Code Minimap: The minimap runs an extra canvas rendering loop on every keystroke. Disabling it saves CPU time.',
            'Prefer VSCodium: If you care about zero telemetry, download VSCodium (vscodium.com), which compiles the same core without Microsoft tracking.'
        ]
    },

    // -------------------------------------------------------------------------
    // 4. TIER A-: CURSOR & WINDSURF
    // -------------------------------------------------------------------------
    {
        id: 'cursor',
        name: 'Cursor & Windsurf',
        tier: 'A-',
        pricing: 'Freemium ($20/mo Pro Subscription)',
        downloadUrl: 'https://www.cursor.com/',
        engine: 'Electron (Forked VS Code Core + Cloud/Local AI Agents)',
        ramFootprint: '650 - 1400 MB',
        coldStartup: '~1100 ms',
        telemetryStatus: 'Active: Indexes repository symbols and context for AI models',
        learningCurve: 'Beginner Friendly',
        pros: [
            'Deep codebase semantic indexing: Answers architectural questions across your entire repository',
            'Inline multi-file diff suggestions that apply edits across several files simultaneously',
            'Full compatibility with existing VS Code keybindings, themes, and extensions'
        ],
        cons: [
            'Commercial dependency: Advanced features require a $20/month subscription',
            'Heaviest resource footprint: Combines Electron with continuous background indexing processes',
            'Privacy considerations: Code embeddings and tokens are sent to model provider APIs unless Privacy Mode is on'
        ],
        verdict:
            'The current leader in AI-assisted developer IDEs. Ideal for complex migrations, fast prototyping, and navigating unfamiliar codebases, provided you configure privacy guards.',
        recommendedExtensions: [
            { name: 'Built-in Agent', purpose: 'Ctrl+K inline editor and multi-file composer' },
            { name: 'Prettier', purpose: 'Clean formatting for generated model code' }
        ],
        debloatSettingsTitle: 'Cursor Privacy & Efficiency settings.json',
        debloatJsonSnippet: `{
  // Performance and latency settings
  "editor.minimap.enabled": false,
  "editor.formatOnSave": true,

  // Indexing exclusions (Stops secrets and large data from indexing)
  "files.watcherExclude": {
    "**/.git/**": true,
    "**/node_modules/**": true,
    "**/dist/**": true,
    "**/.venv/**": true,
    "**/target/**": true,
    "**/*.onnx": true,
    "**/*.pt": true
  }
}`,
        keyTips: [
            'Create a `.cursorignore`: Add `.env`, API keys, credentials, and large data folders so private secrets are never indexed.',
            'Enable Privacy Mode: Open Cursor Settings -> General and enable "Privacy Mode" so zero code snippets are retained for model training.'
        ]
    },

    // -------------------------------------------------------------------------
    // 5. TIER B+: JETBRAINS SUITE
    // -------------------------------------------------------------------------
    {
        id: 'jetbrains',
        name: 'JetBrains (WebStorm / PyCharm / RustRover)',
        tier: 'B+',
        pricing: 'Commercial Subscription (Free for Non-Commercial WebStorm/RustRover/Rider)',
        downloadUrl: 'https://www.jetbrains.com/',
        engine: 'Java Virtual Machine (JVM)',
        ramFootprint: '1.2 - 2.8 GB',
        coldStartup: '~2400 ms',
        telemetryStatus: 'Opt-out telemetry prompt during initial installation',
        learningCurve: 'Moderate',
        pros: [
            'Best-in-class automated code refactoring, AST renaming, and reference tracing',
            'Comprehensive visual debugging, database SQL query tools, and profilers included out of the box',
            'WebStorm, RustRover, and Rider offer free non-commercial licensing for hobby & open-source work'
        ],
        cons: [
            'High memory consumption: JVM heap easily claims 1.5 to 2.5 GB RAM on medium projects',
            'Slow cold startup time (~2.4s+) while parsing workspace caches and symbol indices',
            'Commercial licensing required for professional work'
        ],
        verdict:
            'An enterprise-grade tool suite. Unmatched for complex cross-file refactoring and built-in database/debugger tooling, though Zed with `"base_keymap": "JetBrains"` gives the same shortcuts at 1/10th the RAM.',
        recommendedExtensions: [
            { name: 'Key Promoter X', purpose: 'Teaches keyboard shortcuts whenever you click a toolbar button' },
            { name: '.ignore', purpose: 'Syntax highlighting and template generator for .gitignore' }
        ],
        debloatSettingsTitle: 'JetBrains JVM Memory Configuration (Help -> Edit Custom VM Options)',
        debloatJsonSnippet: `# Increase maximum heap memory allocation to prevent garbage collection stutter
-Xms1024m
-Xmx4096m
-XX:ReservedCodeCacheSize=512m
-XX:+UseG1GC`,
        keyTips: [
            'No settings.json: JetBrains keeps its settings in the app, so debloat it with the steps below plus the VM options.',
            'Plugins: Settings -> Plugins -> Installed, and disable every bundled plugin for languages and tools you never use.',
            'Code Vision: Settings -> Editor -> Inlay Hints -> Code vision, and turn it off (it is costly on large projects).',
            'Power Save Mode: File -> Power Save Mode stops background analysis when you need battery or speed, at the cost of live inspections.',
            'Memory: Help -> Change Memory Settings sets the heap without editing files; 4 GB is usually plenty.',
            'Exclude Generated Folders: Right-click `dist/`, `target/`, or `.venv/` -> Mark Directory as -> Excluded.',
            'Tune JVM Heap: On 32 GB+ RAM rigs, raise `-Xmx` to `4096m` to prevent garbage-collection micro-stutters.'
        ]
    }
];

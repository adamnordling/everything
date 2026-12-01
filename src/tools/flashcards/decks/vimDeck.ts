import type { FlashcardDeck } from '../types';

export const VIM_DECK: FlashcardDeck = {
    id: 'neovim-lazyvim',
    category: 'hotkeys',
    categoryLabel: 'Hotkeys & Keybinds',
    title: 'Vim, Neovim & LazyVim (Complete)',
    subtitle: 'Beginner mental model, all core Vim motions, operators, macros, registers & LazyVim binds',
    cards: [
        // =====================================================================
        // BEGINNER CONCEPTS (HOW VIM WORKS)
        // =====================================================================
        {
            id: 'nv-b1',
            topic: 'Basics',
            prompt: 'Why does Vim have Modes instead of letting you type immediately?',
            answer: 'Your keyboard switches roles: in Normal mode keys act as fast navigation/editing commands; in Insert mode keys type text. Spend ~80% of time in Normal mode!',
            visual: { type: 'diagram', diagram: 'vim-modes-diag' }
        },
        {
            id: 'nv-b2',
            topic: 'Basics',
            prompt: 'How does Vim’s "Verb + Motion" grammar work?',
            answer: 'Combine an Operator (d=delete, c=change, y=yank) with a Motion or Text Object (w=word, $=end of line, i"=inside quotes). Example: dw = delete word.',
            visual: { type: 'diagram', diagram: 'vim-grammar-diag' }
        },
        {
            id: 'nv-b3',
            topic: 'Basics',
            prompt: 'In Text Objects (like `iw` vs `aw`, or `i"` vs `a"`), what do `i` and `a` mean?',
            answer: '`i` (inner) edits strictly INSIDE boundaries (keeps quotes/spaces). `a` (around) ALSO includes the surrounding quotes, brackets, or trailing space.',
            visual: { type: 'diagram', diagram: 'vim-textobj-diag' }
        },
        {
            id: 'nv-b4',
            topic: 'Basics',
            prompt: 'Difference between Buffers, Windows (Splits), and Tabs in Vim/Neovim',
            answer: 'Buffer = open file in memory. Window = a viewport split viewing a buffer. Tab = a workspace layout holding one or more windows.',
            visual: { type: 'diagram', diagram: 'vim-buffers-diag' }
        },
        {
            id: 'nv-b5',
            topic: 'Basics',
            prompt: 'How do you multiply any Vim command with a Count?',
            answer: 'Type a number BEFORE the motion or operator: e.g. `12j` (down 12 lines), `3w` (forward 3 words), `5dd` (delete 5 lines).',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-counts' }
        },
        {
            id: 'nv-b6',
            topic: 'Basics',
            prompt: 'Launch the built-in interactive 20-minute Vim tutorial inside Neovim',
            answer: ':Tutor',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-tutor' }
        },

        // =====================================================================
        // MODES, SAVING & EXITING
        // =====================================================================
        {
            id: 'nv-1',
            topic: 'Modes',
            prompt: 'Return to Normal mode from any mode (and clear search highlights in LazyVim)',
            answer: 'Esc  (or jk)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'mode-esc' }
        },
        {
            id: 'nv-2',
            topic: 'Modes',
            prompt: 'Insert before cursor / at first non-space character of line',
            answer: 'i  /  I',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Insert Before Cursor',
                before: '  const ',
                highlight: 'x',
                after: ' = 10;',
                modeLabel: 'INSERT'
            }
        },
        {
            id: 'nv-3',
            topic: 'Modes',
            prompt: 'Append after cursor / at very end of current line',
            answer: 'a  /  A',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Append After Cursor / Line End',
                before: '  const x = 10',
                after: ';',
                cursorAt: 'end',
                modeLabel: 'INSERT'
            }
        },
        {
            id: 'nv-4',
            topic: 'Modes',
            prompt: 'Open new line below / above & enter Insert mode',
            answer: 'o  /  O',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Open New Line',
                before: '',
                highlight: '  // new line',
                after: '',
                modeLabel: 'INSERT'
            }
        },
        {
            id: 'nv-5',
            topic: 'Modes',
            prompt: 'Visual character / whole-line / block (column) selection mode',
            answer: 'v  /  V  /  Ctrl+v',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'mode-visual-block' }
        },
        {
            id: 'nv-5b',
            topic: 'Modes',
            prompt: 'Insert text at the start / end of EVERY line in a Visual Block (`Ctrl+v`)',
            answer: 'Ctrl+v ➔ select lines ➔ I (or A) ➔ type text ➔ Esc',
            hint: 'After pressing Esc, all selected lines update simultaneously!',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-block-insert' }
        },
        {
            id: 'nv-5c',
            topic: 'Modes',
            prompt: 'Reselect the last Visual selection / swap cursor to opposite end of selection',
            answer: 'gv  /  o (in Visual mode)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-reselect' }
        },
        {
            id: 'nv-6',
            topic: 'Saving',
            prompt: 'Save file / Save & quit / Force quit without saving',
            answer: ':w  /  :wq (or ZZ)  /  :q! (or ZQ)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'file-save' }
        },

        // =====================================================================
        // MOTIONS & NAVIGATION
        // =====================================================================
        {
            id: 'nv-7',
            topic: 'Motions',
            prompt: 'Home-row navigation (Left, Down, Up, Right)',
            answer: 'h  /  j  /  k  /  l',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Home-Row Cursor Move',
                before: '  fn ',
                highlight: 'm',
                after: 'ove(x)',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-8',
            topic: 'Motions',
            prompt: 'Jump to start of next word / previous word',
            answer: 'w  /  b',
            hint: 'Uppercase W / B skips punctuation (WORD)',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Jump Between Words',
                before: 'const ',
                highlight: 'speed',
                after: ' = 120;',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-9',
            topic: 'Motions',
            prompt: 'Jump forward to the end of the current/next word',
            answer: 'e',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Jump to Word End',
                before: 'const spee',
                highlight: 'd',
                after: ' = 120;',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-10',
            topic: 'Motions',
            prompt: 'Start of line (column 0) / first non-blank character',
            answer: '0  /  ^',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Line Start vs First Char',
                before: '   ',
                highlight: 'return',
                after: ' ok;',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-11',
            topic: 'Motions',
            prompt: 'Jump to end of current line',
            answer: '$',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Jump to Line End',
                before: '  return ok',
                highlight: ';',
                after: '',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-12',
            topic: 'Motions',
            prompt: 'Jump to matching bracket `( )`, `{ }`, `[ ]`',
            answer: '%',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Match Bracket Pair',
                before: 'fn run',
                highlight: '()',
                after: ' {}',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-13',
            topic: 'Motions',
            prompt: 'Jump to top of file / bottom of file / line 42',
            answer: 'gg  /  G  /  42G (or :42)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'file-top' }
        },
        {
            id: 'nv-13b',
            topic: 'Motions',
            prompt: 'Jump to previous / next blank-line paragraph block',
            answer: '{  /  }',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-paragraph' }
        },
        {
            id: 'nv-13c',
            topic: 'Motions',
            prompt: 'Move cursor to High (top), Middle, or Low (bottom) of current screen',
            answer: 'H  /  M  /  L',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-screen-hml' }
        },
        {
            id: 'nv-14',
            topic: 'Motions',
            prompt: 'Scroll half-page down / up (keeps cursor centered)',
            answer: 'Ctrl+d  /  Ctrl+u',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'scroll-half' }
        },
        {
            id: 'nv-15',
            topic: 'Motions',
            prompt: 'Scroll screen so cursor line sits at Center / Top / Bottom',
            answer: 'zz  /  zt  /  zb',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'center-zz' }
        },
        {
            id: 'nv-16',
            topic: 'Motions',
            prompt: 'Jump forward ON char "x" / 1 char BEFORE "x" on the current line',
            answer: 'fx  /  tx',
            hint: 'Uppercase F / T searches backward on the line',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Inline Character Target',
                before: 'url = "https:',
                highlight: '/',
                after: '/app"',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-16b',
            topic: 'Motions',
            prompt: 'Repeat the last `f` / `t` character search forward / backward',
            answer: ';  /  ,',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Repeat Character Jump',
                before: 'a, b, ',
                highlight: 'c',
                after: ', d',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-17',
            topic: 'Motions',
            prompt: 'Jump back / forward in your cursor Jump List history',
            answer: 'Ctrl+o  /  Ctrl+i',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-jump-list' }
        },

        // =====================================================================
        // EDITING & OPERATORS
        // =====================================================================
        {
            id: 'nv-17b',
            topic: 'Operators',
            prompt: 'Delete single char under cursor / replace 1 char in place',
            answer: 'x  /  r<char>',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Single Char Edit',
                before: 'let num = ',
                highlight: '9',
                after: ';',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-18',
            topic: 'Operators',
            prompt: 'Delete entire line / Yank (copy) entire line / Change entire line',
            answer: 'dd  /  yy  /  cc (or S)',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Full Line Operation',
                before: '',
                highlight: '  const tmp = null;',
                after: '',
                modeLabel: 'VISUAL'
            }
        },
        {
            id: 'nv-18b',
            topic: 'Operators',
            prompt: 'Delete / Change from cursor to the end of the line',
            answer: 'D  /  C',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Edit to End of Line',
                before: 'let x = ',
                highlight: 'oldValue();',
                after: '',
                modeLabel: 'VISUAL'
            }
        },
        {
            id: 'nv-19',
            topic: 'Operators',
            prompt: 'Delete word under cursor (keeps spaces) vs word + trailing space',
            answer: 'diw  /  daw',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Delete Inner Word',
                before: 'let ',
                highlight: 'unused',
                after: ' = 1;',
                modeLabel: 'VISUAL'
            }
        },
        {
            id: 'nv-20',
            topic: 'Operators',
            prompt: 'Change inside quotes `"..."` / inside parentheses `(...)`',
            answer: 'ci"  /  ci(',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Replace Inside Quotes',
                before: 'title = "',
                highlight: 'old text',
                after: '"',
                modeLabel: 'INSERT'
            }
        },
        {
            id: 'nv-21',
            topic: 'Operators',
            prompt: 'Change inside curly braces `{...}` / change whole block including `{}`',
            answer: 'ci{  /  ca{',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Replace Inside Braces',
                before: 'if (ok) {',
                highlight: ' run(); ',
                after: '}',
                modeLabel: 'INSERT'
            }
        },
        {
            id: 'nv-22',
            topic: 'Operators',
            prompt: 'Paste after cursor / Paste before cursor',
            answer: 'p  /  P',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Paste Buffer Content',
                before: 'let a = ',
                highlight: 'yanked',
                after: ';',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-23',
            topic: 'Operators',
            prompt: 'Undo last change / Redo undone change',
            answer: 'u  /  Ctrl+r',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'undo-redo' }
        },
        {
            id: 'nv-24',
            topic: 'Operators',
            prompt: 'Repeat your last edit command at the current cursor position',
            answer: '.',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'repeat-dot' }
        },
        {
            id: 'nv-24b',
            topic: 'Operators',
            prompt: 'Join the line below onto the end of the current line / toggle char case',
            answer: 'J  /  ~',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-join-lines' }
        },
        {
            id: 'nv-24c',
            topic: 'Operators',
            prompt: 'Indent line right / Unindent left / Auto-indent line',
            answer: '>>  /  <<  /  ==',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-indent' }
        },
        {
            id: 'nv-25',
            topic: 'Operators',
            prompt: 'Toggle comment on current line / Visual selection',
            answer: 'gcc  /  gc',
            hint: 'Built natively into Neovim 0.10+ and LazyVim',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Toggle Line Comment',
                before: '',
                highlight: '// ',
                after: 'runTask();',
                modeLabel: 'NORMAL'
            }
        },

        // =====================================================================
        // SEARCH, REPLACE, REGISTERS, MACROS & MARKS
        // =====================================================================
        {
            id: 'nv-25b',
            topic: 'Search',
            prompt: 'Search forward / backward for a pattern, then jump Next / Prev match',
            answer: '/pattern  /  ?pattern  (n / N)',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Pattern Search',
                before: 'return ',
                highlight: 'result',
                after: '.data;',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-26',
            topic: 'Search',
            prompt: 'Search word under cursor forward / backward, and clear highlights',
            answer: '*  /  #  (clear: :noh or Esc)',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Match Word Under Cursor',
                before: 'if (',
                highlight: 'token',
                after: ') send(token)',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-26b',
            topic: 'Search',
            prompt: 'Find and replace across the entire file (with confirmation prompt)',
            answer: ':%s/old/new/gc',
            hint: 'Drop the c at the end to replace all without asking',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-search-replace' }
        },
        {
            id: 'nv-26c',
            topic: 'Registers',
            prompt: 'Copy to / Paste from the OS system clipboard (outside Neovim)',
            answer: '"+y  /  "+p',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-register-clip' }
        },
        {
            id: 'nv-26d',
            topic: 'Registers',
            prompt: 'Delete into the black-hole register (keeps your copied yank intact!)',
            answer: '"_d  (or "_x)',
            hint: 'Prevents `dd` or `diw` from overwriting what you copied earlier',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-blackhole' }
        },
        {
            id: 'nv-26e',
            topic: 'Macros',
            prompt: 'Record a macro into register `a`, stop recording, and replay it',
            answer: 'qa ... q  ➔  @a  (repeat: @@)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-macro' }
        },
        {
            id: 'nv-26f',
            topic: 'Marks',
            prompt: 'Set bookmark mark `a` on current spot and jump back to it later',
            answer: "ma  ➔  `a (exact col) or 'a (line)",
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-marks' }
        },

        // =====================================================================
        // LAZYVIM <SPACE> LEADER, WINDOWS & LSP
        // =====================================================================
        {
            id: 'nv-27',
            topic: 'LazyVim',
            prompt: 'Open Which-Key shortcut cheat menu (shows all leader commands)',
            answer: '<Space>',
            hint: 'Press Space and pause ~300ms to browse all menus',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'which-key' }
        },
        {
            id: 'nv-28',
            topic: 'LazyVim',
            prompt: 'Fuzzy find files in project / Live grep text across entire repo',
            answer: '<Space> ff  /  <Space> sg',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'fuzzy-files' }
        },
        {
            id: 'nv-29',
            topic: 'LazyVim',
            prompt: 'Toggle File Explorer sidebar',
            answer: '<Space> e',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'file-tree' }
        },
        {
            id: 'nv-30',
            topic: 'LazyVim',
            prompt: 'Switch Next / Prev buffer tab, and Close current buffer',
            answer: 'Shift+l / Shift+h / <Space> bd',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'buffer-tabs' }
        },
        {
            id: 'nv-31',
            topic: 'LazyVim',
            prompt: 'Split window vertically / horizontally & navigate between splits',
            answer: '<Space> | / <Space> - / Ctrl+hjkl',
            hint: 'Native Vim splits without LazyVim: Ctrl+w v / Ctrl+w s / Ctrl+w q',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-splits' }
        },
        {
            id: 'nv-31b',
            topic: 'LazyVim',
            prompt: 'Move current line(s) Down / Up cleanly (Normal & Visual modes)',
            answer: 'Alt+j  /  Alt+k',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Shift Line Up / Down',
                before: '',
                highlight: '  const moved = true;',
                after: '',
                modeLabel: 'NORMAL'
            }
        },
        {
            id: 'nv-32',
            topic: 'LazyVim',
            prompt: 'LSP: Go to Definition / Find References / Show Hover Docs',
            answer: 'gd  /  gr  /  Shift+k',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'lsp-def' }
        },
        {
            id: 'nv-33',
            topic: 'LazyVim',
            prompt: 'LSP: Quick-Fix Code Actions / Rename Symbol / Format File',
            answer: '<Space> ca  /  <Space> cr  /  <Space> cf',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'lsp-actions' }
        },
        {
            id: 'nv-33b',
            topic: 'LazyVim',
            prompt: 'Jump to Next / Prev error diagnostic & open Diagnostics drawer',
            answer: ']d / [d  (<Space> xx for list)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'vim-diagnostics' }
        },
        {
            id: 'nv-34',
            topic: 'LazyVim',
            prompt: 'Open LazyGit inside Neovim / Toggle floating terminal',
            answer: '<Space> gg  /  Ctrl+/',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'terminal-float' }
        }
    ]
};

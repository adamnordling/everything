import type { FlashcardDeck } from '../types';

export const LINUX_TERMINAL_DECK: FlashcardDeck = {
    id: 'terminal-tmux',
    category: 'hotkeys',
    categoryLabel: 'Hotkeys & Keybinds',
    title: 'Linux, Terminal, Bash & Tmux',
    subtitle: 'Readline speed, job control, pipes, permissions, systemd, SSH & tmux mastery',
    cards: [
        // READLINE LINE EDITING
        {
            id: 'sh-1',
            topic: 'Readline',
            prompt: 'Jump cursor to start / end of terminal line',
            answer: 'Ctrl+A  /  Ctrl+E',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Line Start / End',
                before: '$ ',
                highlight: 'git status --short',
                after: '',
                modeLabel: 'TERM'
            }
        },
        {
            id: 'sh-1b',
            topic: 'Readline',
            prompt: 'Move cursor backward / forward one whole word',
            answer: 'Alt+B  /  Alt+F  (or Ctrl+Left / Ctrl+Right)',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Word Jump',
                before: '$ docker ',
                highlight: 'compose',
                after: ' up -d',
                modeLabel: 'TERM'
            }
        },
        {
            id: 'sh-2',
            topic: 'Readline',
            prompt: 'Cut from cursor to start / end of line (and paste back)',
            answer: 'Ctrl+U  /  Ctrl+K  (Paste back: Ctrl+Y)',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Kill & Yank Line',
                before: '$ ',
                highlight: 'npm run build',
                after: '',
                modeLabel: 'TERM'
            }
        },
        {
            id: 'sh-3',
            topic: 'Readline',
            prompt: 'Delete word before cursor / delete word after cursor',
            answer: 'Ctrl+W  /  Alt+D',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Kill Word',
                before: '$ cd ',
                highlight: 'projects/',
                after: 'src',
                modeLabel: 'TERM'
            }
        },
        {
            id: 'sh-3b',
            topic: 'Readline',
            prompt: 'Open the current command line inside `$EDITOR` (Vim/Nano) for big edits',
            answer: 'Ctrl+X  then  Ctrl+E',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-editor' }
        },
        {
            id: 'sh-4',
            topic: 'Readline',
            prompt: 'Reverse fuzzy search command history (press again for older hits)',
            answer: 'Ctrl+R',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-search' }
        },
        {
            id: 'sh-4b',
            topic: 'Readline',
            prompt: 'Reuse the LAST argument of the previous command / re-run last command as sudo',
            answer: '!$ (or Alt+.)  /  sudo !!',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-last-arg' }
        },
        {
            id: 'sh-5',
            topic: 'Readline',
            prompt: 'Clear terminal screen without losing what you typed',
            answer: 'Ctrl+L',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-clear' }
        },

        // PROCESSES & JOB CONTROL
        {
            id: 'sh-6',
            topic: 'Processes',
            prompt: 'Kill foreground process (`SIGINT`) / Send EOF (close shell)',
            answer: 'Ctrl+C  /  Ctrl+D',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-kill' }
        },
        {
            id: 'sh-6b',
            topic: 'Processes',
            prompt: 'Pause foreground app (`SIGTSTP`), resume in background, or bring back',
            answer: 'Ctrl+Z  ➔  bg  /  fg  (list: jobs)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-bg-fg' }
        },
        {
            id: 'sh-6c',
            topic: 'Processes',
            prompt: 'Interactive CPU/RAM monitor / Kill a process by name or force-kill PID',
            answer: 'htop  /  pkill -f name  /  kill -9 <PID>',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-htop' }
        },

        // NAVIGATION & FILES
        {
            id: 'sh-9',
            topic: 'Navigation',
            prompt: 'Jump to home folder / toggle back to previous directory',
            answer: 'cd ~  /  cd -',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-cd-nav' }
        },
        {
            id: 'sh-10',
            topic: 'Navigation',
            prompt: 'List all files (including hidden dotfiles) with sizes & permissions',
            answer: 'ls -lah',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-cd-nav' }
        },
        {
            id: 'sh-11',
            topic: 'Files',
            prompt: 'Create nested parent directories in 1 command / remove folder recursively',
            answer: 'mkdir -p a/b/c  /  rm -rf dir/',
            isHotkey: true,
            visual: {
                type: 'cursor-line',
                promptTag: 'Nested Directories',
                before: '$ mkdir -p ',
                highlight: 'src/core/utils',
                after: '',
                modeLabel: 'TERM'
            }
        },
        {
            id: 'sh-12',
            topic: 'Search',
            prompt: 'Find files by name / fast recursive text search in codebase',
            answer: 'find . -name "*.ts"  /  rg "pattern" (or grep -rn)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-find-rg' }
        },
        {
            id: 'sh-13',
            topic: 'Files',
            prompt: 'Follow live log file output in real time',
            answer: 'tail -f app.log  (last 100 lines: tail -n 100)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-tail-follow' }
        },
        {
            id: 'sh-14',
            topic: 'Files',
            prompt: 'Check free disk space on drives / folder sizes in current directory',
            answer: 'df -h  /  du -sh *',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-disk-df' }
        },
        {
            id: 'sh-15',
            topic: 'Files',
            prompt: 'Create a symbolic link (symlink) pointing to a target file or folder',
            answer: 'ln -s /path/to/target link_name',
            visual: { type: 'diagram', diagram: 'linux-symlink' }
        },
        {
            id: 'sh-16',
            topic: 'Files',
            prompt: 'Compress folder to `.tar.gz` / Extract `.tar.gz` archive',
            answer: 'tar -czvf out.tar.gz dir/  /  tar -xzvf out.tar.gz',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-tar' }
        },

        // PIPES, PERMISSIONS & SYSTEM
        {
            id: 'sh-17',
            topic: 'Pipes',
            prompt: 'Redirect overwrite vs append vs both stdout & stderr, and conditional `&&`',
            answer: '> file  /  >> file  /  &> file (2>&1)  ·  cmd1 && cmd2',
            visual: { type: 'diagram', diagram: 'linux-pipes' }
        },
        {
            id: 'sh-18',
            topic: 'Permissions',
            prompt: 'Make script executable / lock private SSH key to owner-only',
            answer: 'chmod +x script.sh  /  chmod 600 ~/.ssh/id_ed25519',
            isHotkey: true,
            visual: { type: 'diagram', diagram: 'linux-chmod' }
        },
        {
            id: 'sh-19',
            topic: 'Permissions',
            prompt: 'What do the digits in `chmod 755` and `chmod 644` mean?',
            answer: 'Read=4, Write=2, Exec=1 · 7(rwx) 5(r-x) 5(r-x) · Owner / Group / Public',
            visual: { type: 'diagram', diagram: 'linux-chmod' }
        },
        {
            id: 'sh-20',
            topic: 'System',
            prompt: 'Inspect/restart a Linux systemd service & watch its live logs',
            answer: 'systemctl status|restart <svc>  ·  journalctl -u <svc> -f',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'term-systemd' }
        },

        // NETWORKING & SSH
        {
            id: 'sh-21',
            topic: 'Networking',
            prompt: 'List processes listening on TCP/UDP ports + test HTTP response headers',
            answer: 'ss -tulnp (or lsof -i :3000)  /  curl -I <url>',
            isHotkey: true,
            visual: { type: 'diagram', diagram: 'linux-ports' }
        },
        {
            id: 'sh-22',
            topic: 'SSH',
            prompt: 'Forward a remote server port securely to localhost over SSH',
            answer: 'ssh -L 8080:localhost:80 user@host',
            hint: 'Use ssh-copy-id user@host once for passwordless SSH key login',
            isHotkey: true,
            visual: { type: 'diagram', diagram: 'linux-ssh-tunnel' }
        },

        // TMUX
        {
            id: 'sh-23',
            topic: 'Tmux',
            prompt: 'Start named session / reattach to session / list running sessions',
            answer: 'tmux new -s dev  /  tmux attach -t dev  /  tmux ls',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tmux-sessions' }
        },
        {
            id: 'sh-7',
            topic: 'Tmux',
            prompt: 'Split pane vertically (side-by-side) / horizontally (top-bottom)',
            answer: 'Prefix %  /  Prefix "',
            hint: 'Default Prefix is Ctrl+B (switch panes: Prefix + Arrows)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tmux-split' }
        },
        {
            id: 'sh-24',
            topic: 'Tmux',
            prompt: 'New tmux window / Next & Prev window / Rename current window',
            answer: 'Prefix c  /  Prefix n / p  /  Prefix ,',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tmux-windows' }
        },
        {
            id: 'sh-25',
            topic: 'Tmux',
            prompt: 'Zoom active pane fullscreen (toggle) / Enter scroll & copy mode',
            answer: 'Prefix z  /  Prefix [  (press q to exit scroll)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tmux-zoom-copy' }
        },
        {
            id: 'sh-8',
            topic: 'Tmux',
            prompt: 'Detach current tmux session (keeps background jobs alive)',
            answer: 'Prefix d',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tmux-detach' }
        }
    ]
};

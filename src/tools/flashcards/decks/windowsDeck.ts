import type { FlashcardDeck } from '../types';

export const WINDOWS_DECK: FlashcardDeck = {
    id: 'windows-power',
    category: 'hotkeys',
    categoryLabel: 'Hotkeys & Keybinds',
    title: 'Windows 10 / 11 + Win+R',
    subtitle: 'Power shortcuts, window tiling, Explorer speed & instant Win+R admin tools',
    cards: [
        // SYSTEM & EMERGENCY
        {
            id: 'win-1',
            topic: 'System',
            prompt: 'Open Power User menu (Terminal, Device Mgr, Disk Mgmt, Network)',
            answer: 'Win+X',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-x' }
        },
        {
            id: 'win-x-admin',
            topic: 'System',
            prompt: 'Fastest way to open an **Admin** Terminal / PowerShell',
            answer: 'Win+X  ➔  A',
            hint: 'Press them one after another, then Yes. Without admin: Win+X ➔ I',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-x' }
        },
        {
            id: 'win-x-tools',
            topic: 'System',
            prompt: '**Device Manager** / **Disk Management** / **Event Viewer** in two keystrokes',
            answer: 'Win+X  ➔  M  /  K  /  V',
            hint: 'Faster than typing the .msc name in Win+R. Also G = Computer Management',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-x' }
        },
        {
            id: 'win-x-power',
            topic: 'System',
            prompt: '**Shut down** / **Restart** / **Sleep** without the mouse',
            answer: 'Win+X  ➔  U  ➔  U  /  R  /  S',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-x' }
        },
        {
            id: 'win-2',
            topic: 'System',
            prompt: 'Open Task Manager directly (skip Ctrl+Alt+Del)',
            answer: 'Ctrl+Shift+Esc',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'task-mgr' }
        },
        {
            id: 'win-3',
            topic: 'System',
            prompt: 'Run any command in `Win+R` or Start Search **as Administrator**',
            answer: 'Ctrl+Shift+Enter',
            hint: 'For an admin terminal alone, Win+X ➔ A is quicker',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'run-admin' }
        },
        {
            id: 'win-4',
            topic: 'System',
            prompt: 'Restart Graphics Driver instantly if screen freezes or goes black',
            answer: 'Win+Ctrl+Shift+B',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'gpu-reset' }
        },
        {
            id: 'win-4b',
            topic: 'System',
            prompt: 'Lock PC / Open Settings / Quick Settings (Wi-Fi & Audio) / Project Display',
            answer: 'Win+L  /  Win+I  /  Win+A  /  Win+P',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-lock-settings' }
        },

        // PRODUCTIVITY & SCREENSHOTS
        {
            id: 'win-5',
            topic: 'Productivity',
            prompt: 'Open Clipboard History (paste from last 25 copied items & pin)',
            answer: 'Win+V',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'clip-history' }
        },
        {
            id: 'win-6',
            topic: 'Productivity',
            prompt: 'Region Screenshot directly to clipboard / Fullscreen saved to Pictures',
            answer: 'Win+Shift+S  /  Win+PrtScn',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'snip-tool' }
        },
        {
            id: 'win-6b',
            topic: 'Productivity',
            prompt: 'Open Emoji, Symbols & Math Picker (arrows, em-dash, Greek)',
            answer: 'Win+.  (or Win+;)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-emoji' }
        },
        {
            id: 'win-6c',
            topic: 'Productivity',
            prompt: 'Launch Voice Typing dictation / Toggle Xbox Game Bar',
            answer: 'Win+H  /  Win+G',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-voice-game' }
        },
        {
            id: 'win-6d',
            topic: 'Productivity',
            prompt: 'Launch or focus pinned Taskbar apps #1–9 (add Shift for new instance)',
            answer: 'Win+1..9  (Admin: Win+Ctrl+Shift+1..9)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-taskbar-num' }
        },

        // WINDOW TILING & VIRTUAL DESKTOPS
        {
            id: 'win-7',
            topic: 'Windows',
            prompt: 'Snap window left/right/quarter & minimize all to desktop',
            answer: 'Win+Arrows  /  Win+D',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-snap' }
        },
        {
            id: 'win-7b',
            topic: 'Windows',
            prompt: 'Open Windows 11 Snap Layouts grid picker on active window',
            answer: 'Win+Z',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-snap-z' }
        },
        {
            id: 'win-7c',
            topic: 'Windows',
            prompt: 'Move active window cleanly to Left / Right monitor',
            answer: 'Win+Shift+Left  /  Win+Shift+Right',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-monitor-move' }
        },
        {
            id: 'win-7d',
            topic: 'Windows',
            prompt: 'Switch apps forward / backward, or minimize every OTHER window',
            answer: 'Alt+Tab / Alt+Shift+Tab  ·  Win+Home',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-alt-tab' }
        },
        {
            id: 'win-8',
            topic: 'Windows',
            prompt: 'Task View / New Virtual Desktop / Switch / Close Desktop',
            answer: 'Win+Tab / Win+Ctrl+D / Win+Ctrl+Arrows / Win+Ctrl+F4',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-desktops' }
        },

        // FILE EXPLORER
        {
            id: 'win-9',
            topic: 'Explorer',
            prompt: 'Open File Explorer / Focus path bar / Go Up one folder',
            answer: 'Win+E  /  Alt+D (Ctrl+L)  /  Alt+Up',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'explorer' }
        },
        {
            id: 'win-9b',
            topic: 'Explorer',
            prompt: 'Rename file / Open Properties / Permanent Delete (skip Recycle Bin)',
            answer: 'F2  /  Alt+Enter  /  Shift+Delete',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-explorer-ops' }
        },
        {
            id: 'win-9c',
            topic: 'Explorer',
            prompt: 'New Folder / Toggle Preview Pane / Copy full file path (Win11)',
            answer: 'Ctrl+Shift+N  /  Alt+P  /  Ctrl+Shift+C',
            hint: 'Tip: Press Alt+D then type "wt" or "cmd" to open a terminal right inside that folder!',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-explorer-path' }
        },

        // WIN+R RUN COMMANDS
        {
            id: 'win-r1',
            topic: 'Win+R Run',
            prompt: 'Open **Device Manager** / **Disk Management** / **Services**',
            answer: 'devmgmt.msc  /  diskmgmt.msc  /  services.msc',
            hint: 'Quicker for the first two: Win+X ➔ M or K',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-msc' }
        },
        {
            id: 'win-r2',
            topic: 'Win+R Run',
            prompt: 'Open **Programs & Features** (classic fast uninstaller)',
            answer: 'appwiz.cpl',
            hint: 'Win+X ➔ F opens the newer Installed apps page',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-cpl' }
        },
        {
            id: 'win-r3',
            topic: 'Win+R Run',
            prompt: 'Open **Network Adapters** (set DNS / disable NIC) / **Sound Panel** (48kHz)',
            answer: 'ncpa.cpl  /  mmsys.cpl',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-cpl' }
        },
        {
            id: 'win-r4',
            topic: 'Win+R Run',
            prompt: 'Open **System Properties** / **Visual Effects (0ms UI)** / **System Restore**',
            answer: 'sysdm.cpl  /  SystemPropertiesPerformance  /  SystemPropertiesProtection',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-env' }
        },
        {
            id: 'win-r5',
            topic: 'Win+R Run',
            prompt: 'Open **Environment Variables** editor directly',
            answer: 'rundll32 sysdm.cpl,EditEnvironmentVariables',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-env' }
        },
        {
            id: 'win-r6',
            topic: 'Win+R Run',
            prompt: 'Open **Startup Apps Folder** (drop scripts/shortcuts to auto-run at login)',
            answer: 'shell:startup  (All users: shell:common startup)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-folders' }
        },
        {
            id: 'win-r7',
            topic: 'Win+R Run',
            prompt: 'Jump straight to **Local AppData**, **Roaming AppData**, or **Temp** folder',
            answer: '%localappdata%  /  %appdata%  /  %temp%',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-folders' }
        },
        {
            id: 'win-r8',
            topic: 'Win+R Run',
            prompt: 'Open **Registry Editor** / **Resource Monitor** / **Event Viewer** / **Sys Info**',
            answer: 'regedit  /  resmon  /  eventvwr.msc  /  msinfo32',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-admin-tools' }
        },
        {
            id: 'win-r9',
            topic: 'Win+R Run',
            prompt: 'Open **Windows Terminal** or **PowerShell** (add Ctrl+Shift+Enter for Admin)',
            answer: 'wt  (or powershell / cmd)  +  Ctrl+Shift+Enter',
            hint: 'Quicker: Win+X ➔ A (admin) or Win+X ➔ I',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'run-admin' }
        },
        {
            id: 'win-r10',
            topic: 'Win+R Run',
            prompt: 'Open **Power Options** / **Mouse Properties** (disable pointer precision)',
            answer: 'powercfg.cpl  /  main.cpl',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'win-run-cpl' }
        }
    ]
};

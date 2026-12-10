import type { FlashcardDeck } from '../types';

export const CHROMIUM_DECK: FlashcardDeck = {
    id: 'chromium-browser',
    category: 'hotkeys',
    categoryLabel: 'Hotkeys & Keybinds',
    title: 'Chromium (Chrome / Brave)',
    subtitle: 'Zero-mouse browsing, Omnibox tricks, tab triage & full DevTools shortcuts',
    cards: [
        // TABS
        {
            id: 'ch-1',
            topic: 'Tabs',
            prompt: 'Open new tab / Close current tab',
            answer: 'Ctrl+T  /  Ctrl+W (or Ctrl+F4)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tab-new-close' }
        },
        {
            id: 'ch-2',
            topic: 'Tabs',
            prompt: 'Reopen last closed tab (or last closed window)',
            answer: 'Ctrl+Shift+T',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tab-reopen' }
        },
        {
            id: 'ch-3',
            topic: 'Tabs',
            prompt: 'Switch to next / previous tab',
            answer: 'Ctrl+Tab  /  Ctrl+Shift+Tab',
            hint: 'Ctrl+PgDn / Ctrl+PgUp also works',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tab-cycle' }
        },
        {
            id: 'ch-4',
            topic: 'Tabs',
            prompt: 'Jump to tab 1–8 / Jump to rightmost tab',
            answer: 'Ctrl+1..8  /  Ctrl+9',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tab-jump' }
        },
        {
            id: 'ch-4b',
            topic: 'Tabs',
            prompt: 'Move current tab left / right along the tab bar',
            answer: 'Ctrl+Shift+PgUp  /  Ctrl+Shift+PgDn',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tab-move' }
        },
        {
            id: 'ch-5',
            topic: 'Tabs',
            prompt: 'Search across all open & recently closed tabs',
            answer: 'Ctrl+Shift+A',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tab-search' }
        },
        {
            id: 'ch-5b',
            topic: 'Tabs',
            prompt: 'Duplicate current tab via keyboard',
            answer: 'Ctrl+L  ➔  Alt+Enter',
            hint: 'Or Middle-Click the Reload button',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tab-duplicate' }
        },
        {
            id: 'ch-6',
            topic: 'Tabs',
            prompt: 'Open link in background tab / foreground tab / new window',
            answer: 'Middle-Click (Ctrl+Click)  /  Ctrl+Shift+Click  /  Shift+Click',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'tab-bg-link' }
        },

        // ADDRESS BAR (OMNIBOX)
        {
            id: 'ch-7',
            topic: 'Omnibox',
            prompt: 'Focus & highlight the URL address bar from anywhere',
            answer: 'Ctrl+L  (or Alt+D / F6)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'url-bar' }
        },
        {
            id: 'ch-7b',
            topic: 'Omnibox',
            prompt: 'Focus address bar ready for a web search',
            answer: 'Ctrl+K  (or Ctrl+E)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'url-bar' }
        },
        {
            id: 'ch-7c',
            topic: 'Omnibox',
            prompt: 'Wrap typed word with `www.` and `.com` and open immediately',
            answer: 'Ctrl+Enter  (in address bar)',
            hint: 'Example: type "github" -> Ctrl+Enter -> www.github.com',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'omnibox-www' }
        },
        {
            id: 'ch-7d',
            topic: 'Omnibox',
            prompt: 'Open address bar URL or search query in a NEW tab',
            answer: 'Alt+Enter  (in address bar)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'omnibox-newtab' }
        },
        {
            id: 'ch-7e',
            topic: 'Omnibox',
            prompt: 'Delete an unwanted autocomplete suggestion from URL dropdown',
            answer: 'Shift+Delete',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'omnibox-del-suggest' }
        },
        {
            id: 'ch-7f',
            topic: 'Navigation',
            prompt: 'Cycle keyboard focus between Page, Address Bar & Bookmarks Bar',
            answer: 'F6  /  Shift+F6',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'focus-bars' }
        },

        // NAVIGATION & PAGE
        {
            id: 'ch-8',
            topic: 'Navigation',
            prompt: 'Go Back / Forward in tab history',
            answer: 'Alt+Left  /  Alt+Right',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'history-nav' }
        },
        {
            id: 'ch-9',
            topic: 'Navigation',
            prompt: 'Reload page / Hard reload (bypass browser cache)',
            answer: 'Ctrl+R (F5)  /  Ctrl+Shift+R (Ctrl+F5)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'hard-reload' }
        },
        {
            id: 'ch-10',
            topic: 'Navigation',
            prompt: 'Scroll down / up one screen, or jump to Top / Bottom of page',
            answer: 'Space / Shift+Space  ·  Home / End',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'scroll-half' }
        },
        {
            id: 'ch-10b',
            topic: 'Find & Zoom',
            prompt: 'Find text on page & jump Next / Previous match',
            answer: 'Ctrl+F  ➔  Enter (F3)  /  Shift+Enter (Shift+F3)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'find-page' }
        },
        {
            id: 'ch-10c',
            topic: 'Find & Zoom',
            prompt: 'Zoom page In / Out / Reset to 100%',
            answer: 'Ctrl++  /  Ctrl+-  /  Ctrl+0',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'zoom-page' }
        },
        {
            id: 'ch-10d',
            topic: 'Page',
            prompt: 'View raw HTML source / Save page / Print (or Save PDF)',
            answer: 'Ctrl+U  /  Ctrl+S  /  Ctrl+P',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'page-source' }
        },
        {
            id: 'ch-10e',
            topic: 'Page',
            prompt: 'Toggle Fullscreen mode / Toggle keyboard Caret Browsing',
            answer: 'F11  /  F7',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'fullscreen-f11' }
        },

        // WINDOWS, BOOKMARKS & SYSTEM
        {
            id: 'ch-11',
            topic: 'Windows',
            prompt: 'Open New Window / Incognito (or Brave Private Tor)',
            answer: 'Ctrl+N  /  Ctrl+Shift+N  (Brave Tor: Alt+Shift+N)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'incognito' }
        },
        {
            id: 'ch-11b',
            topic: 'Windows',
            prompt: 'Open Browser Task Manager (see which tab/extension eats RAM/CPU)',
            answer: 'Shift+Esc',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'browser-task-mgr' }
        },
        {
            id: 'ch-11c',
            topic: 'Windows',
            prompt: 'Switch Browser Profile menu / Close entire window',
            answer: 'Ctrl+Shift+M  /  Ctrl+Shift+W (Alt+F4)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'browser-profile' }
        },
        {
            id: 'ch-12',
            topic: 'Bookmarks',
            prompt: 'Bookmark current tab / Bookmark ALL open tabs into a folder',
            answer: 'Ctrl+D  /  Ctrl+Shift+D',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'bookmark-add' }
        },
        {
            id: 'ch-12b',
            topic: 'Bookmarks',
            prompt: 'Toggle Bookmarks bar / Open Bookmark Manager / History / Downloads',
            answer: 'Ctrl+Shift+B / Ctrl+Shift+O / Ctrl+H / Ctrl+J',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'bookmark-mgr' }
        },

        // DEVTOOLS & PRIVACY
        {
            id: 'ch-13',
            topic: 'DevTools',
            prompt: 'Open DevTools / Jump straight to Console',
            answer: 'F12 (Ctrl+Shift+I)  /  Ctrl+Shift+J',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'devtools-console' }
        },
        {
            id: 'ch-14',
            topic: 'DevTools',
            prompt: 'Activate Inspect Element picker directly',
            answer: 'Ctrl+Shift+C',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'devtools-inspect' }
        },
        {
            id: 'ch-15',
            topic: 'DevTools',
            prompt: 'Run DevTools Command Palette (screenshots, sensors, disable cache)',
            answer: 'Ctrl+Shift+P  (inside DevTools)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'devtools-cmd' }
        },
        {
            id: 'ch-15b',
            topic: 'DevTools',
            prompt: 'Toggle Mobile Device Toolbar / Switch DevTools Dock Position',
            answer: 'Ctrl+Shift+M  /  Ctrl+Shift+D  (inside DevTools)',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'devtools-mobile' }
        },
        {
            id: 'ch-16',
            topic: 'Privacy',
            prompt: 'Open Clear Browsing Data dialog',
            answer: 'Ctrl+Shift+Delete',
            isHotkey: true,
            visual: { type: 'ui-scene', scene: 'clear-data' }
        }
    ]
};

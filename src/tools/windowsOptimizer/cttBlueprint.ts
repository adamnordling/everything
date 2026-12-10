// What to do with every WinUtil item, for this PC. Effects follow WinUtil's config/tweaks.json (December 2026).
import type { Profile } from './hardwareData';

export interface CttItemBlueprint {
    label: string;
    /** CHECK: tick or switch on. UNCHECK: do not tick, or switch off. */
    action: 'CHECK' | 'UNCHECK' | 'OPTIONAL';
    why: string;
    /** Badge text for items that are neither a checkbox nor a switch. */
    badge?: string;
}

type Action = CttItemBlueprint['action'];

const item = (label: string, action: Action, why: string, badge?: string): CttItemBlueprint => ({
    label,
    action,
    why,
    ...(badge ? { badge } : {})
});

/** Unknown form factor gets the laptop-safe answer. */
const isLaptop = (p: Profile): boolean => p.form !== 'desktop';

const isHome = (p: Profile): boolean => /\bhome\b/i.test(p.scan['OS'] ?? '');

const WIN11_ONLY = [
    'End Task With Right Click',
    'Widgets - Remove',
    'File Explorer Home and Gallery',
    'Right-Click Menu',
    'Start Menu Recommendations',
    'System Tray Battery Percentage',
    'Taskbar Centered Icons'
];

/** Leaves out the rows that do nothing on Windows 10. */
const forWindows = (p: Profile, items: CttItemBlueprint[]): CttItemBlueprint[] =>
    p.os === 'win10' ? items.filter(i => !WIN11_ONLY.some(label => i.label.startsWith(label))) : items;

export function getCttEssentialItems(p: Profile): CttItemBlueprint[] {
    const laptop = isLaptop(p);
    return forWindows(p, [
        item('Activity History - Disable', 'CHECK', 'Windows stops keeping a history of the apps and files you open.'),
        item(
            'BitLocker - Disable',
            laptop ? 'OPTIONAL' : 'CHECK',
            `Decrypts the Windows drive if it is encrypted. ${laptop ? 'On a laptop, encryption protects your files if it is stolen: tick this only if it never leaves home.' : 'A desktop at home rarely needs it, and you cannot be locked out by a lost key. Do not tick if others have access to the PC.'}${p.scan['BITLOCKER'] === 'On' ? ' It is on now: save your recovery key first.' : ''}`
        ),
        item('ConsumerFeatures - Disable', 'CHECK', 'Stops Windows installing sponsored apps and games by itself.'),
        item(
            'Delivery Optimization - Disable',
            'CHECK',
            'Your PC stops uploading Windows updates to strangers over your connection.'
        ),
        item(
            'Disk Cleanup - Run',
            'UNCHECK',
            'Besides cleaning, it permanently removes the ability to uninstall Windows updates. A fresh install has little to clean; section 7 has safer tools.'
        ),
        item(
            'End Task With Right Click - Enable',
            'CHECK',
            'Right-click a program on the taskbar to close it when it has frozen.'
        ),
        item(
            'File Explorer Automatic Folder Discovery - Disable',
            'CHECK',
            'Folders full of pictures or videos open faster because Windows stops guessing a view for each one. Your folder views are reset once.'
        ),
        laptop
            ? item(
                  'Hibernation - Disable',
                  'UNCHECK',
                  'Keep hibernation: it saves your work when the battery runs flat.'
              )
            : item(
                  'Hibernation - Disable',
                  p.disk === 'hdd' ? 'OPTIONAL' : 'CHECK',
                  p.disk === 'hdd'
                      ? 'Frees several GB, but also removes Fast Startup, so booting from your hard drive gets slower.'
                      : 'Frees several GB and removes Fast Startup, so shutting down really shuts down.'
              ),
        item(
            'Location Tracking - Disable',
            laptop ? 'UNCHECK' : 'CHECK',
            laptop
                ? 'Keep location: “Find my device” and the automatic time zone need it on a laptop.'
                : 'Apps can no longer ask where you are. Weather and time zone must be set by hand.'
        ),
        item(
            'Microsoft Store Recommended Search Results - Disable',
            'OPTIONAL',
            'Hides Store adverts in search. It works by blocking some Store files, which can upset the Store itself.'
        ),
        item('Prevent Device Companion Apps', 'CHECK', 'Plugging in a device no longer downloads its maker’s app.'),
        item(
            'Restore Point - Create',
            'CHECK',
            'Saves a snapshot you can return to if a change causes trouble. Tick it before running anything.'
        ),
        item(
            'Services - Set to Manual',
            laptop ? 'OPTIONAL' : 'CHECK',
            'Despite the name it also <strong>turns off</strong> internet sharing (Mobile hotspot), offline network files and a telemetry service. Do not tick it if you share your connection.'
        ),
        item(
            'Start Menu Previous Layout - Enable',
            'UNCHECK',
            'Only changes how Start looks, and does not work on newer Windows versions.'
        ),
        item(
            'Telemetry - Disable',
            'CHECK',
            'Turns off diagnostic data, Windows error reporting and ad personalisation. Defender also stops sending suspicious files to Microsoft.'
        ),
        item('Temporary Files - Remove', 'CHECK', 'Empties the temporary folders. Safe; it cannot be undone.'),
        item(
            'Widgets - Remove',
            'CHECK',
            'Removes the news and weather panel and its background processes. Hard to undo.'
        ),
        item(
            'Windows Platform Binary Table (WPBT) - Disable',
            'CHECK',
            'Stops your motherboard or PC firmware installing its maker’s software into Windows at boot.'
        )
    ]);
}

export function getCttAdvancedItems(p: Profile): CttItemBlueprint[] {
    return forWindows(p, [
        item(
            'Adobe URL Block List - Enable',
            'UNCHECK',
            'Adds a list downloaded from a third party to your hosts file, and undoing it can delete your own entries.'
        ),
        item(
            'Background Apps - Disable',
            'OPTIONAL',
            'Store apps stop running in the background. You then miss their notifications (mail, chat) until you open them.'
        ),
        item(
            'Brave Browser - Debloat',
            'OPTIONAL',
            'Only if you use Brave: hides its rewards, wallet, VPN, news and AI features.'
        ),
        item(
            'Date & Time - Set Time to UTC',
            'UNCHECK',
            'Tick only if you also run Linux on this PC. Otherwise Windows shows the wrong time.'
        ),
        item(
            'Disable Reserved Storage',
            'UNCHECK',
            'Gives back about 7 GB, but Windows keeps that space so big updates do not fail. Tick only on a very small drive.'
        ),
        item(
            'File Explorer Home and Gallery - Disable',
            'OPTIONAL',
            'File Explorer opens on “This PC” and hides the Home and Gallery pages. A matter of taste.'
        ),
        item(
            'IPv6 - Disable',
            'UNCHECK',
            '<strong>Do not tick.</strong> Turns off the newer internet protocol, which breaks some games and Xbox features.'
        ),
        item(
            'IPv6 - Set IPv4 as Preferred',
            'UNCHECK',
            'Only a troubleshooting step if your provider’s IPv6 is faulty. No speed gain otherwise.'
        ),
        item(
            'Logitech Download Assistant Auto-Install - Disable',
            'OPTIONAL',
            'Only if you own Logitech devices and do not want its installer popping up.'
        ),
        item(
            'Microsoft Edge - Debloat',
            'CHECK',
            'Turns off Edge’s shopping, rewards, wallet, recommendations and telemetry. Edge keeps working.'
        ),
        item(
            'Microsoft Edge - Remove',
            'UNCHECK',
            '<strong>Do not tick.</strong> Deletes your Edge profile, and some programs need Edge for their windows.'
        ),
        item(
            'Microsoft OneDrive - Remove',
            'OPTIONAL',
            'Only if you do not use OneDrive. First move any files out of the OneDrive folder, or you may lose track of them.'
        ),
        item(
            'Razer Software Auto-Install - Disable',
            'OPTIONAL',
            'Only if you own Razer devices and do not want Synapse. It also stops other devices running their own installers.'
        ),
        item(
            'RDP Unsigned File Warnings - Disable',
            'UNCHECK',
            'Removes a security warning for Remote Desktop files. Keep the warning.'
        ),
        item(
            'Right-Click Menu Previous Layout - Enable',
            'CHECK',
            'Brings back the full right-click menu, without “Show more options”.'
        ),
        item(
            'Storage Sense - Disable',
            'UNCHECK',
            'Storage Sense only cleans temporary files. It is harmless, and useful when a drive fills up.'
        ),
        item(
            'System Tray Notifications & Calendar - Disable',
            'UNCHECK',
            'Removes all notifications and the calendar by the clock.'
        ),
        item(
            'Teredo - Disable',
            'UNCHECK',
            '<strong>Do not tick.</strong> Breaks multiplayer in some Xbox and Game Pass titles.'
        ),
        item(
            'Visual Effects - Set to Best Performance',
            'UNCHECK',
            'Section 6 does this properly and keeps smooth fonts and thumbnails.'
        ),
        item('Windows Search Indexing - Disable', 'UNCHECK', 'Searching files and Start becomes slow and incomplete.'),
        item(
            'svchost.exe Splitting - Disable',
            'UNCHECK',
            'Packs services together: if one crashes, others go with it.'
        ),
        item(
            'Windows AI - Disable And Remove',
            'CHECK',
            'Removes Copilot, Recall and other AI features, plus the Microsoft 365 hub app. There is no undo button: skip it if you use Copilot.'
        )
    ]);
}

export function getCttPreferenceItems(p: Profile): CttItemBlueprint[] {
    const laptop = isLaptop(p);
    return forWindows(p, [
        item(
            'BSoD Verbose Mode',
            'CHECK',
            'A blue screen then shows the error details, useful for finding the faulty driver.'
        ),
        item('Dark Theme for Windows', 'OPTIONAL', 'Dark or light colours. Pure taste.'),
        item(
            'Enable Long Paths',
            'CHECK',
            'Allows file paths over 260 characters, which game mods and developer tools run into.'
        ),
        item('File Explorer File Extensions', 'CHECK', 'Shows endings like .exe, so a program cannot pose as a photo.'),
        item(
            'File Explorer Hidden Files',
            'OPTIONAL',
            'Shows hidden folders such as AppData. Handy for mods and save files.'
        ),
        item('Game Mode', 'CHECK', 'Holds back updates and background work while a game runs.'),
        item(
            'Lock Screen - Disable',
            laptop ? 'UNCHECK' : 'OPTIONAL',
            laptop
                ? 'Keep the lock screen on a laptop you carry around.'
                : 'On: you go straight to the password box instead of the picture first.'
        ),
        item(
            'Logon Screen Acrylic Blur',
            'OPTIONAL',
            'The blur behind the sign-in box. On shows it, off gives a sharp picture.'
        ),
        item(
            'Logon Verbose Mode',
            'UNCHECK',
            'Shows technical messages while starting. Only for troubleshooting a slow boot.'
        ),
        item(
            'Microsoft Outlook New Version',
            'OPTIONAL',
            'On uses the new web-based Outlook, off keeps the classic one. Only matters if you use Outlook.'
        ),
        item(
            'Mouse Acceleration',
            'UNCHECK',
            'This is “Enhance pointer precision”. Off: the pointer moves the same distance however fast you move the mouse, so aim is predictable.'
        ),
        item(
            'Multiplane Overlay',
            'CHECK',
            'A drop-down, not a switch. Choose another value only if you get flickering or black flashes.',
            'Keep “Enabled”'
        ),
        item(
            'Num Lock on Startup',
            laptop ? 'OPTIONAL' : 'CHECK',
            laptop
                ? 'On only if your laptop has a separate number pad.'
                : 'The number pad works as soon as the PC starts.'
        ),
        item(
            'S0 Sleep Network Connectivity',
            laptop ? 'UNCHECK' : 'OPTIONAL',
            laptop
                ? '<strong>Set it to off.</strong> Off: while plugged in and asleep, the laptop stays offline and really sleeps. On: it keeps downloading and can stay warm.'
                : 'Whether the PC stays online while asleep. Off: it sleeps fully. Only matters on PCs with Modern Standby.'
        ),
        item('S3 Sleep', 'UNCHECK', 'Forces the old sleep mode. Not all hardware supports it, and sleep can break.'),
        item('Scrollbars Always Visible', 'OPTIONAL', 'Scrollbars stay visible instead of hiding. Taste.'),
        item(
            'Settings Home Page',
            'UNCHECK',
            'Hides the Home page in Settings, which mostly advertises Microsoft services.'
        ),
        item(
            'Start Menu Bing Search',
            'UNCHECK',
            'Off: searching Start finds your programs and files, not web results.'
        ),
        item(
            'Start Menu Recommendations',
            'UNCHECK',
            'Off hides the “Recommended” area in Start. It also turns off the changing lock screen pictures.'
        ),
        item('Sticky Keys', 'UNCHECK', 'Off: pressing Shift five times in a game no longer opens a pop-up.'),
        item(
            'System Tray Battery Percentage',
            laptop ? 'CHECK' : 'UNCHECK',
            laptop ? 'Shows the battery level as a number.' : 'A desktop has no battery.'
        ),
        item('Taskbar Centered Icons', 'OPTIONAL', 'On centres the taskbar, off puts it to the left.'),
        item(
            'Taskbar Search Icon',
            'UNCHECK',
            'Off hides search on the taskbar. Pressing the Windows key and typing still works.'
        ),
        item('Taskbar Task View Icon', 'UNCHECK', 'Off hides the virtual desktop button. Win + Tab still works.'),
        item('Window Snapping', 'CHECK', 'Drag a window to an edge to fill half the screen.')
    ]);
}

export function getCttFeatureItems(p: Profile): CttItemBlueprint[] {
    const home = isHome(p);
    const notOnHome = 'Not available on Windows Home.';
    return [
        item(
            '.NET Framework (Versions 2, 3, 4) - Enable',
            'CHECK',
            'Needed by many older games and tools. Small and harmless.'
        ),
        item(
            'Hyper-V - Enable',
            'UNCHECK',
            home ? notOnHome : 'Only for running virtual machines. It can lower performance and upset some games.'
        ),
        item('Legacy F8 Boot Recovery - Disable', 'UNCHECK', 'The opposite of the line below. Never tick both.'),
        item(
            'Legacy F8 Boot Recovery - Enable',
            'CHECK',
            'Press F8 while starting to reach Safe Mode when Windows will not boot.'
        ),
        item(
            'Legacy Media Components (WMP, DirectPlay) - Enable',
            'OPTIONAL',
            'Only for games from before about 2010, which need DirectPlay.'
        ),
        item('Network File System (NFS) - Enable', 'UNCHECK', 'Only for reaching Linux or NAS shares that use NFS.'),
        item(
            'Registry Backup (Daily Task 12:30am) - Enable',
            'CHECK',
            'Keeps a daily copy of the registry for repairs.'
        ),
        item(
            'Windows Sandbox - Enable',
            home ? 'UNCHECK' : 'OPTIONAL',
            home ? notOnHome : 'A throwaway Windows to test suspicious files in. Needs virtualization on in the BIOS.'
        ),
        item(
            'Windows Subsystem for Linux (WSL) - Enable',
            'OPTIONAL',
            `Linux inside Windows, for developers. Needs virtualization on in the BIOS.${p.ram && p.ram <= 8 ? ' Tight with your amount of memory.' : ''}`
        )
    ];
}

// Music, video players, recording, and the creative programs.
import type { App } from './apps';

export const MORE_MUSIC: App[] = [
    {
        id: 'qobuz',
        category: 'music',
        name: 'Qobuz',
        tier: 'A-',
        price: 'Subscription',
        url: 'https://www.qobuz.com/',
        verdict:
            'Hi-res streaming and downloads for people who care about sound. Smaller catalogue features than Spotify.',
        usedBy: 'Audiophiles with a DAC or good headphones.',
        good: ['Hi-res up to 24-bit', 'You can buy and keep downloads', 'Good credits and album notes'],
        bad: ['No free tier', 'Weaker discovery and social features', 'Fewer devices supported'],
        settings: () => [
            ['Streaming quality', 'Hi-Res Max'],
            ['Audio output', 'Your DAC, with exclusive mode if offered'],
            ['Gapless playback', 'On'],
            ['Normalisation', 'Off']
        ],
        tips: ['A hi-res stream only helps with a wired DAC or headphones that can play it.']
    },
    {
        id: 'youtube-music',
        category: 'music',
        name: 'YouTube Music',
        tier: 'B+',
        price: 'Free with ads, or Premium',
        url: 'https://music.youtube.com/',
        verdict: 'The largest catalogue, including live versions and remixes. No lossless tier at the time of writing.',
        usedBy: 'People who already use YouTube and want covers, remixes and live sets.',
        good: ['Huge catalogue with uploads and live versions', 'Free tier works', 'Bundled with YouTube Premium'],
        bad: ['No lossless', 'Desktop is a web app', 'Recommendations can be odd'],
        settings: () => [
            ['Audio quality', 'High or Always high'],
            ['Don’t play music videos', 'On', 'Saves data and battery.'],
            ['Pause watch history', 'If you want it separate from YouTube'],
            ['Smart downloads', 'Off on small drives']
        ],
        tips: ['Upload your own files to play them beside streamed songs.']
    },
    {
        id: 'musicbee',
        category: 'music',
        name: 'MusicBee',
        tier: 'A',
        price: 'Free',
        url: 'https://getmusicbee.com/',
        verdict:
            'The best player for a large local library on Windows: tagging, ASIO, podcasts, and plenty of options.',
        usedBy: 'People with a big collection of local files.',
        good: ['Library and tag management are excellent', 'ASIO and WASAPI output', 'Free'],
        bad: ['Windows only', 'Crowded interface', 'Closed source'],
        os: ['windows'],
        settings: () => [
            ['Output', 'WASAPI exclusive or ASIO', 'Bit-perfect playback to a DAC.'],
            ['Auto-tagging', 'On'],
            ['ReplayGain', 'Album mode'],
            ['Library folders', 'Watched']
        ],
        tips: ['Use Auto-Tag to fix missing artwork and credits in bulk.']
    },
    {
        id: 'strawberry',
        category: 'music',
        name: 'Strawberry',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://www.strawberrymusicplayer.org/',
        verdict: 'A clean local-library player for Linux, Windows and Mac. A good choice on Linux.',
        usedBy: 'Linux users with local libraries.',
        good: [
            'Open source, runs everywhere',
            'Tag editing and scrobbling',
            'Can use Subsonic servers, Tidal and Qobuz'
        ],
        bad: ['Plainer than MusicBee', 'Smaller community'],
        settings: () => [
            ['Output', 'PipeWire, or your DAC directly'],
            ['ReplayGain', 'Album mode'],
            ['Library folders', 'Watched']
        ],
        tips: ['Point it at a Navidrome server to play your library anywhere.']
    }
];

export const MORE_MEDIA: App[] = [
    {
        id: 'mpc-be',
        category: 'media',
        name: 'MPC-BE',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://github.com/Aleksoid1978/MPC-BE',
        verdict:
            'A light Windows player with its own decoders and the MPC Video Renderer. Plays nearly everything without a codec pack.',
        usedBy: 'Windows users who want a classic player that is lighter than VLC.',
        good: ['Built-in decoders, so no codec pack', 'MPC Video Renderer handles HDR well', 'Very light'],
        bad: ['Windows only', 'Dated interface', 'Many options'],
        os: ['windows'],
        settings: () => [
            ['Video renderer', 'MPC Video Renderer (or madVR for a tuned setup)'],
            ['Hardware decoding', 'D3D11'],
            ['Audio renderer', 'MPC Audio Renderer, WASAPI exclusive'],
            ['Subtitles', 'Built-in renderer']
        ],
        tips: [
            'You don’t need a codec pack: installing K-Lite beside it can cause conflicts.',
            'Check the HDR option matches your display.'
        ]
    },
    {
        id: 'mpc-hc',
        category: 'media',
        name: 'MPC-HC',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://github.com/clsid2/mpc-hc',
        verdict:
            'The classic Windows player many people used with K-Lite. Still good, but its development has moved around.',
        usedBy: 'Long-time Windows users who got used to it a decade ago.',
        good: [
            'Very light, with built-in decoders',
            'Familiar interface',
            'Works with madVR and the MPC Video Renderer'
        ],
        bad: [
            'Sources disagree on which repository is the active one: check the release page',
            'Windows only',
            'MPC-BE gets newer features'
        ],
        os: ['windows'],
        settings: () => [
            ['Video renderer', 'MPC Video Renderer or madVR'],
            ['Hardware decoding', 'D3D11'],
            ['Codec pack', 'Not needed', 'It includes its own decoders.']
        ],
        tips: ['Download builds from the project’s own release page, not a download site.']
    },
    {
        id: 'potplayer',
        category: 'media',
        name: 'PotPlayer',
        tier: 'A-',
        price: 'Free',
        url: 'https://potplayer.daum.net/',
        verdict:
            'Extremely configurable Windows player with excellent hardware decoding. Closed source, and the installer may offer extras.',
        usedBy: 'Windows users who want to tune every part of playback.',
        good: ['Plays almost anything, very smooth', 'Huge number of settings', 'Strong hardware decoding'],
        bad: [
            'Closed source, so you can’t check what it sends',
            'The installer may offer extras: decline them',
            'Windows only'
        ],
        os: ['windows'],
        settings: hw => [
            ['Video renderer', 'EVR, or madVR for tuned colour'],
            ['Hardware decoding', hw.gpu === 'nvidia' ? 'NVDEC or D3D11' : 'D3D11'],
            ['Update check', 'Off'],
            ['Skin', 'A plain one']
        ],
        tips: ['Decline offered extras during install.']
    },
    {
        id: 'iina',
        category: 'media',
        name: 'IINA',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://iina.io/',
        verdict: 'The best Mac player: a native interface on top of mpv, so it keeps mpv’s picture quality.',
        usedBy: 'Mac users who want mpv without a config file.',
        good: ['Native Mac design', 'mpv’s playback engine', 'Picture in picture and online subtitles'],
        bad: ['Mac only'],
        os: ['macos'],
        settings: () => [
            ['Hardware decoding', 'Auto'],
            ['Online subtitles', 'OpenSubtitles'],
            ['Resume playback', 'On'],
            ['Extra mpv options', 'Add in Advanced if needed']
        ],
        tips: ['Anything you can set in mpv.conf you can set in IINA’s advanced settings.']
    },
    {
        id: 'kodi',
        category: 'media',
        name: 'Kodi',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://kodi.tv/',
        verdict: 'Not a simple player: a full-screen media centre for a TV and a library. Excellent for that job.',
        usedBy: 'Home-theatre PC owners and people with large libraries.',
        good: ['Artwork and library management', 'Remote control friendly', 'Matches refresh rate to the video'],
        bad: ['Overkill for single files', 'Add-ons from unofficial sources are risky', 'Setup takes time'],
        settings: () => [
            ['Adjust display refresh rate', 'On', 'Removes judder on movies.'],
            ['Sync playback to display', 'On'],
            ['Hardware acceleration', 'On'],
            ['Audio passthrough', 'On if your receiver decodes it']
        ],
        tips: ['Only install add-ons from Kodi’s official repository.']
    }
];

export const MORE_RECORDING: App[] = [
    {
        id: 'nvidia-app',
        category: 'recording',
        name: 'NVIDIA App (ShadowPlay)',
        tier: 'A',
        price: 'Free',
        url: 'https://www.nvidia.com/software/nvidia-app/',
        verdict: 'The lightest way to clip games on an NVIDIA card: the card’s encoder does the work.',
        usedBy: 'Most NVIDIA owners who just want instant replay.',
        good: ['Very small performance cost', 'Instant Replay saves the last moments', 'Works with most games'],
        bad: ['NVIDIA cards only', 'Fewer options than OBS', 'Overlay can clash with some anti-cheat'],
        os: ['windows'],
        warnings: hw =>
            hw.gpu !== 'nvidia' && hw.gpu !== 'unknown'
                ? [['This needs an NVIDIA graphics card, and yours is not.', 'danger']]
                : [],
        settings: () => [
            ['Instant Replay length', '30–120 seconds'],
            ['Video quality', '1080p at 60 FPS, a high bitrate'],
            ['Record microphone on a separate track', 'On'],
            ['In-game overlay', 'Off if you only use hotkeys']
        ],
        tips: ['Alt+F10 saves the replay by default.']
    },
    {
        id: 'amd-adrenalin',
        category: 'recording',
        name: 'AMD Adrenalin',
        tier: 'A-',
        price: 'Free',
        url: 'https://www.amd.com/en/products/software/adrenalin.html',
        verdict: 'Built into AMD’s driver, with the same idea as ShadowPlay. Settings vary by card and driver version.',
        usedBy: 'Radeon owners who want instant replay.',
        good: ['No extra install', 'Hardware encoding, small cost', 'AV1 on newer cards'],
        bad: ['AMD cards only', 'Menu names change between drivers', 'Fewer options than OBS'],
        os: ['windows'],
        warnings: hw =>
            hw.gpu !== 'amd' && hw.gpu !== 'unknown'
                ? [['This needs an AMD Radeon graphics card, and yours is not.', 'danger']]
                : [],
        settings: () => [
            ['Instant Replay duration', '30–120 seconds'],
            ['Encoder', 'AV1 or HEVC on supported cards'],
            ['Overlay hotkey', 'Check it doesn’t clash with your games']
        ],
        tips: ['Update the graphics driver before judging recording quality.']
    },
    {
        id: 'xbox-game-bar',
        category: 'recording',
        name: 'Xbox Game Bar',
        tier: 'B',
        price: 'Free, built into Windows',
        url: 'https://support.microsoft.com/windows/xbox-game-bar',
        verdict: 'Already on Windows: good enough for a quick clip, limited for anything more.',
        usedBy: 'People who want to record without installing anything.',
        good: ['Built in', 'Win+G is easy', 'Captures the game window'],
        bad: [
            'Limited quality and options',
            'Background recording costs performance',
            'Only works with a focused game window'
        ],
        os: ['windows'],
        settings: () => [
            ['Record in the background while I play', 'Off', 'It keeps recording and costs frames.'],
            ['Video frame rate and quality', 'High, 60 FPS'],
            ['Audio to record', 'Game, or game and mic']
        ],
        tips: ['Win+Alt+R starts and stops a recording.']
    },
    {
        id: 'medal',
        category: 'recording',
        name: 'Medal',
        tier: 'B+',
        price: 'Free, with paid options',
        url: 'https://medal.tv/',
        verdict:
            'Easy clipping and sharing, in exchange for an account and an overlay. Good for friends, less for control.',
        usedBy: 'Players who share clips online.',
        good: ['One-click clip sharing', 'Auto-detects games', 'Light on resources'],
        bad: [
            'Needs an account and uploads clips to its service',
            'Overlay may clash with anti-cheat',
            'Fewer settings than OBS'
        ],
        os: ['windows'],
        settings: () => [
            ['Upload clips automatically', 'Off unless you want it'],
            ['Hardware encoding', 'On'],
            ['Clip length', '30–60 seconds'],
            ['Overlay', 'Off for games with strict anti-cheat']
        ],
        tips: ['Check which games the app supports before relying on it.']
    },
    {
        id: 'streamlabs',
        category: 'recording',
        name: 'Streamlabs Desktop',
        tier: 'B',
        price: 'Free, with paid upsells',
        url: 'https://streamlabs.com/',
        verdict:
            'OBS with a friendlier setup, but heavier and full of upgrade prompts. Experienced streamers use OBS itself.',
        usedBy: 'Beginner streamers.',
        good: ['Easy setup and themes', 'Alerts and chat built in', 'Based on OBS'],
        bad: ['Uses more processor and memory than OBS', 'Promotes paid features', 'Harder to configure precisely'],
        os: ['windows', 'macos'],
        settings: () => [
            ['Encoder', 'Hardware (NVENC, AMF or QuickSync)'],
            ['Resolution and FPS', '1080p60 or 720p60'],
            ['Disable widgets you do not use', 'Yes']
        ],
        tips: ['If it feels heavy, OBS Studio with a few plugins does the same with less.']
    }
];

export const VIDEO_EDITORS: App[] = [
    {
        id: 'premiere',
        category: 'video',
        name: 'Premiere Pro',
        tier: 'A',
        price: 'Subscription',
        url: 'https://www.adobe.com/products/premiere.html',
        verdict: 'The industry standard in many studios, because of how well it works with the rest of Adobe’s tools.',
        usedBy: 'Agencies, broadcasters and creators who live in Adobe’s ecosystem.',
        good: [
            'Works with After Effects and Photoshop',
            'Widely used, so teams share projects',
            'Strong plug-in support'
        ],
        bad: ['Subscription only', 'Heavy and can crash on weak PCs', 'Resolve is stronger for colour and is free'],
        os: ['windows', 'macos'],
        minRam: 16,
        settings: hw => [
            [
                'Renderer',
                hw.gpu === 'nvidia'
                    ? 'Mercury Playback Engine GPU Acceleration (CUDA)'
                    : 'GPU acceleration for your card',
                'File ➔ Project Settings ➔ General.'
            ],
            ['Media cache location', 'A fast SSD', 'Clear it when it grows.'],
            ['Auto-save', 'Every 5–10 minutes'],
            ['Proxies for 4K', 'On'],
            ['Hardware accelerated decoding', 'On']
        ],
        tips: [
            'Clean the media cache now and then to free space.',
            'Keep source footage on a fast drive, not the system drive.'
        ]
    },
    {
        id: 'fcp',
        category: 'video',
        name: 'Final Cut Pro',
        tier: 'A',
        price: 'One-time purchase',
        url: 'https://www.apple.com/final-cut-pro/',
        verdict: 'The fastest editor on a Mac, and a one-time price. Mac only.',
        usedBy: 'Mac-based editors and YouTubers.',
        good: ['Excellent speed on Apple silicon', 'One-time price', 'Good proxy and background rendering'],
        bad: ['Mac only', 'Different, non-track-based timeline', 'Less common in big teams'],
        os: ['macos'],
        settings: () => [
            ['Library location', 'A fast external SSD'],
            ['Background rendering', 'On'],
            ['Proxy media for 4K and above', 'On when editing is slow'],
            ['Optimised media', 'Off for fast machines']
        ],
        tips: ['Keep libraries on an SSD, not a hard drive.']
    },
    {
        id: 'kdenlive',
        category: 'video',
        name: 'Kdenlive',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://kdenlive.org/',
        verdict: 'The best open-source editor. Works well for normal projects, less so with complex colour work.',
        usedBy: 'Linux users, and anyone who wants an open editor.',
        good: ['Free, no watermark', 'Proxy clips, multi-track timeline', 'Runs on Linux, Windows and Mac'],
        bad: ['Less polished than Resolve', 'Crashes more on big projects', 'Weak colour tools'],
        settings: () => [
            ['Proxy clips', 'On for large footage'],
            ['Preview resolution', 'Half or lower while editing'],
            ['Auto-save', 'On'],
            ['Hardware encoding', 'Use your card in render settings']
        ],
        tips: ['On Linux, the Flatpak or AppImage is usually newest.']
    },
    {
        id: 'shotcut',
        category: 'video',
        name: 'Shotcut',
        tier: 'B',
        price: 'Free, open source',
        url: 'https://shotcut.org/',
        verdict: 'A simple and light free editor. Good for quick work.',
        usedBy: 'Beginners and people who need basic edits quickly.',
        good: ['Light', 'Free on every platform', 'No watermark'],
        bad: ['Dated interface', 'Not for large projects'],
        settings: () => [
            ['Proxy', 'On for 4K'],
            ['Hardware encoder', 'Use in export if available'],
            ['Preview scaling', '720p or 540p while editing']
        ],
        tips: ['Export with hardware encoding for big speedups.']
    },
    {
        id: 'capcut',
        category: 'video',
        name: 'CapCut',
        tier: 'B',
        price: 'Free, with paid features',
        url: 'https://www.capcut.com/',
        verdict: 'Fast for short social videos. Owned by ByteDance, with features moving behind a paywall.',
        usedBy: 'Short-form creators.',
        good: ['Fast templates, captions and effects', 'Easy for beginners', 'Mobile and desktop'],
        bad: [
            'Owned by ByteDance, so check your privacy comfort',
            'More features go behind a paywall over time',
            'Weak for long projects'
        ],
        os: ['windows', 'macos'],
        settings: () => [
            ['Cache location', 'A drive with room'],
            ['Export presets', 'Your platform’s size'],
            ['Cloud storage', 'Check what uploads']
        ],
        tips: ['Read the licence for what you can do with exports before using templates commercially.']
    }
];

export const IMAGE_APPS: App[] = [
    {
        id: 'photoshop',
        category: 'images',
        name: 'Photoshop',
        tier: 'A',
        price: 'Subscription',
        url: 'https://www.adobe.com/products/photoshop.html',
        verdict: 'The industry standard for photo editing and compositing. No Linux version, and a subscription.',
        usedBy: 'Photographers, retouchers and designers, because clients and teams send PSD files.',
        good: ['The standard file format', 'Powerful selection and retouching tools', 'Plug-ins and generative tools'],
        bad: ['Subscription only', 'No Linux version', 'Memory hungry'],
        os: ['windows', 'macos'],
        minRam: 16,
        settings: hw => [
            ['Memory usage', hw.ram >= 32 ? '75–80%' : '70%', 'Edit ➔ Preferences ➔ Performance.'],
            ['Scratch disk', 'The fastest SSD with free space'],
            ['History states', '20–50'],
            ['Use Graphics Processor', hw.gpu === 'unknown' ? 'On; lower if the canvas glitches' : 'On'],
            ['Cache levels', '4–6 for photos', 'Raise for very large files.']
        ],
        tips: [
            'The scratch disk fills quickly with big files: keep it off the system drive if you can.',
            'Pixelmator Pro or Affinity are lighter if you don’t need PSD collaboration.'
        ]
    },
    {
        id: 'affinity',
        category: 'images',
        name: 'Affinity',
        tier: 'A-',
        price: 'Reported free with a Canva account',
        url: 'https://www.affinity.studio/',
        verdict:
            'A one-time-purchase alternative to Adobe that was reported to become free. Check the current terms on the site.',
        usedBy: 'Designers and photographers who left Adobe’s subscription.',
        good: ['Photo, vector and layout in one', 'Strong performance', 'No subscription'],
        bad: ['Terms and prices have changed recently: check them', 'Fewer plug-ins than Adobe', 'No Linux version'],
        os: ['windows', 'macos'],
        settings: () => [
            ['Hardware acceleration', 'On'],
            ['Undo limit', '100'],
            ['Autosave', 'On'],
            ['Cloud features', 'Off if you don’t need them']
        ],
        tips: ['Confirm what the free version includes before depending on it for work.']
    },
    {
        id: 'krita',
        category: 'images',
        name: 'Krita',
        tier: 'A',
        price: 'Free, open source',
        url: 'https://krita.org/',
        verdict: 'The best free painting and illustration program, designed for artists with a tablet.',
        usedBy: 'Digital painters, comic artists and animators.',
        good: ['Brush engine is excellent', 'Free with no limits', 'Animation tools included'],
        bad: ['Weaker for photo editing', 'Large files are slow on weak PCs'],
        settings: () => [
            ['Canvas graphics acceleration', 'On', 'Settings ➔ Configure Krita ➔ Display.'],
            [
                'Tablet input API',
                'Windows Ink, or WinTab if pressure fails',
                'The usual fix for a tablet with no pressure.'
            ],
            ['Memory limit', 'About half of your memory'],
            ['Swap location', 'On an SSD']
        ],
        tips: ['If pressure doesn’t work, switch between Windows Ink and WinTab and restart.']
    },
    {
        id: 'inkscape',
        category: 'images',
        name: 'Inkscape',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://inkscape.org/',
        verdict:
            'The standard open-source vector editor. Fine for logos and icons, rougher than Illustrator for big layouts.',
        usedBy: 'Designers on Linux, and anyone needing vector work for free.',
        good: ['Free, SVG native', 'Strong tools for logos and icons', 'Cross-platform'],
        bad: ['Can slow down with complex files', 'Interface differs from Adobe'],
        settings: () => [
            ['Rendering cache size', 'Increase on a PC with memory to spare'],
            ['Hardware acceleration', 'On in newer versions'],
            ['Auto-save', 'On']
        ],
        tips: ['Save as plain SVG for the web, and keep an Inkscape SVG as your working file.']
    },
    {
        id: 'paintnet',
        category: 'images',
        name: 'Paint.NET',
        tier: 'B+',
        price: 'Free, or a small purchase',
        url: 'https://www.getpaint.net/',
        verdict: 'A quick, simple Windows image editor between Paint and Photoshop.',
        usedBy: 'Windows users who need fast edits.',
        good: ['Fast and simple', 'Layers and plug-ins', 'Light'],
        bad: ['Windows only', 'Not for advanced photo work'],
        os: ['windows'],
        settings: () => [
            ['Hardware acceleration', 'On'],
            ['Update check', 'Your choice']
        ],
        tips: ['The Microsoft Store version costs a little and funds the project.']
    }
];

export const AUDIO_APPS: App[] = [
    {
        id: 'audacity',
        category: 'audio',
        name: 'Audacity',
        tier: 'A-',
        price: 'Free, open source',
        url: 'https://www.audacityteam.org/',
        verdict:
            'The standard free audio editor. After a 2021 privacy controversy it dropped most data collection; check the settings.',
        usedBy: 'Podcasters, students and anyone cleaning up recordings.',
        good: ['Free and open source', 'Simple recording and editing', 'Many effects'],
        bad: [
            'Destructive by default',
            'Owned by Muse Group, which tried data collection in 2021',
            'Not for music production'
        ],
        settings: () => [
            ['Application update checks', 'Off if you want no network use'],
            ['Audio host (Windows)', 'WASAPI', 'For lowest latency.'],
            ['Sample rate', '48 kHz'],
            ['Recording latency correction', 'Measure and set it']
        ],
        tips: ['Tenacity is a community fork if you want a version with no corporate ties.']
    },
    {
        id: 'reaper',
        category: 'audio',
        name: 'Reaper',
        tier: 'A',
        price: '$60 licence, free to evaluate',
        url: 'https://www.reaper.fm/',
        verdict: 'A very light and flexible DAW used by many professionals because of its price and stability.',
        usedBy: 'Podcast editors, mixers and game-audio people.',
        good: ['Tiny and fast', 'Cheap, with a full free trial', 'Customisable'],
        bad: ['Plain look until you theme it', 'A lot of options'],
        settings: hw => [
            [
                'Audio system',
                hw.os === 'windows' ? 'ASIO if your interface has a driver, or WASAPI' : 'Your interface’s driver'
            ],
            ['Buffer size', '128–256 samples, lower for recording'],
            ['Sample rate', '48 kHz'],
            ['Auto-save', 'On']
        ],
        tips: ['Raise the buffer while mixing, lower it while recording.']
    },
    {
        id: 'ardour',
        category: 'audio',
        name: 'Ardour',
        tier: 'B+',
        price: 'Free, open source',
        url: 'https://ardour.org/',
        verdict: 'A full open-source DAW, strongest on Linux.',
        usedBy: 'Linux musicians and engineers.',
        good: ['Professional features', 'Works with JACK and PipeWire', 'Open source'],
        bad: ['More setup than Reaper', 'Binary builds ask for a small payment'],
        settings: () => [
            ['Audio system', 'PipeWire-JACK on Linux'],
            ['Buffer size', '128–256'],
            ['Sample rate', '48 kHz']
        ],
        tips: ['On Linux, use the PipeWire JACK bridge rather than running a separate JACK server.']
    },
    {
        id: 'fl-studio',
        category: 'audio',
        name: 'FL Studio',
        tier: 'A-',
        price: 'One-time purchase',
        url: 'https://www.image-line.com/fl-studio/',
        verdict: 'Fast for making beats, with lifetime free updates. Less natural for recording live instruments.',
        usedBy: 'Electronic and hip-hop producers.',
        good: ['Fast pattern workflow', 'Lifetime free updates', 'Huge plug-in support'],
        bad: ['Not as good for recording', 'Paid', 'Windows and Mac only'],
        os: ['windows', 'macos'],
        settings: () => [
            ['Audio device', 'ASIO driver of your interface (FL Studio ASIO if none)'],
            ['Buffer length', 'As low as stays clean'],
            ['Sample rate', '48 kHz'],
            ['Plug-in processing', 'Multithreaded']
        ],
        tips: ['Keep sample libraries on an SSD.']
    },
    {
        id: 'ableton',
        category: 'audio',
        name: 'Ableton Live',
        tier: 'A',
        price: 'Paid editions',
        url: 'https://www.ableton.com/live/',
        verdict: 'The standard for live performance and electronic music. Expensive and strong at loop-based work.',
        usedBy: 'Electronic musicians and live performers.',
        good: ['Excellent for performing and looping', 'Strong built-in instruments', 'Stable'],
        bad: ['Expensive', 'Windows and Mac only', 'Less natural for linear recording'],
        os: ['windows', 'macos'],
        minRam: 16,
        settings: () => [
            ['Audio device', 'ASIO driver of your interface'],
            ['Buffer size', '128–256 samples'],
            ['Sample rate', '48 kHz'],
            ['Auto-save', 'On']
        ],
        tips: ['Use Freeze Track to save processor power.']
    }
];

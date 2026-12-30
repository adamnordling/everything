/**
 * Every tool on the site, listed once. The sidebar, the About cards, the view panels and the structured data in
 * index.html are generated from this list when the page is built (vite.config.ts), so keep it free of imports.
 */

/** In the order the sidebar and the About page show them: Overview and the daily tools first, then by name. */
export const GROUPS = [
    'Overview',
    'Everyday tools',
    'Design',
    'Developer',
    'Files & media',
    'Home & life',
    'PC & devices',
    'Security & network'
] as const;

/** Line ending of the 16 px icon's strokes; `filled` is a solid 15 px icon. */
type IconStyle = 'round' | 'cap' | 'join' | 'filled';

interface ToolInfo {
    /** The hash in the address, such as `#timer`. Changing it breaks bookmarks. */
    id: string;
    name: string;
    group: (typeof GROUPS)[number];
    /** Extra words the sidebar search should find. */
    keywords?: string;
    /** The About card's text; no card without it. */
    summary?: string;
    /** Follows the name in the structured data search engines read. */
    feature?: string;
    style?: IconStyle;
    /** The shapes inside a 24 x 24 SVG. */
    icon: string;
}

export const TOOLS = [
    {
        id: 'dashboard',
        name: 'Dashboard',
        group: 'Overview',
        keywords: 'clock weather calendar tasks news speedtest ip time zone water',
        summary:
            'The home screen: a precise clock with Unix time, sunrise, sunset and daylight saving details, a time zone converter, live weather from Open-Meteo, network and hardware telemetry with a speed test, and a Swedish calendar with name days, red days and bridge days. Tasks, deadlines, water, daily routine and tech news with comments live here too.',
        feature: 'clock and timezone converter, weather, tech news, calendar, tasks, routines, water tracker',
        icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect>'
    },
    {
        id: 'about',
        name: 'About',
        group: 'Overview',
        icon: '<circle cx="12" cy="12" r="9"></circle><line x1="12" y1="11" x2="12" y2="16"></line><line x1="12" y1="8" x2="12" y2="8.01"></line>'
    },
    {
        id: 'brain-training',
        name: 'Brain Training',
        group: 'Everyday tools',
        keywords: 'math wordle typing memory reaction brain gym logic iq test matrigma alva matrices recruitment',
        summary:
            'A daily circuit of ten cognitive and motor drills: Zetamac mental arithmetic, a useful-field-of-view flash test, Dual N-Back, spatial memory, Stroop, reaction time, Wordle, logic test practice (matrices, figure series, rotation and number series), aim and typing. It keeps your streak, best times and personal records.',
        feature: 'ten daily cognitive and motor drills, with logic test practice',
        icon: '<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"></path><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"></path><path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"></path><path d="M17.599 6.5a3 3 0 0 0 .399-1.375"></path><path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"></path><path d="M3.477 10.896a4 4 0 0 1 .585-.396"></path><path d="M19.938 10.5a4 4 0 0 1 .585.396"></path><path d="M6 18a4 4 0 0 1-1.967-.516"></path><path d="M19.967 17.484A4 4 0 0 1 18 18"></path>'
    },
    {
        id: 'coding-agent-setup',
        name: 'Coding Agent Setup',
        group: 'Developer',
        keywords:
            'claude.md settings.json permissions context7 ctx7 karpathy ponytail adhd skills ai agent codex openai agents.md config.toml gemini gemini.md',
        summary:
            'Sets up Claude Code, Codex or Gemini CLI for all your projects: pick your instructions, click together the settings with every option explained, add Context7 docs and copy one install script.',
        feature: 'Claude Code, Codex and Gemini CLI instructions, settings and skill installer',
        style: 'round',
        icon: '<polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line>'
    },
    {
        id: 'ai-models',
        name: 'AI Model Radar',
        group: 'Developer',
        keywords:
            'ai llm models leaderboard benchmark best new open source free price pricing api cost rate limit rpm rpd context claude gpt gemini llama deepseek qwen mistral openrouter artificial analysis compare',
        summary:
            'Live ranking of the newest and strongest AI models, with the reasons each one stands out. Browse by intelligence, coding, agents, finance, legal and design, filter by open weights, free, price and context, estimate a monthly API bill, see free-tier rate limits and compare models side by side.',
        feature: 'live AI model leaderboard with prices, free tiers, rate limits and monthly cost estimates',
        style: 'round',
        icon: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline>'
    },
    {
        id: 'coding-flashcards',
        name: 'Coding Flashcards',
        group: 'Everyday tools',
        keywords: 'cs hotkey',
        summary:
            'Visual cards for editors, browsers, operating system shortcuts, languages, security and DevOps. Drill them one at a time, and practise Vim, browser, Windows and terminal shortcuts in built-in simulators.',
        feature: 'hotkey and computer-science flashcards',
        icon: '<rect x="2" y="6" width="16" height="14" rx="2"></rect><path d="M6 6V4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2"></path>'
    },
    {
        id: 'project-scaffolder',
        name: 'Project Scaffolder',
        group: 'Developer',
        keywords: 'scaffold project docker comments developer handbook scaffolder',
        summary:
            'Scaffolds new projects: web and full-stack apps, backends, desktop apps, CLIs, browser extensions, libraries and Python machine learning, with your choice of language, linter, tests, database, Docker and CI.',
        feature: 'project scaffolder for web, backend, desktop and CLI',
        icon: '<polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline>'
    },
    {
        id: 'comment-remover',
        name: 'Code Comment Remover',
        group: 'Developer',
        keywords:
            'remove strip delete comments code todo fixme extract translate diff minify clean javascript python css html',
        summary:
            'Removes comments from code in many languages, or pulls out the TODOs, FIXMEs and doc comments instead. Can translate comments and shows a diff of every change. The code stays in your browser; only online translation sends the comments to MyMemory.',
        feature: 'remove, extract and translate code comments with a diff',
        icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><line x1="9" y1="9" x2="15" y2="15"></line><line x1="15" y1="9" x2="9" y2="15"></line>'
    },
    {
        id: 'song-finder',
        name: 'Song Finder',
        group: 'Everyday tools',
        keywords: 'music songs similar recommendations playlist spotify youtube discover new artists listenbrainz',
        summary:
            'Import your Spotify playlists and find new songs for each of them: listen, like and copy them back. New releases from your artists. No account here.',
        feature: 'similar-song finder for your Spotify playlists, with new releases from your artists',
        icon: '<path d="M9 18V5l11-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="17" cy="16" r="3"></circle>'
    },
    {
        id: 'job-tracker',
        name: 'Job Tracker',
        group: 'Everyday tools',
        keywords:
            'jobb jobs job ads annons platsbanken arbetsförmedlingen linkedin application apply career requirements skills salary compare resume cv',
        summary:
            'Find jobs on Platsbanken by title and place, or add any ad by pasting it, and see its requirements, work tasks, pay and company info at a glance. Keeps track of how far each application got, the companies and the skills you still need to learn, and builds a CV and personal letter as a PDF.',
        feature: 'job search, ad summaries, application tracking, skill gaps, CV and cover letter maker',
        icon: '<rect x="2" y="7" width="20" height="14" rx="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>'
    },
    {
        id: 'tv-guide',
        name: 'TV Guide',
        group: 'Home & life',
        keywords: 'tv guide tablå på tv ikväll idag svt tv4 kanal 5 film serier mtv discovery',
        summary:
            'What is on Swedish TV now, tonight and tomorrow, channel by channel, with a filter for films and series. Also the sport on TV in one list, and what is new on SVT Play.',
        feature: 'Swedish TV listings with filters for films, series and time, sport on TV and new on SVT Play',
        icon: '<rect x="3" y="7" width="18" height="13" rx="2"></rect><path d="M8 3l4 4 4-4"></path>'
    },
    {
        id: 'films-series',
        name: 'Films & Series',
        group: 'Everyday tools',
        keywords:
            'films movies series tv shows new releases imdb rotten tomatoes rating top list filmer serier nya anime search follow watching episodes where to watch streaming justwatch',
        summary:
            'Search films, series and anime, or browse what is new, popular and top rated, with IMDb and Rotten Tomatoes ratings, trailers, where to watch and a date for every episode. Mark a series as watching to see its next episode on the dashboard.',
        feature: 'film, series and anime search with ratings, where to watch and next episodes of series you watch',
        icon: '<rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4M7 12h10"></path>'
    },
    {
        id: 'random-picker',
        name: 'Dice & Random Picker',
        group: 'Home & life',
        keywords: 'dice wheel coin cards randomizer',
        summary:
            "Dice, a spin wheel, coin flips, numbers, list and team shuffling, playing cards and a magic 8-ball, all using your browser's secure random generator.",
        feature:
            '3D dice roller, spin wheel, coin flip, random numbers and lottery picks, team maker, cards and magic 8-ball',
        style: 'round',
        icon: '<rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8" cy="8" r="1" fill="currentColor"></circle><circle cx="16" cy="8" r="1" fill="currentColor"></circle><circle cx="12" cy="12" r="1" fill="currentColor"></circle><circle cx="8" cy="16" r="1" fill="currentColor"></circle><circle cx="16" cy="16" r="1" fill="currentColor"></circle>'
    },
    {
        id: 'money-check',
        name: 'Money Check',
        group: 'Home & life',
        keywords:
            'salary after tax sweden lön efter skatt budget calculator skatteverket benefits bidrag bostadsbidrag a-kassa eligibility',
        summary:
            'Your Swedish salary after tax, a monthly budget and a check of which benefits you may get, with guides to banks and index funds, a-kassa and losing your job, and earning money online.',
        feature: 'Swedish salary after tax, budget, benefit check, saving and investing, a-kassa and safety net guide',
        style: 'cap',
        icon: '<rect x="3" y="6" width="18" height="13" rx="2"></rect><path d="M3 10h18"></path><path d="M16 14.5h2"></path>'
    },
    {
        id: 'stock-crypto-prices',
        name: 'Stock & Crypto Prices',
        group: 'Everyday tools',
        keywords: 'crypto bitcoin currency exchange rates stocks finance markets',
        summary:
            'Daily ups and downs for the 100 largest cryptocurrencies and the main currencies, a crypto heatmap, US stocks with your own Finnhub key, and your own watchlist.',
        feature: 'stock, cryptocurrency and currency prices with a heatmap and watchlist',
        style: 'round',
        icon: '<polyline points="3 17 9 11 13 15 21 7"></polyline><polyline points="15 7 21 7 21 13"></polyline>'
    },
    {
        id: 'timer-stopwatch',
        name: 'Timer & Stopwatch',
        group: 'Everyday tools',
        keywords: 'pomodoro stopwatch countdown alarm pomodoro countdown',
        summary:
            'Countdown, Pomodoro and stopwatch with laps, alarm sounds and notifications. It keeps accurate time while you use other tools.',
        feature: 'countdown, Pomodoro and stopwatch with alarm sounds, mute, notifications and background accuracy',
        style: 'round',
        icon: '<circle cx="12" cy="13" r="8"></circle><polyline points="12 9 12 13 14.5 14.5"></polyline><line x1="9" y1="2" x2="15" y2="2"></line>'
    },
    {
        id: 'colour-picker',
        name: 'Colour Picker',
        group: 'Design',
        keywords: 'image eyedropper palette hex rgb hsl color picker',
        summary:
            "Pick colours from an image or your screen, copy them as hex, rgb, hsl, hsv, CMYK or OKLCH, find an image's dominant colours and export palettes. The image never leaves your device.",
        feature: 'pick colours from an image or screen, dominant colour palettes and WCAG contrast',
        style: 'round',
        icon: '<rect x="3" y="3" width="18" height="18" rx="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline>'
    },
    {
        id: 'contrast-checker',
        name: 'Colour Contrast Checker',
        group: 'Design',
        keywords: 'colour color contrast wcag accessibility hex rgb hsl picker colour contrast',
        summary:
            'Check that text is readable on its background (WCAG), convert between hex, rgb and hsl, and get a colour that passes.',
        feature: 'WCAG contrast checker and colour format converter',
        icon: '<circle cx="12" cy="12" r="9"></circle><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"></path>'
    },
    {
        id: 'favicon-generator',
        name: 'Favicon Generator',
        group: 'Design',
        keywords: 'favicon studio',
        summary:
            'Design an icon or upload one, then download everything a website needs in one ZIP: .ico, .svg, PNG sizes, Apple and Android icons, a web manifest and the matching head snippet.',
        feature: 'ICO, SVG, PNG, Apple and Android icon ZIP with manifest, or design one in-app',
        style: 'join',
        icon: '<rect x="3" y="3" width="18" height="18" rx="5"></rect><polygon points="12 7.5 13.6 10.7 17 11.2 14.5 13.6 15.1 17 12 15.4 8.9 17 9.5 13.6 7 11.2 10.4 10.7 12 7.5"></polygon>'
    },
    {
        id: 'open-graph-maker',
        name: 'Open Graph Image Maker',
        group: 'Design',
        keywords: 'social preview meta og social preview',
        summary:
            'Design 1200 × 630 social preview images with crop-safe guides, see how they look on LinkedIn, X, Discord, Slack and WhatsApp, and copy the matching Open Graph tags.',
        feature: '1200 x 630 social preview images with platform previews and Open Graph tags',
        icon: '<rect x="3" y="4" width="18" height="14" rx="2"></rect><path d="M7 14l3-3 3 3 4-4 2 2"></path><line x1="7" y1="21" x2="17" y2="21"></line>'
    },
    {
        id: 'qr-code-generator',
        name: 'QR Code Generator',
        group: 'Home & life',
        summary:
            'QR codes for links and text, Wi-Fi, contacts, email, phone, SMS and locations. Choose colours, dot and corner shapes, add a logo and export as PNG or SVG.',
        feature: 'URL, Wi-Fi, contact, email, SMS and location codes with styling, logo, PNG and SVG export',
        style: 'join',
        icon: '<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"></path>'
    },
    {
        id: 'file-viewer',
        name: 'File Viewer',
        group: 'Files & media',
        keywords: 'csv json xml markdown viewer file previewer csv json',
        summary:
            'Open CSV, TSV, JSON, XML, Markdown, code or images and see the raw file next to a structured view: sortable tables, collapsible trees, rendered Markdown, image metadata and a hex view for binaries.',
        feature: 'CSV, JSON, XML, Markdown, text and image metadata side by side with the raw file',
        style: 'round',
        icon: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><polyline points="14 3 14 8 19 8"></polyline><circle cx="11.5" cy="14" r="2.5"></circle><line x1="13.5" y1="16" x2="16" y2="18.5"></line>'
    },
    {
        id: 'image-studio',
        name: 'Image Studio',
        group: 'Files & media',
        keywords:
            'image studio resizer converter compressor resize compress convert photo webp avif png jpg jpeg svg ico',
        summary:
            'Resize, compress and convert PNG, JPG, WebP, AVIF, JPEG XL, SVG and ICO images with WebAssembly. Compare before and after, or process a whole batch and download it as a ZIP.',
        feature: 'WebP, AVIF, JPEG XL, MozJPEG, PNG (OxiPNG), ICO and SVG resizing and conversion via WebAssembly',
        icon: '<rect x="3" y="3" width="18" height="18" rx="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline>'
    },
    {
        id: 'text-tools',
        name: 'Text Tools',
        group: 'Files & media',
        keywords: 'word count case diff lorem regex regular expression text toolkit',
        summary:
            'Count words and keywords against length limits, convert between cases, clean up messy text, compare two versions line by line, test regular expressions and generate Lorem Ipsum.',
        feature:
            'word and character counter, Lorem Ipsum generator, case converter, text cleanup and diff, and a regex tester',
        style: 'round',
        icon: '<polyline points="4 7 4 4 20 4 20 7"></polyline><line x1="9" y1="20" x2="15" y2="20"></line><line x1="12" y1="4" x2="12" y2="20"></line>'
    },
    {
        id: 'unit-converter',
        name: 'Unit Converter & Calculator',
        group: 'Home & life',
        keywords: 'unit calculator percent rem px aspect ratio rule of three km miles units',
        summary:
            'Convert length, weight, temperature, volume, data and time, and work out percentages, proportions, aspect ratios and CSS sizes.',
        feature: 'unit converter, percentages, rule of three, aspect ratio and px to rem',
        style: 'cap',
        icon: '<rect x="4" y="3" width="16" height="18" rx="2"></rect><line x1="8" y1="7" x2="16" y2="7"></line><path d="M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"></path>'
    },
    {
        id: 'dns-lookup',
        name: 'DNS Lookup',
        group: 'Security & network',
        summary:
            "Look up any record and compare resolvers, check a domain's security and email setup, and race public DNS providers to find the fastest one for you. Queries use encrypted DNS.",
        feature: 'DNS records, resolver comparison, domain email and DNSSEC health check, and a DNS speed race',
        style: 'round',
        icon: '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><path d="M3 11h16M11 3a12 12 0 0 1 0 16M11 3a12 12 0 0 0 0 16"></path>'
    },
    {
        id: 'hash-calculator',
        name: 'Hash & Checksum Calculator',
        group: 'Security & network',
        keywords: 'checksum md5 sha csp hmac sha md5',
        summary:
            'SHA-256, SHA-384, SHA-512, SHA-1, MD5 and CRC32 for text and for files as large as a Windows ISO. Verifies checksums, builds CSP and Subresource Integrity hashes, signs with HMAC and derives keys with PBKDF2.',
        feature: 'SHA-256/384/512, SHA-1, MD5 and CRC32 checksums, HMAC, PBKDF2, CSP hashes and SRI tokens',
        icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>'
    },
    {
        id: 'password-generator',
        name: 'Password & Token Generator',
        group: 'Security & network',
        keywords: 'jwt password 2fa totp uuid key tokens secrets jwt 2fa',
        summary:
            'Decode and verify JWTs, generate 2FA codes, create strong passwords and passphrases, check them against known leaks, and make keys and IDs. Nothing is saved.',
        feature:
            'JWT decoder and verifier, 2FA TOTP code generator, password and passphrase generator with breach check, keys, UUIDs and encoders',
        style: 'round',
        icon: '<circle cx="8" cy="15" r="4"></circle><path d="M10.85 12.15 19 4"></path><path d="M18 5l3 3"></path><path d="M15 8l3 3"></path>'
    },
    {
        id: 'subnet-calculator',
        name: 'Subnet Calculator',
        group: 'Security & network',
        keywords: 'ip ipv4 ipv6 vlsm cidr engine',
        summary:
            'IPv4 and IPv6 subnet calculations, network splitting, VLSM planning and CIDR aggregation, with a binary view and a prefix cheat sheet.',
        feature: 'IPv4 and IPv6 calculator, subnet splitter, VLSM planner and CIDR aggregation',
        icon: '<circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1 4-10z"></path>'
    },
    {
        id: 'sports-esports',
        name: 'Sports & Esports',
        group: 'Everyday tools',
        keywords:
            'sports esports scores matches standings results league of legends lec lck lpl lcs dota football bundesliga baseball mlb',
        summary: 'Matches, results and standings for esports, football, hockey, basketball, Formula 1, UFC and more.',
        feature: 'esports and sports fixtures, results and standings',
        style: 'round',
        icon: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22"></path><path d="M14 14.7V17c0 .6.5 1 1 1.2 1.1.6 2 2 2 3.8"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>'
    },
    {
        id: 'patch-notes',
        name: 'Patch Notes',
        group: 'Everyday tools',
        keywords: 'patch notes changelog release notes versions update league of legends lol typescript what changed',
        summary:
            'The full notes for each version of games and programming tools, with every version in a list beside them and a banner that sums up what changed. Starts with League of Legends and TypeScript.',
        feature: 'patch notes and release notes for League of Legends and TypeScript, by version',
        style: 'round',
        icon: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><polyline points="14 3 14 8 19 8"></polyline><line x1="9" y1="13" x2="15" y2="13"></line><line x1="9" y1="17" x2="15" y2="17"></line>'
    },
    {
        id: 'workout-planner',
        name: 'Workout Planner',
        group: 'Everyday tools',
        keywords:
            'gym training exercise muscle strength hypertrophy dumbbell barbell bodyweight split tier list stretching flexibility splits mobility posture warm-up',
        summary:
            'A weekly training plan built from the equipment you have, your goal and your days, with a tier list of exercises for every muscle and why each ranks where it does, and a stretching guide for your goal.',
        feature: 'workout plan generator with exercise tier lists',
        style: 'round',
        icon: '<line x1="6" y1="12" x2="18" y2="12"></line><rect x="3" y="7" width="3" height="10" rx="1"></rect><rect x="18" y="7" width="3" height="10" rx="1"></rect>'
    },
    {
        id: 'supplement-stack',
        name: 'Supplement Stack',
        group: 'Home & life',
        keywords:
            'vitamin d3 k2 mk7 magnesium omega 3 zinc selenium boron glycine creatine nac b12 iodine jod multivitamin taurine citrulline fibre fiber psyllium husk kosttillskott tillskott apotea price sek',
        summary:
            'The supplements worth taking in Sweden, with why you may be short, the dose, the best form, what to take them with and what to keep apart, plus a ranked list of Swedish products priced in SEK.',
        feature: 'supplement guide with doses, forms, interactions and Swedish product tier lists in SEK',
        style: 'round',
        icon: '<path d="M10.5 20.5 3.5 13.5a4.95 4.95 0 0 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"></path><path d="m8.5 8.5 7 7"></path>'
    },
    {
        id: 'pc-builder',
        name: 'PC Builder',
        group: 'PC & devices',
        keywords:
            'computer build parts gaming cpu gpu motherboard ram ssd power supply case compatibility price sek bygga dator',
        summary:
            'Pick parts for a new computer and see it drawn as you go. It checks that they fit, shows what is missing, estimates the power draw and adds up the price in SEK.',
        feature: 'PC part picker with compatibility checks and prices in SEK',
        style: 'round',
        icon: '<rect x="5" y="2" width="14" height="20" rx="2"></rect><circle cx="12" cy="15" r="3"></circle><line x1="9" y1="6" x2="15" y2="6"></line><line x1="9" y1="9" x2="15" y2="9"></line>'
    },
    {
        id: 'linux-optimization',
        name: 'Linux Optimization',
        group: 'PC & devices',
        keywords: 'ubuntu mint fedora arch cachyos debian opensuse bazzite pop distro drivers setup guide',
        summary:
            'A step-by-step Linux guide: picking a distro, BIOS settings, installing, drivers, apps, tweaks and backups, with commands matched to your distro and hardware.',
        feature: 'Linux install, driver, tweak and cleanup guide',
        icon: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><polyline points="7 9 10 12 7 15"></polyline><line x1="13" y1="15" x2="17" y2="15"></line>'
    },
    {
        id: 'phone-optimization',
        name: 'Phone Optimization',
        group: 'PC & devices',
        keywords: 'android iphone ios samsung pixel xiaomi oneplus debloat adb battery privacy developer options',
        summary:
            'A guide for Android phones and iPhone: removing bloat, battery, speed, privacy, security, developer options and apps, matched to your make and goals.',
        feature: 'Android and iPhone debloat, battery, privacy and security guide',
        icon: '<rect x="6" y="2" width="12" height="20" rx="2"></rect><line x1="11" y1="18" x2="13" y2="18"></line>'
    },
    {
        id: 'app-optimization',
        name: 'App Optimization',
        group: 'PC & devices',
        keywords:
            'program settings compare tier list ide editor vs code zed neovim browser spotify discord steam obs vlc password manager game league tft wow poe bdo fps',
        summary:
            'The settings worth changing in popular programs and games, matched to your PC, with hidden fixes, warnings for weak hardware and tier lists comparing each kind.',
        feature: 'Program settings checklists and app comparisons',
        icon: '<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect>'
    },
    {
        id: 'tv-optimization',
        name: 'TV Optimization',
        group: 'PC & devices',
        keywords:
            'smart tv samsung tizen lg webos sony google android fire stick roku apple tv acr picture settings ads adb',
        summary: 'A checklist of the best settings for your smart TV or streaming box, plus apps to remove and add.',
        feature: 'Smart TV settings checklist and app clean-up',
        icon: '<rect x="2" y="4" width="20" height="13" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line>'
    },
    {
        id: 'windows-optimization',
        name: 'Windows Optimization',
        group: 'PC & devices',
        keywords: 'setup guide tuning playbook',
        summary:
            'Scan your PC, then follow the steps in order: backup, BIOS settings, a clean Windows install, drivers, removing bloat with WinUtil, latency tweaks and clean-up, adjusted to your own hardware.',
        feature: 'Windows 10/11 clean install, driver, tweak and cleanup guide',
        style: 'filled',
        icon: '<path d="M3 5.479v5.771h7.714V3.125L3 5.479zm0 13.042l7.714 2.354V12.75H3v5.771zM11.857 3v8.25H21V1.75L11.857 3zm0 9.75V21L21 22.25V12.75h-9.143z" />'
    },
    {
        id: 'yt-dlp-command-builder',
        name: 'yt-dlp Command Builder',
        group: 'Files & media',
        keywords: 'yt-dlp download mp3 video youtube extractor download',
        summary:
            'Builds ready-to-run yt-dlp commands for audio, video, playlists and precise time slices, with presets and volume adjustment.',
        feature: 'yt-dlp commands with stream slicing and volume gain',
        icon: '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon>'
    }
] as const satisfies readonly ToolInfo[];

export type ToolId = (typeof TOOLS)[number]['id'];

/** A group's tools by name; the overview keeps the order written above, so the dashboard stays first. */
export function toolsIn(group: (typeof GROUPS)[number]): ToolInfo[] {
    const found: ToolInfo[] = TOOLS.filter(t => t.group === group);
    return group === 'Overview' ? found : found.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export const toolName = (id: ToolId): string => TOOLS.find(t => t.id === id)?.name ?? id;

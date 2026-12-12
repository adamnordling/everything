# Everything

Local-first developer & system utility suite. Built with pure TypeScript, native Web APIs, and CSS cascade layers. Zero telemetry. Zero remote tracking.

[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-emerald?style=flat-square)](LICENSE)
[![Privacy](https://img.shields.io/badge/Privacy-100%25_Client--Side-10b981?style=flat-square)](#privacy-architecture)
[![BeaverCheck](https://beavercheck.com/badge?url=https%3A%2F%2Feverything.adamnordling.se)](https://beavercheck.com/sites/adamnordling.se)

[Explore Live Suite](https://everything.adamnordling.se/)

---

## Modules & Utilities

Everything is split into high-performance, single-purpose workstation modules:

- Frameless Dashboard: Real-time chronometry (Unix epoch, solar horizon, DST), adaptive timezone converter, hardware telemetry HUD, Swedish calendar with verified name days and red days, live Open-Meteo weather, and tech news (Hacker News, Hugging Face papers, Lemmy) with inline comments.
- Brain Training: 10-stage daily cognitive and motor circuit training (Zetamac math, UFOV Flash Focus, Dual N-Back, Spatial Grid memory, Stroop inhibition, CNS Reaction PVT, Wordle, Logic Test Practice, Aim Precision, and TypeRacer Pro).
- Coding Flashcards: Visual flashcards for Vim/Neovim, Chromium shortcuts, Windows hotkeys, Linux terminal commands, CS fundamentals, AppSec, and AI engineering.
- Claude Code Setup: CLAUDE.md presets, clickable settings.json and an install script for Claude Code.
- Project Scaffolder: Cross-stack project scaffolder and dual-bundle library generator.
- Code Comment Remover: Strips, translates and extracts comments and TODOs from code, with a diff of the changes.
- Image & PDF Converter: 100% local WebAssembly image converter (WebP, AVIF, MozJPEG, PNG OxiPNG, JXL, ICO, SVG trace, and multi-page PDF rendering) with zero server uploads.
- Favicon Generator: Upload an SVG/PNG or design a favicon in-app, then export a ZIP with .ico, .svg, PNG sizes, Apple touch and Android/maskable icons, a web manifest and a ready-to-paste `<head>` snippet. Fully local.
- Timer & Stopwatch: Countdown, Pomodoro and stopwatch with laps, alarm sounds, mute, volume, notifications and fullscreen. Keeps accurate time in the background and survives reloads.
- File Viewer: Open CSV, TSV, JSON, XML, Markdown, text and images locally. See the raw file beside a structured preview (sortable table, collapsible tree, rendered Markdown, EXIF and image metadata with privacy warnings, hex view for binaries).
- QR Code Generator: Generate QR codes for URLs, Wi-Fi, contacts, email, SMS/calls and locations with custom dots, eyes, colors, error correction and a center logo. Export PNG or SVG. Built-in encoder, fully local.
- Hash & Checksum Calculator: Streaming worker supporting SHA-256/384/512/1, MD5, CRC32, ISO file checksum verification, and CSP header generator.
- Phone Optimization: Android and iPhone guide for bloat removal, battery, speed, privacy, security, developer options and apps, per make.
- Job Tracker: Saves Platsbanken ads by link or pasted ads from anywhere, summarises requirements, pay and company, shows which skills to learn, compares jobs, and builds a CV and personal letter as a PDF.
- Song Finder: Finds similar songs to ones you like, from names, YouTube or Spotify song links, or playlist exports, using ListenBrainz listening data. No AI-made music.
- App Optimization: Settings checklists for popular programs, matched to your PC, with tier lists per category.
- TV Optimization: Per-model settings checklist for smart TVs and streaming boxes, plus apps to remove and add.
- Windows Optimization: Chronological optimization guide from clean Rufus installation through BIOS tuning, DDU driver hygiene, and CTT WinUtil configuration.
- yt-dlp Command Builder: CLI command generator for lossless stream slicing, HTTP range clipping, volume normalization, and playlist batch filtering using `yt-dlp`.

---

## Architecture & Tech Stack

- Zero Framework Overhead: Built with vanilla TypeScript and modular DOM components.
- Dynamic Code Splitting: Heavy tools load on-demand via dynamic `await import()` boundaries, keeping initial bundle size minimal.
- Client-Side Persistence: Workstation data and settings live exclusively in browser `localStorage` with offline JSON export/restore.

---

## Local Development

```bash
# Clone repository
git clone https://github.com/adamnordling/everything.git
cd everything

# Install dependencies
npm install

# Start local dev server
npm run dev

# Run type check, linting, and formatting checks
npm run validate

# Build for production
npm run build
```

---

## 📋 Roadmap & Backlog (TODO)

### 1. New Utility Modules

- [ ] **Hash & Checksum Studio:** Browser-based SHA-256 / SHA-512 / MD5 hashing and CSP hash generator directly in the UI.
- [ ] **Developer Toolbox (All-in-One Quick Box):**
    - Responsive REM/PX scaler & aspect ratio calculator.
    - Quick unit converter (temperature, data storage, speed, mass).
    - Rule of Three / cross-multiplication calculator.
    - Instant string case switcher (camelCase, kebab-case, snake_case, PascalCase, CONSTANT_CASE).
    - Base64 & URL encoder/decoder pill.
    - Cryptographic password and secret key generator (`crypto.getRandomValues`).
    - Client-side QR code generator.
- [ ] **Media & Document Utilities:**
    - Client-side media file converter (WebAssembly / FFmpeg.wasm).
    - JSON / JWT / RegEx validator and formatter.
- [ ] **Language & Code Translation:**
    - Multi-language translator.
    - Programming language syntax and snippet translator.
- [ ] **Network & Diagnostic Tools:**
    - In-browser network speed and throughput test.
    - Subnet & CIDR calculator engine.
- [ ] **Productivity & Finance:**
    - Built-in Pomodoro focus timer with audible notifications.
    - Market watch: Financial indices and crypto market tracker.

### 2. Dashboard Refinements

- [ ] Add quick shortcut palette (<kbd>Ctrl</kbd> + <kbd>K</kbd>) for instant tool search.
- [ ] Implement customizable dashboard grid ordering (drag-and-drop widget arrangement).

### 3. Windows Optimization Enhancements

- [ ] Fix CTT WinUtil shortcut and terminal formatting for PowerShell Administrator mode (<kbd>Ctrl</kbd> + <kbd>Shift</kbd> + Enter).
- [ ] Add compact markdown-style syntax formatting for all command blocks.
- [ ] Expand motherboard database with advanced BIOS tables (legacy Intel chipsets, speed-shift variations, legacy vendor menus).
- [ ] Add discrete vendor icons to the hardware selector matrix.
- [ ] Refine navigation bar icon styling and active tool transition animations.

---

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.

hash script - put in index.html and get CSP with hashes
All in one box:
REM / responsive scaler, aspect ratio calculator, google,
netowrk speed test
Youtube downloader
Pomodoro timer
Quick Unit Converter
Rule of Three / Cross-Multiplication:
QR code generator
Instant Case Switcher:
Cryptographic Password & Secret Key Generator:
Base64 & URL Decode/Encode Pill:
finance up and down
crypto up and down news

News? finance, crypto up and down

fixa bättre readme minimialistc

get memory usage down
get cpu down
get everything smoother, fast website. min-max

fix _headers och all information på "head".

fixa beavercheck A+ på allt literally, cpu gärna, hur? är inte typecsript vite css layer bäst?

kolla bugs/fixes/duplicated shit in my code, time to clean up! Bättre ordning på grejer? fold structure?

Breadcrumb back to top > footer reader.md linka and home button, in the middle vid back to top,
Bättre modal för export import? Guidance hur det funkar och vad som exports, kunna välja och inte välja vad att exporta importa✔️✔️

Dark mode > black colour's ambient bg?

Kolla it tools sidan
Specific docker run command on docker generation

med claude code uber:

Gå igenom hela din sida - mistakes? Design? Fixa det. clean u p code, gör sidan snabbare, allt sånt
research, is all im using perfect? new vite, old vite, installation depecnecides, pacakge json, vite, eslint, tech stack, code strucutre, code? ALLT

ng.

- Other ideas for the suite: a regex tester, JSON/YAML/TOML converter, cron explainer, diff/merge, markdown editor, unit and timezone converters, and a QR scanner.

qwen svg??? crazy svgs?

think like a whitehacker, using my github open with everything except git ignore
what is the scurity issues - what can i do, can my site ever crash? users? etc
having lots of api safe? CORS? I just wanna be most safe ever and wanna have users use the site all they can and i dont have any problems.

check naming for every tool adn everything - does it suit it? Will an user understand what it does by name? Does the name describe it perfectly so the user can even google for it to find it? (example)

apk calculator systembolaget lol
coordinates laggy, comments laggy

news on mobile cant read it scroll properly
improve developer handbook with calude code debloat full settings etc.

Remove excerpt, only ai hugging face summary on news ✔️
Dev.to news so weird? Use something else?✔️
Fix water, över 10l bug. Ta bort x? Fixa containers idk✔️
Hide deadlines och tasks mobile?✔️✔️
Timw converter tillbaks?✔️✔️✔️
Speed benchmark fit mobile 2 row✔️✔️✔️
Ha allt normalt, på dashboard så ska hemknappen istället göra så att du visar mer eller mindre grejer. Standard start är mindre!✔️✔️✔️

Kunna välja settings vad man väljer, så man gör sin egen dashboard hur man vill.✔️✔️
Tid och dag och session centered middle mobile✔️✔️
Guide; want to change how dashboard exist? Add or remove things.✔️✔️
Klicka knappen till höger ger dig en setting choices som liknande våran export modal✔️✔️
Dubbelkolla så backup funkar perfekt✔️✔️
Ambient bakgrund bugg när jag går ut och in från appen? Blir en svart blå bakgrund typ
Settings choices; kunna ha en stor väder , mellan eller mindre✔️
Samma för mkt annat eller bara gömma de överhuvudtaget✔️
Hover på ip is överdriven på mobile och kan hovera utanför och de funkar fortfarande✔️

Varje tool mobile fixes, favicln Bästa exempel✔️✔️✔️✔️✔️
About mobile fix✔️✔️✔️✔️✔️

Linux optimization? Linux different tierlist?✔️✔️
Mobile optimization?✔️✔️
Windows fixa dns test proper. Vadå current? Man vill ju checka detta och kanske låt den gå mer än några minuter och gör den supersäker så vi verkligen vet vilken dns vi ska använda och sen kanske ett script att ändra dns på ditt nätverk
Ge detta dna testet också som tips under real dns test och förklara varför det kan vara mer accurate än browser

Och varför är mullvad ens med om det inte finns?
Gå igenom hela windows, saknas något? ✔️✔️✔️✔️
Spara collapse elr inte på windows i localstorage
Lägg in activate mas windows när du är klar

....
Prettier/eslint för css? 12px grejen? Beavercheck? Bättre sidor än beavercheck?✔️✔️
Kolla ihaveadhd claude MD, Fixa din claude md✔️✔️
Ctx7 npx vs find docs?✔️✔️
Import json ska funka med copy paste, dynamic ska funka för vissa bara sen inte röra andra men kan ha errors med!

Remember your computer tool > what app u use? > settings, appdata, all that good stuff

wokrout routine, when how what sexercises preferences

stpoify youtube api songs similar???✔️

App/programs optimization: bästa settings för discord, bästa för detta blbalba✔️
tv optimization✔️✔️

dart spel lol dart calc
snake? dumm aspel?
Gör en som kan ta jobbsökande, tar upp all information och vad man hör och vad man jobbar och vad man allting sen gör det till visande excel
Sen skapa flashcards av det?

IQ test i brain exercise? vad heter det alla gör på intervju?
i jobb > personlig brev maker?
make scroll on phone work when scroll to top, cant scroll more up, job tracker atleast

github summary? lines of code?

imrpvoe all guides for every guide, especially zetamac and logic. we need those min max tips that nobody but the pros knows

logic, isnt more matricer more popular? is this number shit really done? and the other quetsions? doesnt other matricer logic test exist? mensa tests?
does sprint never end? shouldnt it be a speedrun instead and total questions? simulation of real tests

i frmatiden
'

ta alla dina experinces från portfolio till import på personlig brev? testa✔️✔️✔️

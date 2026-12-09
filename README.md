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

- Frameless Dashboard: Real-time chronometry (Unix epoch, solar horizon, DST), adaptive timezone converter, hardware telemetry HUD, Swedish calendar with verified name days and red days, live Open-Meteo weather, and a local scratchpad buffer.
- Brain Gym: 9-stage daily cognitive and motor circuit training (Zetamac math, UFOV Flash Focus, Dual N-Back, Spatial Grid memory, Stroop inhibition, CNS Reaction PVT, Wordle, Aim Precision, and TypeRacer Pro).
- CS & Hotkey Flashcards: Visual flashcards for Vim/Neovim, Chromium shortcuts, Windows hotkeys, Linux terminal commands, CS fundamentals, AppSec, and AI engineering.
- Developer Handbook: Cross-stack project scaffolder, dual-bundle library generator, IDE benchmark/debloat hub, and code comment hygiene studio.
- Media & File Studio: 100% local WebAssembly image converter (WebP, AVIF, MozJPEG, PNG OxiPNG, JXL, ICO, SVG trace, and multi-page PDF rendering) with zero server uploads.
- Favicon Studio: Upload an SVG/PNG or design a favicon in-app, then export a ZIP with .ico, .svg, PNG sizes, Apple touch and Android/maskable icons, a web manifest and a ready-to-paste `<head>` snippet. Fully local.
- Timer: Countdown, Pomodoro and stopwatch with laps, alarm sounds, mute, volume, notifications and fullscreen. Keeps accurate time in the background and survives reloads.
- File Previewer: Open CSV, TSV, JSON, XML, Markdown, text and images locally. See the raw file beside a structured preview (sortable table, collapsible tree, rendered Markdown, EXIF and image metadata with privacy warnings, hex view for binaries).
- QR Code Studio: Generate QR codes for URLs, Wi-Fi, contacts, email, SMS/calls and locations with custom dots, eyes, colors, error correction and a center logo. Export PNG or SVG. Built-in encoder, fully local.
- SHA & Hash Calculator: Streaming worker supporting SHA-256/384/512/1, MD5, CRC32, ISO file checksum verification, and CSP header generator.
- Windows Playbook: Chronological optimization guide from clean Rufus installation through BIOS tuning, DDU driver hygiene, and CTT WinUtil configuration.
- YouTube Extractor: CLI command generator for lossless stream slicing, HTTP range clipping, volume normalization, and playlist batch filtering using `yt-dlp`.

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

### 3. Windows Playbook Enhancements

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

Ctrl R powershell-admin? i windows playbook?

QR code generator
fixa bättre readme minimialistc

scroll bar på developerhandbook, gör den för varje drill > gör om koden som en base kanske? BEHÖVS för windows playbook 100%

get memory usage down
get cpu down
get everything smoother, fast website. min-max

fix _headers och all information på "head".

create an og-iamge maker, with good tempplates! take insppiration

favicon generator?

fixa beavercheck A+ på allt literally, cpu gärna, hur? är inte typecsript vite css layer bäst?

kolla bugs/fixes/duplicated shit in my code, time to clean up! Bättre ordning på grejer? fold structure?

Behöver inte ladda mobile speed test relemtri och allt det förrän man klickar på knappen?✔️✔️✔️✔️
Preloading på mobilen elr inte?✔️✔️✔️

Breadcrumb back to top > footer reader.md linka and home button, in the middle vid back to top,
Bättre modal för export import? Guidance hur det funkar och vad som exports, kunna välja och inte välja vad att exporta importa✔️✔️

Fixa mer coming soon?

Ideas:
Favicon generator✔️✔️

Qr code generator (mer qr code som wifi också?)✔️✔️
More converts, json,csv, xml
Previewer: csv, markdown, json, xml?✔️✔️
Image color picker
Background remover

Metadata viewer? I preview? Eller kanske bara I media convert elr något, hidden files in file✔️✔️✔️✔️✔️✔️
Character word counter, lore ipsum generator in that? Text extractor?✔️✔️✔️✔️✔️✔️
Add dns lookup where ip is. Add unblur button, show normal dns or quad (and explanation of them)
Dns propagation??

Stopwatch/ alarm with/sounds under time??✔️✔️✔️✔️✔️✔️

Diceroller. Random test generatoe, välja mellan olika typ races i wow lol✔️
Diceroller ska ha random name geneeatoe random generatoe✔️

Keyboard shortcuts. Perfect tabbing
. Search?
Dark mode > black colour's ambient bg?
Home button mobile klicka på everything wller home till höger
Kolla it tools sidan
Specific docker run command on docker generation

Dns test i speedtest? Vilken är snabbast? Gör det någok skillnad om du kör testet med ett annat dns?
Drag right to get hamburger menu up?✔️
Mobil tool bakgrund har konstig opacity, ska vara samma som footer

Tuesday date är inte perfekt under klockan... passar inte
Visa både sunset och sun up? Mobilen och datorn
Kolla alla tools mobile o fixa css

developer handbook och flashcards claude

med claude code uber:

Gå igenom hela din sida - mistakes? Design? Fixa det. clean u p code, gör sidan snabbare, allt sånt
research, is all im using perfect? new vite, old vite, installation depecnecides, pacakge json, vite, eslint, tech stack, code strucutre, code? ALLT
Gå igenom varje tool, vad saknas, vad är limited? Windows playbook is a big deal här.
DNS propagation: I'd skip it. A browser can't query authoritative servers worldwide, so it would only compare a handful of public resolvers. A DNS lookup tool is better: A, AAAA, MX, TXT, NS, CNAME, SPF/DMARC and DNSSEC through DoH resolvers.

- DNS speed test: possible and fun. Time a DoH query to Cloudflare, Google, Quad9, AdGuard and others and rank them. It measures from your browser over HTTPS, which isn't your system's DNS but is a fair comparison. It would fit as a "DNS race" tab in the Subnet tool or the speed test.
- Security tools worth adding:
- A password and passphrase generator with entropy, plus a breach-check using k-anonymity (only 5 hash characters leave the browser).
- A JWT decoder and a security-headers analyser that explains each header.
- A TOTP and 2FA code tester.
- A certificate or CSR decoder, and a secrets and .env leak scanner.
- Hash Studio already covers hashing.
- Other ideas for the suite: a regex tester, JSON/YAML/TOML converter, cron explainer, diff/merge, markdown editor, unit and timezone converters, and a QR scanner.

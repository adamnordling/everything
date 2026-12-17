<div align="center">

# Everything

**30+ everyday and developer tools in one place.**<br>
No account, no ads, no tracking.

[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-emerald?style=flat-square)](LICENSE)
[![Privacy](https://img.shields.io/badge/Privacy-Local--first-10b981?style=flat-square)](#privacy)
[![BeaverCheck](https://beavercheck.com/badge?url=https%3A%2F%2Feverything.adamnordling.se)](https://beavercheck.com/sites/adamnordling.se)

### [Open everything.adamnordling.se →](https://everything.adamnordling.se/)

<a href="https://everything.adamnordling.se/">
  <img src="public/assets/og-image.png" alt="Everything: developer and utility suite" width="720">
</a>

</div>

## What's inside

| Category | Tools |
|---|---|
| **Overview** | Dashboard with clock, weather, calendar, tasks, routines and tech news |
| **Everyday tools** | Brain Training · Coding Flashcards · Films & Series · Job Tracker · Song Finder · Sports & Esports · Stock & Crypto Prices · Timer & Stopwatch · Workout Planner |
| **Design** | Colour Picker · Contrast Checker · Favicon Generator · Open Graph Image Maker |
| **Developer** | Coding Agent Setup · Project Scaffolder · Comment Remover |
| **Files & media** | File Viewer · Image Studio · Text Tools · yt-dlp Command Builder |
| **Home & life** | Dice & Random Picker · Money Check · QR Code Generator · Supplement Stack · TV Guide · Unit Converter |
| **PC & devices** | PC Builder · Guides for Windows, Linux, apps, phones and TVs |
| **Security & network** | Password & Token Generator · Hash Calculator · DNS Lookup · Subnet Calculator |

## Privacy

Your files and settings stay in your browser. Settings are saved in `localStorage`, and you can export and restore them from the dashboard.

Some tools need live data, such as weather, prices or DNS records, and ask public services for it. The [privacy page](https://everything.adamnordling.se/privacy.html) lists each one.

## Built with

Vanilla TypeScript, CSS and Vite. No UI framework. Each tool loads only when you open it, and heavy work such as image conversion runs in WebAssembly.

## Run it locally

Requires [Node.js](https://nodejs.org/) 24.

```bash
git clone https://github.com/adamnordling/everything.git
cd everything
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Type check and production build |
| `npm run validate` | Types, lint, formatting and tests |
| `npm run fix` | Fix lint and formatting, then build |

## License

The code is [MIT](LICENSE).

The PC Builder's part data is not: the files in [`src/tools/pcBuilder/catalogue`](src/tools/pcBuilder/catalogue/LICENSE.md) are adapted from [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db) and shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), so they may not be used commercially.

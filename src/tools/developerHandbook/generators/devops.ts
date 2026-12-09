import type { GeneratedFile, LicenseChoice, ScaffolderState } from '../types';
import { isJsProject, jsPm, usesBunServer } from './js';
import { isFastApi } from './python';

function getLicenseText(license: LicenseChoice): string {
    const year = new Date().getFullYear();
    if (license === 'MIT') {
        return `MIT License

Copyright (c) ${year} Author

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
    }
    if (license === 'Apache-2.0') {
        return `Copyright ${year} Author

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.`;
    }
    if (license === 'Unlicense') {
        return `This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or
distribute this software, either in source code form or as a compiled
binary, for any purpose, commercial or non-commercial, and by any
means.`;
    }
    return '';
}

/** Archetypes with no meaningful container image (they ship as extensions, installers or packages). */
export function supportsContainers(state: ScaffolderState): boolean {
    return !['browser-extension', 'desktop-tauri', 'library-package'].includes(state.archetype);
}

interface Stack {
    js: boolean;
    ts: boolean;
    py: boolean;
    rust: boolean;
    go: boolean;
    pm: 'npm' | 'pnpm' | 'bun';
    run: string;
    scripts: Record<string, string>;
    /** Port the app listens on inside a container. */
    port: number;
    isStatic: boolean;
}

function readScripts(existing: GeneratedFile[]): Record<string, string> {
    const pkg = existing.find(f => f.path === 'package.json');
    if (!pkg) return {};
    try {
        const parsed = JSON.parse(pkg.content) as { scripts?: Record<string, string> };
        return parsed.scripts ?? {};
    } catch {
        return {};
    }
}

function describeStack(state: ScaffolderState, existing: GeneratedFile[]): Stack {
    const js = isJsProject(state);
    const pm = jsPm(state);
    const py = state.languages.includes('python');
    const rustServer = state.framework === 'axum' || state.framework === 'actix-web';
    const isServerJs = state.archetype === 'backend-api' && js;
    const isStatic = js && !isServerJs && state.framework !== 'nextjs';
    return {
        js,
        ts: state.languages.includes('typescript'),
        py,
        rust: state.languages.includes('rust') && state.archetype !== 'desktop-tauri',
        go: state.languages.includes('go'),
        pm,
        run: pm === 'npm' ? 'npm run' : `${pm} run`,
        scripts: readScripts(existing),
        port:
            py && isFastApi(state)
                ? 8000
                : isStatic
                  ? 80
                  : isServerJs || state.framework === 'nextjs' || rustServer
                    ? 3000
                    : 8080,
        isStatic
    };
}

const installCmd = (pm: 'npm' | 'pnpm' | 'bun', frozen: boolean): string =>
    pm === 'pnpm'
        ? `pnpm install${frozen ? ' --frozen-lockfile' : ''}`
        : pm === 'bun'
          ? `bun install${frozen ? ' --frozen-lockfile' : ''}`
          : frozen
            ? 'npm ci'
            : 'npm install';

function getGettingStartedGuide(state: ScaffolderState, st: Stack): string {
    const { pm, run } = st;
    const install = `${pm} install`;
    const fence = (lang: string, body: string): string => `\`\`\`${lang}\n${body}\n\`\`\``;

    switch (state.archetype) {
        case 'browser-extension':
            return `## How to Load and Test the Extension

1. Build the extension into \`dist/\`:
${fence('bash', `${install}\n${run} build`)}

2. Load in Chrome, Brave, or Edge:
- Open \`chrome://extensions/\` and enable **Developer mode**.
- Click **Load unpacked** and select the \`dist/\` folder.

3. Develop with rebuilds on save:
${fence('bash', `${run} dev`)}
- Edit \`popup.html\` and \`src/popup\` for the popup, \`src/background\` for the service worker, \`public/manifest.json\` for permissions.
- After a rebuild, click the reload icon on the extensions page.`;

        case 'desktop-tauri':
            return `## How to Run the Desktop App

1. Install the [Tauri prerequisites](https://tauri.app/start/prerequisites/) (Rust toolchain and platform libraries), then:
${fence('bash', `${install}\n${run} tauri dev`)}
This starts the dev server and opens the native window with hot reload.

2. Generate app icons once (required for bundling):
${fence('bash', `${run} tauri icon path/to/icon.png`)}

3. Build the installer:
${fence('bash', `${run} tauri build`)}
Installers are written to \`src-tauri/target/release/bundle/\`.`;

        case 'library-package':
            return `## Library Development & Publishing

1. Install and build the ESM and CJS bundles with type declarations:
${fence('bash', `${install}\n${run} build`)}
Output goes to \`dist/\`.

2. Try it locally in another project:
${fence('bash', `${pm} link\n# in the consuming project:\n${pm} link ${state.projectName}`)}

3. Publish:
${fence('bash', 'npm publish --access public')}`;

        case 'backend-api': {
            if (st.js) {
                return `## Running the API Service

${fence('bash', `${install}\n${run} dev`)}

Check it is alive:
${fence('bash', 'curl http://localhost:3000/health')}`;
            }
            if (st.py) {
                return `## Running the API Service

${fence('bash', 'uv sync\nuv run python src/main.py')}

${isFastApi(state) ? 'Interactive docs: `http://localhost:8000/docs`.\n' : ''}Health: \`curl http://localhost:${isFastApi(state) ? 8000 : 3000}/health\``;
            }
            if (st.rust) {
                return `## Running the API Service

${fence('bash', 'cargo run')}

Health: \`curl http://localhost:3000/health\``;
            }
            return `## Running the Service

${fence('bash', 'go run .')}`;
        }

        case 'python-ml':
            return `## Environment Setup

1. Create the virtual environment and install dependencies:
${fence('bash', 'uv sync')}

2. Run:
${fence('bash', 'uv run python src/main.py')}
${isFastApi(state) ? '\nInteractive API docs: `http://localhost:8000/docs`.' : ''}`;

        case 'systems-cli':
            return st.rust
                ? `## Building and Running

${fence('bash', 'cargo run -- --help')}

Release build (optimized binary at \`target/release/${state.projectName}\`):
${fence('bash', 'cargo build --release')}`
                : `## Building and Running

${fence('bash', `go run .\ngo build -o ${state.projectName} .`)}`;

        case 'fullstack-ssr':
            return `## Getting Started

${fence('bash', `${install}\n${run} dev`)}

Open \`http://localhost:3000\`. Routes and server components live in \`src/app/\`.`;

        default:
            return `## Getting Started

${fence('bash', `${install}\n${run} dev`)}

Open \`http://localhost:5173\`. The entrypoint is \`src/main\`; styles use CSS cascade layers from \`src/styles/layers.css\`.`;
    }
}

const SCRIPT_NOTES: Record<string, string> = {
    dev: 'Start the development server / watcher',
    build: 'Production build',
    start: 'Run the built app',
    preview: 'Preview the production build locally',
    typecheck: 'Type-check without emitting',
    lint: 'Lint with zero warnings allowed',
    format: 'Format all files',
    test: 'Run unit tests',
    'test:watch': 'Run unit tests in watch mode',
    'test:e2e': 'Run Playwright end-to-end tests',
    tauri: 'Tauri CLI',
    'tauri:dev': 'Run the desktop app in development',
    'tauri:build': 'Build the desktop installer',
    'db:generate': 'Generate database client / migrations',
    'db:migrate': 'Apply database migrations',
    'db:studio': 'Open the database browser'
};

function commandList(state: ScaffolderState, st: Stack): string[] {
    const lines: string[] = [];
    if (st.js) {
        for (const [name, cmd] of Object.entries(st.scripts)) {
            lines.push(`- \`${st.run} ${name}\`: ${SCRIPT_NOTES[name] ?? cmd}`);
        }
    }
    if (st.py) {
        lines.push('- `uv run python src/main.py`: Run the app');
        if (state.linter === 'ruff') lines.push('- `uv run ruff check .`: Lint', '- `uv run ruff format .`: Format');
        if (state.testFramework === 'pytest') lines.push('- `uv run pytest`: Run tests');
    }
    if (st.rust) {
        lines.push('- `cargo run`: Run the debug binary', '- `cargo build --release`: Optimized release build');
        if (state.linter === 'clippy') lines.push('- `cargo clippy`: Lint', '- `cargo fmt`: Format');
        if (state.testFramework === 'cargo-test') lines.push('- `cargo test`: Run tests');
    }
    if (st.go) lines.push('- `go run .`: Run the app', '- `go build ./...`: Build', '- `go vet ./...`: Static checks');
    return lines;
}

/** Two-level tree of the generated files, so the README always matches the project. */
function fileTree(paths: string[]): string {
    const top = new Map<string, Set<string>>();
    for (const p of paths) {
        const parts = p.split('/');
        const head = parts[0] ?? p;
        if (!top.has(head)) top.set(head, new Set());
        if (parts.length > 1) top.get(head)?.add(parts.length > 2 ? `${parts[1] ?? ''}/` : (parts[1] ?? ''));
    }
    const entries = Array.from(top.entries()).sort(
        ([a, ac], [b, bc]) => Number(bc.size > 0) - Number(ac.size > 0) || a.localeCompare(b)
    );
    const out: string[] = [];
    entries.forEach(([name, kids], i) => {
        const lastTop = i === entries.length - 1;
        out.push(`${lastTop ? '└── ' : '├── '}${name}${kids.size > 0 ? '/' : ''}`);
        Array.from(kids)
            .sort()
            .forEach((k, j, arr) => {
                out.push(`${lastTop ? '    ' : '│   '}${j === arr.length - 1 ? '└── ' : '├── '}${k}`);
            });
    });
    return out.join('\n');
}

function dockerfile(state: ScaffolderState, st: Stack): string {
    const name = state.projectName;
    if (st.py) {
        return `FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app
COPY . .
RUN uv sync --no-dev
EXPOSE ${st.port}
CMD ["uv", "run", "--no-dev", "python", "src/main.py"]`;
    }
    if (st.go && !st.js) {
        return `FROM golang:1.23 AS builder
WORKDIR /app
COPY . .
RUN CGO_ENABLED=0 go build -o /out/app .

FROM gcr.io/distroless/static-debian12
COPY --from=builder /out/app /app
CMD ["/app"]`;
    }
    if (st.rust && !st.js) {
        return `FROM rust:1.83 AS builder
WORKDIR /app
COPY . .
RUN cargo build --release

FROM debian:bookworm-slim
COPY --from=builder /app/target/release/${name} /usr/local/bin/${name}
EXPOSE ${st.port}
CMD ["${name}"]`;
    }
    const isBun = st.pm === 'bun';
    const image = isBun ? 'oven/bun:1' : 'node:22-alpine';
    const prep = st.pm === 'pnpm' ? 'RUN corepack enable\n' : '';
    const install = `RUN ${installCmd(st.pm, false)}`;
    if (st.isStatic) {
        return `FROM ${image} AS builder
WORKDIR /app
${prep}COPY package*.json ./
${st.pm === 'pnpm' ? 'COPY pnpm-lock.yaml* ./\n' : ''}${install}
COPY . .
RUN ${st.run} build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`;
    }
    const start = usesBunServer(state)
        ? `CMD ["bun", "src/server.${st.ts ? 'ts' : 'js'}"]`
        : state.framework === 'nextjs'
          ? `CMD ["${st.pm}", "run", "start"]`
          : st.ts
            ? 'CMD ["node", "dist/server.js"]'
            : 'CMD ["node", "src/server.js"]';
    const build = usesBunServer(state) || (!st.ts && state.framework !== 'nextjs') ? '' : `RUN ${st.run} build\n`;
    return `FROM ${image}
WORKDIR /app
${prep}COPY . .
${install}
${build}ENV NODE_ENV=production
EXPOSE ${st.port}
${start}`;
}

function ciSteps(state: ScaffolderState, st: Stack): string {
    const steps: string[] = [];
    if (st.js) {
        if (st.pm === 'pnpm') steps.push(`      - uses: pnpm/action-setup@v4`);
        if (st.pm === 'bun') {
            steps.push(`      - uses: oven-sh/setup-bun@v2`);
        } else {
            steps.push(
                `      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n          cache: ${st.pm}`
            );
        }
        steps.push(`      - run: ${installCmd(st.pm, true)}`);
        for (const name of ['typecheck', 'lint', 'test', 'build']) {
            if (st.scripts[name]) steps.push(`      - run: ${st.run} ${name}`);
        }
        if (st.scripts['test:e2e']) {
            steps.push(
                `      - run: ${st.pm === 'npm' ? 'npx' : st.pm === 'bun' ? 'bunx' : 'pnpm exec'} playwright install --with-deps chromium`
            );
            steps.push(`      - run: ${st.run} test:e2e`);
        }
    }
    if (st.py) {
        steps.push(`      - uses: astral-sh/setup-uv@v5`, `      - run: uv sync`);
        if (state.linter === 'ruff')
            steps.push(`      - run: uv run ruff check .`, `      - run: uv run ruff format --check .`);
        if (state.testFramework === 'pytest') steps.push(`      - run: uv run pytest`);
    }
    if (st.rust) {
        steps.push(`      - uses: dtolnay/rust-toolchain@stable\n        with:\n          components: clippy, rustfmt`);
        if (state.linter === 'clippy')
            steps.push(`      - run: cargo fmt --check`, `      - run: cargo clippy --all-targets -- -D warnings`);
        steps.push(`      - run: cargo build --locked || cargo build`);
        if (state.testFramework === 'cargo-test') steps.push(`      - run: cargo test`);
    }
    if (st.go) {
        steps.push(
            `      - uses: actions/setup-go@v5\n        with:\n          go-version: '1.23'`,
            `      - run: go vet ./...`,
            `      - run: go build ./...`
        );
    }
    return steps.join('\n');
}

function gitignore(state: ScaffolderState, st: Stack): string {
    const blocks: string[] = ['# Environment & secrets (never commit)\n.env\n.env*.local\n*.pem\n*.key\n*.cert'];
    if (st.js)
        blocks.push(
            '# Node\nnode_modules/\nnpm-debug.log*\nyarn-debug.log*\npnpm-debug.log*\n.vite/\n.cache/\n.turbo/' +
                (state.framework === 'nextjs' ? '\n.next/\nnext-env.d.ts' : '')
        );
    if (st.py)
        blocks.push(
            '# Python\n__pycache__/\n*.py[cod]\n.venv/\n*.egg-info/\n.pytest_cache/\n.ruff_cache/\n.coverage\nhtmlcov/'
        );
    if (st.rust || state.archetype === 'desktop-tauri')
        blocks.push(
            '# Rust\n/target\nsrc-tauri/target/' + (state.archetype === 'library-package' ? '\nCargo.lock' : '')
        );
    if (st.go) blocks.push('# Go\n/bin/\n*.exe\n*.test\n*.prof');
    blocks.push('# Build output\ndist/\nbuild/\nout/');
    if (state.database !== 'none') blocks.push('# Local databases\n*.db\n*.db-journal\n*.sqlite\n*.sqlite3');
    if (state.archetype === 'browser-extension') blocks.push('# Extension packages\n*.crx\n*.xpi\n*.zip');
    if (state.includeClaude) blocks.push('# Claude Code (personal)\n.claude/settings.local.json\nCLAUDE.local.md');
    blocks.push('# OS & editors\n.DS_Store\nThumbs.db\n.idea/\n*.swp');
    return blocks.join('\n\n');
}

export function generateDevOpsFiles(state: ScaffolderState, existing: GeneratedFile[] = []): GeneratedFile[] {
    const files: GeneratedFile[] = [];
    const st = describeStack(state, existing);
    const containers = supportsContainers(state) && (state.includeDocker || state.includeWslc);

    if (state.license !== 'none') {
        files.push({
            path: 'LICENSE',
            description: `${state.license} open source license declaration`,
            badge: 'Legal',
            content: getLicenseText(state.license)
        });
    }

    if (state.includeGitAttributes) {
        files.push({
            path: '.gitattributes',
            description: 'Enforces consistent Unix LF line endings across all git clones',
            badge: 'Git',
            content: `* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.cmd text eol=crlf`
        });
    }

    if (state.includeEditorConfig) {
        files.push({
            path: '.editorconfig',
            description: 'Cross-IDE indentation, character set, and line-ending rules',
            badge: 'Config',
            content: `root = true

[*]
charset = utf-8
end_of_line = lf
indent_size = 4
indent_style = space
insert_final_newline = true
trim_trailing_whitespace = true

[*.{json,yml,yaml,md,toml}]
indent_size = 2
${st.go ? '\n[*.go]\nindent_style = tab\n' : ''}${st.rust ? '\n[*.rs]\nindent_size = 4\n' : ''}`.trim()
        });
    }

    if (state.includeEnvExample) {
        const lines = ['# Copy to .env and fill in. Never commit .env.'];
        const server =
            state.archetype === 'backend-api' ||
            state.framework === 'nextjs' ||
            state.framework === 'axum' ||
            state.framework === 'actix-web';
        if (server) lines.push(`PORT=${st.port}`);
        if (st.js) lines.push('NODE_ENV=development');
        if (state.database === 'prisma') lines.push('DATABASE_URL="file:./dev.db"');
        else if (state.database === 'sqlalchemy') lines.push('DATABASE_URL=sqlite+aiosqlite:///local.db');
        else if (state.database !== 'none') lines.push('DATABASE_URL=file:local.db');
        if (st.isStatic && st.js)
            lines.push(
                '# Only variables prefixed with VITE_ reach browser code. Never put secrets there.',
                'VITE_API_URL=http://localhost:3000'
            );
        lines.push('API_SECRET_KEY=');
        files.push({
            path: '.env.example',
            description: 'Contract for required runtime secrets and configuration keys',
            badge: 'Env',
            content: lines.join('\n')
        });
    }

    if (containers) {
        files.push({
            path: 'Dockerfile',
            description: 'Production container image (Docker & WSLC compatible)',
            badge: 'Container',
            content: dockerfile(state, st)
        });
        files.push({
            path: '.dockerignore',
            description: 'Keeps secrets, dependencies and build output out of the image',
            badge: 'Container',
            content: `.git\nnode_modules\ndist\ntarget\n.venv\n__pycache__\n.env\n.env.*\n!.env.example\n*.log\nDockerfile\ndocker-compose.yml`
        });
    }

    if (containers && state.includeDocker) {
        const host = st.port === 80 ? 8080 : st.port;
        files.push({
            path: 'docker-compose.yml',
            description: 'Container orchestration definition',
            badge: 'Docker',
            content: `services:
  app:
    build: .
    container_name: ${state.projectName}
    restart: unless-stopped
    ports:
      - "${host}:${st.port}"${state.includeEnvExample ? '\n    env_file:\n      - path: .env\n        required: false' : ''}`
        });
    }

    if (state.includeCi) {
        files.push({
            path: '.github/workflows/ci.yml',
            description: 'GitHub Actions: install, check, test and build on every push and pull request',
            badge: 'YAML',
            content: `name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
${ciSteps(state, st)}`
        });
    }

    if (state.includeDependabot) {
        const entry = (eco: string, dir = '/', interval = 'weekly'): string =>
            `  - package-ecosystem: "${eco}"\n    directory: "${dir}"\n    schedule:\n      interval: "${interval}"`;
        const entries: string[] = [];
        if (st.js) entries.push(entry(st.pm === 'bun' ? 'bun' : 'npm'));
        if (st.py) entries.push(entry('uv'));
        if (st.rust) entries.push(entry('cargo'));
        if (state.archetype === 'desktop-tauri') entries.push(entry('cargo', '/src-tauri'));
        if (st.go) entries.push(entry('gomod'));
        if (containers) entries.push(entry('docker'));
        if (state.includeCi) entries.push(entry('github-actions', '/', 'monthly'));
        files.push({
            path: '.github/dependabot.yml',
            description: 'Automated dependency update pull requests',
            badge: 'YAML',
            content: `version: 2\nupdates:\n${entries.join('\n')}`
        });
    }

    files.push({
        path: '.gitignore',
        description: `Git ignore rules for ${[st.js && 'Node', st.py && 'Python', st.rust && 'Rust', st.go && 'Go'].filter(Boolean).join(', ') || 'this project'}`,
        badge: 'Git',
        content: gitignore(state, st)
    });

    // README is built last so it reflects exactly what was generated
    const all = [...existing, ...files].map(f => f.path);
    const stackRows: string[] = [`- Type: ${state.archetype}`, `- Languages: ${state.languages.join(', ')}`];
    if (state.framework !== 'none') stackRows.push(`- Framework: ${state.framework}`);
    if (state.buildEngine !== 'none') stackRows.push(`- Build engine: ${state.buildEngine}`);
    if (state.linter !== 'none') stackRows.push(`- Linter: ${state.linter}`);
    if (state.testFramework !== 'none') stackRows.push(`- Tests: ${state.testFramework}`);
    if (state.database !== 'none') stackRows.push(`- Database: ${state.database}`);
    if (st.js) stackRows.push(`- Package manager: ${st.pm}`);

    const prereq: string[] = ['- Git'];
    if (st.js)
        prereq.push(
            `- Node.js 22 or newer${st.pm === 'pnpm' ? ' with pnpm' : ''}${st.pm === 'bun' ? ' (or Bun)' : ''}`
        );
    if (st.py) prereq.push('- Python 3.11+ and [uv](https://docs.astral.sh/uv/)');
    if (st.rust || state.archetype === 'desktop-tauri') prereq.push('- Rust toolchain (rustup)');
    if (st.go) prereq.push('- Go 1.23+');
    if (containers) prereq.push(state.includeDocker ? '- Docker' : '- WSL with WSLC');

    const sections: string[] = [
        `# ${state.projectName}`,
        `A ${state.archetype.replace(/-/g, ' ')} project built with ${state.languages.join(', ')}.`,
        `## Tech stack\n\n${stackRows.join('\n')}`,
        `## Prerequisites\n\n${prereq.join('\n')}`,
        getGettingStartedGuide(state, st),
        `## Commands\n\n${commandList(state, st).join('\n')}`,
        `## Project structure\n\n\`\`\`text\n${state.projectName}/\n${fileTree(all)}\n\`\`\``
    ];
    if (state.includeEnvExample)
        sections.push(
            '## Environment variables\n\nCopy `.env.example` to `.env` and fill in the values. `.env` is git-ignored.'
        );
    if (state.database !== 'none') {
        const dbHow: Record<string, string> = {
            drizzle: `Schema in \`src/db/schema\`. Run \`${st.run} db:generate\` then \`${st.run} db:migrate\`.`,
            prisma: `Schema in \`prisma/schema.prisma\`. Run \`${st.run} db:generate\` then \`${st.run} db:migrate\`.`,
            sqlalchemy: 'Engine and session factory in `src/db.py` (SQLite by default; set `DATABASE_URL`).',
            'sqlite-raw': 'Connection in `src/db`.'
        };
        sections.push(`## Database\n\n${dbHow[state.database] ?? ''}`);
    }
    if (state.testFramework !== 'none') {
        const how = st.py
            ? '`uv run pytest`'
            : st.rust
              ? '`cargo test`'
              : `\`${st.run} ${state.testFramework === 'playwright' ? 'test:e2e' : 'test'}\``;
        sections.push(`## Testing\n\nRun ${how}. ${state.includeCi ? 'The same checks run in CI.' : ''}`.trim());
    }
    if (containers) {
        const parts: string[] = [];
        if (state.includeDocker) parts.push(`\`\`\`bash\ndocker compose up --build\n\`\`\``);
        if (state.includeWslc)
            parts.push(
                `With WSL 2.9.3+ (\`wsl --update\`), no Docker Desktop needed:\n\n\`\`\`powershell\nwslc build -t ${state.projectName}:dev .\nwslc run -d --rm -p ${st.port === 80 ? 8080 : st.port}:${st.port} --name ${state.projectName} ${state.projectName}:dev\n\`\`\``
            );
        sections.push(`## Containers\n\n${parts.join('\n\n')}`);
    }
    if (state.includeCi)
        sections.push(
            '## Continuous integration\n\n`.github/workflows/ci.yml` installs dependencies and runs the project checks on every push and pull request.'
        );
    if (state.includeClaude)
        sections.push(
            '## Claude Code\n\nProject guidance lives in `.claude/CLAUDE.md`; permissions in `.claude/settings.json`.'
        );
    if (state.license !== 'none') sections.push(`## License\n\n${state.license}. See \`LICENSE\`.`);

    files.push({
        path: 'README.md',
        description: 'Project documentation generated from your exact selections',
        badge: 'Markdown',
        content: `${sections.join('\n\n')}\n`
    });

    return files;
}

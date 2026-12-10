import type { GeneratedFile, ScaffolderState } from '../types';
import { isReactFramework } from '../registry';

/** Package manager for JS tooling; falls back to npm when a non-JS manager (cargo/uv) is stored. */
export function jsPm(state: ScaffolderState): 'npm' | 'pnpm' | 'bun' {
    return state.packageManager === 'pnpm' || state.packageManager === 'bun' ? state.packageManager : 'npm';
}

export function isJsProject(state: ScaffolderState): boolean {
    return state.languages.includes('typescript') || state.languages.includes('javascript');
}

/** Bun is the runtime only for API servers; everything else bundles with Vite/tsup/Next. */
export function usesBunServer(state: ScaffolderState): boolean {
    return state.archetype === 'backend-api' && (state.buildEngine === 'bun' || state.packageManager === 'bun');
}

export function generateJsFiles(state: ScaffolderState): GeneratedFile[] {
    if (!isJsProject(state)) return [];

    const files: GeneratedFile[] = [];
    const hasTs = state.languages.includes('typescript');
    const pm = jsPm(state);
    const run = pm === 'npm' ? 'npm run' : `${pm} run`;
    const fw = state.framework;
    const isReact = isReactFramework(fw);
    const isVue = fw === 'vue';
    const isSvelte = fw === 'svelte';
    const isSolid = fw === 'solid';
    const isNext = fw === 'nextjs';
    const isTauri = state.archetype === 'desktop-tauri';
    const isExtension = state.archetype === 'browser-extension';
    const isLibrary = state.archetype === 'library-package';
    const isServer = state.archetype === 'backend-api';
    const isBun = usesBunServer(state);
    const isWeb = state.archetype === 'web-spa' || state.archetype === 'fullstack-ssr';
    const usesVite = !isNext && !isLibrary && !isServer;
    const ext = hasTs ? 'ts' : 'js';

    const deps: Record<string, string> = {};
    const devDeps: Record<string, string> = {};

    if (isReact || isNext) {
        deps['react'] = '^19.0.0';
        deps['react-dom'] = '^19.0.0';
        if (hasTs) {
            devDeps['@types/react'] = '^19.0.0';
            devDeps['@types/react-dom'] = '^19.0.0';
        }
    }
    if (isNext) deps['next'] = '^15.0.0';
    if (isVue) {
        deps['vue'] = '^3.5.0';
        devDeps['@vitejs/plugin-vue'] = '^5.2.0';
        if (hasTs) devDeps['vue-tsc'] = '^2.2.0';
    }
    if (isSvelte) {
        deps['svelte'] = '^5.0.0';
        devDeps['@sveltejs/vite-plugin-svelte'] = '^5.0.0';
        if (hasTs) devDeps['svelte-check'] = '^4.1.0';
    }
    if (isSolid) {
        deps['solid-js'] = '^1.9.0';
        devDeps['vite-plugin-solid'] = '^2.11.0';
    }
    if (isServer) {
        if (fw === 'hono') {
            deps['hono'] = '^4.6.14';
            if (!isBun) deps['@hono/node-server'] = '^1.13.0';
        } else if (fw === 'fastify') {
            deps['fastify'] = '^5.0.0';
        } else if (fw === 'express') {
            deps['express'] = '^5.0.0';
            if (hasTs) devDeps['@types/express'] = '^5.0.0';
        }
        if (hasTs && !isBun) devDeps['tsx'] = '^4.19.0';
    }
    if (isTauri) devDeps['@tauri-apps/cli'] = '^2.0.0';
    if (isLibrary) devDeps['tsup'] = '^8.3.0';
    if (isExtension && hasTs) devDeps['@types/chrome'] = '^0.0.300';

    if (state.database === 'drizzle') {
        deps['drizzle-orm'] = '^0.38.0';
        deps['@libsql/client'] = '^0.14.0';
        devDeps['drizzle-kit'] = '^0.30.0';
    } else if (state.database === 'prisma') {
        deps['@prisma/client'] = '^6.0.0';
        devDeps['prisma'] = '^6.0.0';
    } else if (state.database === 'sqlite-raw') {
        if ((isServer || isNext) && !isBun) {
            deps['better-sqlite3'] = '^11.7.0';
            if (hasTs) devDeps['@types/better-sqlite3'] = '^7.6.0';
        } else if (!isServer && !isNext) {
            deps['idb'] = '^8.0.0';
        }
    }

    if (state.testFramework === 'vitest') devDeps['vitest'] = '^3.0.0';
    else if (state.testFramework === 'playwright') devDeps['@playwright/test'] = '^1.49.0';

    if (hasTs) {
        devDeps['typescript'] = '~5.8.2';
        devDeps[isBun ? '@types/bun' : '@types/node'] = isBun ? 'latest' : '^22.0.0';
    }
    if (usesVite) {
        devDeps['vite'] = '^8.3.0';
        if (isReact) devDeps['@vitejs/plugin-react'] = '^4.3.4';
    }

    if (state.linter === 'eslint-strict') {
        devDeps['eslint'] = '^10.11.0';
        devDeps['@eslint/js'] = '^10.0.1';
        devDeps['prettier'] = '^3.9.8';
        if (hasTs) devDeps['typescript-eslint'] = '^8.70.0';
    } else if (state.linter === 'biome') {
        devDeps['@biomejs/biome'] = '^1.9.4';
    }

    // Scripts
    const checker = isVue ? 'vue-tsc --noEmit' : isSvelte ? 'svelte-check --tsconfig ./tsconfig.json' : 'tsc --noEmit';
    const scripts: Record<string, string> = {};
    if (isNext) {
        scripts['dev'] = 'next dev';
        scripts['build'] = 'next build';
        scripts['start'] = 'next start';
    } else if (isServer && isBun) {
        scripts['dev'] = `bun run --hot src/server.${ext}`;
        scripts['build'] = `bun build src/server.${ext} --outdir ./dist --target bun`;
        scripts['start'] = `bun src/server.${ext}`;
    } else if (isServer) {
        scripts['dev'] = hasTs ? 'tsx watch src/server.ts' : 'node --watch src/server.js';
        if (hasTs) scripts['build'] = 'tsc -p tsconfig.json';
        scripts['start'] = hasTs ? 'node dist/server.js' : 'node src/server.js';
    } else if (isLibrary) {
        scripts['build'] = 'tsup';
        scripts['dev'] = 'tsup --watch';
    } else if (isExtension) {
        scripts['dev'] = 'vite build --watch';
        scripts['build'] = hasTs ? `${checker} && vite build` : 'vite build';
    } else {
        scripts['dev'] = 'vite';
        scripts['build'] = hasTs ? `${checker} && vite build` : 'vite build';
        scripts['preview'] = 'vite preview';
        if (isTauri) {
            scripts['tauri'] = 'tauri';
            scripts['tauri:dev'] = 'tauri dev';
            scripts['tauri:build'] = 'tauri build';
        }
    }
    if (hasTs && !isNext) scripts['typecheck'] = isLibrary || isServer ? 'tsc --noEmit' : checker;
    if (state.linter === 'eslint-strict') {
        scripts['lint'] = 'eslint . --max-warnings 0';
        scripts['format'] = 'prettier --write .';
    } else if (state.linter === 'biome') {
        scripts['lint'] = 'biome check .';
        scripts['format'] = 'biome format --write .';
    }
    if (state.testFramework === 'vitest') {
        scripts['test'] = 'vitest run';
        scripts['test:watch'] = 'vitest';
    } else if (isBun) {
        scripts['test'] = 'bun test';
    }
    const hasE2e = state.testFramework === 'playwright' && (isWeb || isNext || isServer);
    if (hasE2e) scripts['test:e2e'] = 'playwright test';
    if (state.database === 'drizzle') {
        scripts['db:generate'] = 'drizzle-kit generate';
        scripts['db:migrate'] = 'drizzle-kit migrate';
        scripts['db:studio'] = 'drizzle-kit studio';
    } else if (state.database === 'prisma') {
        scripts['db:generate'] = 'prisma generate';
        scripts['db:migrate'] = 'prisma migrate dev';
        scripts['db:studio'] = 'prisma studio';
    }

    const packageJson: Record<string, unknown> = {
        name: state.projectName,
        version: '1.0.0',
        type: 'module',
        scripts,
        dependencies: deps,
        devDependencies: devDeps
    };
    if (isLibrary) {
        packageJson['main'] = './dist/index.cjs';
        packageJson['module'] = './dist/index.mjs';
        packageJson['types'] = './dist/index.d.ts';
        packageJson['exports'] = {
            '.': { import: './dist/index.mjs', require: './dist/index.cjs', types: './dist/index.d.ts' }
        };
        packageJson['files'] = ['dist'];
        packageJson['sideEffects'] = false;
    } else {
        packageJson['private'] = true;
    }
    files.push({
        path: 'package.json',
        description: 'Dependencies, scripts, and module definitions',
        badge: 'JSON',
        content: JSON.stringify(packageJson, null, 2)
    });

    // TypeScript
    if (hasTs && !isNext) {
        const nodeServer = isServer && !isBun;
        const include = [
            '"src/**/*"',
            ...(isVue ? ['"src/**/*.vue"'] : []),
            ...(usesVite ? ['"vite.config.ts"'] : []),
            ...(hasE2e && !isServer ? ['"tests/**/*"'] : [])
        ];
        const opts = [
            `"target": "ES2022"`,
            `"useDefineForClassFields": true`,
            nodeServer ? `"module": "NodeNext"` : `"module": "ESNext"`,
            nodeServer ? `"lib": ["ES2023"]` : `"lib": ["ES2022", "DOM", "DOM.Iterable"]`,
            nodeServer ? `"moduleResolution": "NodeNext"` : `"moduleResolution": "bundler"`,
            `"strict": true`,
            `"noUnusedLocals": true`,
            `"noUnusedParameters": true`,
            `"noImplicitReturns": true`,
            `"noFallthroughCasesInSwitch": true`,
            `"skipLibCheck": true`,
            `"isolatedModules": true`,
            ...(isSvelte ? [`"verbatimModuleSyntax": true`] : []),
            ...(isReact ? [`"jsx": "react-jsx"`] : []),
            ...(isSolid ? [`"jsx": "preserve"`, `"jsxImportSource": "solid-js"`] : []),
            ...(isExtension ? [`"types": ["chrome"]`] : []),
            ...(isBun ? [`"types": ["bun"]`, `"noEmit": true`] : []),
            ...(nodeServer ? [`"types": ["node"]`, `"outDir": "dist"`, `"rootDir": "src"`] : []),
            ...(isLibrary ? [`"noEmit": true`] : [])
        ];
        files.push({
            path: 'tsconfig.json',
            description: 'Strict TypeScript configuration',
            badge: 'JSON',
            content: `{
  "compilerOptions": {
    ${opts.join(',\n    ')}
  },
  "include": [${include.join(', ')}]${nodeServer ? ',\n  "exclude": ["src/**/*.test.ts"]' : ''}
}`
        });
    }

    // Linter / formatter
    if (state.linter === 'eslint-strict') {
        files.push({
            path: 'eslint.config.js',
            description: hasTs ? 'ESLint flat config with strict type-checked rules' : 'ESLint flat config',
            badge: 'JavaScript',
            content: hasTs
                ? `import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'public/**', 'src-tauri/target/**'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }
    },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-function-return-type': 'warn',
      '@typescript-eslint/no-non-null-assertion': 'error'
    }
  },
  { files: ['**/*.js', '**/*.mjs'], ...tseslint.configs.disableTypeChecked }
);`
                : `import js from '@eslint/js';

export default [
  { ignores: ['dist/**', 'node_modules/**', 'public/**'] },
  js.configs.recommended,
  { rules: { 'no-console': ['warn', { allow: ['warn', 'error'] }] } }
];`
        });
        files.push({
            path: '.prettierrc.json',
            description: 'Prettier formatting rules (used by the format script)',
            badge: 'JSON',
            content: `{
  "tabWidth": 4,
  "singleQuote": true,
  "printWidth": 120,
  "trailingComma": "none",
  "arrowParens": "avoid"
}`
        });
    } else if (state.linter === 'biome') {
        files.push({
            path: 'biome.json',
            description: 'Biome configuration for linting and formatting',
            badge: 'JSON',
            content: `{
  "$schema": "https://biomejs.dev/schemas/1.9.4/schema.json",
  "organizeImports": { "enabled": true },
  "files": { "ignore": ["dist", "node_modules", "public"] },
  "linter": { "enabled": true, "rules": { "recommended": true } },
  "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 4, "lineWidth": 120 },
  "javascript": { "formatter": { "quoteStyle": "single" } }
}`
        });
    }

    // Vite
    if (usesVite) {
        const plugins: string[] = [];
        const imports: string[] = [];
        if (isReact) {
            imports.push(`import react from '@vitejs/plugin-react';`);
            plugins.push('react()');
        }
        if (isVue) {
            imports.push(`import vue from '@vitejs/plugin-vue';`);
            plugins.push('vue()');
        }
        if (isSvelte) {
            imports.push(`import { svelte } from '@sveltejs/vite-plugin-svelte';`);
            plugins.push('svelte()');
        }
        if (isSolid) {
            imports.push(`import solid from 'vite-plugin-solid';`);
            plugins.push('solid()');
        }
        const build = isExtension
            ? `{
    target: 'es2022',
    outDir: 'dist',
    rollupOptions: {
      input: { popup: 'popup.html', background: 'src/background.${ext}' },
      output: { entryFileNames: '[name].js' }
    }
  }`
            : `{ target: 'es2022', outDir: 'dist' }`;
        files.push({
            path: `vite.config.${ext}`,
            description: isExtension
                ? 'Vite config bundling popup and background worker into dist/'
                : 'Vite build engine configuration targeting ES2022 output',
            badge: hasTs ? 'TypeScript' : 'JavaScript',
            content: `import { defineConfig } from 'vite';
${imports.join('\n')}${imports.length > 0 ? '\n' : ''}
export default defineConfig({
  plugins: [${plugins.join(', ')}],
  build: ${build}${isTauri ? ',\n  clearScreen: false,\n  server: { port: 5173, strictPort: true }' : ''}
});`
        });
    }
    if (isSvelte) {
        files.push({
            path: 'svelte.config.js',
            description: 'Svelte preprocessing (TypeScript in components)',
            badge: 'JavaScript',
            content: `import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default { preprocess: vitePreprocess() };`
        });
    }
    if ((isVue || isSvelte) && hasTs) {
        files.push({
            path: 'src/env.d.ts',
            description: 'Ambient types for Vite and component imports',
            badge: 'TypeScript',
            content: `/// <reference types="vite/client" />${isSvelte ? '\n/// <reference types="svelte" />' : ''}
${
    isVue
        ? `
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}
`
        : ''
}`
        });
    }

    // Tests
    if (state.testFramework === 'vitest') {
        const body = isLibrary
            ? `import { initialize } from './index';

describe('initialize', () => {
  it('returns true', () => {
    expect(initialize()).toBe(true);
  });
});`
            : `describe('${state.projectName}', () => {
  it('runs the test suite', () => {
    expect(1 + 1).toBe(2);
  });
});`;
        files.push({
            path: `src/example.test.${ext}`,
            description: 'Sample unit test (replace with real tests)',
            badge: hasTs ? 'TypeScript' : 'JavaScript',
            content: `import { describe, expect, it } from 'vitest';\n${body}`
        });
    }
    if (hasE2e) {
        const port = isServer || isNext ? 3000 : 5173;
        const safe = state.projectName.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
        files.push(
            {
                path: `playwright.config.${ext}`,
                description: 'Playwright end-to-end configuration (starts the dev server)',
                badge: hasTs ? 'TypeScript' : 'JavaScript',
                content: `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:${port}' },
  webServer: {
    command: '${run} dev',
    url: 'http://localhost:${port}',
    reuseExistingServer: true
  }
});`
            },
            {
                path: `tests/e2e/home.spec.${ext}`,
                description: 'Sample end-to-end test',
                badge: hasTs ? 'TypeScript' : 'JavaScript',
                content: isServer
                    ? `import { expect, test } from '@playwright/test';

test('health endpoint responds', async ({ request }) => {
  const res = await request.get('/health');
  expect(res.ok()).toBe(true);
});`
                    : `import { expect, test } from '@playwright/test';

test('home page loads', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/${safe}/);
});`
            }
        );
    }

    return files;
}

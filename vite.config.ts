import { readFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';
import { minify } from 'html-minifier-terser';
import { fillToolMarkers } from './src/core/toolsHtml.ts';

/** Writes the tool lists from src/core/tools.ts into index.html, in `dev` and in the build. */
function toolListPlugin(): Plugin {
    return { name: 'tool-list', transformIndexHtml: { order: 'pre', handler: fillToolMarkers } };
}

function inlineMainCssAndMinifyPlugin(): Plugin {
    return {
        name: 'inline-main-css-and-minify',
        apply: 'build',
        enforce: 'post',
        async transformIndexHtml(html, ctx): Promise<string> {
            let processed = html;
            const bundle = ctx.bundle;

            if (bundle && ctx.path.endsWith('index.html')) {
                const linkRegex = /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+\.css)["'][^>]*>/gi;
                const matches = Array.from(processed.matchAll(linkRegex));

                for (const m of matches) {
                    const fullTag = m[0];
                    const href = m[1] as string;

                    // From public/, so not in the bundle. Inlined, it needs no request and is minified below
                    if (href === '/print.css') {
                        const printCss = await readFile(new URL('./public/print.css', import.meta.url), 'utf8');
                        processed = processed.replace(fullTag, () => `<style media="print">${printCss}</style>`);
                        continue;
                    }

                    const normalizedKey = href.replace(/^\/+/, '');
                    const asset = bundle[normalizedKey];
                    if (asset?.type === 'asset') {
                        const cssText =
                            typeof asset.source === 'string' ? asset.source : new TextDecoder().decode(asset.source);
                        // A function, because $ in the CSS would otherwise be read as a replacement pattern
                        processed = processed.replace(fullTag, () => `<style>${cssText}</style>`);
                        Reflect.deleteProperty(bundle, normalizedKey);
                    }
                }
            }

            return await minify(processed, {
                collapseWhitespace: true,
                removeComments: true,
                removeRedundantAttributes: true,
                useShortDoctype: true,
                minifyCSS: true
            });
        }
    };
}

export default defineConfig({
    base: '/',
    root: './',
    publicDir: 'public',
    plugins: [toolListPlugin(), inlineMainCssAndMinifyPlugin()],
    worker: {
        format: 'es'
    },
    optimizeDeps: {
        exclude: [
            '@jsquash/avif',
            '@jsquash/jpeg',
            '@jsquash/jxl',
            '@jsquash/oxipng',
            '@jsquash/resize',
            '@jsquash/webp'
        ]
    },
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        target: 'es2022',
        cssCodeSplit: true,
        chunkSizeWarningLimit: 1000,
        rolldownOptions: {
            input: {
                main: 'index.html',
                notFound: '404.html',
                privacy: 'privacy.html'
            }
        }
    }
});

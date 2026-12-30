import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { minify } from 'html-minifier';
import { fillToolMarkers } from './src/core/toolsHtml.ts';

/** Writes the tool lists from src/core/tools.ts into index.html, in `dev` and in the build. */
function toolListPlugin(): Plugin {
    return { name: 'tool-list', transformIndexHtml: { order: 'pre', handler: fillToolMarkers } };
}

const HOVER_MEDIA = '(hover: hover) and (pointer: fine)';
/** Hover rules that make something appear stay on touch screens, where a tap is the only way to see it. */
const REVEALS = /^(opacity|visibility|display|--scroll-thumb|scrollbar-color)$/;

const THEME_BOOT_TAG = '<script src="/theme-boot.js" vite-ignore></script>';

/** Writes public/theme-boot.js into each page, so the theme is set before the first paint without a request. */
function inlineThemeBootPlugin(): Plugin {
    return {
        name: 'inline-theme-boot',
        transformIndexHtml: {
            order: 'pre',
            async handler(html): Promise<string> {
                if (!html.includes(THEME_BOOT_TAG)) return html;
                const code = await readFile(new URL('./public/theme-boot.js', import.meta.url), 'utf8');
                return html.replace(THEME_BOOT_TAG, () => `<script>${code}</script>`);
            }
        }
    };
}

/**
 * The CSP allows no inline script, so each one in the built pages gets its hash added to script-src in _headers.
 * Hashed from the final files, so minifying or editing a script can never leave a stale hash.
 */
function cspScriptHashPlugin(): Plugin {
    return {
        name: 'csp-script-hash',
        apply: 'build',
        enforce: 'post',
        async writeBundle(options, bundle): Promise<void> {
            const hashes = new Set<string>();
            for (const file of Object.values(bundle)) {
                if (file.type !== 'asset' || !file.fileName.endsWith('.html')) continue;
                const html = typeof file.source === 'string' ? file.source : new TextDecoder().decode(file.source);
                for (const [, attributes = '', code = ''] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
                    // Data such as JSON-LD is never run, and the CSP does not check it
                    const runs =
                        !/\bsrc=/i.test(attributes) && !/\btype=["']?application\/(ld\+)?json/i.test(attributes);
                    if (runs && code.trim()) {
                        hashes.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
                    }
                }
            }
            if (!hashes.size) return;

            const headersPath = join(options.dir ?? 'dist', '_headers');
            const headers = await readFile(headersPath, 'utf8');
            const marker = "script-src 'self'";
            // Failing the build beats shipping pages whose theme script the browser would block
            if (headers.split(marker).length !== 2) throw new Error(`_headers needs exactly one "${marker}"`);
            await writeFile(
                headersPath,
                headers.replace(marker, () => `${marker} ${[...hashes].join(' ')}`)
            );
        }
    };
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
    plugins: [toolListPlugin(), inlineThemeBootPlugin(), inlineMainCssAndMinifyPlugin(), cspScriptHashPlugin()],
    css: {
        postcss: {
            plugins: [
                {
                    // Every other :hover rule is for a mouse only, or it would stick after a tap
                    postcssPlugin: 'hover-needs-mouse',
                    Once(root, { AtRule }): void {
                        root.walkRules(/:hover/, rule => {
                            if (rule.some(node => node.type === 'decl' && REVEALS.test(node.prop))) return;
                            // Already moved: the walk also visits what it has just added
                            if (rule.parent instanceof AtRule && rule.parent.params === HOVER_MEDIA) return;
                            const rest = rule.selectors.filter(selector => !selector.includes(':hover'));
                            if (rest.length) rule.cloneBefore({ selectors: rest });
                            const media = new AtRule({ name: 'media', params: HOVER_MEDIA });
                            const hover = rule.clone({
                                selectors: rule.selectors.filter(selector => selector.includes(':hover'))
                            });
                            media.append(hover);
                            rule.replaceWith(media);
                        });
                    }
                }
            ]
        }
    },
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

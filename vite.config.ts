import { defineConfig, type Plugin } from 'vite';
import { minify } from 'html-minifier-terser';

function inlineAndMinifyHtml(): Plugin {
    return {
        name: 'inline-and-minify-html',
        apply: 'build',
        enforce: 'post',
        async transformIndexHtml(html, ctx): Promise<string> {
            if (!ctx.bundle) return html;
            let inlinedHtml = html;

            for (const [fileName, asset] of Object.entries(ctx.bundle)) {
                if (fileName.endsWith('.css') && asset.type === 'asset') {
                    const cssContent = typeof asset.source === 'string' ? asset.source : asset.source.toString();

                    inlinedHtml = inlinedHtml.replace(
                        new RegExp(`<link[^>]*href="[^"]*${fileName}"[^>]*>`, 'i'),
                        `<style>${cssContent}</style>`
                    );

                    Reflect.deleteProperty(ctx.bundle, fileName);
                }
            }

            return await minify(inlinedHtml, {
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
    base: './',
    root: './',
    publicDir: 'public',
    plugins: [inlineAndMinifyHtml()],
    worker: {
        format: 'es'
    },
    optimizeDeps: {
        exclude: [
            '@jsquash/avif',
            '@jsquash/jpeg',
            '@jsquash/jxl',
            '@jsquash/oxipng',
            '@jsquash/png',
            '@jsquash/resize',
            '@jsquash/webp'
        ]
    },
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        target: 'es2022',
        cssCodeSplit: false
    }
});

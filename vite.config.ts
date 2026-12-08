import { defineConfig, type Plugin } from 'vite';
import { minify } from 'html-minifier-terser';

function minifyHtmlPlugin(): Plugin {
    return {
        name: 'minify-html',
        apply: 'build',
        enforce: 'post',
        async transformIndexHtml(html): Promise<string> {
            return await minify(html, {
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
    plugins: [minifyHtmlPlugin()],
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
        cssCodeSplit: true,
        chunkSizeWarningLimit: 1600,
        rolldownOptions: {
            input: {
                main: 'index.html',
                notFound: '404.html',
                privacy: 'privacy.html'
            }
        }
    }
});

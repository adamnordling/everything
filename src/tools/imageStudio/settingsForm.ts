import { MAX_DIMENSION_PX } from '../../core/imageFile';
import { type MediaConversionSettings, type SourceKind, usesQuality } from './types';

/** A "?" that explains a setting: on hover, or on tap. */
const tip = (text: string): string =>
    `<span class="ip-tip" tabindex="0" title="${text}" aria-label="${text}" data-tip-tap>?</span>`;

const check = (key: keyof MediaConversionSettings, on: boolean, label: string, help: string): string => `
    <div class="ip-check-row">
        <label class="feature-toggle-label">
            <input type="checkbox" class="task-check-custom" ${on ? 'checked' : ''} data-ip-bind="${key}" />
            <span>${label}</span>
        </label>
        ${tip(help)}
    </div>`;

const slider = (
    key: keyof MediaConversionSettings,
    value: number,
    min: number,
    max: number,
    label: string,
    help: string,
    unit = '',
    step = 1
): string => `
    <div class="ip-field-row">
        <span>${label}: <strong class="font-mono">${value}${unit}</strong></span>
        ${tip(help)}
    </div>
    <div class="ip-range-row">
        <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-ip-bind="${key}" aria-label="${label}" />
    </div>`;

const TRANSPARENCY = 'Only matters for images with see-through areas. Lower makes their edges rougher.';
const SHARP_COLOUR = 'Keeps coloured text and thin red lines crisp. Slightly slower.';
const EFFORT = 'How hard to work on a smaller file. Higher is slower; the picture looks the same.';

/** Draws the form for one set of settings and writes every change straight into `settings`. */
export function renderSettingsForm(
    mountEl: HTMLElement,
    settings: MediaConversionSettings,
    sourceKind: SourceKind | 'mixed',
    aspectRatio: number,
    onMutate: () => void
): void {
    const fmt = settings.format;
    // The few choices that change what comes out stay in view; the rest wait under "Advanced"
    let main = '';
    let advanced = '';
    if (fmt === 'webp') {
        main = check(
            'webpLossless',
            settings.webpLossless,
            'Lossless',
            'Keeps every pixel exactly, so there is no quality to choose. Photos get much bigger.'
        );
        advanced = slider('webpMethod', settings.webpMethod, 0, 6, 'Effort', EFFORT);
        if (!settings.webpLossless)
            advanced +=
                slider(
                    'webpAlphaQuality',
                    settings.webpAlphaQuality,
                    0,
                    100,
                    'Transparency quality',
                    TRANSPARENCY,
                    '%'
                ) + check('webpSharpYuv', settings.webpSharpYuv, 'Sharper colour edges', SHARP_COLOUR);
    } else if (fmt === 'avif') {
        advanced =
            slider('avifSpeed', settings.avifSpeed, 0, 10, 'Speed', 'Higher is faster but gives a bigger file.') +
            `<div class="ip-field-row">
                <label>Colour detail</label>
                ${tip('How much colour is kept. Half suits photos, full suits screenshots and text.')}
                <select class="select-studio" data-ip-bind="avifSubsample">
                    <option value="1" ${settings.avifSubsample === 1 ? 'selected' : ''}>Half (4:2:0, smallest)</option>
                    <option value="2" ${settings.avifSubsample === 2 ? 'selected' : ''}>More (4:2:2)</option>
                    <option value="3" ${settings.avifSubsample === 3 ? 'selected' : ''}>Full (4:4:4)</option>
                </select>
            </div>` +
            slider('avifAlphaQuality', settings.avifAlphaQuality, 1, 100, 'Transparency quality', TRANSPARENCY, '%') +
            // libavif only has it for half colour detail
            (settings.avifSubsample === 1
                ? check('avifSharpYuv', settings.avifSharpYuv, 'Sharper colour edges', SHARP_COLOUR)
                : '');
    } else if (fmt === 'jpeg') {
        main = `<div class="ip-field-row">
            <span>Fill for see-through areas</span>
            ${tip('JPEG cannot be transparent, so those areas get this colour.')}
            <input type="color" value="${settings.jpegBackground}" data-ip-bind="jpegBackground" />
        </div>`;
        advanced =
            check(
                'jpegProgressive',
                settings.jpegProgressive,
                'Progressive',
                'On a slow connection the whole picture shows blurry first, then sharpens.'
            ) +
            check('jpegTrellis', settings.jpegTrellis, 'Extra compression', 'A smaller file for a little more time.') +
            check(
                'jpegChromaSubsample',
                settings.jpegChromaSubsample,
                'Half colour detail',
                'Smaller file. Turn off for screenshots and coloured text.'
            ) +
            slider(
                'jpegSmoothing',
                settings.jpegSmoothing,
                0,
                100,
                'Smoothing',
                'Blurs away grain so the file gets smaller. Leave at 0 for sharp images.'
            );
    } else if (fmt === 'png') {
        main =
            check(
                'pngQuantize',
                settings.pngQuantize,
                'Shrink by using fewer colours',
                'Often far smaller. Fine for graphics; smooth photos can show bands.'
            ) +
            (settings.pngQuantize
                ? slider('pngColors', settings.pngColors, 4, 256, 'Colours', 'Fewer colours, smaller file.')
                : '');
        advanced =
            slider('pngOxipngLevel', settings.pngOxipngLevel, 1, 6, 'Effort', EFFORT) +
            check(
                'pngOptimizeAlpha',
                settings.pngOptimizeAlpha,
                'Tidy invisible pixels',
                'Drops colour data hidden in fully see-through pixels.'
            );
    } else if (fmt === 'jxl') {
        main = check(
            'jxlLossless',
            settings.jxlLossless,
            'Lossless',
            'Keeps every pixel exactly, so there is no quality to choose. Photos get much bigger.'
        );
        advanced = slider('jxlEffort', settings.jxlEffort, 1, 9, 'Effort', EFFORT);
    } else if (fmt === 'ico') {
        main = `<div class="ip-field-row"><span>Sizes inside the icon</span>${tip('One .ico file can hold several sizes; Windows picks the one it needs.')}</div>
            <div class="ip-ico-sizes">
                ${[16, 32, 48, 64, 128, 256]
                    .map(
                        sz => `
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" data-ico-size="${sz}" ${settings.icoSizes.includes(sz) ? 'checked' : ''} />
                        <span>${sz}px</span>
                    </label>`
                    )
                    .join('')}
            </div>`;
    } else {
        // svg
        if (sourceKind !== 'svg') {
            main =
                `<div class="ip-warn-note">Best for flat logos and icons. Photos become huge files.</div>` +
                slider(
                    'svgTraceColors',
                    settings.svgTraceColors,
                    2,
                    32,
                    'Colours',
                    'How many flat colours the drawing is made of.'
                );
            advanced =
                slider(
                    'svgTraceDetail',
                    settings.svgTraceDetail,
                    0.2,
                    5,
                    'Simplify',
                    'Higher gives smoother shapes and a smaller file, with less detail.',
                    '',
                    0.2
                ) +
                slider('svgTraceBlur', settings.svgTraceBlur, 0, 5, 'Blur first', 'Evens out noise before tracing.');
        }
        advanced += check(
            'svgOptimizeMultipass',
            settings.svgOptimizeMultipass,
            'Minify',
            'Removes what the file does not need.'
        );
    }

    const formatSpecificHtml =
        (main ? `<div class="ip-setting-block">${main}</div>` : '') +
        (advanced
            ? `<details class="ip-setting-block ip-advanced" ${mountEl.dataset['advanced'] ? 'open' : ''}>
                <summary>Advanced</summary>${advanced}
            </details>`
            : '');

    // Neither icons nor vector output use these
    const showResizeBlock = fmt !== 'ico' && fmt !== 'svg';

    mountEl.innerHTML = `
        <div class="ip-setting-block">
            <span class="ip-setting-title">Output</span>
            <div class="ip-field-row">
                <label>Format</label>
                <select class="select-studio" data-ip-bind="format">
                    <option value="webp" ${fmt === 'webp' ? 'selected' : ''}>WebP (Modern Web)</option>
                    <option value="avif" ${fmt === 'avif' ? 'selected' : ''}>AVIF (Smallest File)</option>
                    <option value="jpeg" ${fmt === 'jpeg' ? 'selected' : ''}>MozJPEG (.jpg)</option>
                    <option value="png" ${fmt === 'png' ? 'selected' : ''}>PNG (OxiPNG / Quant)</option>
                    <option value="jxl" ${fmt === 'jxl' ? 'selected' : ''}>JPEG XL (.jxl)</option>
                    <option value="ico" ${fmt === 'ico' ? 'selected' : ''}>Windows Icon (.ico)</option>
                    <option value="svg" ${fmt === 'svg' ? 'selected' : ''}>Vector SVG (.svg)</option>
                </select>
            </div>
            ${
                usesQuality(settings)
                    ? slider(
                          'quality',
                          settings.quality,
                          1,
                          100,
                          'Quality',
                          'Lower means a smaller file. 75–85 looks much like the original.',
                          '%'
                      )
                    : ''
            }
        </div>

        ${
            showResizeBlock
                ? `
            <div class="ip-setting-block">
                <span class="ip-setting-title">Resize &amp; Resampling</span>
                <label class="feature-toggle-label">
                    <input type="checkbox" class="task-check-custom" ${settings.resizeEnabled ? 'checked' : ''} data-ip-bind="resizeEnabled" />
                    <span>Resize Output Dimensions (Max ${MAX_DIMENSION_PX}px)</span>
                </label>
                ${
                    settings.resizeEnabled
                        ? `
                    <div class="ip-field-row">
                        <span>W × H (px)</span>
                        <div style="display:flex; align-items:center; gap:5px;">
                            <input type="number" class="ip-num-input" min="1" max="${MAX_DIMENSION_PX}" value="${settings.width}" data-ip-dim="w" aria-label="Width" />
                            <span>×</span>
                            <input type="number" class="ip-num-input" min="1" max="${MAX_DIMENSION_PX}" value="${settings.height}" data-ip-dim="h" aria-label="Height" />
                        </div>
                    </div>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.keepAspect ? 'checked' : ''} data-ip-bind="keepAspect" />
                        <span>Keep proportions</span>
                    </label>
                    ${
                        sourceKind === 'mixed' && settings.keepAspect
                            ? '<span class="muted-note">Each picture is fitted inside this size, keeping its shape.</span>'
                            : ''
                    }
                    <div class="ip-field-row">
                        <label>Resize method</label>
                        ${tip('How new pixels are worked out. Lanczos3 suits most; HQX is for pixel art.')}
                        <select class="select-studio" data-ip-bind="resizeMethod">
                            <option value="lanczos3" ${settings.resizeMethod === 'lanczos3' ? 'selected' : ''}>Lanczos3 (Best Photo)</option>
                            <option value="mitchell" ${settings.resizeMethod === 'mitchell' ? 'selected' : ''}>Mitchell (Smooth)</option>
                            <option value="catrom" ${settings.resizeMethod === 'catrom' ? 'selected' : ''}>Catmull-Rom (Sharp)</option>
                            <option value="triangle" ${settings.resizeMethod === 'triangle' ? 'selected' : ''}>Triangle (Fast)</option>
                            <option value="hqx" ${settings.resizeMethod === 'hqx' ? 'selected' : ''}>HQX (Pixel Art)</option>
                        </select>
                    </div>
                `
                        : ''
                }
            </div>
        `
                : ''
        }

        ${formatSpecificHtml}
    `;

    const advancedEl = mountEl.querySelector<HTMLDetailsElement>('.ip-advanced');
    advancedEl?.addEventListener('toggle', () => {
        mountEl.dataset['advanced'] = advancedEl.open ? '1' : '';
    });

    mountEl.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-ip-bind]').forEach(el => {
        const key = el.getAttribute('data-ip-bind') as keyof MediaConversionSettings | null;
        if (!key) return;

        const isRange = el instanceof HTMLInputElement && el.type === 'range';
        const eventName = isRange ? 'input' : 'change';

        el.addEventListener(eventName, () => {
            if (el instanceof HTMLInputElement && el.type === 'checkbox') {
                (settings as unknown as Record<string, unknown>)[key] = el.checked;
                // Switching proportions back on brings the height in line with the width at once
                if (key === 'keepAspect' && el.checked && aspectRatio > 0 && settings.width > 0) {
                    settings.height = Math.max(1, Math.round(settings.width / aspectRatio));
                }
                renderSettingsForm(mountEl, settings, sourceKind, aspectRatio, onMutate);
                onMutate();
                return;
            }

            if (el instanceof HTMLInputElement && (el.type === 'range' || el.type === 'number')) {
                const num = parseFloat(el.value);
                (settings as unknown as Record<string, unknown>)[key] = Number.isFinite(num) ? num : 0;
                const labelVal = el.closest('.ip-setting-block')?.querySelectorAll('strong.font-mono');
                if (key === 'quality' && labelVal?.[0]) labelVal[0].textContent = `${num}%`;
                else {
                    const prevRow = el.parentElement?.previousElementSibling;
                    const strong = prevRow?.querySelector('strong.font-mono');
                    if (strong) {
                        strong.textContent =
                            key === 'webpAlphaQuality' || key === 'avifAlphaQuality' ? `${num}%` : String(num);
                    }
                }
                onMutate();
                return;
            }

            if (key === 'avifSubsample') {
                (settings as unknown as Record<string, unknown>)[key] = parseInt(el.value, 10);
            } else {
                (settings as unknown as Record<string, unknown>)[key] = el.value;
            }

            if (key === 'format' || key === 'avifSubsample') {
                renderSettingsForm(mountEl, settings, sourceKind, aspectRatio, onMutate);
            }
            onMutate();
        });
    });

    const wInput = mountEl.querySelector<HTMLInputElement>('[data-ip-dim="w"]');
    const hInput = mountEl.querySelector<HTMLInputElement>('[data-ip-dim="h"]');
    wInput?.addEventListener('change', () => {
        const w = Math.max(1, Math.min(MAX_DIMENSION_PX, parseInt(wInput.value, 10) || 1));
        wInput.value = String(w);
        settings.width = w;
        if (settings.keepAspect && aspectRatio > 0) {
            const h = Math.max(1, Math.min(MAX_DIMENSION_PX, Math.round(w / aspectRatio)));
            settings.height = h;
            if (hInput) hInput.value = String(h);
        }
        onMutate();
    });
    hInput?.addEventListener('change', () => {
        const h = Math.max(1, Math.min(MAX_DIMENSION_PX, parseInt(hInput.value, 10) || 1));
        hInput.value = String(h);
        settings.height = h;
        if (settings.keepAspect && aspectRatio > 0) {
            const w = Math.max(1, Math.min(MAX_DIMENSION_PX, Math.round(h * aspectRatio)));
            settings.width = w;
            if (wInput) wInput.value = String(w);
        }
        onMutate();
    });

    mountEl.querySelectorAll<HTMLInputElement>('[data-ico-size]').forEach(cb => {
        cb.addEventListener('change', () => {
            const sz = parseInt(cb.getAttribute('data-ico-size') ?? '0', 10);
            if (!sz) return;
            if (cb.checked) {
                if (!settings.icoSizes.includes(sz)) settings.icoSizes.push(sz);
            } else {
                settings.icoSizes = settings.icoSizes.filter(x => x !== sz);
            }
            if (settings.icoSizes.length === 0) {
                settings.icoSizes = [32];
                cb.checked = true;
            }
            onMutate();
        });
    });
}

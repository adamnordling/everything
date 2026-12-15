import { MAX_DIMENSION_PX } from '../../core/imageFile';
import type { MediaConversionSettings, SourceKind } from './types';

/** Draws the form for one set of settings and writes every change straight into `settings`. */
export function renderSettingsForm(
    mountEl: HTMLElement,
    settings: MediaConversionSettings,
    sourceKind: SourceKind | 'mixed',
    aspectRatio: number,
    onMutate: () => void
): void {
    const isPdfSource = sourceKind === 'pdf';

    if (isPdfSource) {
        mountEl.innerHTML = `
            <div class="ip-setting-block">
                <span class="ip-setting-title">PDF Extraction Settings</span>
                <div class="ip-field-row">
                    <label>Page Output Format</label>
                    <select class="select-studio" data-ip-bind="pdfPageFormat">
                        <option value="png" ${settings.pdfPageFormat === 'png' ? 'selected' : ''}>PNG (Sharp Text)</option>
                        <option value="webp" ${settings.pdfPageFormat === 'webp' ? 'selected' : ''}>WebP</option>
                        <option value="jpeg" ${settings.pdfPageFormat === 'jpeg' ? 'selected' : ''}>JPEG</option>
                    </select>
                </div>
                <div class="ip-field-row">
                    <label>Render Resolution (DPI)</label>
                    <select class="select-studio" data-ip-bind="pdfDpi">
                        <option value="72" ${settings.pdfDpi === 72 ? 'selected' : ''}>72 DPI (Screen)</option>
                        <option value="150" ${settings.pdfDpi === 150 ? 'selected' : ''}>150 DPI (Balanced)</option>
                        <option value="300" ${settings.pdfDpi === 300 ? 'selected' : ''}>300 DPI (Print Sharp)</option>
                    </select>
                </div>
                <div class="ip-field-row">
                    <label>Quality (WebP/JPEG): <strong class="font-mono">${settings.quality}%</strong></label>
                </div>
                <div class="ip-range-row">
                    <input type="range" min="10" max="100" value="${settings.quality}" data-ip-bind="quality" />
                </div>
            </div>
        `;
    } else {
        const fmt = settings.format;
        const showQualitySlider =
            fmt === 'jpeg' ||
            (fmt === 'webp' && !settings.webpLossless) ||
            fmt === 'avif' ||
            (fmt === 'jxl' && !settings.jxlLossless);

        const formatSpecificHtml =
            fmt === 'webp'
                ? `
                <div class="ip-setting-block">
                    <span class="ip-setting-title">WebP (libwebp)</span>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.webpLossless ? 'checked' : ''} data-ip-bind="webpLossless" />
                        <span>Lossless Mode (Bit-exact)</span>
                    </label>
                    <div class="ip-field-row">
                        <span>Effort (0 Fast – 6 Best): <strong class="font-mono">${settings.webpMethod}</strong></span>
                    </div>
                    <div class="ip-range-row">
                        <input type="range" min="0" max="6" value="${settings.webpMethod}" data-ip-bind="webpMethod" />
                    </div>
                    <div class="ip-field-row">
                        <span>Alpha Quality: <strong class="font-mono">${settings.webpAlphaQuality}%</strong></span>
                    </div>
                    <div class="ip-range-row">
                        <input type="range" min="0" max="100" value="${settings.webpAlphaQuality}" data-ip-bind="webpAlphaQuality" />
                    </div>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.webpSharpYuv ? 'checked' : ''} data-ip-bind="webpSharpYuv" />
                        <span>Sharp YUV (Crisp red edges &amp; UI text)</span>
                    </label>
                </div>
            `
                : fmt === 'avif'
                  ? `
                <div class="ip-setting-block">
                    <span class="ip-setting-title">AVIF (libavif AV1)</span>
                    <div class="ip-field-row">
                        <span>Speed (0 Slowest/Best – 10 Fast): <strong class="font-mono">${settings.avifSpeed}</strong></span>
                    </div>
                    <div class="ip-range-row">
                        <input type="range" min="0" max="10" value="${settings.avifSpeed}" data-ip-bind="avifSpeed" />
                    </div>
                    <div class="ip-field-row">
                        <label>Chroma Subsampling</label>
                        <select class="select-studio" data-ip-bind="avifSubsample">
                            <option value="0" ${settings.avifSubsample === 0 ? 'selected' : ''}>4:2:0 (Smallest)</option>
                            <option value="1" ${settings.avifSubsample === 1 ? 'selected' : ''}>4:2:2 (Balanced)</option>
                            <option value="2" ${settings.avifSubsample === 2 ? 'selected' : ''}>4:4:4 (Max Color Sharpness)</option>
                        </select>
                    </div>
                    <div class="ip-field-row">
                        <span>Alpha Quality: <strong class="font-mono">${settings.avifAlphaQuality}%</strong></span>
                    </div>
                    <div class="ip-range-row">
                        <input type="range" min="1" max="100" value="${settings.avifAlphaQuality}" data-ip-bind="avifAlphaQuality" />
                    </div>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.avifSharpYuv ? 'checked' : ''} data-ip-bind="avifSharpYuv" />
                        <span>Sharp YUV</span>
                    </label>
                </div>
            `
                  : fmt === 'jpeg'
                    ? `
                <div class="ip-setting-block">
                    <span class="ip-setting-title">MozJPEG (Squoosh Pro)</span>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.jpegProgressive ? 'checked' : ''} data-ip-bind="jpegProgressive" />
                        <span>Progressive Scan</span>
                    </label>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.jpegTrellis ? 'checked' : ''} data-ip-bind="jpegTrellis" />
                        <span>Trellis Multipass + Opt Zero</span>
                    </label>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.jpegChromaSubsample ? 'checked' : ''} data-ip-bind="jpegChromaSubsample" />
                        <span>Chroma Subsampling 4:2:0 (Uncheck for 4:4:4)</span>
                    </label>
                    <div class="ip-field-row">
                        <span>Smoothing: <strong class="font-mono">${settings.jpegSmoothing}</strong></span>
                    </div>
                    <div class="ip-range-row">
                        <input type="range" min="0" max="100" value="${settings.jpegSmoothing}" data-ip-bind="jpegSmoothing" />
                    </div>
                    <div class="ip-field-row">
                        <span>Alpha Background Fill</span>
                        <input type="color" value="${settings.jpegBackground}" data-ip-bind="jpegBackground" />
                    </div>
                </div>
            `
                    : fmt === 'png'
                      ? `
                <div class="ip-setting-block">
                    <span class="ip-setting-title">PNG (OxiPNG + Quantization)</span>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.pngQuantize ? 'checked' : ''} data-ip-bind="pngQuantize" />
                        <span>Smart Palette Quantize (TinyPNG Mode · ~75% smaller)</span>
                    </label>
                    ${
                        settings.pngQuantize
                            ? `
                        <div class="ip-field-row">
                            <span>Max Palette Colors: <strong class="font-mono">${settings.pngColors}</strong></span>
                        </div>
                        <div class="ip-range-row">
                            <input type="range" min="4" max="256" value="${settings.pngColors}" data-ip-bind="pngColors" />
                        </div>
                    `
                            : ''
                    }
                    <div class="ip-field-row">
                        <span>OxiPNG Effort (1–6): <strong class="font-mono">${settings.pngOxipngLevel}</strong></span>
                    </div>
                    <div class="ip-range-row">
                        <input type="range" min="1" max="6" value="${settings.pngOxipngLevel}" data-ip-bind="pngOxipngLevel" />
                    </div>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.pngOptimizeAlpha ? 'checked' : ''} data-ip-bind="pngOptimizeAlpha" />
                        <span>Zero-out Invisible Alpha Pixels</span>
                    </label>
                </div>
            `
                      : fmt === 'jxl'
                        ? `
                <div class="ip-setting-block">
                    <span class="ip-setting-title">JPEG XL (libjxl)</span>
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.jxlLossless ? 'checked' : ''} data-ip-bind="jxlLossless" />
                        <span>Lossless Modular Mode</span>
                    </label>
                    <div class="ip-field-row">
                        <span>Effort (1–9): <strong class="font-mono">${settings.jxlEffort}</strong></span>
                    </div>
                    <div class="ip-range-row">
                        <input type="range" min="1" max="9" value="${settings.jxlEffort}" data-ip-bind="jxlEffort" />
                    </div>
                </div>
            `
                        : fmt === 'ico'
                          ? `
                <div class="ip-setting-block">
                    <span class="ip-setting-title">Multi-Resolution .ICO Sizes</span>
                    <div class="ip-ico-sizes">
                        ${[16, 32, 48, 64, 128, 256]
                            .map(
                                sz => `
                            <label class="feature-toggle-label">
                                <input type="checkbox" class="task-check-custom" data-ico-size="${sz}" ${settings.icoSizes.includes(sz) ? 'checked' : ''} />
                                <span>${sz}px</span>
                            </label>
                        `
                            )
                            .join('')}
                    </div>
                </div>
            `
                          : fmt === 'svg'
                            ? `
                <div class="ip-setting-block">
                    <span class="ip-setting-title">${sourceKind === 'svg' ? 'SVGO Vector Minifier' : 'Raster ➔ SVG Tracer'}</span>
                    ${
                        sourceKind !== 'svg'
                            ? `
                        <div class="ip-warn-note">
                            Best for flat logos, icons &amp; UI graphics. Detailed camera photos produce large polygon files.
                        </div>
                        <div class="ip-field-row">
                            <span>Palette Colors: <strong class="font-mono">${settings.svgTraceColors}</strong></span>
                        </div>
                        <div class="ip-range-row">
                            <input type="range" min="2" max="32" value="${settings.svgTraceColors}" data-ip-bind="svgTraceColors" />
                        </div>
                        <div class="ip-field-row">
                            <span>Curve Error Tolerance (Lower = Sharper): <strong class="font-mono">${settings.svgTraceDetail}</strong></span>
                        </div>
                        <div class="ip-range-row">
                            <input type="range" min="0.2" max="5" step="0.2" value="${settings.svgTraceDetail}" data-ip-bind="svgTraceDetail" />
                        </div>
                        <div class="ip-field-row">
                            <span>Pre-Blur: <strong class="font-mono">${settings.svgTraceBlur}</strong></span>
                        </div>
                        <div class="ip-range-row">
                            <input type="range" min="0" max="5" step="1" value="${settings.svgTraceBlur}" data-ip-bind="svgTraceBlur" />
                        </div>
                    `
                            : ''
                    }
                    <label class="feature-toggle-label">
                        <input type="checkbox" class="task-check-custom" ${settings.svgOptimizeMultipass ? 'checked' : ''} data-ip-bind="svgOptimizeMultipass" />
                        <span>Run Multipass SVGO Minification</span>
                    </label>
                </div>
            `
                            : '';

        const showResizeBlock = fmt !== 'ico' && !(sourceKind === 'svg' && fmt === 'svg');

        mountEl.innerHTML = `
            <div class="ip-setting-block">
                <span class="ip-setting-title">Output Format &amp; Quality</span>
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
                        <option value="pdf" ${fmt === 'pdf' ? 'selected' : ''}>PDF Document (.pdf)</option>
                    </select>
                </div>
                ${
                    showQualitySlider
                        ? `
                    <div class="ip-field-row">
                        <span>Quality: <strong class="font-mono">${settings.quality}%</strong></span>
                    </div>
                    <div class="ip-range-row">
                        <input type="range" min="1" max="100" value="${settings.quality}" data-ip-bind="quality" />
                    </div>
                `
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
                                <input type="number" class="ip-num-input" min="1" max="${MAX_DIMENSION_PX}" value="${settings.width}" data-ip-dim="w" />
                                <span>×</span>
                                <input type="number" class="ip-num-input" min="1" max="${MAX_DIMENSION_PX}" value="${settings.height}" data-ip-dim="h" />
                            </div>
                        </div>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.keepAspect ? 'checked' : ''} data-ip-bind="keepAspect" />
                            <span>Lock Aspect Ratio</span>
                        </label>
                        <div class="ip-field-row">
                            <label>Algorithm</label>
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
    }

    mountEl.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-ip-bind]').forEach(el => {
        const key = el.getAttribute('data-ip-bind') as keyof MediaConversionSettings | null;
        if (!key) return;

        const isRange = el instanceof HTMLInputElement && el.type === 'range';
        const eventName = isRange ? 'input' : 'change';

        el.addEventListener(eventName, () => {
            if (el instanceof HTMLInputElement && el.type === 'checkbox') {
                (settings as unknown as Record<string, unknown>)[key] = el.checked;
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

            if (key === 'avifSubsample' || key === 'pdfDpi') {
                (settings as unknown as Record<string, unknown>)[key] = parseInt(el.value, 10);
            } else {
                (settings as unknown as Record<string, unknown>)[key] = el.value;
            }

            if (key === 'format' || key === 'resizeMethod') {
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

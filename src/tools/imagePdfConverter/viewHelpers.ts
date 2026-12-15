import { sanitizeFilename } from './security';
import type { MediaConversionSettings } from './types';
import { downloadBlob } from '../../core/dom';

export function cloneSettings(s: MediaConversionSettings): MediaConversionSettings {
    return {
        ...s,
        icoSizes: [...s.icoSizes]
    };
}

export function triggerDownload(blob: Blob, filename: string): void {
    downloadBlob(blob, sanitizeFilename(filename));
}

export function showErrorBanner(el: HTMLElement | null, msg: string | null): void {
    if (!el) return;
    if (!msg) {
        el.textContent = '';
        el.classList.add('is-hidden');
    } else {
        el.textContent = msg;
        el.classList.remove('is-hidden');
    }
}

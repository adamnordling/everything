/* eslint-disable @typescript-eslint/no-unnecessary-type-parameters */
export function $<T extends HTMLElement = HTMLElement>(selector: string, parent: ParentNode = document): T | null {
    return parent.querySelector<T>(selector);
}

export function req<T extends HTMLElement = HTMLElement>(selector: string, parent: ParentNode = document): T {
    const found = parent.querySelector<T>(selector);
    if (!found) {
        throw new Error(`Required DOM element not found: "${selector}"`);
    }
    return found;
}

export function copyText(text: string, buttonEl?: HTMLElement, feedbackText = '✓ Copied!'): void {
    if (!text.trim()) return;
    void navigator.clipboard.writeText(text);

    if (buttonEl) {
        const original = buttonEl.textContent;
        buttonEl.textContent = feedbackText;
        setTimeout(() => {
            buttonEl.textContent = original;
        }, 1400);
    }
}

/** Escapes text for safe use in HTML content and double-quoted attributes. */
export function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Creates an element with an optional class and text content. */
export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    text?: string
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

/** Delays `fn` until `ms` after the last call. */
export function debounce(fn: () => void, ms: number): () => void {
    let t: number | undefined;
    return (): void => {
        window.clearTimeout(t);
        t = window.setTimeout(fn, ms);
    };
}

/**
 * Wires drag-and-drop file loading: toggles `activeClass` on `zone` while a drag hovers
 * and hands the dropped files to `onFiles`. Pass `listenOn` when a larger area (e.g. the whole tool) should accept drops.
 */
export function bindDropzone(
    zone: HTMLElement,
    onFiles: (files: FileList) => void,
    activeClass = 'is-dragover',
    listenOn: HTMLElement = zone
): void {
    listenOn.addEventListener('dragover', e => {
        e.preventDefault();
        zone.classList.add(activeClass);
    });
    listenOn.addEventListener('dragleave', e => {
        if (listenOn === zone || e.target === listenOn || e.target === zone) zone.classList.remove(activeClass);
    });
    listenOn.addEventListener('drop', e => {
        e.preventDefault();
        zone.classList.remove(activeClass);
        const files = e.dataTransfer?.files;
        if (files && files.length > 0) onFiles(files);
    });
}

export function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = (): void => {
            resolve(img);
        };
        img.onerror = (): void => {
            reject(new Error('This browser could not decode that image.'));
        };
        img.src = url;
    });
}

/** Saves a blob as a file download. */
export function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 3000);
}

/** Phones and small tablets, where the dashboard is one column. Keep in step with the media query in layout.css. */
export const COMPACT_LAYOUT = '(max-width: 899px)';

/** Where the system tools sit in a dropdown: phones and every tablet. Keep in step with layout.css. */
export const TOOLS_FOLDED = '(max-width: 1024px), (max-width: 1366px) and (pointer: coarse)';

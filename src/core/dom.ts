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

/** False when the browser refuses, e.g. without permission or outside a secure context. */
export async function writeClipboard(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}

/** The visitor's choice, or else the system's; motion.ts keeps it up to date. */
export const reducedMotion = (): boolean => document.documentElement.dataset['motion'] === 'off';

/** For scrolling that a script starts: smooth, unless the user asked for less motion. */
export const scrollBehavior = (): ScrollBehavior => (reducedMotion() ? 'auto' : 'smooth');

/** Copies and says so on the button, or says that it failed. The button keeps its width meanwhile. */
export function copyText(text: string, buttonEl?: HTMLElement, feedbackText = '✓ Copied!'): void {
    if (!text.trim()) return;
    void writeClipboard(text).then(ok => {
        const message = ok ? feedbackText : 'Copy failed';
        // A second click while the message shows must not store it as the original label
        if (!buttonEl || buttonEl.dataset['copied']) return;
        // The nodes and not the text, so that an icon comes back too
        const original = [...buttonEl.childNodes];
        const width = buttonEl.offsetWidth;
        buttonEl.dataset['copied'] = 'true';
        buttonEl.style.minWidth = `${String(width)}px`;
        buttonEl.textContent = message;
        // Too narrow for the words: just the checkmark, so nothing beside it moves
        if (ok && buttonEl.offsetWidth > width + 1) buttonEl.textContent = '✓';
        setTimeout(() => {
            buttonEl.replaceChildren(...original);
            buttonEl.style.minWidth = '';
            delete buttonEl.dataset['copied'];
        }, 1400);
    });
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

/** Writes the text only when it differs, as each write makes the browser lay the page out again. */
export function setText(node: HTMLElement, text: string): void {
    if (node.textContent !== text) node.textContent = text;
}

/** Delays `fn` until `ms` after the last call. */
export function debounce(fn: () => void, ms: number): () => void {
    let t: number | undefined;
    return (): void => {
        window.clearTimeout(t);
        t = window.setTimeout(fn, ms);
    };
}

/** Runs `task` when the page has nothing more urgent to do, or after `timeout` ms at the latest. */
export function whenIdle(task: () => void, timeout = 1500): void {
    if ('requestIdleCallback' in window) window.requestIdleCallback(task, { timeout });
    else setTimeout(task, 200); // Safari has no requestIdleCallback
}

/** Resolves once a tool is on screen: those with live data are also opened ahead, out of sight. */
export const whenShown = (view: HTMLElement): Promise<void> =>
    new Promise(resolve => {
        const observer = new ResizeObserver(() => {
            if (!view.offsetParent) return;
            observer.disconnect();
            resolve();
        });
        observer.observe(view);
    });

/** True when the visitor asked for less data or is on a very slow line: nothing is then fetched ahead. */
export function savesData(): boolean {
    const { connection } = navigator as { connection?: { saveData?: boolean; effectiveType?: string } };
    return connection?.saveData === true || /2g$/.test(connection?.effectiveType ?? '');
}

/** Redraws `box`, then puts the keyboard focus back on the same control, found by its `data-key`. */
export function keepFocus(box: HTMLElement, redraw: () => void): void {
    const keyed = (): HTMLElement[] => [...box.querySelectorAll<HTMLElement>('[data-key]')];
    const before = keyed();
    const at = before.findIndex(node => node === document.activeElement);
    redraw();
    if (at < 0) return;
    const key = before[at]?.dataset['key'];
    const after = keyed();
    // Of a removed control, the next one takes over
    const next = after.find(node => node.dataset['key'] === key) ?? after[Math.min(at, after.length - 1)];
    next?.focus({ preventScroll: true });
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

/** Click or keyboard on a drop zone opens its file input; buttons inside keep their own action. */
export function bindFilePicker(zone: HTMLElement, input: HTMLInputElement): void {
    zone.addEventListener('click', e => {
        if (!(e.target as Element).closest('button, input')) input.click();
    });
    zone.addEventListener('keydown', e => {
        if (e.target !== zone || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        input.click();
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

/** Phones and small tablets, where the dashboard is one column. Keep in step with the media query in dashboard/css/grid.css. */
export const COMPACT_LAYOUT = '(max-width: 899px)';

export function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
    const b = el('button', className, label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
}

export const wait = (ms: number): Promise<void> => new Promise(resolve => window.setTimeout(resolve, ms));

import './imageResizerConverter.css';
import { initConverterView } from './converterView';
import { warmUpWorker } from './convert';
import template from './imageResizerConverterView.html?raw';

export function initImageResizerConverter(stage: HTMLElement): void {
    stage.innerHTML = template;
    warmUpWorker();
    const view = initConverterView();

    async function handleClipboardPasteButton(): Promise<void> {
        try {
            const clipItems = await navigator.clipboard.read();
            const extracted: File[] = [];
            for (const item of clipItems) {
                const imgType = item.types.find(t => t.startsWith('image/'));
                if (imgType) {
                    const blob = await item.getType(imgType);
                    const ext = imgType.split('/')[1]?.split('+')[0] ?? 'png';
                    extracted.push(new File([blob], `pasted-${Date.now()}.${ext}`, { type: imgType }));
                }
            }
            if (extracted.length === 0) {
                view.showError('There is no image on the clipboard.');
                return;
            }
            view.add(extracted);
        } catch {
            view.showError(
                'Clipboard read permission blocked — click inside the page and press Ctrl+V instead.'
            );
        }
    }

    stage.querySelectorAll('[data-ip-paste]').forEach(button => {
        button.addEventListener('click', () => {
            void handleClipboardPasteButton();
        });
    });

    window.addEventListener('paste', (e: ClipboardEvent) => {
        if (stage.style.display === 'none') return;
        const files = e.clipboardData?.files;
        if (!files || files.length === 0) return;
        e.preventDefault();
        view.add(files);
    });
}

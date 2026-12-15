import './imagePdfConverter.css';
import { initBatchView } from './batchView';
import { warmUpWorker } from './convert';
import template from './imagePdfConverterView.html?raw';
import { initSingleView } from './singleView';

export function initImagePdfConverter(stage: HTMLElement): void {
    stage.innerHTML = template;
    warmUpWorker();

    let viewMode: 'single' | 'batch' = 'single';
    const single = initSingleView(stage);
    const batch = initBatchView();

    const modeSingleBtn = document.getElementById('ip-mode-single');
    const modeBatchBtn = document.getElementById('ip-mode-batch');
    const singleView = document.getElementById('ip-single-view');
    const batchView = document.getElementById('ip-batch-view');
    const singlePasteBtn = document.getElementById('ip-single-paste-btn');
    const batchPasteBtn = document.getElementById('ip-batch-paste-btn');

    modeSingleBtn?.addEventListener('click', () => {
        viewMode = 'single';
        modeSingleBtn.classList.add('active');
        modeBatchBtn?.classList.remove('active');
        singleView?.classList.remove('is-hidden');
        batchView?.classList.add('is-hidden');
    });

    modeBatchBtn?.addEventListener('click', () => {
        viewMode = 'batch';
        modeBatchBtn.classList.add('active');
        modeSingleBtn?.classList.remove('active');
        batchView?.classList.remove('is-hidden');
        singleView?.classList.add('is-hidden');
        batch.showGlobalSettings();
    });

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
            if (extracted.length === 0) return;
            if (viewMode === 'single') single.load(extracted[0] as File);
            else batch.add(extracted);
        } catch {
            (viewMode === 'single' ? single : batch).showError(
                'Clipboard read permission blocked — click inside the page and press Ctrl+V instead.'
            );
        }
    }

    singlePasteBtn?.addEventListener('click', () => {
        void handleClipboardPasteButton();
    });
    batchPasteBtn?.addEventListener('click', () => {
        void handleClipboardPasteButton();
    });

    window.addEventListener('paste', (e: ClipboardEvent) => {
        if (stage.style.display === 'none') return;
        const files = e.clipboardData?.files;
        if (!files || files.length === 0) return;
        e.preventDefault();
        if (viewMode === 'single') single.load(files[0] as File);
        else batch.add(files);
    });
}

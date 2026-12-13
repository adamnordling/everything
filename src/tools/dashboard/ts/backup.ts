import { readText, writeText } from '../../../core/storage';
import { downloadBlob } from '../../../core/dom';
import { toolName } from '../../../core/tools';
// =============================================================================
// BACKUP & RESTORE ENGINE (LOCALSTORAGE EXPORT & IMPORT, PER-SECTION)
// =============================================================================

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const ARRAY_KEYS = ['everything:deadlines:v1', 'everything:tasks:v1', 'everything:routines:v1'];

interface BackupGroup {
    label: string;
    desc: string;
    keys: string[];
}

const GROUPS: BackupGroup[] = [
    {
        label: 'Tasks & Deadlines',
        desc: 'Task list and calendar deadlines',
        keys: ['everything:tasks:v1', 'everything:deadlines:v1']
    },
    {
        label: 'Routines & Water',
        desc: 'Habit tracker and water log',
        keys: ['everything:routines:v1', 'everything:water:v1']
    },
    {
        label: 'Tech News',
        desc: 'Read history, folded comments and tab',
        keys: ['everything:news:read:v1', 'everything:news:folded:v1', 'everything:news:tab:v1']
    },
    {
        label: 'Weather Location',
        desc: 'Saved coordinates and city',
        keys: ['everything:weather:lat:v1', 'everything:weather:lon:v1', 'everything:weather:city:v1']
    },
    {
        label: toolName('brain-training'),
        desc: 'Scores and training history',
        keys: ['everything:brain-training:v1', 'everything:brain-training:wordle:v1']
    },
    { label: toolName('coding-flashcards'), desc: 'Study progress', keys: ['everything:coding-flashcards:v1'] },
    { label: toolName('random-picker'), desc: 'Saved choices', keys: ['everything:random-picker:v1'] },
    { label: toolName('timer-stopwatch'), desc: 'Timer preferences', keys: ['everything:timer-stopwatch:v1'] },
    {
        label: toolName('coding-agent-setup'),
        desc: 'Setup choices',
        keys: ['everything:claude-code-setup:v1', 'everything:claude-code-setup:codex:v1']
    },
    { label: toolName('text-tools'), desc: 'Tool preferences', keys: ['everything:text-tools:v1'] },
    { label: toolName('linux-optimization'), desc: 'Setup choices', keys: ['everything:linux-optimization:v1'] },
    { label: toolName('phone-optimization'), desc: 'Phone choices', keys: ['everything:phone-optimization:v1'] },
    {
        label: toolName('job-tracker'),
        desc: 'Saved jobs, skills and CV',
        keys: ['everything:job-tracker:v1', 'everything:cv:v1']
    },
    {
        label: toolName('workout-planner'),
        desc: 'Equipment and goals',
        keys: [
            'everything:workout-planner:v1',
            'everything:workout-planner:swaps:v1',
            'everything:workout-planner:extras:v1',
            'everything:workout-planner:view:v1'
        ]
    },
    { label: toolName('song-finder'), desc: 'Liked songs and filters', keys: ['everything:song-finder:v1'] },
    { label: toolName('app-optimization'), desc: 'PC and program choices', keys: ['everything:app-optimization:v1'] },
    { label: toolName('tv-optimization'), desc: 'TV choices', keys: ['everything:tv-optimization:v1'] },
    { label: toolName('windows-optimization'), desc: 'Hardware profile', keys: ['everything:windows-optimization:v1'] },
    {
        label: toolName('project-scaffolder'),
        desc: 'Scaffolder settings',
        keys: ['everything:project-scaffolder:v1']
    },
    {
        label: toolName('yt-dlp-command-builder'),
        desc: 'Command builder settings',
        keys: ['everything:yt-dlp-command-builder:v1']
    },
    {
        label: toolName('stock-crypto-prices'),
        desc: 'Watchlist and currency',
        keys: ['everything:stock-crypto-prices:v1']
    },
    { label: toolName('money-check'), desc: 'Salary, municipality and costs', keys: ['everything:salary-budget:v1'] },
    { label: toolName('open-graph-maker'), desc: 'Saved design settings', keys: ['everything:open-graph-maker:v1'] },
    {
        label: toolName('qr-code-generator'),
        desc: 'Style and export settings',
        keys: ['everything:qr-code-generator:v1']
    },
    {
        label: toolName('favicon-generator'),
        desc: 'Design and export settings',
        keys: ['everything:favicon-generator:v1']
    },
    { label: 'Dashboard layout', desc: 'Shown blocks and their order', keys: ['everything:dashboard:v1'] }
];

type Mode = 'export' | 'import';

export function initBackup(): void {
    const modal = document.getElementById('modal-backup');
    const list = document.getElementById('backup-group-list');
    const guide = document.getElementById('backup-guide');
    const status = document.getElementById('backup-status');
    const fileRow = document.getElementById('backup-file-row');
    const fileName = document.getElementById('backup-file-name');
    const pickBtn = document.getElementById('btn-backup-pick');
    const confirmBtn = document.getElementById('btn-backup-confirm') as HTMLButtonElement | null;
    const closeBtn = document.getElementById('modal-backup-close');
    const preview = document.getElementById('backup-preview');
    const previewMobile = document.getElementById('backup-preview-mobile');
    const previewModal = document.getElementById('modal-backup-preview');
    const previewBtn = document.getElementById('btn-backup-preview');
    const toggleAll = document.getElementById('btn-backup-toggle-all');
    const tabs = document.querySelectorAll<HTMLButtonElement>('.backup-tab');
    const fileInput = document.getElementById('backup-file-input') as HTMLInputElement | null;
    const pasteBox = document.getElementById('backup-paste') as HTMLTextAreaElement | null;
    if (
        !modal ||
        !list ||
        !guide ||
        !status ||
        !fileRow ||
        !fileName ||
        !pickBtn ||
        !confirmBtn ||
        !fileInput ||
        !pasteBox ||
        !preview ||
        !previewMobile ||
        !previewModal
    )
        return;

    let mode: Mode = 'export';
    let loaded: Record<string, string> | null = null;

    list.innerHTML = GROUPS.map(
        (g, i) => `
        <label class="backup-group-row">
            <input type="checkbox" data-group="${i}" checked />
            <span class="backup-group-text">
                <span class="backup-group-label">${g.label}</span>
                <span class="backup-group-desc">${g.desc}</span>
            </span>
        </label>`
    ).join('');
    const boxes = Array.from(list.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));

    const setStatus = (msg: string, isError = false): void => {
        status.textContent = msg;
        status.classList.toggle('is-error', isError);
    };

    const selectedKeys = (): string[] =>
        boxes.flatMap(b => (b.checked && !b.disabled ? (GROUPS[Number(b.dataset['group'])] as BackupGroup).keys : []));

    /** Key/value pairs the confirm button would export or write; values are shown parsed for readability. */
    const buildPayload = (): Record<string, string> => {
        const source = mode === 'import' ? loaded : null;
        const out: Record<string, string> = {};
        selectedKeys().forEach(k => {
            const v = source ? source[k] : readText(k);
            if (typeof v === 'string') out[k] = v;
        });
        return out;
    };

    const MAX_PREVIEW_CHARS = 20000;
    const renderPreview = (): void => {
        const payload = buildPayload();
        let text: string;
        if (Object.keys(payload).length === 0) {
            text =
                mode === 'import' && !loaded ? 'Choose a backup file or paste one to preview it.' : 'Nothing selected.';
        } else {
            const display: Record<string, unknown> = {};
            for (const [k, v] of Object.entries(payload)) {
                try {
                    display[k] = JSON.parse(v);
                } catch {
                    display[k] = v;
                }
            }
            text = JSON.stringify(display, null, 2);
            if (text.length > MAX_PREVIEW_CHARS) text = `${text.slice(0, MAX_PREVIEW_CHARS)}\n… (preview truncated)`;
        }
        preview.textContent = text;
        previewMobile.textContent = text;
    };

    const refresh = (): void => {
        const isImport = mode === 'import';
        tabs.forEach(t => t.classList.toggle('active', t.dataset['mode'] === mode));
        fileRow.hidden = !isImport;
        guide.textContent = isImport
            ? 'Choose a backup file or paste its JSON, then tick the sections to restore. Selected sections overwrite your current data; everything else stays untouched. The page reloads afterwards.'
            : 'Tick the sections to include and download them as one JSON file. Keep it safe: it is the only copy of your data outside this browser.';
        const available = loaded;
        boxes.forEach(b => {
            const present =
                !isImport ||
                (available !== null &&
                    (GROUPS[Number(b.dataset['group'])] as BackupGroup).keys.some(k => k in available));
            b.disabled = !present;
            if (!present) b.checked = false;
        });
        const hasSelection = selectedKeys().length > 0;
        confirmBtn.disabled = !hasSelection;
        confirmBtn.textContent = isImport ? 'Restore Selected' : 'Download Backup';
        renderPreview();
    };

    const open = (m: Mode): void => {
        mode = m;
        loaded = null;
        fileInput.value = '';
        pasteBox.value = '';
        fileName.textContent = 'No file chosen';
        setStatus('');
        boxes.forEach(b => (b.checked = true));
        refresh();
        modal.style.display = 'flex';
        document.documentElement.classList.add('drawer-scroll-lock');
    };
    const close = (): void => {
        modal.style.display = 'none';
        previewModal.style.display = 'none';
        document.documentElement.classList.remove('drawer-scroll-lock');
    };

    document.getElementById('btn-export-data')?.addEventListener('click', () => {
        open('export');
    });
    document.getElementById('btn-import-data')?.addEventListener('click', () => {
        open('import');
    });
    closeBtn?.addEventListener('click', close);
    modal.addEventListener('click', e => {
        if (e.target === modal) close();
    });
    previewBtn?.addEventListener('click', () => {
        previewModal.style.display = 'flex';
    });
    const closePreview = (): void => {
        previewModal.style.display = 'none';
    };
    document.getElementById('modal-backup-preview-close')?.addEventListener('click', closePreview);
    previewModal.addEventListener('click', e => {
        if (e.target === previewModal) closePreview();
    });
    window.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (previewModal.style.display === 'flex') closePreview();
        else if (modal.style.display === 'flex') close();
    });
    tabs.forEach(t => {
        t.addEventListener('click', () => {
            open(t.dataset['mode'] === 'import' ? 'import' : 'export');
        });
    });
    list.addEventListener('change', refresh);
    toggleAll?.addEventListener('click', () => {
        const enabled = boxes.filter(b => !b.disabled);
        const next = !enabled.every(b => b.checked);
        enabled.forEach(b => (b.checked = next));
        refresh();
    });
    pickBtn.addEventListener('click', () => {
        fileInput.click();
    });

    /** Reads a backup from a file or the paste box, and says what was wrong or skipped. */
    const loadText = (text: string, source: string): void => {
        loaded = null;
        const fail = (msg: string): void => {
            setStatus(msg, true);
            refresh();
        };
        if (text.length > MAX_BACKUP_BYTES) {
            fail('That backup is too large (max 5 MB).');
            return;
        }

        let parsed: unknown;
        try {
            parsed = JSON.parse(text);
        } catch (error) {
            fail(`This is not valid JSON${error instanceof SyntaxError ? `: ${error.message}` : ''}.`);
            return;
        }
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            fail('A backup is a JSON object of settings, like the file Export downloads. This is something else.');
            return;
        }

        const known = new Set(GROUPS.flatMap(g => g.keys));
        const valid: Record<string, string> = {};
        let skipped = 0;
        for (const [key, val] of Object.entries(parsed)) {
            let usable = known.has(key) && typeof val === 'string';
            if (usable && ARRAY_KEYS.includes(key)) {
                try {
                    usable = Array.isArray(JSON.parse(val as string));
                } catch {
                    usable = false;
                }
            }
            if (usable) valid[key] = val as string;
            else skipped++;
        }

        if (Object.keys(valid).length === 0) {
            fail(
                `No restorable data found${skipped ? `: all ${String(skipped)} entries are unknown or damaged` : ''}.`
            );
            return;
        }

        loaded = valid;
        fileName.textContent = source;
        boxes.forEach(b => (b.checked = true));
        setStatus(
            skipped ? `Skipped ${String(skipped)} entries that this app doesn’t recognise or that are damaged.` : ''
        );
        refresh();
    };

    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        if (file.size > MAX_BACKUP_BYTES) {
            setStatus('That backup file is too large (max 5 MB).', true);
            fileInput.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (): void => {
            pasteBox.value = '';
            loadText(typeof reader.result === 'string' ? reader.result : '', file.name);
        };
        reader.onerror = (): void => {
            setStatus('Could not read that file.', true);
        };
        reader.readAsText(file);
    });

    pasteBox.addEventListener('input', () => {
        fileInput.value = '';
        const text = pasteBox.value.trim();
        if (!text) {
            loaded = null;
            fileName.textContent = 'No file chosen';
            setStatus('');
            refresh();
            return;
        }
        loadText(text, 'Pasted JSON');
    });

    confirmBtn.addEventListener('click', () => {
        const keys = selectedKeys();
        if (keys.length === 0) return;

        if (mode === 'import') {
            const data = loaded;
            if (!data) return;
            const saved = keys.map(k => !(k in data) || writeText(k, data[k] as string));
            if (saved.includes(false)) {
                setStatus('This browser could not store all of it: storage is full or blocked.', true);
                return;
            }
            window.location.reload();
            return;
        }

        const payload: Record<string, string> = {};
        keys.forEach(k => {
            const v = readText(k);
            if (v !== null) payload[k] = v;
        });
        downloadBlob(
            new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
            `everything-backup-${new Date().toISOString().split('T')[0]}.json`
        );
        close();
    });
}

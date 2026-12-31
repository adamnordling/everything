import { localDateKey } from '../../../core/dates';
import { readList, readRecord, readText, removeKey, writeText } from '../../../core/storage';
import { downloadBlob } from '../../../core/dom';
import { toolName } from '../../../core/tools';
import type { RoutineHabit } from './tasks';
// =============================================================================
// BACKUP & RESTORE ENGINE (LOCALSTORAGE EXPORT & IMPORT, PER-SECTION)
// =============================================================================

// Well above what browser storage holds, so that every file Export writes can be read back
const MAX_BACKUP_BYTES = 25 * 1024 * 1024;
const CV_KEY = 'everything:cv:v1';
const ROUTINES_KEY = 'everything:routines:v1';
const ARRAY_KEYS = [
    'everything:deadlines:v1',
    'everything:tasks:v1',
    'everything:routines:v1',
    'everything:films-series:seen:v1',
    'everything:films-series:following:v1'
];

interface BackupGroup {
    label: string;
    desc: string;
    keys: string[];
    /** Restored from a file that has them, but never exported. */
    importOnly?: string[];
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
        keys: [
            'everything:claude-code-setup:v1',
            'everything:claude-code-setup:codex:v1',
            'everything:claude-code-setup:gemini:v1'
        ]
    },
    {
        label: toolName('ai-models'),
        desc: 'Pinned models, filters and usage',
        keys: ['everything:ai-models:pins:v1', 'everything:ai-models:board:v1', 'everything:ai-models:cost:v1']
    },
    { label: toolName('text-tools'), desc: 'Tool preferences', keys: ['everything:text-tools:v1'] },
    { label: toolName('linux-optimization'), desc: 'Setup choices', keys: ['everything:linux-optimization:v1'] },
    { label: toolName('phone-optimization'), desc: 'Phone choices', keys: ['everything:phone-optimization:v1'] },
    {
        label: toolName('job-tracker'),
        desc: 'Saved jobs, CV and imported experience',
        keys: ['everything:job-tracker:v1', 'everything:job-tracker:view:v1', 'everything:cv:v1']
    },
    {
        label: toolName('workout-planner'),
        desc: 'Equipment, goals and stretches',
        keys: [
            'everything:workout-planner:v1',
            'everything:workout-planner:swaps:v1',
            'everything:workout-planner:extras:v1',
            'everything:workout-planner:view:v1',
            'everything:workout-planner:folded:v1',
            'everything:workout-planner:stretches:v1',
            'everything:workout-planner:stretch-needs:v1'
        ]
    },
    {
        label: toolName('films-series'),
        desc: 'Series you are watching, and ratings from before',
        keys: ['everything:films-series:seen:v1', 'everything:films-series:following:v1']
    },
    {
        label: toolName('song-finder'),
        desc: 'Playlists, liked songs and filters',
        keys: ['everything:song-finder:v1', 'everything:song-finder:playlists:v1']
    },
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
        keys: ['everything:stock-crypto-prices:v1'],
        importOnly: ['everything:stock-crypto-prices:finnhub-key:v1']
    },
    {
        label: toolName('money-check'),
        desc: 'Salary, municipality, costs and benefit answers (including health questions)',
        keys: ['everything:salary-budget:v1', 'everything:salary-budget:benefits:v1']
    },
    { label: toolName('sports-esports'), desc: 'Chosen sport and league', keys: ['everything:sports-esports:v1'] },
    { label: toolName('patch-notes'), desc: 'Chosen game or tool and version', keys: ['everything:patch-notes:v1'] },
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
    { label: toolName('pc-builder'), desc: 'Chosen parts', keys: ['everything:pc-builder:v1'] },
    { label: 'Theme', desc: 'Dark or light mode', keys: ['everything:theme:v1'] },
    { label: 'Animations', desc: 'On or off', keys: ['everything:motion:v1'] },
    { label: 'Sidebar', desc: 'Closed categories', keys: ['everything:sidebar:v1'] },
    { label: 'Dashboard layout', desc: 'Shown blocks and their order', keys: ['everything:dashboard:v1'] }
];

type Mode = 'export' | 'import';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/** Fills in what a hand-written file leaves out: the rest of the CV, and the history of its routines. */
function keepExisting(key: string, incoming: string): string {
    if (key !== CV_KEY && key !== ROUTINES_KEY) return incoming;
    let parsed: unknown;
    try {
        parsed = JSON.parse(incoming);
    } catch {
        return incoming;
    }
    if (key === CV_KEY) {
        const cv = readRecord(key);
        const next = isRecord(parsed) ? parsed : {};
        // Field by field, so a file that leaves out the phone number does not clear it
        const fields: Record<string, unknown> = {
            ...(isRecord(cv['fields']) ? cv['fields'] : {}),
            ...(isRecord(next['fields']) ? next['fields'] : {})
        };
        const merged: Record<string, unknown> = { ...cv, ...next, fields };
        // Experience without a finished CV: the CV tab writes the missing skills and projects when it opens
        const skills = fields['skills'];
        const gaps =
            typeof skills !== 'string' ||
            !skills.trim() ||
            !Array.isArray(merged['projects']) ||
            !merged['projects'].length;
        if (Array.isArray(merged['bank']) && merged['bank'].length && gaps) merged['pendingBuild'] = true;
        return JSON.stringify(merged);
    }
    const saved = readList(key) as Partial<RoutineHabit>[];
    const incomingHabits = (Array.isArray(parsed) ? (parsed as unknown[]) : []).filter(isRecord);
    return JSON.stringify(
        (incomingHabits as Partial<RoutineHabit>[]).map(habit => {
            if (habit.history) return habit;
            const before = saved.find(h => h.title === habit.title);
            return { ...habit, history: before?.history ?? {}, completedAt: before?.completedAt ?? {} };
        })
    );
}

/** Removes everything the site has saved in this browser: settings, data and cached downloads. */
async function resetSite(): Promise<void> {
    const wipe = (): void => {
        try {
            Object.keys(localStorage)
                .filter(key => key.startsWith('everything:'))
                .forEach(removeKey);
        } catch {
            // Storage blocked: nothing was saved
        }
    };
    try {
        const names = await caches.keys();
        await Promise.all(names.filter(name => name.startsWith('everything')).map(name => caches.delete(name)));
    } catch {
        // No cache storage here, so nothing is cached
    }
    wipe();
    // Some tools save as the page closes; added last, this runs after them
    window.addEventListener('pagehide', wipe);
    window.location.reload();
}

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

    const groupKeys = (g: BackupGroup): string[] => (mode === 'import' ? [...g.keys, ...(g.importOnly ?? [])] : g.keys);

    const selectedKeys = (): string[] =>
        boxes.flatMap(b =>
            b.checked && !b.disabled ? groupKeys(GROUPS[Number(b.dataset['group'])] as BackupGroup) : []
        );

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
                    groupKeys(GROUPS[Number(b.dataset['group'])] as BackupGroup).some(k => k in available));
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
    };
    const close = (): void => {
        modal.style.display = 'none';
        previewModal.style.display = 'none';
    };

    document.getElementById('btn-export-data')?.addEventListener('click', () => {
        open('export');
    });
    document.getElementById('btn-import-data')?.addEventListener('click', () => {
        open('import');
    });
    closeBtn?.addEventListener('click', close);
    previewBtn?.addEventListener('click', () => {
        previewModal.style.display = 'flex';
    });
    const closePreview = (): void => {
        previewModal.style.display = 'none';
    };
    document.getElementById('modal-backup-preview-close')?.addEventListener('click', closePreview);
    window.addEventListener('keydown', e => {
        // Already handled by core/focus, which closes the dialog on top
        if (e.key !== 'Escape' || e.defaultPrevented) return;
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
            fail('That backup is too large (max 25 MB).');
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

        const importOnly = new Set(GROUPS.flatMap(g => g.importOnly ?? []));
        const known = new Set([...GROUPS.flatMap(g => g.keys), ...importOnly]);
        const valid: Record<string, string> = {};
        let skipped = 0;
        for (const [key, raw] of Object.entries(parsed)) {
            // A key left blank in a hand-written file must not wipe the saved one
            if (raw === '' && importOnly.has(key)) continue;
            // Hand-written files may hold real JSON where an export holds it as a string
            const val: unknown = typeof raw === 'object' && raw !== null ? JSON.stringify(raw) : raw;
            let usable = known.has(key) && typeof val === 'string';
            if (usable && (key === CV_KEY || ARRAY_KEYS.includes(key))) {
                try {
                    const content: unknown = JSON.parse(val as string);
                    usable = key === CV_KEY ? isRecord(content) : Array.isArray(content);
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
            setStatus('That backup file is too large (max 25 MB).', true);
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

    document.getElementById('btn-backup-reset')?.addEventListener('click', () => {
        const sure = window.confirm(
            'Reset everything to default?\n\nThis deletes your tasks, routines, CV, saved jobs, scores and all settings from this browser. It cannot be undone, so export a backup first to keep any of it.'
        );
        if (sure) void resetSite();
    });

    confirmBtn.addEventListener('click', () => {
        const keys = selectedKeys();
        if (keys.length === 0) return;

        if (mode === 'import') {
            const data = loaded;
            if (!data) return;
            const replaced = new Map<string, string | null>();
            const isStored = keys.every(k => {
                if (!(k in data)) return true;
                const old = readText(k);
                if (!writeText(k, keepExisting(k, data[k] as string))) return false;
                replaced.set(k, old);
                return true;
            });
            if (!isStored) {
                // All taken out first, so that the old values are sure to fit again
                for (const k of replaced.keys()) removeKey(k);
                for (const [k, old] of replaced) if (old !== null) writeText(k, old);
                setStatus(
                    'This browser could not store all of it: storage is full or blocked. Your data is as it was.',
                    true
                );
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
            `everything-backup-${localDateKey()}.json`
        );
        close();
    });
}

// =============================================================================
// BACKUP & RESTORE ENGINE (LOCALSTORAGE EXPORT & IMPORT, PER-SECTION)
// =============================================================================

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const ARRAY_KEYS = ['everything_deadlines_v2', 'everything_tasks_v2', 'everything_habits_v2'];

interface BackupGroup {
    label: string;
    desc: string;
    keys: string[];
}

const GROUPS: BackupGroup[] = [
    {
        label: 'Tasks & Deadlines',
        desc: 'Task list and calendar deadlines',
        keys: ['everything_tasks_v2', 'everything_deadlines_v2']
    },
    { label: 'Routines & Water', desc: 'Habit tracker and water log', keys: ['everything_habits_v2', 'everything_water_v1'] },
    { label: 'Scratchpad', desc: 'Dashboard scratchpad text', keys: ['everything_scratchpad'] },
    { label: 'Weather Location', desc: 'Saved coordinates and city', keys: ['wx_lat', 'wx_lon', 'wx_city'] },
    { label: 'Brain Lab', desc: 'Scores and training history', keys: ['everything_brainlab_v1'] },
    { label: 'Windows Playbook', desc: 'Checklist progress and profile', keys: ['everything_winopt_profile_v11'] },
    { label: 'Developer Handbook', desc: 'Scaffolder and IDE settings', keys: ['everything_dev_handbook_v10'] },
    { label: 'YouTube Extractor', desc: 'Command builder settings', keys: ['everything_yt_settings_v3'] },
    { label: 'OG Maker', desc: 'Saved design settings', keys: ['everything_ogmaker_v1'] },
    { label: 'Theme', desc: 'Appearance preference', keys: ['app_theme'] }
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
    const toggleAll = document.getElementById('btn-backup-toggle-all');
    const tabs = document.querySelectorAll<HTMLButtonElement>('.backup-tab');
    const fileInput = document.getElementById('backup-file-input') as HTMLInputElement | null;
    if (!modal || !list || !guide || !status || !fileRow || !fileName || !pickBtn || !confirmBtn || !fileInput) return;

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
        boxes.flatMap(b => (b.checked && !b.disabled ? GROUPS[Number(b.dataset['group'])].keys : []));

    const refresh = (): void => {
        const isImport = mode === 'import';
        tabs.forEach(t => t.classList.toggle('active', t.dataset['mode'] === mode));
        fileRow.hidden = !isImport;
        guide.textContent = isImport
            ? 'Choose a backup file, then tick the sections to restore. Selected sections overwrite your current data; everything else stays untouched. The page reloads afterwards.'
            : 'Tick the sections to include and download them as one JSON file. Keep it safe: it is the only copy of your data outside this browser.';
        boxes.forEach(b => {
            const present = !isImport || (loaded !== null && GROUPS[Number(b.dataset['group'])].keys.some(k => k in loaded!));
            b.disabled = !present;
            if (!present) b.checked = false;
        });
        const hasSelection = selectedKeys().length > 0;
        confirmBtn.disabled = !hasSelection;
        confirmBtn.textContent = isImport ? 'Restore Selected' : 'Download Backup';
    };

    const open = (m: Mode): void => {
        mode = m;
        loaded = null;
        fileInput.value = '';
        fileName.textContent = 'No file chosen';
        setStatus('');
        boxes.forEach(b => (b.checked = true));
        refresh();
        modal.style.display = 'flex';
    };
    const close = (): void => {
        modal.style.display = 'none';
    };

    document.getElementById('btn-export-data')?.addEventListener('click', () => open('export'));
    document.getElementById('btn-import-data')?.addEventListener('click', () => open('import'));
    closeBtn?.addEventListener('click', close);
    modal.addEventListener('click', e => {
        if (e.target === modal) close();
    });
    window.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.style.display === 'flex') close();
    });
    tabs.forEach(t => t.addEventListener('click', () => open(t.dataset['mode'] === 'import' ? 'import' : 'export')));
    list.addEventListener('change', refresh);
    toggleAll?.addEventListener('click', () => {
        const enabled = boxes.filter(b => !b.disabled);
        const next = !enabled.every(b => b.checked);
        enabled.forEach(b => (b.checked = next));
        refresh();
    });
    pickBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        if (file.size > MAX_BACKUP_BYTES) {
            setStatus('Backup file is too large (max 5 MB).', true);
            fileInput.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (e: ProgressEvent<FileReader>): void => {
            try {
                const parsed: unknown = JSON.parse(e.target?.result as string);
                if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error();

                const known = new Set(GROUPS.flatMap(g => g.keys));
                const valid: Record<string, string> = {};
                for (const [key, val] of Object.entries(parsed)) {
                    if (!known.has(key) || typeof val !== 'string') continue;
                    if (ARRAY_KEYS.includes(key)) {
                        try {
                            if (!Array.isArray(JSON.parse(val))) continue;
                        } catch {
                            continue;
                        }
                    }
                    valid[key] = val;
                }

                if (Object.keys(valid).length === 0) {
                    setStatus('No restorable data found in this file.', true);
                    return;
                }
                loaded = valid;
                fileName.textContent = file.name;
                boxes.forEach(b => (b.checked = true));
                setStatus('');
                refresh();
            } catch {
                setStatus('Failed to parse backup file. Please select a valid JSON backup.', true);
            }
        };
        reader.readAsText(file);
    });

    confirmBtn.addEventListener('click', () => {
        const keys = selectedKeys();
        if (keys.length === 0) return;

        if (mode === 'import') {
            if (!loaded) return;
            keys.forEach(k => {
                if (k in loaded!) localStorage.setItem(k, loaded![k]);
            });
            window.location.reload();
            return;
        }

        const payload: Record<string, string> = {};
        keys.forEach(k => {
            const v = localStorage.getItem(k);
            if (v !== null) payload[k] = v;
        });
        const anchor = document.createElement('a');
        anchor.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
        anchor.download = `everything-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(anchor.href);
        close();
    });
}

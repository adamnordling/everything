// =============================================================================
// BACKUP & RESTORE ENGINE (LOCALSTORAGE EXPORT & IMPORT)
// =============================================================================

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

const BACKUP_KEYS = [
    'everything_deadlines_v2',
    'everything_tasks_v2',
    'everything_habits_v2',
    'everything_scratchpad',
    'everything_yt_settings_v3',
    'everything_winopt_profile_v11',
    'everything_dev_handbook_v10',
    'everything_brainlab_v1',
    'everything_water_v1',
    'everything_ogmaker_v1',
    'wx_lat',
    'wx_lon',
    'wx_city',
    'app_theme'
];

export function initBackup(): void {
    const exportBtns = [document.getElementById('btn-export-data'), document.getElementById('sidebar-export-btn')];
    const importBtns = [document.getElementById('btn-import-data'), document.getElementById('sidebar-import-btn')];
    const fileInput = document.getElementById('backup-file-input') as HTMLInputElement | null;

    const handleExport = (): void => {
        const payload: Record<string, string | null> = {};
        BACKUP_KEYS.forEach(key => {
            payload[key] = localStorage.getItem(key);
        });

        const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
        const downloadAnchor = document.createElement('a');
        const dateTag = new Date().toISOString().split('T')[0];

        downloadAnchor.setAttribute('href', dataStr);
        downloadAnchor.setAttribute('download', `everything-backup-${dateTag}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    };

    const handleImportTrigger = (): void => {
        fileInput?.click();
    };

    exportBtns.forEach(btn => btn?.addEventListener('click', handleExport));
    importBtns.forEach(btn => btn?.addEventListener('click', handleImportTrigger));

    fileInput?.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) return;

        if (file.size > MAX_BACKUP_BYTES) {
            alert('Backup file is too large (max 5 MB).');
            fileInput.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (e: ProgressEvent<FileReader>): void => {
            try {
                const content = e.target?.result as string;
                const parsed: unknown = JSON.parse(content);

                if (typeof parsed !== 'object' || parsed === null) {
                    alert('Invalid backup file format.');
                    return;
                }

                const record = parsed as Record<string, unknown>;
                const arrayKeys = ['everything_deadlines_v2', 'everything_tasks_v2', 'everything_habits_v2'];

                Object.entries(record).forEach(([key, val]) => {
                    if (!BACKUP_KEYS.includes(key) || typeof val !== 'string') return;

                    if (arrayKeys.includes(key)) {
                        try {
                            const parsedArray: unknown = JSON.parse(val);
                            if (!Array.isArray(parsedArray)) return;
                        } catch {
                            return;
                        }
                    }

                    localStorage.setItem(key, val);
                });

                window.location.reload();
            } catch {
                alert('Failed to parse backup file. Please select a valid JSON backup.');
            }
        };

        reader.readAsText(file);
    });
}

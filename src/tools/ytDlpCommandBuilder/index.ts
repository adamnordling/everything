// =============================================================================
// YOUTUBE PRECISION STREAM STUDIO & EXTRACTOR (STRICT TYPESCRIPT)
// =============================================================================

import { copyText } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import template from './ytDlpCommandBuilderView.html?raw';
import './ytDlpCommandBuilder.css';

export interface CommandBuilderState {
    url: string;
    videoId: string;
    playlistId: string | null;
    isPlaylistMode: boolean;
    mediaType: 'audio' | 'video';
    audioFormat: 'original' | 'mp3' | 'wav' | 'flac' | 'opus' | 'm4a';
    videoFormat: 'mp4' | 'mkv' | 'webm';
    videoQuality: 'best' | '2160' | '1440' | '1080' | '720';
    timeTrimEnabled: boolean;
    startTime: string;
    endTime: string;
    volumePercent: number;
    ignorePlaylistErrors: boolean;
    playlistStart: number;
    playlistEnd: number;
}

const STORAGE_KEY = 'everything:yt-dlp-command-builder:v1';
const DEFAULT_VIDEO_URL = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'; // Big Buck Bunny 4K
const BLACK_THUMBNAIL =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='100%25' height='100%25' fill='%23000000'/%3E%3C/svg%3E";

const DEFAULT_STATE: CommandBuilderState = {
    url: DEFAULT_VIDEO_URL,
    videoId: 'aqz-KE-bpKQ',
    playlistId: null,
    isPlaylistMode: false,
    mediaType: 'audio',
    audioFormat: 'original',
    videoFormat: 'mp4',
    videoQuality: '1080',
    timeTrimEnabled: false,
    startTime: '00:00:00',
    endTime: '00:30:00',
    volumePercent: 100,
    ignorePlaylistErrors: true,
    playlistStart: 1,
    playlistEnd: 0
};

/**
 * The saved choices. They end up in a command you paste into a terminal and may come from an imported file,
 * so each one must have the expected type, and the listed ones an expected value.
 */
function loadState(): CommandBuilderState {
    const saved = readRecord(STORAGE_KEY);
    const state: CommandBuilderState = { ...DEFAULT_STATE };
    const allowed: Partial<Record<keyof CommandBuilderState, string[]>> = {
        mediaType: ['audio', 'video'],
        audioFormat: ['original', 'mp3', 'wav', 'flac', 'opus', 'm4a'],
        videoFormat: ['mp4', 'mkv', 'webm'],
        videoQuality: ['best', '2160', '1440', '1080', '720']
    };
    const out = state as unknown as Record<string, unknown>;
    for (const key of Object.keys(DEFAULT_STATE) as (keyof CommandBuilderState)[]) {
        const value = saved[key];
        const valid =
            key === 'playlistId'
                ? typeof value === 'string'
                : typeof value === typeof DEFAULT_STATE[key] && (allowed[key]?.includes(value as string) ?? true);
        if (valid) out[key] = value;
    }
    return state;
}

export function initYtDlpCommandBuilder(stage: HTMLElement): void {
    stage.innerHTML = template;

    const state = loadState();
    if (!state.url) {
        state.url = DEFAULT_VIDEO_URL;
        state.videoId = 'aqz-KE-bpKQ';
    }

    const persist = (): void => {
        writeJson(STORAGE_KEY, state);
    };

    // DOM Elements
    const urlInput = document.getElementById('ycb-url-input') as HTMLInputElement | null;
    const fetchBtn = document.getElementById('ycb-fetch-btn');
    const pasteBtn = document.getElementById('ycb-paste-btn');

    const previewThumb = document.getElementById('ycb-preview-thumb') as HTMLImageElement | null;
    const previewTitle = document.getElementById('ycb-preview-title');
    const previewAuthor = document.getElementById('ycb-preview-author');
    const previewBadge = document.getElementById('ycb-preview-badge');

    // Presets
    const presetOriginal = document.getElementById('ycb-preset-original');
    const presetMp3 = document.getElementById('ycb-preset-mp3');
    const presetWav = document.getElementById('ycb-preset-wav');
    const preset1080p = document.getElementById('ycb-preset-1080p');
    const preset4k = document.getElementById('ycb-preset-4k');
    const presetCutter = document.getElementById('ycb-preset-cutter');
    const presetPlaylist = document.getElementById('ycb-preset-playlist');
    const presetButtons = document.querySelectorAll('.studio-preset-bar .preset-chip-btn');

    const radioSingle = document.getElementById('ycb-mode-single') as HTMLInputElement | null;
    const radioPlaylist = document.getElementById('ycb-mode-playlist') as HTMLInputElement | null;
    const playlistOptionsCard = document.getElementById('ycb-playlist-options');

    const selectMediaType = document.getElementById('ycb-media-type') as HTMLSelectElement | null;
    const selectAudioFormat = document.getElementById('ycb-audio-format') as HTMLSelectElement | null;
    const selectVideoFormat = document.getElementById('ycb-video-format') as HTMLSelectElement | null;
    const selectVideoQuality = document.getElementById('ycb-video-quality') as HTMLSelectElement | null;
    const audioOptionsGroup = document.getElementById('ycb-audio-options-group');
    const videoOptionsGroup = document.getElementById('ycb-video-options-group');

    const trimCheckbox = document.getElementById('ycb-trim-toggle') as HTMLInputElement | null;
    const trimInputsContainer = document.getElementById('ycb-trim-inputs');
    const startInput = document.getElementById('ycb-trim-start') as HTMLInputElement | null;
    const endInput = document.getElementById('ycb-trim-end') as HTMLInputElement | null;
    const trimDurationDisplay = document.getElementById('ycb-trim-duration');
    const btnTrim1h = document.getElementById('ycb-trim-1h-btn');
    const btnTrim30m = document.getElementById('ycb-trim-30m-btn');
    const btnTrimReset = document.getElementById('ycb-trim-reset-btn');

    const volumeSlider = document.getElementById('ycb-volume-slider') as HTMLInputElement | null;
    const volumeNumber = document.getElementById('ycb-volume-number') as HTMLInputElement | null;
    const volumeDbDisplay = document.getElementById('ycb-volume-db');
    const btnVol5 = document.getElementById('ycb-vol-5-btn');
    const btnVol50 = document.getElementById('ycb-vol-50-btn');
    const btnVol100 = document.getElementById('ycb-vol-100-btn');
    const btnVol125 = document.getElementById('ycb-vol-125-btn');
    const volumePresetBtns = document.querySelectorAll('.volume-presets-row .preset-chip-btn');

    const ignoreErrorsCheck = document.getElementById('ycb-pl-ignore-errors') as HTMLInputElement | null;
    const plStartInput = document.getElementById('ycb-pl-start') as HTMLInputElement | null;
    const plEndInput = document.getElementById('ycb-pl-end') as HTMLInputElement | null;

    const commandTextarea = document.getElementById('ycb-command-output') as HTMLTextAreaElement | null;
    const copyCommandBtn = document.getElementById('ycb-copy-cmd-btn');
    const platformTabs = document.querySelectorAll('.terminal-tabs-left .section-tab-btn');

    let currentPlatform: 'ytdlp' | 'bash' = 'ytdlp';

    function parseYouTubeUrl(urlStr: string): { videoId: string; playlistId: string | null } {
        let cleanUrl = urlStr.trim();
        if (/^((www|m|music)\.)?(youtube\.com|youtu\.be)\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;
        let videoId = '';
        let playlistId: string | null = null;

        try {
            const urlObj = new URL(cleanUrl);
            const listParam = urlObj.searchParams.get('list');
            // "RD…" lists are endless Mixes YouTube adds to a link; they are not meant as a playlist
            if (listParam && !listParam.startsWith('RD')) playlistId = listParam;

            if (urlObj.hostname.includes('youtu.be')) {
                videoId = urlObj.pathname.slice(1);
            } else if (urlObj.pathname.includes('/shorts/')) {
                videoId = urlObj.pathname.split('/shorts/')[1]?.split(/[?&]/)[0] ?? '';
            } else if (urlObj.pathname.includes('/embed/')) {
                videoId = urlObj.pathname.split('/embed/')[1]?.split(/[?&]/)[0] ?? '';
            } else if (urlObj.pathname.includes('/live/')) {
                videoId = urlObj.pathname.split('/live/')[1]?.split(/[?&]/)[0] ?? '';
            } else {
                videoId = urlObj.searchParams.get('v') ?? '';
            }
        } catch {
            if (/^[a-zA-Z0-9_-]{11}$/.test(cleanUrl)) {
                videoId = cleanUrl;
            }
        }

        return { videoId, playlistId };
    }

    /** Seconds from "90", "1:30", "01:02:03" or "1h2m3s"; null when it is none of those. */
    function parseTimeStringToSeconds(timeStr: string): number | null {
        const clean = timeStr.trim().toLowerCase();
        if (/^\d+(:\d{1,2}){0,2}$/.test(clean))
            return clean.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
        const units = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(clean);
        if (!clean || !units) return null;
        return Number(units[1] || 0) * 3600 + Number(units[2] || 0) * 60 + Number(units[3] || 0);
    }

    /** The chosen range, or null when a time cannot be read or the end is not after the start. */
    function trimRange(): { start: number; end: number } | null {
        const start = parseTimeStringToSeconds(state.startTime);
        const end = parseTimeStringToSeconds(state.endTime);
        return start === null || end === null || end <= start ? null : { start, end };
    }

    function formatSecondsToTimeString(sec: number): string {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = sec % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    if (previewThumb) {
        previewThumb.addEventListener('error', (): void => {
            previewThumb.src = BLACK_THUMBNAIL;
        });
    }

    /** Counts lookups, so that a slow answer for an earlier link is dropped. */
    let latestLookup = 0;

    async function fetchMetadata(videoId: string): Promise<void> {
        const lookup = ++latestLookup;
        if (!videoId && !state.playlistId) {
            if (previewTitle) previewTitle.textContent = 'No stream selected';
            if (previewAuthor) previewAuthor.textContent = 'Channel: —';
            if (previewThumb) previewThumb.src = BLACK_THUMBNAIL;
            if (previewBadge) previewBadge.textContent = 'No Stream';
            return;
        }

        if (videoId && previewThumb) {
            previewThumb.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        }

        const targetUrl = videoId
            ? `https://www.youtube.com/watch?v=${videoId}`
            : `https://www.youtube.com/playlist?list=${state.playlistId}`;

        try {
            const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`, {
                signal: AbortSignal.timeout(2500)
            });
            if (lookup !== latestLookup) return;

            if (res.ok) {
                const data = (await res.json()) as { title: string; author_name: string; thumbnail_url?: string };
                if (lookup !== latestLookup) return;
                if (previewTitle) previewTitle.textContent = data.title;
                if (previewAuthor) previewAuthor.textContent = `Channel: ${data.author_name}`;
                if (previewThumb && data.thumbnail_url) previewThumb.src = data.thumbnail_url;
            } else {
                if (previewTitle) previewTitle.textContent = 'No information for this link';
                if (previewAuthor) previewAuthor.textContent = 'It may be private, removed or mistyped';
            }
        } catch {
            if (lookup !== latestLookup) return;
            if (previewTitle)
                previewTitle.textContent = state.isPlaylistMode ? 'Active Playlist Target' : `Video ID: ${videoId}`;
            if (previewAuthor) previewAuthor.textContent = 'Stream Endpoint Ready';
        }

        if (previewBadge) {
            previewBadge.textContent = state.isPlaylistMode ? 'Playlist Mode' : 'Single Video';
        }
    }

    function updateDurationCalculation(): void {
        if (!state.timeTrimEnabled) {
            if (trimDurationDisplay) {
                trimDurationDisplay.textContent = 'Off: the whole video is downloaded';
                trimDurationDisplay.style.color = 'var(--text-secondary)';
            }
            return;
        }

        const range = trimRange();
        if (!trimDurationDisplay) return;
        trimDurationDisplay.textContent = range
            ? `Clip length: ${formatSecondsToTimeString(range.end - range.start)}`
            : 'Enter times like 1:30 or 01:02:03, with the end after the start';
        trimDurationDisplay.style.color = range ? 'var(--accent-mint)' : 'var(--accent-rose)';
    }

    function updateVolumeDbDisplay(pct: number): void {
        if (!volumeDbDisplay) return;
        if (pct <= 0) {
            volumeDbDisplay.textContent = 'Muted (0%)';
            return;
        }
        const ratio = pct / 100;
        const db = (20 * Math.log10(ratio)).toFixed(1);
        const sign = Number(db) > 0 ? '+' : '';
        volumeDbDisplay.textContent = `${pct}% · ${sign}${db} dB`;
    }

    function sanitizeShellArg(val: string): string {
        // PowerShell also ends a double-quoted string at a curly quote
        return val.replace(/["`$\\\u201C-\u201E]/g, '').trim();
    }

    /** yt-dlp options for audio only. Copies the stream when it can, and re-encodes only when it must. */
    function audioFlags(): string[] {
        const louder = state.volumePercent !== 100;
        // A filter needs a re-encode, so "original" becomes Opus when the volume is changed
        const format = state.audioFormat === 'original' && louder ? 'opus' : state.audioFormat;
        const flags: string[] = [];

        // Ask for the stream already in the wanted codec, so nothing is converted
        if (format === 'm4a' && !louder) flags.push('-f "ba[ext=m4a]/ba/b"');
        else if (format === 'm4a') flags.push('-f "ba[acodec=opus]/ba/b"');
        else flags.push('-f "ba/b"');

        flags.push('-x');
        if (format !== 'original') flags.push(`--audio-format ${format}`);
        if (format === 'mp3') flags.push('--audio-quality 320K');

        if (louder) {
            const filter = `-filter:a volume=${(state.volumePercent / 100).toFixed(2)}`;
            // Opus from YouTube would otherwise be copied, which cannot be filtered
            const codec = format === 'opus' ? '-c:a libopus -b:a 160k ' : '';
            flags.push(`--postprocessor-args "ExtractAudio+ffmpeg_o:${codec}${filter}"`);
        }
        return flags;
    }

    function videoFlags(): string[] {
        const format = state.videoFormat;
        // "res" prefers the largest picture up to the cap; the codecs only break ties
        const res = state.videoQuality === 'best' ? 'res' : `res:${state.videoQuality}`;
        const flags: string[] = [];

        if (format === 'mp4') flags.push(`-S "${res},vcodec:h264,acodec:aac"`);
        else if (format === 'webm')
            flags.push(`-S "${res},vcodec:vp9,acodec:opus"`, '-f "bv*[ext=webm]+ba[ext=webm]/b[ext=webm]"');
        else flags.push(`-S "${res}"`);

        flags.push(`--merge-output-format ${format}`);
        // WebM is already picked by the filter above; the others may need rewrapping
        if (format !== 'webm') flags.push(`--remux-video ${format}`);

        if (state.volumePercent !== 100) {
            const codec = format === 'webm' ? 'libopus -b:a 160k' : 'aac -b:a 192k';
            const filter = `-filter:a volume=${(state.volumePercent / 100).toFixed(2)}`;
            flags.push(`--postprocessor-args "Merger+ffmpeg_o:-c:a ${codec} ${filter}"`);
        }
        return flags;
    }

    function getGeneratedCommand(): string {
        const isAudio = state.mediaType === 'audio';
        const isPl = state.isPlaylistMode;
        const targetUrl = sanitizeShellArg(state.url);
        const range = state.timeTrimEnabled ? trimRange() : null;
        const { playlistStart: first, playlistEnd: last } = state;

        // Shown instead of a command that would do the wrong thing
        if (state.timeTrimEnabled && !range) return '# Fix the clip times: the end must be after the start';
        if (isPl && last > 0 && last < first)
            return '# Fix the playlist numbers: the last must not be before the first';

        const flags: string[] = ['-P "~/Downloads"', '--trim-filenames 150'];
        // Clips of one video would otherwise share a name, and the second would be skipped
        const clip = range ? ' [%(section_start)s-%(section_end)s]' : '';

        if (isPl) {
            flags.push(`-o "%(playlist_index)02d - %(title)s${clip}.%(ext)s"`, '--yes-playlist');
            if (state.ignorePlaylistErrors) {
                flags.push('--ignore-errors', '--compat-options no-youtube-unavailable-videos');
            } else {
                flags.push('--abort-on-error');
            }
            if (first > 1 || last > 0) flags.push(`-I ${Math.max(1, first)}:${last > 0 ? last : ''}`);
        } else {
            flags.push(`-o "%(title)s${clip}.%(ext)s"`, '--no-playlist');
        }

        if (range) {
            const at = formatSecondsToTimeString;
            flags.push(`--download-sections "*${at(range.start)}-${at(range.end)}"`);
            // Exact video cuts need a re-encode around them; audio cuts cleanly without
            if (!isAudio) flags.push('--force-keyframes-at-cuts');
        }

        flags.push(...(isAudio ? audioFlags() : videoFlags()));
        flags.push(targetUrl ? `"${targetUrl}"` : '"<PASTE_YOUTUBE_URL_HERE>"');

        if (currentPlatform === 'bash') {
            return `yt-dlp \\\n  ${flags.join(' \\\n  ')}`;
        }
        return `yt-dlp ${flags.join(' ')}`;
    }

    function renderCommand(): void {
        if (!commandTextarea) return;
        commandTextarea.value = getGeneratedCommand();
    }

    function syncUiFromState(): void {
        if (urlInput) urlInput.value = state.url;
        if (radioSingle) radioSingle.checked = !state.isPlaylistMode;
        if (radioPlaylist) radioPlaylist.checked = state.isPlaylistMode;
        if (playlistOptionsCard) playlistOptionsCard.style.display = state.isPlaylistMode ? 'flex' : 'none';

        if (selectMediaType) selectMediaType.value = state.mediaType;
        if (selectAudioFormat) selectAudioFormat.value = state.audioFormat;
        if (selectVideoFormat) selectVideoFormat.value = state.videoFormat;
        if (selectVideoQuality) selectVideoQuality.value = state.videoQuality;

        if (audioOptionsGroup) audioOptionsGroup.style.display = state.mediaType === 'audio' ? 'flex' : 'none';
        if (videoOptionsGroup) videoOptionsGroup.style.display = state.mediaType === 'video' ? 'flex' : 'none';

        if (trimCheckbox) trimCheckbox.checked = state.timeTrimEnabled;
        if (trimInputsContainer) trimInputsContainer.style.display = state.timeTrimEnabled ? 'grid' : 'none';
        if (startInput) startInput.value = state.startTime;
        if (endInput) endInput.value = state.endTime;

        if (volumeSlider) volumeSlider.value = String(state.volumePercent);
        if (volumeNumber) volumeNumber.value = String(state.volumePercent);
        volumePresetBtns.forEach(btn =>
            btn.classList.toggle('active', btn.id === `ycb-vol-${state.volumePercent}-btn`)
        );

        if (ignoreErrorsCheck) ignoreErrorsCheck.checked = state.ignorePlaylistErrors;
        if (plStartInput) plStartInput.value = String(state.playlistStart);
        if (plEndInput) plEndInput.value = String(state.playlistEnd);

        updateVolumeDbDisplay(state.volumePercent);
        updateDurationCalculation();
        renderCommand();
    }

    function syncUrlChange(): void {
        if (!urlInput) return;
        state.url = urlInput.value.trim();
        const parsed = parseYouTubeUrl(state.url);
        state.videoId = parsed.videoId;
        state.playlistId = parsed.playlistId;

        if (parsed.playlistId) {
            state.isPlaylistMode = true;
        } else {
            state.isPlaylistMode = false;
        }

        persist();
        syncUiFromState();
        void fetchMetadata(state.videoId);
    }

    function setActivePresetChip(activeBtn: HTMLElement | null): void {
        presetButtons.forEach(btn => {
            btn.classList.remove('active');
        });
        if (activeBtn) activeBtn.classList.add('active');
    }

    // Bind Presets
    presetOriginal?.addEventListener('click', (): void => {
        state.mediaType = 'audio';
        state.audioFormat = 'original';
        state.timeTrimEnabled = false;
        state.volumePercent = 100;
        state.isPlaylistMode = false;
        setActivePresetChip(presetOriginal);
        persist();
        syncUiFromState();
    });

    presetMp3?.addEventListener('click', (): void => {
        state.mediaType = 'audio';
        state.audioFormat = 'mp3';
        state.timeTrimEnabled = false;
        state.volumePercent = 100;
        state.isPlaylistMode = false;
        setActivePresetChip(presetMp3);
        persist();
        syncUiFromState();
    });

    presetWav?.addEventListener('click', (): void => {
        state.mediaType = 'audio';
        state.audioFormat = 'wav';
        state.timeTrimEnabled = false;
        state.volumePercent = 100;
        state.isPlaylistMode = false;
        setActivePresetChip(presetWav);
        persist();
        syncUiFromState();
    });

    preset1080p?.addEventListener('click', (): void => {
        state.mediaType = 'video';
        state.videoFormat = 'mp4';
        state.videoQuality = '1080';
        state.timeTrimEnabled = false;
        state.volumePercent = 100;
        state.isPlaylistMode = false;
        setActivePresetChip(preset1080p);
        persist();
        syncUiFromState();
    });

    preset4k?.addEventListener('click', (): void => {
        state.mediaType = 'video';
        state.videoFormat = 'mp4';
        state.videoQuality = 'best';
        state.timeTrimEnabled = false;
        state.volumePercent = 100;
        state.isPlaylistMode = false;
        setActivePresetChip(preset4k);
        persist();
        syncUiFromState();
    });

    presetCutter?.addEventListener('click', (): void => {
        state.timeTrimEnabled = true;
        state.startTime = '00:00:00';
        state.endTime = '00:30:00';
        setActivePresetChip(presetCutter);
        persist();
        syncUiFromState();
    });

    presetPlaylist?.addEventListener('click', (): void => {
        state.isPlaylistMode = true;
        state.ignorePlaylistErrors = true;
        setActivePresetChip(presetPlaylist);
        persist();
        syncUiFromState();
    });

    // Inputs
    let urlDebounce: number | undefined;
    urlInput?.addEventListener('input', (): void => {
        window.clearTimeout(urlDebounce);
        urlDebounce = window.setTimeout(syncUrlChange, 350);
    });

    fetchBtn?.addEventListener('click', syncUrlChange);

    pasteBtn?.addEventListener('click', (): void => {
        void (async (): Promise<void> => {
            try {
                const text = await navigator.clipboard.readText();
                if (text && urlInput) {
                    urlInput.value = text.trim();
                    syncUrlChange();
                }
            } catch {
                urlInput?.focus();
            }
        })();
    });

    radioSingle?.addEventListener('change', (): void => {
        if (radioSingle.checked) {
            state.isPlaylistMode = false;
            persist();
            syncUiFromState();
        }
    });

    radioPlaylist?.addEventListener('change', (): void => {
        if (radioPlaylist.checked) {
            state.isPlaylistMode = true;
            persist();
            syncUiFromState();
        }
    });

    selectMediaType?.addEventListener('change', (): void => {
        state.mediaType = selectMediaType.value as 'audio' | 'video';
        persist();
        syncUiFromState();
    });

    selectAudioFormat?.addEventListener('change', (): void => {
        state.audioFormat = selectAudioFormat.value as CommandBuilderState['audioFormat'];
        persist();
        renderCommand();
    });

    selectVideoFormat?.addEventListener('change', (): void => {
        state.videoFormat = selectVideoFormat.value as CommandBuilderState['videoFormat'];
        persist();
        renderCommand();
    });

    selectVideoQuality?.addEventListener('change', (): void => {
        state.videoQuality = selectVideoQuality.value as CommandBuilderState['videoQuality'];
        persist();
        renderCommand();
    });

    trimCheckbox?.addEventListener('change', (): void => {
        state.timeTrimEnabled = trimCheckbox.checked;
        persist();
        syncUiFromState();
    });

    startInput?.addEventListener('input', (): void => {
        state.startTime = startInput.value.trim() || '00:00:00';
        persist();
        updateDurationCalculation();
        renderCommand();
    });

    endInput?.addEventListener('input', (): void => {
        state.endTime = endInput.value.trim() || '00:30:00';
        persist();
        updateDurationCalculation();
        renderCommand();
    });

    btnTrim1h?.addEventListener('click', (): void => {
        state.timeTrimEnabled = true;
        state.startTime = '00:00:00';
        state.endTime = '01:00:00';
        persist();
        syncUiFromState();
    });

    btnTrim30m?.addEventListener('click', (): void => {
        state.timeTrimEnabled = true;
        state.startTime = '00:00:00';
        state.endTime = '00:30:00';
        persist();
        syncUiFromState();
    });

    btnTrimReset?.addEventListener('click', (): void => {
        state.timeTrimEnabled = false;
        state.startTime = '00:00:00';
        state.endTime = '00:30:00';
        persist();
        syncUiFromState();
    });

    const setVolume = (val: number, activeBtn?: HTMLElement | null): void => {
        state.volumePercent = Math.max(0, Math.min(150, val));
        if (volumeSlider) volumeSlider.value = String(state.volumePercent);
        if (volumeNumber) volumeNumber.value = String(state.volumePercent);
        volumePresetBtns.forEach(btn => {
            btn.classList.remove('active');
        });
        if (activeBtn) activeBtn.classList.add('active');
        persist();
        updateVolumeDbDisplay(state.volumePercent);
        renderCommand();
    };

    volumeSlider?.addEventListener('input', (): void => {
        setVolume(Number(volumeSlider.value));
    });

    volumeNumber?.addEventListener('input', (): void => {
        if (volumeNumber.value !== '') setVolume(Number(volumeNumber.value));
    });

    btnVol5?.addEventListener('click', (): void => {
        setVolume(5, btnVol5);
    });
    btnVol50?.addEventListener('click', (): void => {
        setVolume(50, btnVol50);
    });
    btnVol100?.addEventListener('click', (): void => {
        setVolume(100, btnVol100);
    });
    btnVol125?.addEventListener('click', (): void => {
        setVolume(125, btnVol125);
    });

    ignoreErrorsCheck?.addEventListener('change', (): void => {
        state.ignorePlaylistErrors = ignoreErrorsCheck.checked;
        persist();
        renderCommand();
    });

    plStartInput?.addEventListener('input', (): void => {
        state.playlistStart = parseInt(plStartInput.value, 10) || 1;
        persist();
        renderCommand();
    });

    plEndInput?.addEventListener('input', (): void => {
        state.playlistEnd = parseInt(plEndInput.value, 10) || 0;
        persist();
        renderCommand();
    });

    // Terminal Tabs
    platformTabs.forEach(tab => {
        tab.addEventListener('click', (): void => {
            platformTabs.forEach(t => {
                t.classList.remove('active');
            });
            tab.classList.add('active');
            const targetPlatform = tab.getAttribute('data-platform');
            currentPlatform = targetPlatform === 'bash' ? 'bash' : 'ytdlp';
            renderCommand();
        });
    });

    // Toolchain Setup
    type OsKey = 'windows-winget' | 'windows-scoop' | 'macos' | 'linux' | 'python';

    const OS_COMMANDS: Record<OsKey, string> = {
        'windows-winget': 'winget install yt-dlp ffmpeg deno',
        'windows-scoop': 'scoop install yt-dlp ffmpeg deno',
        macos: 'brew install yt-dlp ffmpeg deno',
        // APT's yt-dlp is often too old for YouTube and it has no deno package
        linux: 'sudo apt update && sudo apt install -y ffmpeg pipx && pipx install "yt-dlp[default]" && curl -fsSL https://deno.land/install.sh | sh',
        python: 'pip install -U "yt-dlp[default]"'
    };
    const UPDATE_COMMANDS: Record<OsKey, string> = {
        'windows-winget': 'winget upgrade yt-dlp',
        'windows-scoop': 'scoop update yt-dlp',
        macos: 'brew upgrade yt-dlp',
        linux: 'pipx upgrade yt-dlp',
        python: 'pip install -U "yt-dlp[default]"'
    };

    const osTabs = document.querySelectorAll<HTMLButtonElement>('.os-tab-bar .os-pill-btn');
    const setupCodeDisplay = document.getElementById('setup-code-display');
    const setupCopyBtn = document.getElementById('setup-copy-btn');
    const setupUpdateBtn = document.getElementById('setup-update-btn');

    let currentOsKey: OsKey = 'windows-winget';

    osTabs.forEach(tab => {
        tab.addEventListener('click', (): void => {
            osTabs.forEach(t => {
                t.classList.remove('active');
            });
            tab.classList.add('active');
            const targetOs = tab.getAttribute('data-os');
            if (targetOs && targetOs in OS_COMMANDS) {
                currentOsKey = targetOs as OsKey;
            }
            if (setupCodeDisplay) {
                setupCodeDisplay.textContent = OS_COMMANDS[currentOsKey];
            }
            if (setupUpdateBtn) setupUpdateBtn.textContent = UPDATE_COMMANDS[currentOsKey];
        });
    });

    setupCopyBtn?.addEventListener('click', (): void => {
        const cmdToCopy = OS_COMMANDS[currentOsKey];
        copyText(cmdToCopy, setupCopyBtn);
    });

    setupUpdateBtn?.addEventListener('click', (): void => {
        copyText(UPDATE_COMMANDS[currentOsKey], setupUpdateBtn);
    });

    copyCommandBtn?.addEventListener('click', (): void => {
        if (!commandTextarea) return;
        copyText(commandTextarea.value, copyCommandBtn);
    });

    // Boot
    syncUiFromState();
    void fetchMetadata(state.videoId);
}

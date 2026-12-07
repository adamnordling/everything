import { copyText } from '../../core/dom';
import {
    type CodeLanguageId,
    type CommentToken,
    type StripOptions,
    SUPPORTED_CODE_LANGUAGES,
    computeLineDiff,
    detectCodeLanguage,
    extractComments,
    spliceTranslatedComments,
    stripComments
} from './commentLexer';
import {
    HUMAN_LANGUAGES,
    type TranslationEnginePreference,
    detectCommentLanguage,
    getLangDisplayName,
    translateCommentBatch
} from './commentTranslator';

type StudioMode = 'strip' | 'translate' | 'extract' | 'diff';
type ExtractFilter = 'all' | 'todo' | 'doc' | 'directive' | 'comment';

const MAX_CODE_FILE_BYTES = 5 * 1024 * 1024;

const SAMPLE_SNIPPET = `/*! Copyright (c) 2026 Example Corp · @license MIT */
import { z } from 'zod';

// URL och regex får ALDRIG klippas sönder av en comment-stripper!
const API_URL = 'https://api.example.com/v1/users';
const URL_PATTERN = /https?:\\/\\/[^\\s]+/gi;

/**
 * Kontrollerar om en användare har giltig åtkomst.
 * @param \`userId\` Unikt användar-ID
 * @returns \`true\` om behörighet finns
 */
export async function checkAccess(userId: string): Promise<boolean> {
    // TODO: Lägg till Redis-cache för snabbare lookup
    // @ts-expect-error Legacy header format from v1 client
    const res = await fetch(\`\${API_URL}/\${userId}\`); /* inline block note */

    /* Multi-line block comment:
       verifiera statuskod innan JSON-parsning */
    if (!res.ok) {
        return false; // Returnera false vid fel
    }
    return URL_PATTERN.test(res.url);
}
`;

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function initCommentStudio(mount: HTMLElement): void {
    let activeMode: StudioMode = 'strip';
    let extractFilter: ExtractFilter = 'all';
    let diffChangesOnly = false;
    let lastActionSource: 'strip' | 'translate' = 'strip';
    let translatedCodeCache = '';

    mount.innerHTML = `
        <div class="cs-studio-wrap">
            <!-- TOOLBAR: MODE SWITCHER & LANGUAGE -->
            <div class="cs-toolbar">
                <div class="cs-mode-tabs" id="cs-mode-tabs">
                    <button type="button" class="hb-tab-btn active" data-cs-mode="strip">1. Strip Comments</button>
                    <button type="button" class="hb-tab-btn" data-cs-mode="translate">2. Translate Comments</button>
                    <button type="button" class="hb-tab-btn" data-cs-mode="extract">3. Extract &amp; TODOs</button>
                    <button type="button" class="hb-tab-btn" data-cs-mode="diff">4. Diff Preview</button>
                </div>

                <div class="cs-file-controls">
                    <select id="cs-lang-select" class="handbook-select cs-lang-select" aria-label="Code language">
                        <option value="auto" selected>Auto-Detect Language</option>
                        ${SUPPORTED_CODE_LANGUAGES.map(l => `<option value="${l.id}">${escapeHtml(l.label)}</option>`).join('')}
                    </select>
                    <span class="pill-badge font-mono" id="cs-detected-badge">Detected: TypeScript</span>
                    <button type="button" class="btn-action-pill" id="cs-load-sample-btn">Load Sample</button>
                    <button type="button" class="btn-action-pill" id="cs-browse-file-btn">Open File</button>
                    <input type="file" id="cs-file-input" class="visually-hidden" />
                </div>
            </div>

            <!-- STRIP OPTIONS BAR -->
            <div class="cs-options-bar" id="cs-strip-options">
                <label class="feature-toggle-label">
                    <input type="checkbox" id="cs-keep-licenses" class="task-check-custom" checked />
                    <span>Keep Licenses (/*! / @license)</span>
                </label>
                <label class="feature-toggle-label">
                    <input type="checkbox" id="cs-keep-directives" class="task-check-custom" checked />
                    <span>Keep Directives (@ts-ignore / eslint / #!)</span>
                </label>
                <label class="feature-toggle-label">
                    <input type="checkbox" id="cs-keep-todos" class="task-check-custom" />
                    <span>Keep TODO / FIXME</span>
                </label>
                <label class="feature-toggle-label">
                    <input type="checkbox" id="cs-keep-docs" class="task-check-custom" />
                    <span>Keep Doc Comments (/** / /// / """)</span>
                </label>
                <label class="feature-toggle-label">
                    <input type="checkbox" id="cs-collapse-lines" class="task-check-custom" checked />
                    <span>Collapse Blank Lines</span>
                </label>
            </div>

            <!-- TRANSLATE COMMENTS BAR -->
            <div class="cs-options-bar is-hidden" id="cs-translate-options">
                <div class="cs-tr-group">
                    <span class="cs-opt-label">FROM:</span>
                    <select id="cs-tr-source" class="handbook-select cs-mini-select">
                        <option value="auto" selected>Auto-Detect Comment Lang</option>
                        ${HUMAN_LANGUAGES.map(l => `<option value="${l.code}">${escapeHtml(l.label)}</option>`).join('')}
                    </select>
                    <span class="cs-opt-label">TO:</span>
                    <select id="cs-tr-target" class="handbook-select cs-mini-select">
                        ${HUMAN_LANGUAGES.map(
                            l =>
                                `<option value="${l.code}" ${l.code === 'en' ? 'selected' : ''}>${escapeHtml(l.label)}</option>`
                        ).join('')}
                    </select>
                </div>

                <div class="cs-tr-group">
                    <select id="cs-tr-engine" class="handbook-select cs-mini-select" aria-label="Translation engine">
                        <option value="auto" selected>Engine: Auto (On-Device AI ➔ Cloud)</option>
                        <option value="on-device">On-Device Only (Chrome/Edge AI)</option>
                        <option value="cloud">Cloud Fallback (MyMemory CORS)</option>
                    </select>
                    <label class="feature-toggle-label">
                        <input type="checkbox" id="cs-tr-protect" class="task-check-custom" checked />
                        <span>Lock @param &amp; \`code\`</span>
                    </label>
                    <button type="button" class="btn-action-primary" id="cs-run-translate-btn">
                        Translate Comments
                    </button>
                </div>
                <span class="cs-tr-status font-mono" id="cs-tr-status"></span>
            </div>

            <!-- MAIN 2-PANE WORKBENCH -->
            <div class="cs-workbench-grid">
                <!-- LEFT: SOURCE CODE INPUT -->
                <div class="cs-pane">
                    <div class="cs-pane-header">
                        <span class="cs-pane-title font-mono">INPUT SOURCE (Drop file ≤ 5 MB or paste code)</span>
                        <div class="cs-pane-actions">
                            <span class="pill-badge font-mono" id="cs-input-stats">0 lines</span>
                            <button type="button" class="btn-action-pill" id="cs-clear-input-btn">Clear</button>
                        </div>
                    </div>
                    <textarea
                        id="cs-input-area"
                        class="cs-code-area"
                        spellcheck="false"
                        placeholder="Paste code in any language (TS, JS, Python, Rust, Go, C#, Java, SQL, Bash, HTML, CSS...) or drag & drop a file here..."
                    ></textarea>
                </div>

                <!-- RIGHT: DYNAMIC OUTPUT (CODE / EXTRACT / DIFF) -->
                <div class="cs-pane">
                    <div class="cs-pane-header">
                        <span class="cs-pane-title font-mono" id="cs-output-title">CLEANED OUTPUT</span>
                        <div class="cs-pane-actions">
                            <span class="pill-badge font-mono" id="cs-output-stats">Ready</span>
                            <button type="button" class="btn-action-pill" id="cs-use-as-input-btn" title="Send output back to input">
                                ← Use as Input
                            </button>
                            <button type="button" class="btn-action-pill" id="cs-download-btn">Download</button>
                            <button type="button" class="btn-action-pill highlight" id="cs-copy-output-btn">Copy</button>
                        </div>
                    </div>

                    <!-- VIEW A: CLEANED / TRANSLATED CODE -->
                    <textarea
                        id="cs-output-area"
                        class="cs-code-area"
                        readonly
                        spellcheck="false"
                    ></textarea>

                    <!-- VIEW B: EXTRACTED COMMENTS & TODO AUDIT -->
                    <div id="cs-extract-view" class="cs-extract-view is-hidden">
                        <div class="cs-extract-toolbar">
                            <div class="cs-filter-pills" id="cs-extract-filters">
                                <button type="button" class="preset-chip-btn active" data-cs-filter="all">All</button>
                                <button type="button" class="preset-chip-btn" data-cs-filter="todo">TODO / FIXME</button>
                                <button type="button" class="preset-chip-btn" data-cs-filter="doc">Docs</button>
                                <button type="button" class="preset-chip-btn" data-cs-filter="directive">Directives</button>
                                <button type="button" class="preset-chip-btn" data-cs-filter="comment">Standard</button>
                            </div>
                            <div style="display:flex; gap:6px;">
                                <button type="button" class="btn-action-pill" id="cs-copy-md-btn">Copy Markdown</button>
                                <button type="button" class="btn-action-pill" id="cs-copy-json-btn">Copy JSON</button>
                            </div>
                        </div>
                        <div class="cs-extract-list" id="cs-extract-list"></div>
                    </div>

                    <!-- VIEW C: DIFF PREVIEW -->
                    <div id="cs-diff-view" class="cs-diff-view is-hidden">
                        <div class="cs-extract-toolbar">
                            <span class="font-mono" style="font-size:0.72rem; color:var(--text-secondary);" id="cs-diff-summary">
                                Comparing Original vs Output
                            </span>
                            <label class="feature-toggle-label">
                                <input type="checkbox" id="cs-diff-changes-only" class="task-check-custom" />
                                <span>Changes Only</span>
                            </label>
                        </div>
                        <div class="cs-diff-lines" id="cs-diff-lines"></div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const modeBtns = mount.querySelectorAll<HTMLButtonElement>('[data-cs-mode]');
    const langSelect = mount.querySelector<HTMLSelectElement>('#cs-lang-select');
    const detectedBadge = mount.querySelector<HTMLElement>('#cs-detected-badge');
    const loadSampleBtn = mount.querySelector<HTMLButtonElement>('#cs-load-sample-btn');
    const browseFileBtn = mount.querySelector<HTMLButtonElement>('#cs-browse-file-btn');
    const fileInput = mount.querySelector<HTMLInputElement>('#cs-file-input');

    const stripOptionsBar = mount.querySelector<HTMLElement>('#cs-strip-options');
    const translateOptionsBar = mount.querySelector<HTMLElement>('#cs-translate-options');

    const keepLicensesEl = mount.querySelector<HTMLInputElement>('#cs-keep-licenses');
    const keepDirectivesEl = mount.querySelector<HTMLInputElement>('#cs-keep-directives');
    const keepTodosEl = mount.querySelector<HTMLInputElement>('#cs-keep-todos');
    const keepDocsEl = mount.querySelector<HTMLInputElement>('#cs-keep-docs');
    const collapseLinesEl = mount.querySelector<HTMLInputElement>('#cs-collapse-lines');

    const trSourceSelect = mount.querySelector<HTMLSelectElement>('#cs-tr-source');
    const trTargetSelect = mount.querySelector<HTMLSelectElement>('#cs-tr-target');
    const trEngineSelect = mount.querySelector<HTMLSelectElement>('#cs-tr-engine');
    const trProtectCheck = mount.querySelector<HTMLInputElement>('#cs-tr-protect');
    const runTranslateBtn = mount.querySelector<HTMLButtonElement>('#cs-run-translate-btn');
    const trStatusEl = mount.querySelector<HTMLElement>('#cs-tr-status');

    const inputArea = mount.querySelector<HTMLTextAreaElement>('#cs-input-area');
    const inputStatsEl = mount.querySelector<HTMLElement>('#cs-input-stats');
    const clearInputBtn = mount.querySelector<HTMLButtonElement>('#cs-clear-input-btn');

    const outputTitleEl = mount.querySelector<HTMLElement>('#cs-output-title');
    const outputStatsEl = mount.querySelector<HTMLElement>('#cs-output-stats');
    const outputArea = mount.querySelector<HTMLTextAreaElement>('#cs-output-area');
    const useAsInputBtn = mount.querySelector<HTMLButtonElement>('#cs-use-as-input-btn');
    const downloadBtn = mount.querySelector<HTMLButtonElement>('#cs-download-btn');
    const copyOutputBtn = mount.querySelector<HTMLButtonElement>('#cs-copy-output-btn');

    const extractView = mount.querySelector<HTMLElement>('#cs-extract-view');
    const extractFilterBtns = mount.querySelectorAll<HTMLButtonElement>('[data-cs-filter]');
    const extractListEl = mount.querySelector<HTMLElement>('#cs-extract-list');
    const copyMdBtn = mount.querySelector<HTMLButtonElement>('#cs-copy-md-btn');
    const copyJsonBtn = mount.querySelector<HTMLButtonElement>('#cs-copy-json-btn');

    const diffView = mount.querySelector<HTMLElement>('#cs-diff-view');
    const diffSummaryEl = mount.querySelector<HTMLElement>('#cs-diff-summary');
    const diffChangesOnlyEl = mount.querySelector<HTMLInputElement>('#cs-diff-changes-only');
    const diffLinesEl = mount.querySelector<HTMLElement>('#cs-diff-lines');

    function getEffectiveLanguage(code: string): Exclude<CodeLanguageId, 'auto'> {
        const selected = (langSelect?.value ?? 'auto') as CodeLanguageId;
        const resolved = selected === 'auto' ? detectCodeLanguage(code) : selected;
        const label = SUPPORTED_CODE_LANGUAGES.find(l => l.id === resolved)?.label ?? resolved;
        if (detectedBadge) {
            detectedBadge.textContent = selected === 'auto' ? `Auto: ${label}` : label;
        }
        return resolved;
    }

    function getStripOptions(): StripOptions {
        return {
            keepLicenses: keepLicensesEl?.checked ?? true,
            keepDirectives: keepDirectivesEl?.checked ?? true,
            keepDocs: keepDocsEl?.checked ?? false,
            keepTodos: keepTodosEl?.checked ?? false,
            keepShebang: true,
            collapseBlankLines: collapseLinesEl?.checked ?? true,
            trimTrailingWhitespace: true
        };
    }

    function filterExtractedTokens(tokens: CommentToken[]): CommentToken[] {
        return tokens.filter(t => {
            if (extractFilter === 'all') return true;
            if (extractFilter === 'todo') return t.kind === 'todo';
            if (extractFilter === 'doc') return t.kind === 'doc' || t.kind === 'license';
            if (extractFilter === 'directive') return t.kind === 'directive';
            return t.kind === 'line' || t.kind === 'block';
        });
    }

    function renderExtractList(tokens: CommentToken[]): void {
        if (!extractListEl) return;
        const filtered = filterExtractedTokens(tokens);
        if (filtered.length === 0) {
            extractListEl.innerHTML =
                '<div class="empty-state-notice">No matching comments found for this filter.</div>';
            return;
        }

        extractListEl.innerHTML = filtered
            .map(t => {
                const badgeCls =
                    t.kind === 'todo'
                        ? 'cs-kind-todo'
                        : t.kind === 'directive'
                          ? 'cs-kind-dir'
                          : t.kind === 'doc' || t.kind === 'license'
                            ? 'cs-kind-doc'
                            : '';
                return `
                    <div class="cs-extract-item">
                        <div class="cs-extract-meta">
                            <span class="pill-badge font-mono ${badgeCls}">${t.kind.toUpperCase()}</span>
                            <span class="font-mono" style="font-size:0.7rem; color:var(--text-muted);">
                                Line ${t.startLine}${t.endLine > t.startLine ? `–${t.endLine}` : ''}
                            </span>
                        </div>
                        <pre class="cs-extract-body font-mono">${escapeHtml(t.innerText || t.raw)}</pre>
                    </div>
                `;
            })
            .join('');
    }

    function renderDiffPreview(before: string, after: string): void {
        if (!diffLinesEl || !diffSummaryEl) return;
        const lines = computeLineDiff(before, after);
        const added = lines.filter(l => l.type === 'add').length;
        const deleted = lines.filter(l => l.type === 'del').length;

        diffSummaryEl.textContent = `${lastActionSource === 'translate' ? 'Comment Translation' : 'Strip Comments'} Diff · +${added} / -${deleted} lines`;

        const visible = diffChangesOnly ? lines.filter(l => l.type !== 'equal') : lines;
        if (visible.length === 0) {
            diffLinesEl.innerHTML = '<div class="empty-state-notice">No differences between input and output.</div>';
            return;
        }

        diffLinesEl.innerHTML = visible
            .map(line => {
                const marker = line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' ';
                const oldNum = line.oldLineNum !== null ? String(line.oldLineNum) : '';
                const newNum = line.newLineNum !== null ? String(line.newLineNum) : '';
                return `
                    <div class="cs-diff-row is-${line.type}">
                        <span class="cs-diff-ln">${oldNum}</span>
                        <span class="cs-diff-ln">${newNum}</span>
                        <span class="cs-diff-mk">${marker}</span>
                        <span class="cs-diff-tx">${escapeHtml(line.text)}</span>
                    </div>
                `;
            })
            .join('');
    }

    function refreshStudio(): void {
        const code = inputArea?.value ?? '';
        const lang = getEffectiveLanguage(code);
        const lineCount = code.length === 0 ? 0 : code.split('\n').length;
        if (inputStatsEl) inputStatsEl.textContent = `${lineCount} lines · ${code.length} chars`;

        const stripRes = stripComments(code, lang, getStripOptions());
        const activeOutputText =
            activeMode === 'translate' || (activeMode === 'diff' && lastActionSource === 'translate')
                ? translatedCodeCache || code
                : stripRes.output;

        stripOptionsBar?.classList.toggle('is-hidden', activeMode !== 'strip');
        translateOptionsBar?.classList.toggle('is-hidden', activeMode !== 'translate');

        outputArea?.classList.toggle('is-hidden', activeMode === 'extract' || activeMode === 'diff');
        extractView?.classList.toggle('is-hidden', activeMode !== 'extract');
        diffView?.classList.toggle('is-hidden', activeMode !== 'diff');

        if (activeMode === 'strip') {
            lastActionSource = 'strip';
            if (outputTitleEl) outputTitleEl.textContent = 'CLEANED CODE OUTPUT';
            if (outputArea) outputArea.value = stripRes.output;
            const savedChars = Math.max(0, stripRes.charsBefore - stripRes.charsAfter);
            const pct = stripRes.charsBefore > 0 ? Math.round((savedChars / stripRes.charsBefore) * 100) : 0;
            if (outputStatsEl) {
                outputStatsEl.textContent = `Removed ${stripRes.removedCount} · Kept ${stripRes.keptCount} · -${pct}%`;
                outputStatsEl.classList.toggle('is-complete', stripRes.removedCount > 0);
            }
        } else if (activeMode === 'translate') {
            if (outputTitleEl) outputTitleEl.textContent = 'TRANSLATED COMMENTS OUTPUT';
            if (outputArea) outputArea.value = translatedCodeCache || code;
            if (outputStatsEl) {
                outputStatsEl.textContent = `${stripRes.tokens.length} comments detected`;
                outputStatsEl.classList.remove('is-complete');
            }
        } else if (activeMode === 'extract') {
            if (outputTitleEl) outputTitleEl.textContent = 'EXTRACTED COMMENTS & TODOS';
            if (outputStatsEl) {
                const todoCount = stripRes.tokens.filter(t => t.kind === 'todo').length;
                outputStatsEl.textContent = `${stripRes.tokens.length} total · ${todoCount} TODOs`;
                outputStatsEl.classList.remove('is-complete');
            }
            renderExtractList(stripRes.tokens);
        } else {
            if (outputTitleEl) outputTitleEl.textContent = 'LINE-BY-LINE DIFF PREVIEW';
            if (outputStatsEl) outputStatsEl.textContent = 'Before vs After';
            renderDiffPreview(code, activeOutputText);
        }
    }

    async function runTranslateComments(): Promise<void> {
        const code = inputArea?.value ?? '';
        if (!code.trim()) return;
        const lang = getEffectiveLanguage(code);
        const allTokens = extractComments(code, lang);
        const translatable = allTokens.filter(
            t => t.kind !== 'directive' && t.kind !== 'license' && t.innerText.trim().length > 0
        );

        if (translatable.length === 0) {
            if (trStatusEl) trStatusEl.textContent = 'No human comments found to translate.';
            translatedCodeCache = code;
            refreshStudio();
            return;
        }

        if (runTranslateBtn) runTranslateBtn.disabled = true;
        try {
            let sourceCode = trSourceSelect?.value ?? 'auto';
            if (sourceCode === 'auto') {
                const combinedSample = translatable.map(t => t.innerText).join(' ');
                const det = await detectCommentLanguage(combinedSample);
                sourceCode = det.code;
                if (trStatusEl) {
                    trStatusEl.textContent = `Detected: ${getLangDisplayName(sourceCode)} (${Math.round(det.confidence * 100)}%)`;
                }
            }

            const targetCode = trTargetSelect?.value ?? 'en';
            const pref = (trEngineSelect?.value ?? 'auto') as TranslationEnginePreference;
            const protect = trProtectCheck?.checked ?? true;

            const res = await translateCommentBatch(
                translatable.map(t => t.innerText),
                sourceCode,
                targetCode,
                pref,
                protect,
                (_done, _total, status) => {
                    if (trStatusEl) trStatusEl.textContent = status;
                }
            );

            const map = new Map<number, string>();
            translatable.forEach((tok, idx) => {
                map.set(tok.id, res.translations[idx] ?? tok.innerText);
            });

            translatedCodeCache = spliceTranslatedComments(code, allTokens, map);
            lastActionSource = 'translate';
            if (trStatusEl) {
                const engLabel =
                    res.engineUsed === 'browser-ai'
                        ? 'On-Device AI'
                        : res.engineUsed === 'mymemory'
                          ? 'MyMemory Cloud'
                          : 'Same Language';
                trStatusEl.textContent = `✓ Translated ${translatable.length} comments (${getLangDisplayName(sourceCode)} ➔ ${getLangDisplayName(targetCode)} · ${engLabel})`;
            }
            refreshStudio();
        } catch (err) {
            if (trStatusEl) {
                trStatusEl.textContent = err instanceof Error ? err.message : 'Translation failed.';
            }
        } finally {
            if (runTranslateBtn) runTranslateBtn.disabled = false;
        }
    }

    function loadCodeFile(file: File): void {
        if (file.size > MAX_CODE_FILE_BYTES) {
            if (trStatusEl) trStatusEl.textContent = 'File rejected: max 5 MB for Comment Studio.';
            if (outputStatsEl) outputStatsEl.textContent = 'Rejected (> 5 MB)';
            return;
        }
        void file.text().then(text => {
            if (inputArea) inputArea.value = text;
            translatedCodeCache = '';
            refreshStudio();
        });
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const next = btn.getAttribute('data-cs-mode') as StudioMode | null;
            if (!next) return;
            activeMode = next;
            modeBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            refreshStudio();
        });
    });

    extractFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const next = btn.getAttribute('data-cs-filter') as ExtractFilter | null;
            if (!next) return;
            extractFilter = next;
            extractFilterBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            refreshStudio();
        });
    });

    diffChangesOnlyEl?.addEventListener('change', () => {
        diffChangesOnly = diffChangesOnlyEl.checked;
        refreshStudio();
    });

    [langSelect, keepLicensesEl, keepDirectivesEl, keepTodosEl, keepDocsEl, collapseLinesEl].forEach(el => {
        el?.addEventListener('change', () => {
            refreshStudio();
        });
    });

    inputArea?.addEventListener('input', () => {
        translatedCodeCache = '';
        refreshStudio();
    });

    inputArea?.addEventListener('dragover', e => {
        e.preventDefault();
        inputArea.classList.add('is-dragover');
    });
    inputArea?.addEventListener('dragleave', () => {
        inputArea.classList.remove('is-dragover');
    });
    inputArea?.addEventListener('drop', e => {
        e.preventDefault();
        inputArea.classList.remove('is-dragover');
        const file = e.dataTransfer?.files[0];
        if (file) loadCodeFile(file);
    });

    browseFileBtn?.addEventListener('click', () => {
        fileInput?.click();
    });
    fileInput?.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (file) loadCodeFile(file);
        fileInput.value = '';
    });

    loadSampleBtn?.addEventListener('click', () => {
        if (inputArea) inputArea.value = SAMPLE_SNIPPET;
        if (langSelect) langSelect.value = 'auto';
        translatedCodeCache = '';
        refreshStudio();
    });

    clearInputBtn?.addEventListener('click', () => {
        if (inputArea) inputArea.value = '';
        translatedCodeCache = '';
        if (trStatusEl) trStatusEl.textContent = '';
        refreshStudio();
    });

    runTranslateBtn?.addEventListener('click', () => {
        void runTranslateComments();
    });

    useAsInputBtn?.addEventListener('click', () => {
        const out =
            lastActionSource === 'translate' && translatedCodeCache ? translatedCodeCache : (outputArea?.value ?? '');
        if (!out) return;
        if (inputArea) inputArea.value = out;
        translatedCodeCache = '';
        refreshStudio();
    });

    copyOutputBtn?.addEventListener('click', () => {
        const text = outputArea?.value ?? '';
        if (text) copyText(text, copyOutputBtn);
    });

    downloadBtn?.addEventListener('click', () => {
        const code = inputArea?.value ?? '';
        const lang = getEffectiveLanguage(code);
        const ext = SUPPORTED_CODE_LANGUAGES.find(l => l.id === lang)?.ext ?? 'txt';
        const outText =
            lastActionSource === 'translate' && translatedCodeCache ? translatedCodeCache : (outputArea?.value ?? '');
        if (!outText) return;
        const blob = new Blob([outText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${lastActionSource === 'translate' ? 'translated' : 'cleaned'}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 2500);
    });

    copyMdBtn?.addEventListener('click', () => {
        const code = inputArea?.value ?? '';
        const lang = getEffectiveLanguage(code);
        const tokens = filterExtractedTokens(extractComments(code, lang));
        if (tokens.length === 0) return;
        const md = tokens
            .map(t => `- [ ] **Line ${t.startLine} (${t.kind.toUpperCase()}):** ${t.innerText.replace(/\n+/g, ' ')}`)
            .join('\n');
        copyText(md, copyMdBtn);
    });

    copyJsonBtn?.addEventListener('click', () => {
        const code = inputArea?.value ?? '';
        const lang = getEffectiveLanguage(code);
        const tokens = filterExtractedTokens(extractComments(code, lang)).map(t => ({
            line: t.startLine,
            endLine: t.endLine,
            kind: t.kind,
            text: t.innerText
        }));
        if (tokens.length === 0) return;
        copyText(JSON.stringify(tokens, null, 2), copyJsonBtn);
    });

    if (inputArea && !inputArea.value) {
        inputArea.value = SAMPLE_SNIPPET;
    }
    refreshStudio();
}

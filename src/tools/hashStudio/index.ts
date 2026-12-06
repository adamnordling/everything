import { copyText } from '../../core/dom';
import { analyzeHtmlHeadForCsp, type CspAlgo } from './cspParser';
import type { FileHashWorkerMessage, FileHashWorkerRequest } from './fileHashWorker';
import {
    bytesToBase64,
    bytesToHex,
    computeHmac,
    decodeInputBytes,
    derivePbkdf2,
    formatDigest,
    generateSecretToken,
    hashBytesAll,
    identifyHash,
    matchDigestSet,
    type DigestSet,
    type HashAlgoId,
    type InputEncoding,
    type NewlineMode,
    type OutputEncoding,
    type SecretTokenKind
} from './hashCore';
import template from './hashView.html?raw';
import './hash.css';
type StudioMode = 'text' | 'file' | 'csp' | 'hmac' | 'secrets';

let isInitialized = false;

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function initHashStudio(): void {
    const stage = document.getElementById('view-tool-hasher');
    if (!stage) return;

    if (isInitialized) return;
    isInitialized = true;

    if (!stage.hasChildNodes()) {
        stage.innerHTML = template;
    }

    // Mode Switcher Tabs
    const modeTabs = stage.querySelectorAll<HTMLButtonElement>('[data-hs-mode]');
    const panes: Record<StudioMode, HTMLElement | null> = {
        text: document.getElementById('hs-pane-text'),
        file: document.getElementById('hs-pane-file'),
        csp: document.getElementById('hs-pane-csp'),
        hmac: document.getElementById('hs-pane-hmac'),
        secrets: document.getElementById('hs-pane-secrets')
    };

    function switchMode(target: StudioMode): void {
        modeTabs.forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-hs-mode') === target);
        });
        (Object.keys(panes) as StudioMode[]).forEach(k => {
            panes[k]?.classList.toggle('is-hidden', k !== target);
        });
    }

    modeTabs.forEach(btn => {
        btn.addEventListener('click', () => {
            const m = btn.getAttribute('data-hs-mode') as StudioMode | null;
            if (m) switchMode(m);
        });
    });

    // =========================================================================
    // MODE 1: TEXT & BATCH HASHER
    // =========================================================================
    const textInput = document.getElementById('hs-text-input') as HTMLTextAreaElement | null;
    const textInEnc = document.getElementById('hs-text-in-enc') as HTMLSelectElement | null;
    const textNl = document.getElementById('hs-text-nl') as HTMLSelectElement | null;
    const batchCheck = document.getElementById('hs-batch-lines-check') as HTMLInputElement | null;
    const fmtPills = stage.querySelectorAll<HTMLButtonElement>('#hs-out-fmt-pills [data-hs-fmt]');
    const textByteBadge = document.getElementById('hs-text-byte-badge');
    const textClearBtn = document.getElementById('hs-text-clear-btn');
    const textError = document.getElementById('hs-text-error');
    const textResults = document.getElementById('hs-text-results');
    const batchOutput = document.getElementById('hs-batch-output') as HTMLTextAreaElement | null;
    const batchCopyJsonBtn = document.getElementById('hs-batch-copy-json-btn');

    let activeEncoding: OutputEncoding = 'hex';

    fmtPills.forEach(btn => {
        btn.addEventListener('click', () => {
            fmtPills.forEach(b => {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            activeEncoding = (btn.getAttribute('data-hs-fmt') ?? 'hex') as OutputEncoding;
            void computeTextHashes();
        });
    });

    async function computeTextHashes(): Promise<void> {
        if (!textInput || !textResults) return;
        const raw = textInput.value;
        const inEnc = (textInEnc?.value ?? 'utf8') as InputEncoding;
        const nlMode = (textNl?.value ?? 'preserve') as NewlineMode;
        const isBatch = batchCheck?.checked ?? false;

        if (textError) {
            textError.textContent = '';
            textError.classList.add('is-hidden');
        }

        try {
            if (isBatch) {
                textResults.classList.add('is-hidden');
                batchOutput?.classList.remove('is-hidden');
                batchCopyJsonBtn?.classList.remove('is-hidden');

                const lines = raw.split(/\r?\n/);
                const batchData: Array<{ line: string; sha256: string; md5: string }> = [];

                for (const line of lines) {
                    const bytes = decodeInputBytes(line, 'utf8', 'preserve');
                    const d = await hashBytesAll(bytes);
                    batchData.push({
                        line,
                        sha256: formatDigest(d.sha256, activeEncoding, 'sha256'),
                        md5: formatDigest(d.md5, activeEncoding, 'md5')
                    });
                }

                if (batchOutput) {
                    batchOutput.value = batchData.map(b => `${b.sha256}  ${b.line}`).join('\n');
                }
                if (textByteBadge) {
                    textByteBadge.textContent = `${lines.length} lines`;
                }
                return;
            }

            textResults.classList.remove('is-hidden');
            batchOutput?.classList.add('is-hidden');
            batchCopyJsonBtn?.classList.add('is-hidden');

            const bytes = decodeInputBytes(raw, inEnc, nlMode);
            if (textByteBadge) {
                textByteBadge.textContent = `${bytes.length} bytes`;
            }

            const digests = await hashBytesAll(bytes);
            const algos: Array<{ id: HashAlgoId; label: string }> = [
                { id: 'sha256', label: 'SHA-256' },
                { id: 'sha384', label: 'SHA-384' },
                { id: 'sha512', label: 'SHA-512' },
                { id: 'sha1', label: 'SHA-1' },
                { id: 'md5', label: 'MD5' },
                { id: 'crc32', label: 'CRC32' }
            ];

            textResults.innerHTML = algos
                .map(algo => {
                    const str = formatDigest(digests[algo.id], activeEncoding, algo.id);
                    return `
                        <div class="hs-digest-row">
                            <span class="hs-digest-algo">${algo.label}</span>
                            <span class="hs-digest-val">${escapeHtml(str)}</span>
                            <button type="button" class="btn-action-pill" data-hs-copy="${escapeHtml(str)}">Copy</button>
                        </div>
                    `;
                })
                .join('');

            textResults.querySelectorAll<HTMLButtonElement>('[data-hs-copy]').forEach(b => {
                b.addEventListener('click', () => {
                    const val = b.getAttribute('data-hs-copy') ?? '';
                    copyText(val, b);
                });
            });
        } catch (err) {
            if (textError) {
                textError.textContent = err instanceof Error ? err.message : 'Invalid input string';
                textError.classList.remove('is-hidden');
            }
        }
    }

    textInput?.addEventListener('input', () => void computeTextHashes());
    textInEnc?.addEventListener('change', () => void computeTextHashes());
    textNl?.addEventListener('change', () => void computeTextHashes());
    batchCheck?.addEventListener('change', () => void computeTextHashes());
    textClearBtn?.addEventListener('click', () => {
        if (textInput) textInput.value = '';
        void computeTextHashes();
    });

    batchCopyJsonBtn?.addEventListener('click', () => {
        if (batchOutput) {
            copyText(batchOutput.value, batchCopyJsonBtn);
        }
    });

    // =========================================================================
    // MODE 2: FILE & ISO VERIFIER (WEB WORKER)
    // =========================================================================
    const fileDropzone = document.getElementById('hs-file-dropzone');
    const fileInput = document.getElementById('hs-file-input') as HTMLInputElement | null;
    const fileBrowseBtn = document.getElementById('hs-file-browse-btn');
    const fileCancelBtn = document.getElementById('hs-file-cancel-btn');
    const fileStatusRow = document.getElementById('hs-file-status-row');
    const fileNameLabel = document.getElementById('hs-file-name-label');
    const fileProgLabel = document.getElementById('hs-file-progress-label');
    const fileProgBar = document.getElementById('hs-file-progress-bar');
    const fileExpected = document.getElementById('hs-file-expected-input') as HTMLInputElement | null;
    const fileVerifyBadge = document.getElementById('hs-file-verify-badge');
    const fileResults = document.getElementById('hs-file-results');
    const fileCliBox = document.getElementById('hs-file-cli-box');

    let hashWorker: Worker | null = null;
    let currentFileDigests: DigestSet | null = null;

    function checkFileVerification(): void {
        if (!fileVerifyBadge) return;
        const expected = fileExpected?.value.trim() ?? '';

        if (!currentFileDigests || !expected) {
            fileVerifyBadge.textContent = 'Awaiting Checksum';
            fileVerifyBadge.className = 'pill-badge font-mono';
            fileResults?.querySelectorAll('.hs-digest-row').forEach(r => {
                r.classList.remove('is-match');
            });
            return;
        }

        const match = matchDigestSet(expected, currentFileDigests);
        if (match.matched) {
            fileVerifyBadge.textContent = `✓ Match (${match.algo?.toUpperCase()} ${match.format})`;
            fileVerifyBadge.className = 'pill-badge font-mono is-complete';
            fileResults?.querySelectorAll('.hs-digest-row').forEach(r => {
                const algoSpan = r.querySelector('.hs-digest-algo')?.textContent?.toLowerCase();
                r.classList.toggle('is-match', algoSpan === match.algo);
            });
        } else {
            fileVerifyBadge.textContent = '✕ Checksum Mismatch';
            fileVerifyBadge.className = 'pill-badge font-mono';
            fileVerifyBadge.style.color = 'var(--accent-rose)';
            fileResults?.querySelectorAll('.hs-digest-row').forEach(r => {
                r.classList.remove('is-match');
            });
        }
    }

    fileExpected?.addEventListener('input', checkFileVerification);

    function startFileHash(file: File): void {
        if (hashWorker) {
            hashWorker.terminate();
            hashWorker = null;
        }

        currentFileDigests = null;

        fileStatusRow?.classList.remove('is-hidden');
        fileCancelBtn?.classList.remove('is-hidden');
        if (fileNameLabel) fileNameLabel.textContent = `${file.name} (${formatBytes(file.size)})`;
        if (fileProgLabel) fileProgLabel.textContent = '0%';
        if (fileProgBar) fileProgBar.style.width = '0%';
        if (fileResults) fileResults.innerHTML = '';
        if (fileCliBox) fileCliBox.classList.add('is-hidden');
        checkFileVerification();

        hashWorker = new Worker(new URL('./fileHashWorker.ts', import.meta.url), { type: 'module' });

        const jobId = `job-${Date.now()}`;
        const req: FileHashWorkerRequest = { jobId, file };

        hashWorker.addEventListener('message', (ev: MessageEvent<FileHashWorkerMessage>) => {
            const msg = ev.data;
            if (msg.jobId !== jobId) return;

            if (msg.type === 'progress') {
                const pct = Math.round((msg.bytesRead / msg.totalBytes) * 100);
                if (fileProgLabel) fileProgLabel.textContent = `${pct}%`;
                if (fileProgBar) fileProgBar.style.width = `${pct}%`;
            } else if (msg.type === 'done') {
                fileCancelBtn?.classList.add('is-hidden');
                if (fileProgLabel) fileProgLabel.textContent = `Done in ${msg.elapsedMs} ms`;
                if (fileProgBar) fileProgBar.style.width = '100%';

                const digests: DigestSet = {
                    sha256: new Uint8Array(msg.sha256),
                    sha384: new Uint8Array(msg.sha384),
                    sha512: new Uint8Array(msg.sha512),
                    sha1: new Uint8Array(msg.sha1),
                    md5: new Uint8Array(msg.md5),
                    crc32: new Uint8Array(msg.crc32)
                };
                currentFileDigests = digests;

                const algos: Array<{ id: HashAlgoId; label: string }> = [
                    { id: 'sha256', label: 'SHA-256' },
                    { id: 'sha384', label: 'SHA-384' },
                    { id: 'sha512', label: 'SHA-512' },
                    { id: 'sha1', label: 'SHA-1' },
                    { id: 'md5', label: 'MD5' },
                    { id: 'crc32', label: 'CRC32' }
                ];

                if (fileResults) {
                    fileResults.innerHTML = algos
                        .map(algo => {
                            const hex = bytesToHex(digests[algo.id], false);
                            return `
                                <div class="hs-digest-row">
                                    <span class="hs-digest-algo">${algo.label}</span>
                                    <span class="hs-digest-val">${hex}</span>
                                    <button type="button" class="btn-action-pill" data-hs-copy="${hex}">Copy</button>
                                </div>
                            `;
                        })
                        .join('');

                    fileResults.querySelectorAll<HTMLButtonElement>('[data-hs-copy]').forEach(b => {
                        b.addEventListener('click', () => {
                            const val = b.getAttribute('data-hs-copy') ?? '';
                            copyText(val, b);
                        });
                    });
                }

                if (fileCliBox) {
                    const safeName = file.name.replace(/"/g, '');
                    fileCliBox.innerHTML = `
                        <div class="hs-cli-item">
                            <span class="hs-label">POWERSHELL VERIFY:</span>
                            <span class="hs-cli-cmd">Get-FileHash "${escapeHtml(safeName)}" -Algorithm SHA256</span>
                        </div>
                        <div class="hs-cli-item">
                            <span class="hs-label">LINUX / BASH VERIFY:</span>
                            <span class="hs-cli-cmd">sha256sum "${escapeHtml(safeName)}"</span>
                        </div>
                    `;
                    fileCliBox.classList.remove('is-hidden');
                }

                checkFileVerification();
            } else {
                fileCancelBtn?.classList.add('is-hidden');
                if (fileProgLabel) fileProgLabel.textContent = `Error: ${msg.error}`;
            }
        });

        hashWorker.postMessage(req);
    }

    fileCancelBtn?.addEventListener('click', () => {
        if (hashWorker) {
            hashWorker.terminate();
            hashWorker = null;
        }
        fileCancelBtn.classList.add('is-hidden');
        if (fileProgLabel) fileProgLabel.textContent = 'Cancelled';
    });

    fileBrowseBtn?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        if (f) startFileHash(f);
        fileInput.value = '';
    });

    fileDropzone?.addEventListener('dragover', e => {
        e.preventDefault();
        fileDropzone.classList.add('is-dragover');
    });
    fileDropzone?.addEventListener('dragleave', () => {
        fileDropzone.classList.remove('is-dragover');
    });
    fileDropzone?.addEventListener('drop', e => {
        e.preventDefault();
        fileDropzone.classList.remove('is-dragover');
        const f = e.dataTransfer?.files[0];
        if (f) startFileHash(f);
    });

    // =========================================================================
    // MODE 3: CSP <HEAD> & SRI STUDIO
    // =========================================================================
    const cspAlgoSelect = document.getElementById('hs-csp-algo') as HTMLSelectElement | null;
    const cspJsonLdCheck = document.getElementById('hs-csp-include-jsonld') as HTMLInputElement | null;
    const cspSampleBtn = document.getElementById('hs-csp-sample-btn');
    const cspCopyHeadersBtn = document.getElementById('hs-csp-copy-headers-btn');
    const cspInput = document.getElementById('hs-csp-input') as HTMLTextAreaElement | null;
    const cspCountBadge = document.getElementById('hs-csp-count-badge');
    const cspHeadersOut = document.getElementById('hs-csp-headers-out') as HTMLTextAreaElement | null;
    const cspEntriesList = document.getElementById('hs-csp-entries-list');

    const sriCodeInput = document.getElementById('hs-sri-code-input') as HTMLTextAreaElement | null;
    const sriUrlInput = document.getElementById('hs-sri-url-input') as HTMLInputElement | null;
    const sriFetchBtn = document.getElementById('hs-sri-fetch-btn');
    const sriOutputBox = document.getElementById('hs-sri-output-box');
    const sriCopyBtn = document.getElementById('hs-sri-copy-btn');

    async function analyzeCspInput(): Promise<void> {
        if (!cspInput || !cspHeadersOut || !cspEntriesList) return;
        const html = cspInput.value;
        const algo = (cspAlgoSelect?.value ?? 'SHA-256') as CspAlgo;
        const includeJson = cspJsonLdCheck?.checked ?? false;

        const analysis = await analyzeHtmlHeadForCsp(html, algo, includeJson);

        cspHeadersOut.value = analysis.headersSnippet;
        if (cspCountBadge) {
            cspCountBadge.textContent = `${analysis.entries.length} items (${analysis.scriptTokens.length} script, ${analysis.styleTokens.length} style)`;
        }

        cspEntriesList.innerHTML = analysis.entries
            .map(
                e => `
                <div class="hs-csp-entry">
                    <div class="hs-csp-entry-top">
                        <span class="pill-badge font-mono">${escapeHtml(e.label)}</span>
                        <span class="font-mono" style="font-size:0.7rem; color:var(--text-muted);">${escapeHtml(e.detail)}</span>
                    </div>
                    ${e.cspToken ? `<div class="hs-digest-val" style="color:var(--accent-mint);">${e.cspToken}</div>` : ''}
                    ${e.warning ? `<div class="hs-error-banner">${escapeHtml(e.warning)}</div>` : ''}
                </div>
            `
            )
            .join('');
    }

    cspInput?.addEventListener('input', () => void analyzeCspInput());
    cspAlgoSelect?.addEventListener('change', () => void analyzeCspInput());
    cspJsonLdCheck?.addEventListener('change', () => void analyzeCspInput());

    cspSampleBtn?.addEventListener('click', () => {
        if (cspInput) {
            cspInput.value = `<head>
  <title>App</title>
  <script>
    console.log("Analytics initialized");
    window.__CONFIG__ = { env: "prod" };
  </script>
  <style>
    body { margin: 0; background: #0c0f17; color: #fff; }
  </style>
  <script type="application/ld+json">
    { "@context": "https://schema.org", "@type": "WebSite", "name": "App" }
  </script>
</head>`;
            void analyzeCspInput();
        }
    });

    cspCopyHeadersBtn?.addEventListener('click', () => {
        if (cspHeadersOut) {
            copyText(cspHeadersOut.value, cspCopyHeadersBtn);
        }
    });

    async function computeSriSnippet(): Promise<void> {
        if (!sriCodeInput || !sriOutputBox) return;
        const code = sriCodeInput.value;
        if (!code.trim()) {
            sriOutputBox.innerHTML = '';
            return;
        }

        const bytes = new TextEncoder().encode(code.replace(/\r\n/g, '\n').replace(/\r/g, '\n'));
        const [d256, d384] = await Promise.all([
            crypto.subtle.digest('SHA-256', bytes),
            crypto.subtle.digest('SHA-384', bytes)
        ]);

        const b64256 = bytesToBase64(new Uint8Array(d256));
        const b64384 = bytesToBase64(new Uint8Array(d384));

        const cspToken = `'sha256-${b64256}'`;
        const sriTag = `integrity="sha384-${b64384}" crossorigin="anonymous"`;

        sriOutputBox.innerHTML = `
            <div class="hs-digest-row">
                <span class="hs-digest-algo">CSP HASH</span>
                <span class="hs-digest-val">${cspToken}</span>
                <button type="button" class="btn-action-pill" data-hs-copy="${escapeHtml(cspToken)}">Copy</button>
            </div>
            <div class="hs-digest-row">
                <span class="hs-digest-algo">SRI ATTR</span>
                <span class="hs-digest-val">${escapeHtml(sriTag)}</span>
                <button type="button" class="btn-action-pill" data-hs-copy="${escapeHtml(sriTag)}">Copy</button>
            </div>
        `;

        sriOutputBox.querySelectorAll<HTMLButtonElement>('[data-hs-copy]').forEach(b => {
            b.addEventListener('click', () => {
                const val = b.getAttribute('data-hs-copy') ?? '';
                copyText(val, b);
            });
        });
    }

    sriCodeInput?.addEventListener('input', () => void computeSriSnippet());
    sriCopyBtn?.addEventListener('click', () => {
        const firstVal = sriOutputBox?.querySelector('.hs-digest-val')?.textContent ?? '';
        if (firstVal) copyText(firstVal, sriCopyBtn);
    });

    sriFetchBtn?.addEventListener('click', () => {
        void (async (): Promise<void> => {
            const url = sriUrlInput?.value.trim();
            if (!url) return;
            try {
                sriFetchBtn.textContent = 'Fetching...';
                const res = await fetch(url);
                const text = await res.text();
                if (sriCodeInput) {
                    sriCodeInput.value = text;
                    void computeSriSnippet();
                }
            } catch (err) {
                alert(err instanceof Error ? err.message : 'Fetch blocked by CORS');
            } finally {
                sriFetchBtn.textContent = 'Fetch & Hash CDN';
            }
        })();
    });

    // =========================================================================
    // MODE 4: HMAC & PBKDF2
    // =========================================================================
    const hmacAlgo = document.getElementById('hs-hmac-algo') as HTMLSelectElement | null;
    const hmacKeyEnc = document.getElementById('hs-hmac-key-enc') as HTMLSelectElement | null;
    const hmacKey = document.getElementById('hs-hmac-key') as HTMLInputElement | null;
    const hmacMsg = document.getElementById('hs-hmac-msg') as HTMLTextAreaElement | null;
    const hmacResults = document.getElementById('hs-hmac-results');
    const hmacVerifyInput = document.getElementById('hs-hmac-verify-input') as HTMLInputElement | null;
    const hmacVerifyBadge = document.getElementById('hs-hmac-verify-badge');

    const pbkdf2RunBtn = document.getElementById('hs-pbkdf2-run-btn');
    const pbkdf2Pw = document.getElementById('hs-pbkdf2-pw') as HTMLInputElement | null;
    const pbkdf2Salt = document.getElementById('hs-pbkdf2-salt') as HTMLInputElement | null;
    const pbkdf2Iter = document.getElementById('hs-pbkdf2-iter') as HTMLInputElement | null;
    const pbkdf2Algo = document.getElementById('hs-pbkdf2-algo') as HTMLSelectElement | null;
    const pbkdf2Out = document.getElementById('hs-pbkdf2-out');

    let currentHmacHex = '';

    async function runHmac(): Promise<void> {
        if (!hmacKey || !hmacMsg || !hmacResults) return;
        try {
            const rawKey = hmacKey.value;
            const keyEnc = (hmacKeyEnc?.value ?? 'utf8') as 'utf8' | 'hex';
            const keyBytes = decodeInputBytes(rawKey, keyEnc, 'preserve');
            const msgBytes = new TextEncoder().encode(hmacMsg.value);
            const algo = (hmacAlgo?.value ?? 'SHA-256') as 'SHA-256' | 'SHA-384' | 'SHA-512' | 'SHA-1';

            const sig = await computeHmac(algo, keyBytes, msgBytes);
            currentHmacHex = bytesToHex(sig, false);
            const b64 = bytesToBase64(sig);

            hmacResults.innerHTML = `
                <div class="hs-digest-row">
                    <span class="hs-digest-algo">HEX</span>
                    <span class="hs-digest-val">${currentHmacHex}</span>
                    <button type="button" class="btn-action-pill" data-hs-copy="${currentHmacHex}">Copy</button>
                </div>
                <div class="hs-digest-row">
                    <span class="hs-digest-algo">BASE64</span>
                    <span class="hs-digest-val">${b64}</span>
                    <button type="button" class="btn-action-pill" data-hs-copy="${b64}">Copy</button>
                </div>
            `;

            hmacResults.querySelectorAll<HTMLButtonElement>('[data-hs-copy]').forEach(b => {
                b.addEventListener('click', () => {
                    const val = b.getAttribute('data-hs-copy') ?? '';
                    copyText(val, b);
                });
            });

            checkHmacVerify();
        } catch {
            currentHmacHex = '';
        }
    }

    function checkHmacVerify(): void {
        if (!hmacVerifyBadge) return;
        const entered = (hmacVerifyInput?.value ?? '').trim().toLowerCase().replace(/:/g, '');
        if (!entered || !currentHmacHex) {
            hmacVerifyBadge.textContent = 'Idle';
            hmacVerifyBadge.className = 'pill-badge font-mono';
            return;
        }

        if (entered === currentHmacHex) {
            hmacVerifyBadge.textContent = '✓ Signature Verified';
            hmacVerifyBadge.className = 'pill-badge font-mono is-complete';
        } else {
            hmacVerifyBadge.textContent = '✕ Signature Mismatch';
            hmacVerifyBadge.className = 'pill-badge font-mono';
            hmacVerifyBadge.style.color = 'var(--accent-rose)';
        }
    }

    hmacKey?.addEventListener('input', () => void runHmac());
    hmacKeyEnc?.addEventListener('change', () => void runHmac());
    hmacAlgo?.addEventListener('change', () => void runHmac());
    hmacMsg?.addEventListener('input', () => void runHmac());
    hmacVerifyInput?.addEventListener('input', checkHmacVerify);

    pbkdf2RunBtn?.addEventListener('click', () => {
        void (async (): Promise<void> => {
            if (!pbkdf2Pw || !pbkdf2Salt || !pbkdf2Iter || !pbkdf2Out) return;
            try {
                pbkdf2RunBtn.textContent = 'Deriving...';
                const pw = pbkdf2Pw.value;
                const salt = new TextEncoder().encode(pbkdf2Salt.value);
                const iter = Math.max(1000, parseInt(pbkdf2Iter.value, 10) || 600000);
                const algo = (pbkdf2Algo?.value ?? 'SHA-256') as 'SHA-256' | 'SHA-512';

                const derived = await derivePbkdf2(algo, pw, salt, iter, 256);
                const hex = bytesToHex(derived, false);
                const b64 = bytesToBase64(derived);

                pbkdf2Out.innerHTML = `
                    <div class="hs-digest-row">
                        <span class="hs-digest-algo">KEY (HEX)</span>
                        <span class="hs-digest-val">${hex}</span>
                        <button type="button" class="btn-action-pill" data-hs-copy="${hex}">Copy</button>
                    </div>
                    <div class="hs-digest-row">
                        <span class="hs-digest-algo">KEY (B64)</span>
                        <span class="hs-digest-val">${b64}</span>
                        <button type="button" class="btn-action-pill" data-hs-copy="${b64}">Copy</button>
                    </div>
                `;

                pbkdf2Out.querySelectorAll<HTMLButtonElement>('[data-hs-copy]').forEach(b => {
                    b.addEventListener('click', () => {
                        const val = b.getAttribute('data-hs-copy') ?? '';
                        copyText(val, b);
                    });
                });
            } finally {
                pbkdf2RunBtn.textContent = 'Derive Key';
            }
        })();
    });

    // =========================================================================
    // MODE 5: HASH DETECTIVE & CSPRNG SECRETS
    // =========================================================================
    const detectInput = document.getElementById('hs-detect-input') as HTMLInputElement | null;
    const detectResults = document.getElementById('hs-detect-results');
    const genSecretsBtn = document.getElementById('hs-gen-secrets-btn');
    const secretsList = document.getElementById('hs-secrets-list');

    function runDetective(): void {
        if (!detectInput || !detectResults) return;
        const val = detectInput.value;
        const res = identifyHash(val);

        detectResults.innerHTML = `
            <div class="hs-digest-row">
                <span class="hs-digest-algo">ENCODING</span>
                <span class="hs-digest-val">${res.encoding}${res.bitLength ? ` (${res.bitLength}-bit / ${res.inputLength} chars)` : ''}</span>
            </div>
            ${res.candidates
                .map(
                    c => `
                <div class="hs-digest-row">
                    <span class="hs-digest-algo" style="color:${c.confidence === 'High' ? 'var(--accent-mint)' : 'var(--accent-amber)'};">${c.name}</span>
                    <span class="hs-digest-val" style="font-size:0.72rem; color:var(--text-secondary);">${c.notes}</span>
                </div>
            `
                )
                .join('')}
        `;
    }

    detectInput?.addEventListener('input', runDetective);

    function refreshSecrets(): void {
        if (!secretsList) return;
        const kinds: Array<{ kind: SecretTokenKind; label: string }> = [
            { kind: 'hex-256', label: '256-BIT HEX' },
            { kind: 'b64url-256', label: 'BASE64URL' },
            { kind: 'hex-512', label: '512-BIT HEX' },
            { kind: 'csp-nonce', label: 'CSP NONCE' },
            { kind: 'uuid-v4', label: 'UUID v4' }
        ];

        secretsList.innerHTML = kinds
            .map(k => {
                const token = generateSecretToken(k.kind);
                return `
                    <div class="hs-digest-row">
                        <span class="hs-digest-algo">${k.label}</span>
                        <span class="hs-digest-val">${token}</span>
                        <button type="button" class="btn-action-pill" data-hs-copy="${token}">Copy</button>
                    </div>
                `;
            })
            .join('');

        secretsList.querySelectorAll<HTMLButtonElement>('[data-hs-copy]').forEach(b => {
            b.addEventListener('click', () => {
                const val = b.getAttribute('data-hs-copy') ?? '';
                copyText(val, b);
            });
        });
    }

    genSecretsBtn?.addEventListener('click', refreshSecrets);

    // Initial triggers
    void computeTextHashes();
    void runHmac();
    runDetective();
    refreshSecrets();
}

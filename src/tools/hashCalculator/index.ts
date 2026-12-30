import { formatBytes } from '../../core/bytes';
import { copyText, debounce, escapeHtml, bindDropzone, bindFilePicker } from '../../core/dom';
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
    Md5Stream,
    type DigestSet,
    type HashAlgoId,
    type InputEncoding,
    type NewlineMode,
    type OutputEncoding,
    type SecretTokenKind
} from './hashCore';
import template from './hashCalculatorView.html?raw';
import './hashCalculator.css';
type StudioMode = 'text' | 'file' | 'csp' | 'hmac' | 'secrets';

const ALGOS: Array<{ id: HashAlgoId; label: string }> = [
    { id: 'sha256', label: 'SHA-256' },
    { id: 'sha384', label: 'SHA-384' },
    { id: 'sha512', label: 'SHA-512' },
    { id: 'sha1', label: 'SHA-1' },
    { id: 'md5', label: 'MD5' },
    { id: 'crc32', label: 'CRC32' }
];

/**
 * What each worker makes from a file. The two slowest digests get one of their own and the rest share,
 * so that all four finish at about the same time.
 */
const FILE_WORKERS: HashAlgoId[][] = [['sha512'], ['sha384'], ['sha256', 'md5'], ['sha1', 'crc32']];

const digestRow = (label: string, value: string): string => `
    <div class="hc-digest-row">
        <span class="hc-digest-algo">${label}</span>
        <span class="hc-digest-val">${escapeHtml(value)}</span>
        <button type="button" class="btn-action-pill" data-hc-copy="${escapeHtml(value)}">Copy</button>
    </div>
`;

const errorBanner = (err: unknown, fallback: string): string =>
    `<div class="hc-error-banner" role="alert">${escapeHtml(err instanceof Error && err.message ? err.message : fallback)}</div>`;

export function initHashCalculator(stage: HTMLElement): void {
    stage.innerHTML = template;

    stage.addEventListener('click', e => {
        const copyBtn = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-hc-copy]') : null;
        if (copyBtn) copyText(copyBtn.getAttribute('data-hc-copy') ?? '', copyBtn);
    });

    // Mode Switcher Tabs
    const modeTabs = stage.querySelectorAll<HTMLButtonElement>('[data-hc-mode]');
    const panes: Record<StudioMode, HTMLElement | null> = {
        text: document.getElementById('hc-pane-text'),
        file: document.getElementById('hc-pane-file'),
        csp: document.getElementById('hc-pane-csp'),
        hmac: document.getElementById('hc-pane-hmac'),
        secrets: document.getElementById('hc-pane-secrets')
    };

    function switchMode(target: StudioMode): void {
        modeTabs.forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-hc-mode') === target);
        });
        (Object.keys(panes) as StudioMode[]).forEach(k => {
            panes[k]?.classList.toggle('is-hidden', k !== target);
        });
    }

    modeTabs.forEach(btn => {
        btn.addEventListener('click', () => {
            const m = btn.getAttribute('data-hc-mode') as StudioMode | null;
            if (m) switchMode(m);
        });
    });

    // =========================================================================
    // MODE 1: TEXT & BATCH HASHER
    // =========================================================================
    const textInput = document.getElementById('hc-text-input') as HTMLTextAreaElement | null;
    const textInEnc = document.getElementById('hc-text-in-enc') as HTMLSelectElement | null;
    const textNl = document.getElementById('hc-text-nl') as HTMLSelectElement | null;
    const batchCheck = document.getElementById('hc-batch-lines-check') as HTMLInputElement | null;
    const fmtPills = stage.querySelectorAll<HTMLButtonElement>('#hc-out-fmt-pills [data-hc-fmt]');
    const textByteBadge = document.getElementById('hc-text-byte-badge');
    const textClearBtn = document.getElementById('hc-text-clear-btn');
    const textError = document.getElementById('hc-text-error');
    const textResults = document.getElementById('hc-text-results');
    const batchOutput = document.getElementById('hc-batch-output') as HTMLTextAreaElement | null;
    const batchCopyJsonBtn = document.getElementById('hc-batch-copy-json-btn');

    let activeEncoding: OutputEncoding = 'hex';
    /** Typing starts a new run before the last one is done; only the newest may show its result. */
    let textRun = 0;
    let batchJson = '';

    fmtPills.forEach(btn => {
        btn.addEventListener('click', () => {
            fmtPills.forEach(b => {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            activeEncoding = (btn.getAttribute('data-hc-fmt') ?? 'hex') as OutputEncoding;
            void computeTextHashes();
        });
    });

    async function computeTextHashes(): Promise<void> {
        if (!textInput || !textResults) return;
        const run = ++textRun;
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
                const encoder = new TextEncoder();

                for (const line of lines) {
                    const bytes = encoder.encode(line);
                    const sha256 = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
                    if (run !== textRun) return;
                    const md5 = new Md5Stream();
                    md5.update(bytes);
                    batchData.push({
                        line,
                        sha256: formatDigest(sha256, activeEncoding, 'sha256'),
                        md5: formatDigest(md5.digest(), activeEncoding, 'md5')
                    });
                }

                batchJson = JSON.stringify(batchData, null, 2);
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
            if (run !== textRun) return;

            textResults.innerHTML = ALGOS.map(algo =>
                digestRow(algo.label, formatDigest(digests[algo.id], activeEncoding, algo.id))
            ).join('');
        } catch (err) {
            if (run === textRun && textError) {
                textError.textContent = err instanceof Error ? err.message : 'Invalid input string';
                textError.classList.remove('is-hidden');
            }
        }
    }

    // Everything is hashed again, so a long list or a large text waits for a pause in the typing
    const LARGE_TEXT_CHARS = 256 * 1024;
    const computeSoon = debounce(() => void computeTextHashes(), 150);
    textInput?.addEventListener('input', event => {
        const typed = event.currentTarget as HTMLTextAreaElement;
        if (batchCheck?.checked || typed.value.length > LARGE_TEXT_CHARS) computeSoon();
        else void computeTextHashes();
    });
    textInEnc?.addEventListener('change', () => void computeTextHashes());
    textNl?.addEventListener('change', () => void computeTextHashes());
    batchCheck?.addEventListener('change', () => void computeTextHashes());
    textClearBtn?.addEventListener('click', () => {
        if (textInput) textInput.value = '';
        void computeTextHashes();
    });

    batchCopyJsonBtn?.addEventListener('click', () => {
        copyText(batchJson, batchCopyJsonBtn);
    });

    // =========================================================================
    // MODE 2: FILE & ISO VERIFIER (WEB WORKER)
    // =========================================================================
    const fileDropzone = document.getElementById('hc-file-dropzone');
    const fileInput = document.getElementById('hc-file-input') as HTMLInputElement | null;
    const fileClearBtn = document.getElementById('hc-file-clear-btn');
    const fileCancelBtn = document.getElementById('hc-file-cancel-btn');
    const fileStatusRow = document.getElementById('hc-file-status-row');
    const fileNameLabel = document.getElementById('hc-file-name-label');
    const fileProgLabel = document.getElementById('hc-file-progress-label');
    const fileProgBar = document.getElementById('hc-file-progress-bar');
    const fileExpected = document.getElementById('hc-file-expected-input') as HTMLInputElement | null;
    const fileVerifyBadge = document.getElementById('hc-file-verify-badge');
    const fileResults = document.getElementById('hc-file-results');
    const fileCliBox = document.getElementById('hc-file-cli-box');

    let hashWorkers: Worker[] = [];
    let currentFileDigests: DigestSet | null = null;

    function stopHashing(): void {
        for (const worker of hashWorkers) worker.terminate();
        hashWorkers = [];
    }

    function checkFileVerification(): void {
        if (!fileVerifyBadge) return;
        const expected = fileExpected?.value.trim() ?? '';

        if (!currentFileDigests || !expected) {
            fileVerifyBadge.textContent = 'Awaiting Checksum';
            fileVerifyBadge.className = 'pill-badge font-mono';
            fileResults?.querySelectorAll('.hc-digest-row').forEach(r => {
                r.classList.remove('is-match');
            });
            return;
        }

        const match = matchDigestSet(expected, currentFileDigests);
        if (match.matched) {
            fileVerifyBadge.textContent = `✓ Match (${match.algo?.toUpperCase()} ${match.format})`;
            fileVerifyBadge.className = 'pill-badge font-mono is-complete';
            fileResults?.querySelectorAll('.hc-digest-row').forEach(r => {
                const algoSpan = r.querySelector('.hc-digest-algo')?.textContent.toLowerCase();
                r.classList.toggle('is-match', algoSpan === match.algo);
            });
        } else {
            fileVerifyBadge.textContent = '✕ Checksum Mismatch';
            fileVerifyBadge.className = 'pill-badge font-mono';
            fileVerifyBadge.style.color = '';
            fileResults?.querySelectorAll('.hc-digest-row').forEach(r => {
                r.classList.remove('is-match');
            });
        }
    }

    fileExpected?.addEventListener('input', checkFileVerification);

    function showFileDigests(file: File, digests: DigestSet, elapsedMs: number): void {
        fileCancelBtn?.classList.add('is-hidden');
        if (fileProgLabel) fileProgLabel.textContent = `Done in ${elapsedMs} ms`;
        if (fileProgBar) fileProgBar.style.width = '100%';
        currentFileDigests = digests;

        if (fileResults) {
            const rows = ALGOS.map(algo => digestRow(algo.label, bytesToHex(digests[algo.id], false)));
            fileResults.innerHTML = rows.join('');
        }

        if (fileCliBox) {
            const safeName = file.name.replace(/"/g, '');
            fileCliBox.innerHTML = `
                <div class="hc-cli-item">
                    <span class="hc-label">POWERSHELL VERIFY:</span>
                    <span class="hc-cli-cmd">Get-FileHash "${escapeHtml(safeName)}" -Algorithm SHA256</span>
                </div>
                <div class="hc-cli-item">
                    <span class="hc-label">LINUX / BASH VERIFY:</span>
                    <span class="hc-cli-cmd">sha256sum "${escapeHtml(safeName)}"</span>
                </div>
            `;
            fileCliBox.classList.remove('is-hidden');
        }

        checkFileVerification();
    }

    function startFileHash(file: File): void {
        stopHashing();
        currentFileDigests = null;

        fileDropzone?.classList.add('is-hidden');
        fileStatusRow?.classList.remove('is-hidden');
        fileCancelBtn?.classList.remove('is-hidden');
        if (fileNameLabel) fileNameLabel.textContent = `${file.name} (${formatBytes(file.size)})`;
        if (fileProgLabel) fileProgLabel.textContent = '0%';
        if (fileProgBar) fileProgBar.style.width = '0%';
        if (fileResults) fileResults.innerHTML = '';
        if (fileCliBox) fileCliBox.classList.add('is-hidden');
        checkFileVerification();

        const started = FILE_WORKERS.map(
            () => new Worker(new URL('./fileHashWorker.ts', import.meta.url), { type: 'module' })
        );
        hashWorkers = started;

        const bytesRead = started.map(() => 0);
        const digests: Partial<DigestSet> = {};
        let elapsedMs = 0;
        let working = started.length;

        const fail = (reason: string): void => {
            stopHashing();
            fileCancelBtn?.classList.add('is-hidden');
            if (fileProgLabel) fileProgLabel.textContent = `Error: ${reason}`;
        };
        started.forEach((worker, i) => {
            // It crashed or could not be loaded, so no message will follow
            worker.addEventListener('error', () => {
                if (hashWorkers === started) fail('the hasher stopped. Open the file again to retry.');
            });
            worker.addEventListener('message', (ev: MessageEvent<FileHashWorkerMessage>) => {
                // Cancelled, or another file was opened meanwhile
                if (hashWorkers !== started) return;
                const msg = ev.data;

                if (msg.type === 'progress') {
                    bytesRead[i] = msg.bytesRead;
                    // As far as the slowest one has come
                    const pct = Math.round((Math.min(...bytesRead) / file.size) * 100);
                    if (fileProgLabel) fileProgLabel.textContent = `${pct}%`;
                    if (fileProgBar) fileProgBar.style.width = `${pct}%`;
                } else if (msg.type === 'done') {
                    Object.assign(digests, msg.digests);
                    elapsedMs = Math.max(elapsedMs, msg.elapsedMs);
                    working--;
                    if (working > 0) return;
                    stopHashing();
                    showFileDigests(file, digests as DigestSet, elapsedMs);
                } else fail(msg.error);
            });
            const req: FileHashWorkerRequest = { file, algos: FILE_WORKERS[i] ?? [] };
            worker.postMessage(req);
        });
    }

    fileCancelBtn?.addEventListener('click', () => {
        stopHashing();
        fileCancelBtn.classList.add('is-hidden');
        if (fileProgLabel) fileProgLabel.textContent = 'Cancelled';
    });

    fileClearBtn?.addEventListener('click', () => {
        stopHashing();
        currentFileDigests = null;
        if (fileResults) fileResults.innerHTML = '';
        fileCliBox?.classList.add('is-hidden');
        fileStatusRow?.classList.add('is-hidden');
        fileDropzone?.classList.remove('is-hidden');
        checkFileVerification();
    });
    fileInput?.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        if (f) startFileHash(f);
        fileInput.value = '';
    });

    if (fileDropzone) {
        const pane = document.getElementById('hc-pane-file') ?? fileDropzone;
        bindDropzone(
            fileDropzone,
            files => {
                startFileHash(files[0] as File);
            },
            'is-over',
            pane
        );
        if (fileInput) bindFilePicker(fileDropzone, fileInput);
    }

    // =========================================================================
    // MODE 3: CSP <HEAD> & SRI STUDIO
    // =========================================================================
    const cspAlgoSelect = document.getElementById('hc-csp-algo') as HTMLSelectElement | null;
    const cspJsonLdCheck = document.getElementById('hc-csp-include-jsonld') as HTMLInputElement | null;
    const cspSampleBtn = document.getElementById('hc-csp-sample-btn');
    const cspCopyHeadersBtn = document.getElementById('hc-csp-copy-headers-btn');
    const cspInput = document.getElementById('hc-csp-input') as HTMLTextAreaElement | null;
    const cspCountBadge = document.getElementById('hc-csp-count-badge');
    const cspHeadersOut = document.getElementById('hc-csp-headers-out') as HTMLTextAreaElement | null;
    const cspEntriesList = document.getElementById('hc-csp-entries-list');

    const sriCodeInput = document.getElementById('hc-sri-code-input') as HTMLTextAreaElement | null;
    const sriOutputBox = document.getElementById('hc-sri-output-box');
    const sriCopyBtn = document.getElementById('hc-sri-copy-btn');

    /** As for `textRun`: only the newest run may show its result. */
    let cspRun = 0;
    let sriRun = 0;

    async function analyzeCspInput(): Promise<void> {
        if (!cspInput || !cspHeadersOut || !cspEntriesList) return;
        const run = ++cspRun;
        const html = cspInput.value;
        const algo = (cspAlgoSelect?.value ?? 'SHA-256') as CspAlgo;
        const includeJson = cspJsonLdCheck?.checked ?? false;

        const analysis = await analyzeHtmlHeadForCsp(html, algo, includeJson);
        if (run !== cspRun) return;

        cspHeadersOut.value = analysis.headersSnippet;
        if (cspCountBadge) {
            cspCountBadge.textContent = `${analysis.entries.length} items (${analysis.scriptTokens.length} script, ${analysis.styleTokens.length} style)`;
        }

        cspEntriesList.innerHTML = analysis.entries
            .map(
                e => `
                <div class="hc-csp-entry">
                    <div class="hc-csp-entry-top">
                        <span class="pill-badge font-mono">${escapeHtml(e.label)}</span>
                        <span class="font-mono" style="font-size:max(0.7rem, var(--fs-min, 0px)); color:var(--text-muted);">${escapeHtml(e.detail)}</span>
                    </div>
                    ${e.cspToken ? `<div class="hc-digest-val" style="color:var(--accent-mint);">${e.cspToken}</div>` : ''}
                    ${e.warning ? `<div class="hc-error-banner">${escapeHtml(e.warning)}</div>` : ''}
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
        const run = ++sriRun;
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
        if (run !== sriRun) return;

        const b64256 = bytesToBase64(new Uint8Array(d256));
        const b64384 = bytesToBase64(new Uint8Array(d384));

        const cspToken = `'sha256-${b64256}'`;
        const sriTag = `integrity="sha384-${b64384}" crossorigin="anonymous"`;

        sriOutputBox.innerHTML = digestRow('CSP HASH', cspToken) + digestRow('SRI ATTR', sriTag);
    }

    sriCodeInput?.addEventListener('input', () => void computeSriSnippet());
    sriCopyBtn?.addEventListener('click', () => {
        const firstVal = sriOutputBox?.querySelector('.hc-digest-val')?.textContent ?? '';
        if (firstVal) copyText(firstVal, sriCopyBtn);
    });

    // =========================================================================
    // MODE 4: HMAC & PBKDF2
    // =========================================================================
    const hmacAlgo = document.getElementById('hc-hmac-algo') as HTMLSelectElement | null;
    const hmacKeyEnc = document.getElementById('hc-hmac-key-enc') as HTMLSelectElement | null;
    const hmacKey = document.getElementById('hc-hmac-key') as HTMLInputElement | null;
    const hmacMsg = document.getElementById('hc-hmac-msg') as HTMLTextAreaElement | null;
    const hmacResults = document.getElementById('hc-hmac-results');
    const hmacVerifyInput = document.getElementById('hc-hmac-verify-input') as HTMLInputElement | null;
    const hmacVerifyBadge = document.getElementById('hc-hmac-verify-badge');

    const pbkdf2RunBtn = document.getElementById('hc-pbkdf2-run-btn');
    const pbkdf2Pw = document.getElementById('hc-pbkdf2-pw') as HTMLInputElement | null;
    const pbkdf2Salt = document.getElementById('hc-pbkdf2-salt') as HTMLInputElement | null;
    const pbkdf2Iter = document.getElementById('hc-pbkdf2-iter') as HTMLInputElement | null;
    const pbkdf2Algo = document.getElementById('hc-pbkdf2-algo') as HTMLSelectElement | null;
    const pbkdf2Out = document.getElementById('hc-pbkdf2-out');

    let currentHmacHex = '';
    let currentHmacBase64 = '';
    let hmacRun = 0;

    async function runHmac(): Promise<void> {
        if (!hmacKey || !hmacMsg || !hmacResults) return;
        const run = ++hmacRun;
        try {
            const rawKey = hmacKey.value;
            const keyEnc = (hmacKeyEnc?.value ?? 'utf8') as 'utf8' | 'hex';
            const keyBytes = decodeInputBytes(rawKey, keyEnc, 'preserve');
            const msgBytes = new TextEncoder().encode(hmacMsg.value);
            const algo = (hmacAlgo?.value ?? 'SHA-256') as 'SHA-256' | 'SHA-384' | 'SHA-512' | 'SHA-1';

            const sig = await computeHmac(algo, keyBytes, msgBytes);
            if (run !== hmacRun) return;
            currentHmacHex = bytesToHex(sig, false);
            currentHmacBase64 = bytesToBase64(sig);
            hmacResults.innerHTML = digestRow('HEX', currentHmacHex) + digestRow('BASE64', currentHmacBase64);
        } catch (err) {
            if (run !== hmacRun) return;
            currentHmacHex = '';
            currentHmacBase64 = '';
            hmacResults.innerHTML = errorBanner(err, 'Could not compute the HMAC.');
        }
        checkHmacVerify();
    }

    function checkHmacVerify(): void {
        if (!hmacVerifyBadge) return;
        const typed = (hmacVerifyInput?.value ?? '').trim();
        const entered = typed.toLowerCase().replace(/:/g, '');
        if (!entered || !currentHmacHex) {
            hmacVerifyBadge.textContent = 'Idle';
            hmacVerifyBadge.className = 'pill-badge font-mono';
            return;
        }

        // Upper and lower case differ in Base64, but not in hex
        if (entered === currentHmacHex || typed === currentHmacBase64) {
            hmacVerifyBadge.textContent = '✓ Signature Verified';
            hmacVerifyBadge.className = 'pill-badge font-mono is-complete';
        } else {
            hmacVerifyBadge.textContent = '✕ Signature Mismatch';
            hmacVerifyBadge.className = 'pill-badge font-mono';
            hmacVerifyBadge.style.color = '';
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
                pbkdf2Out.innerHTML =
                    digestRow('KEY (HEX)', bytesToHex(derived, false)) + digestRow('KEY (B64)', bytesToBase64(derived));
            } catch (err) {
                pbkdf2Out.innerHTML = errorBanner(err, 'Could not derive the key.');
            } finally {
                pbkdf2RunBtn.textContent = 'Derive Key';
            }
        })();
    });

    // =========================================================================
    // MODE 5: HASH DETECTIVE & CSPRNG SECRETS
    // =========================================================================
    const detectInput = document.getElementById('hc-detect-input') as HTMLInputElement | null;
    const detectResults = document.getElementById('hc-detect-results');
    const genSecretsBtn = document.getElementById('hc-gen-secrets-btn');
    const secretsList = document.getElementById('hc-secrets-list');

    function runDetective(): void {
        if (!detectInput || !detectResults) return;
        const val = detectInput.value;
        const res = identifyHash(val);

        detectResults.innerHTML = `
            <div class="hc-digest-row">
                <span class="hc-digest-algo">ENCODING</span>
                <span class="hc-digest-val">${res.encoding}${res.bitLength ? ` (${res.bitLength}-bit / ${res.inputLength} chars)` : ''}</span>
            </div>
            ${res.candidates
                .map(
                    c => `
                <div class="hc-digest-row">
                    <span class="hc-digest-algo" style="color:${c.confidence === 'High' ? 'var(--accent-mint)' : 'var(--accent-amber)'};">${c.name}</span>
                    <span class="hc-digest-val" style="font-size:max(0.72rem, var(--fs-min, 0px)); color:var(--text-secondary);">${c.notes}</span>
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

        secretsList.innerHTML = kinds.map(k => digestRow(k.label, generateSecretToken(k.kind))).join('');
    }

    genSecretsBtn?.addEventListener('click', refreshSecrets);

    // Initial triggers
    void computeTextHashes();
    void runHmac();
    runDetective();
    refreshSecrets();
}

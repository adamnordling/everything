// =============================================================================
// VERIFIED SPEED BENCHMARK ENGINE (M-LAB NDT7 WEBSOCKET PROTOCOL)
// Zero hardcoding · Real kernel TCP_INFO metrics · Uncacheable socket streams
// =============================================================================

interface MLabServer {
    machine: string;
    location: {
        city: string;
        country: string;
    };
    urls: {
        'wss:///ndt/v7/download': string;
        'wss:///ndt/v7/upload': string;
    };
}

interface MLabLocateResponse {
    results?: MLabServer[];
}

interface TCPInfo {
    RTT?: number; // Round Trip Time in microseconds
    RTTVar?: number; // RTT variance in microseconds (Jitter)
    BytesAcked?: number;
    BytesReceived?: number;
}

interface NDT7ServerMessage {
    TCPInfo?: TCPInfo;
}

export function initInlineSpeedtest(): void {
    const startBtn = document.getElementById('btn-start-speedtest');
    const retestBtn = document.getElementById('btn-retest-speedtest');
    const idleView = document.getElementById('st-idle-view');
    const activeView = document.getElementById('st-active-view');

    const serverVal = document.getElementById('st-server-val');
    const dlVal = document.getElementById('st-dl-val');
    const ulVal = document.getElementById('st-ul-val');
    const pingVal = document.getElementById('st-ping-val');
    const jitterVal = document.getElementById('st-jitter-val');
    const loadedVal = document.getElementById('st-loaded-val');
    const streamsVal = document.getElementById('st-streams-val');
    const progressFill = document.getElementById('st-progress-fill');
    const statusText = document.getElementById('st-status-text');

    if (!startBtn || !idleView || !activeView) return;

    let isTesting = false;
    const CONNECT_TIMEOUT_MS = 8000;

    const setProgress = (pct: number, status: string, color?: string): void => {
        if (progressFill) {
            progressFill.style.width = `${pct}%`;
            if (color) progressFill.style.backgroundColor = color;
        }
        if (statusText) statusText.textContent = status;
    };

    // 1. Locate closest physical M-Lab server via geo-DNS
    const locateNearestServer = async (): Promise<MLabServer | null> => {
        try {
            const res = await fetch('https://locate.measurementlab.net/v2/nearest/ndt/ndt7', {
                signal: AbortSignal.timeout(4000),
                cache: 'no-store'
            });

            if (res.ok) {
                const data = (await res.json()) as MLabLocateResponse;
                if (data.results && data.results.length > 0 && data.results[0]?.urls['wss:///ndt/v7/download']) {
                    return data.results[0];
                }
            }
        } catch {
            // Handled by caller
        }
        return null;
    };

    const runBenchmark = async (): Promise<void> => {
        if (isTesting) return;
        isTesting = true;

        idleView.classList.add('is-off');
        activeView.classList.remove('is-off');

        // Clear values
        if (dlVal) dlVal.textContent = '--';
        if (ulVal) ulVal.textContent = '--';
        if (pingVal) pingVal.textContent = '-- ms';
        if (jitterVal) jitterVal.textContent = '-- ms';
        if (loadedVal) loadedVal.textContent = '-- ms';
        if (streamsVal) streamsVal.textContent = '1x TCP BBR';
        if (serverVal) serverVal.textContent = 'Locating node...';

        try {
            // -------------------------------------------------------------
            // PHASE 1: LOCATE NEAREST PHYSICAL TIER-1 NODE (0% -> 20%)
            // -------------------------------------------------------------
            setProgress(10, 'Finding nearest physical test server...');
            const server = await locateNearestServer();

            if (!server) {
                throw new Error('Unable to locate nearest M-Lab server');
            }

            const serverCity = `${server.location.city}, ${server.location.country}`;
            const serverNode = server.machine.split('.')[0] ?? 'Node';
            if (serverVal) {
                serverVal.textContent = `${serverCity} (${serverNode})`;
                // The line is cut short in a narrow card
                serverVal.title = serverVal.textContent;
            }

            setProgress(20, `Connected to ${serverCity}. Running download test...`, 'var(--accent-mint)');

            // -------------------------------------------------------------
            // PHASE 2: DOWNLOAD THROUGHPUT & PHYSICAL TCP RTT (20% -> 65%)
            // -------------------------------------------------------------
            const downloadUrl = server.urls['wss:///ndt/v7/download'];
            let dlBytes = 0;
            let initialRtt: number | null = null;

            const dlDurationSec = 6; // 6-second TCP BBR saturation window
            let dlStartTime = 0;
            let dlLastAt = 0;
            let dlFrame = 0;
            const showDownload = (): void => {
                dlFrame = 0;
                const elapsedSec = (dlLastAt - dlStartTime) / 1000;
                if (elapsedSec <= 0.25) return;
                const currentMbps = ((dlBytes * 8) / (elapsedSec * 1_000_000)).toFixed(2);
                if (dlVal) dlVal.textContent = currentMbps;

                const pct = Math.min(65, 20 + Math.round((elapsedSec / dlDurationSec) * 45));
                setProgress(pct, `Download: ${currentMbps} Mbps...`, 'var(--accent-mint)');
            };

            await new Promise<void>((resolve): void => {
                const ws = new WebSocket(downloadUrl, 'net.measurementlab.ndt.v7');
                ws.binaryType = 'arraybuffer';

                let testTimer: number | undefined = window.setTimeout((): void => {
                    ws.close();
                    resolve();
                }, CONNECT_TIMEOUT_MS);

                ws.onopen = (): void => {
                    clearTimeout(testTimer);
                    dlStartTime = performance.now();
                    testTimer = window.setTimeout((): void => {
                        try {
                            ws.close();
                        } catch {
                            /* Safe */
                        }
                        resolve();
                    }, dlDurationSec * 1000);
                };

                ws.onmessage = (event: MessageEvent<ArrayBuffer | string>): void => {
                    if (typeof event.data === 'string') {
                        try {
                            const msg = JSON.parse(event.data) as NDT7ServerMessage;
                            if (msg.TCPInfo) {
                                if (msg.TCPInfo.RTT) {
                                    const rttMs = Math.round(msg.TCPInfo.RTT / 1000);
                                    if (initialRtt === null) {
                                        initialRtt = rttMs;
                                        if (pingVal) pingVal.textContent = `${rttMs} ms`;
                                    } else {
                                        if (loadedVal) loadedVal.textContent = `${rttMs} ms`;
                                    }
                                }
                                if (msg.TCPInfo.RTTVar && jitterVal) {
                                    const jitterMs = Number((msg.TCPInfo.RTTVar / 1000).toFixed(1));
                                    jitterVal.textContent = `${jitterMs} ms`;
                                }
                            }
                        } catch {
                            // Non-JSON control packet
                        }
                    } else if (event.data instanceof ArrayBuffer) {
                        dlBytes += event.data.byteLength;
                        dlLastAt = performance.now();
                        // Thousands of messages a second arrive on a fast line
                        dlFrame ||= requestAnimationFrame(showDownload);
                    }
                };

                ws.onerror = (): void => {
                    clearTimeout(testTimer);
                    resolve();
                };

                ws.onclose = (): void => {
                    clearTimeout(testTimer);
                    resolve();
                };
            });

            cancelAnimationFrame(dlFrame);
            showDownload();
            if (dlBytes === 0) throw new Error('No data received from the test server');

            // -------------------------------------------------------------
            // PHASE 3: UPLOAD THROUGHPUT & REVERSE PACKET PACE (65% -> 95%)
            // -------------------------------------------------------------
            setProgress(68, 'Download complete. Testing upload throughput...', 'var(--accent-sky)');

            const uploadUrl = server.urls['wss:///ndt/v7/upload'];
            const ulDurationSec = 5; // 5-second upload saturation window
            let ulBytesQueued = 0;
            let ulBytesSent = 0;

            await new Promise<void>((resolve): void => {
                const ws = new WebSocket(uploadUrl, 'net.measurementlab.ndt.v7');

                // 32 KB chunk for upload saturation
                const chunk = new Uint8Array(32 * 1024);
                crypto.getRandomValues(chunk.subarray(0, 512));

                let ulStartTime = 0;
                let sendInterval: number | undefined;
                let testTimer: number | undefined = window.setTimeout((): void => {
                    ws.close();
                    resolve();
                }, CONNECT_TIMEOUT_MS);

                ws.onopen = (): void => {
                    clearTimeout(testTimer);
                    ulStartTime = performance.now();

                    sendInterval = window.setInterval((): void => {
                        // Once closing, send() no longer sends but still adds to bufferedAmount
                        while (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < 512 * 1024) {
                            ws.send(chunk);
                            ulBytesQueued += chunk.byteLength;
                        }
                        // What still waits in the buffer has not been uploaded yet
                        ulBytesSent = ulBytesQueued - ws.bufferedAmount;

                        const elapsedSec = (performance.now() - ulStartTime) / 1000;
                        if (elapsedSec > 0.25) {
                            const currentUlMbps = ((ulBytesSent * 8) / (elapsedSec * 1_000_000)).toFixed(2);
                            if (ulVal) ulVal.textContent = currentUlMbps;

                            const pct = Math.min(95, 68 + Math.round((elapsedSec / ulDurationSec) * 27));
                            setProgress(pct, `Upload: ${currentUlMbps} Mbps...`, 'var(--accent-sky)');
                        }
                    }, 20);

                    testTimer = window.setTimeout((): void => {
                        clearInterval(sendInterval);
                        try {
                            ws.close();
                        } catch {
                            /* Safe */
                        }
                        resolve();
                    }, ulDurationSec * 1000);
                };

                ws.onerror = (): void => {
                    clearInterval(sendInterval);
                    clearTimeout(testTimer);
                    resolve();
                };

                ws.onclose = (): void => {
                    clearInterval(sendInterval);
                    clearTimeout(testTimer);
                    resolve();
                };
            });

            // -------------------------------------------------------------
            // PHASE 4: FINAL RECONCILIATION & STABILIZATION (100%)
            // -------------------------------------------------------------
            if (ulBytesSent > 0) {
                setProgress(100, `Benchmark complete · Node: ${serverCity}`, 'var(--accent-emerald)');
            } else {
                setProgress(100, 'Download finished, but the upload test could not connect', 'var(--accent-amber)');
            }
        } catch {
            if (serverVal) serverVal.textContent = 'Unavailable';
            setProgress(
                100,
                'Could not run the test: the server did not answer, or a blocker or network stopped it',
                'var(--accent-amber)'
            );
        } finally {
            isTesting = false;
        }
    };

    startBtn.addEventListener('click', (): void => {
        void runBenchmark();
    });

    retestBtn?.addEventListener('click', (): void => {
        void runBenchmark();
    });
}

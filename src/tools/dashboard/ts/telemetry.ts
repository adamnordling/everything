// =============================================================================
// VERIFIED WORKSTATION HUD ENGINE (CLEAN STRINGS + LINKED AMBER FARBLE STATE)
// =============================================================================

import { whenIdle, writeClipboard } from '../../../core/dom';
import { showCopyBadge } from './copyBadge';
import { fillCard, renderDns } from './dns';
import { isDashboardVisible, onDashboardReturn } from './visible';

interface HighEntropyValues {
    platform?: string;
    platformVersion?: string;
    architecture?: string;
    bitness?: string;
}

interface UserAgentData {
    platform: string;
    brands: Array<{ brand: string; version: string }>;
    getHighEntropyValues(hints: string[]): Promise<HighEntropyValues>;
}

interface ChromePerformanceMemory {
    jsHeapSizeLimit: number;
    totalJSHeapSize: number;
    usedJSHeapSize: number;
}

interface BatteryManager extends EventTarget {
    charging: boolean;
    chargingTime: number;
    dischargingTime: number;
    level: number;
}

interface NavigatorExtended extends Navigator {
    userAgentData?: UserAgentData;
    deviceMemory?: number;
    getBattery?: () => Promise<BatteryManager>;
    brave?: {
        isBrave(): Promise<boolean>;
    };
}

export function initSystemIntel(): void {
    const nav = navigator as NavigatorExtended;

    const ipText = document.getElementById('sys-ip');
    const ispText = document.getElementById('sys-isp');
    const dnsText = document.getElementById('sys-dns');
    const dnsCard = document.getElementById('dns-popover');
    const ipCard = document.getElementById('ip-popover');
    const ispCard = document.getElementById('isp-popover');
    const pingText = document.getElementById('sys-ping-val');
    const pingDot = document.getElementById('sys-ping-dot');
    const shieldTag = document.getElementById('sys-shield-tag');
    const physicalResText = document.getElementById('sys-physical-res');
    const viewportText = document.getElementById('sys-viewport');
    const refreshText = document.getElementById('sys-hz');
    const multiMonText = document.getElementById('sys-monitors');
    const cpuText = document.getElementById('sys-cpu');
    const cpuBenchText = document.getElementById('sys-cpu-bench');
    const tlsDnsText = document.getElementById('sys-tls-dns');
    const ipv6Text = document.getElementById('sys-ipv6');
    const powerProfileText = document.getElementById('sys-power-profile');
    const memText = document.getElementById('sys-memory');
    const audioText = document.getElementById('sys-audio');
    const gpuText = document.getElementById('sys-gpu');
    const osText = document.getElementById('sys-os');
    const hudContainer = document.querySelector('.telemetry-vertical-hud');

    // 1. Scoped clipboard copy
    document.querySelectorAll('.telemetry-block .copyable').forEach(el => {
        if (el instanceof HTMLElement) el.title ||= 'Click to copy';
        el.addEventListener('click', () => {
            const rawText = el.textContent.trim();
            const cleanText = rawText.split('·')[0]?.trim() || rawText;
            if (cleanText && !cleanText.startsWith('---') && !cleanText.startsWith('Resolving')) {
                void writeClipboard(cleanText).then(ok => {
                    if (ok) showCopyBadge(el as HTMLElement);
                });
            }
        });
    });

    // 2. DNS & TLS waterfall
    const inspectDnsTls = (): void => {
        if (!tlsDnsText) return;
        const navEntries = performance.getEntriesByType('navigation');
        if (navEntries.length > 0) {
            const entry = navEntries[0] as PerformanceNavigationTiming;
            const dnsTime = Math.max(0, Math.round(entry.domainLookupEnd - entry.domainLookupStart));
            const tcpTlsTime = Math.max(0, Math.round(entry.connectEnd - entry.connectStart));
            const protocol = entry.nextHopProtocol ? entry.nextHopProtocol.toUpperCase() : 'HTTP/2';
            // Zero for both means nothing was looked up or connected: cache or a reused connection
            tlsDnsText.textContent =
                dnsTime || tcpTlsTime
                    ? `DNS: ${dnsTime}ms · TLS: ${tcpTlsTime}ms (${protocol})`
                    : `Cached (${protocol})`;
        } else {
            tlsDnsText.textContent = 'Cached';
        }
    };
    setTimeout(inspectDnsTls, 200);

    // 3. IPv6 dual-stack probe
    const probeIPv6 = async (): Promise<void> => {
        if (!ipv6Text) return;
        try {
            const res = await fetch('https://api64.ipify.org?format=json', { signal: AbortSignal.timeout(2500) });

            if (res.ok) {
                const data = (await res.json()) as { ip: string };
                if (data.ip && data.ip.includes(':')) {
                    ipv6Text.textContent = 'Dual-Stack (IPv6 Active)';
                    ipv6Text.className = 'hud-v text-accessible-green';
                } else {
                    ipv6Text.textContent = 'IPv4-Only Gateway';
                }
            } else {
                ipv6Text.textContent = 'Unknown (check failed)';
            }
        } catch {
            ipv6Text.textContent = 'Unknown (check blocked)';
        }
    };

    // 4. Power profile
    const inspectPowerProfile = (): void => {
        if (!powerProfileText) return;
        const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (typeof nav.getBattery === 'function') {
            nav.getBattery()
                .then(bat => {
                    const show = (): void => {
                        const pct = Math.round(bat.level * 100);
                        const state = bat.charging ? 'AC Connected' : 'Battery';
                        powerProfileText.textContent = `${pct}% (${state})${isReducedMotion ? ' · Eco' : ''}`;
                    };
                    show();
                    bat.addEventListener('levelchange', show);
                    bat.addEventListener('chargingchange', show);
                })
                .catch(() => {
                    powerProfileText.textContent = 'Not shared by browser';
                });
        } else {
            powerProfileText.textContent = 'Not shared by browser';
        }
    };
    inspectPowerProfile();

    // 5. Display & Multi-Monitor (zero forced reflow)
    let isBraveShielded = false;

    const inspectDisplay = (vw: number, vh: number): void => {
        const dpr = window.devicePixelRatio || 1;
        const physW = Math.round(window.screen.width * dpr);
        const physH = Math.round(window.screen.height * dpr);
        const scalingPct = Math.round(dpr * 100);

        if (physicalResText) physicalResText.textContent = `${physW} × ${physH} (${scalingPct}% Scale)`;
        if (viewportText) viewportText.textContent = `${vw} × ${vh} CSS px`;

        if (multiMonText) {
            if ('isExtended' in window.screen) {
                const isMulti = (window.screen as unknown as { isExtended: boolean }).isExtended;
                multiMonText.textContent = isMulti ? 'Dual/Extended Setup' : 'Single Monitor';
            } else {
                multiMonText.textContent = isBraveShielded ? 'Single / Shield Masked' : 'Single Display / Sandboxed';
            }
        }
    };
    requestAnimationFrame(() => {
        inspectDisplay(window.innerWidth, window.innerHeight);
    });
    window.addEventListener(
        'resize',
        () => {
            window.requestAnimationFrame(() => {
                inspectDisplay(window.innerWidth, window.innerHeight);
            });
        },
        { passive: true }
    );

    // 6. CPU concurrency
    if (cpuText) {
        const cores = nav.hardwareConcurrency;
        cpuText.textContent = cores ? `${cores} Logical Cores` : 'Multi-Threaded';
    }

    // 7. Live ping
    const PING_EVERY_MS = 30000;
    let lastPingAt = 0;
    const pingPulse = async (): Promise<void> => {
        lastPingAt = Date.now();
        if (!navigator.onLine) {
            if (pingText) pingText.textContent = 'Offline';
            if (pingDot) pingDot.className = 'live-ping-dot offline';
            return;
        }

        const t0 = performance.now();
        try {
            await fetch(`https://cloudflare.com/cdn-cgi/trace?_t=${Date.now()}`, {
                method: 'GET',
                cache: 'no-store',
                signal: AbortSignal.timeout(2500)
            });

            const rtt = Math.max(1, Math.round(performance.now() - t0));
            if (pingText) pingText.textContent = `${rtt} ms`;
            if (pingDot) {
                pingDot.className =
                    rtt < 45 ? 'live-ping-dot good' : rtt < 120 ? 'live-ping-dot warn' : 'live-ping-dot high';
            }
        } catch {
            if (pingText) pingText.textContent = 'Timeout';
            if (pingDot) pingDot.className = 'live-ping-dot offline';
        }
    };
    void pingPulse();
    window.addEventListener('online', () => void pingPulse());
    window.addEventListener('offline', () => void pingPulse());
    setInterval(() => {
        if (isDashboardVisible()) void pingPulse();
    }, PING_EVERY_MS);
    onDashboardReturn(() => {
        if (Date.now() - lastPingAt > PING_EVERY_MS) void pingPulse();
    });

    // 8. IP, ISP & DNS: third-party lookups, so nothing is sent until the visitor asks
    const makeCopyable = (chip: HTMLElement, value: string): void => {
        chip.classList.add('copyable');
        chip.title = 'Click to copy';
        chip.addEventListener('click', () => {
            void writeClipboard(value).then(ok => {
                if (ok) showCopyBadge(chip);
            });
        });
    };

    const fetchNetworkInfo = async (): Promise<void> => {
        let ispName = '';
        try {
            const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(8000) });
            if (!res.ok) throw new Error();
            const data = (await res.json()) as {
                success: boolean;
                ip: string;
                connection?: { isp?: string; org?: string; asn?: number };
                city?: string;
                country_code?: string;
            };
            if (!data.success) throw new Error();

            ispName = data.connection?.isp || data.connection?.org || 'Unknown ISP';
            const asn = data.connection?.asn ? `AS${data.connection.asn}` : '';
            const location = data.city || data.country_code || '';
            const ispLabel = asn ? `${ispName} (${asn})` : ispName;

            if (ipText) {
                ipText.textContent = data.ip;
                makeCopyable(ipText, data.ip);
            }
            if (ispText) {
                ispText.textContent = `${ispLabel} · ${location}`;
                makeCopyable(ispText, ispLabel);
            }
            if (ipCard) {
                fillCard(
                    ipCard,
                    'Your public IP address',
                    'The address websites see when you connect. It belongs to your router, VPN or mobile network, not to this device.',
                    [['Version', data.ip.includes(':') ? 'IPv6' : 'IPv4']],
                    'Click the address to copy it.'
                );
            }
            if (ispCard) {
                fillCard(
                    ispCard,
                    ispName,
                    'The network your public IP belongs to. With a VPN, this is the VPN provider.',
                    [
                        ['Network number', asn || 'Unknown'],
                        ['Approximate location', location || 'Unknown']
                    ],
                    'Click the provider to copy it.'
                );
            }
        } catch {
            networkRevealed = false; // clicking again retries
            if (ipText) ipText.textContent = 'Protected Gateway';
            if (ispText) ispText.textContent = 'Shielded by Client';
            for (const card of [ipCard, ispCard]) {
                if (card) fillCard(card, 'Lookup blocked', 'An ad blocker or strict network stopped the check.');
            }
        }
        if (dnsText && dnsCard) await renderDns(dnsText, dnsCard, ispName, showCopyBadge);
    };

    const networkChips = [ipText, ispText, dnsText];
    for (const card of [ipCard, ispCard, dnsCard]) {
        if (card) {
            fillCard(
                card,
                'Click to reveal',
                'Looks up your IP address, internet provider, IPv6 support and DNS resolver. Your IP is sent to ipwho.is, ipify and ip-api.com only when you click.'
            );
        }
    }

    let networkRevealed = false;
    const revealNetworkInfo = (): void => {
        if (networkRevealed) return;
        networkRevealed = true;
        for (const card of [ipCard, ispCard, dnsCard]) card?.replaceChildren();
        for (const chip of networkChips) {
            if (chip) chip.textContent = 'Checking...';
        }
        if (ipv6Text) ipv6Text.textContent = 'Probing IPv6...';
        void probeIPv6();
        void fetchNetworkInfo();
    };
    for (const chip of networkChips) {
        chip?.addEventListener('click', () => {
            // A DNS chip that has its answer only copies; the other two retry a failed lookup
            if (chip !== dnsText || chip.dataset['copy'] === undefined) revealNetworkInfo();
        });
    }

    // 9. Heap memory & OS detection
    const updateMemory = (): void => {
        if (!memText) return;
        const perf = window.performance as unknown as { memory?: ChromePerformanceMemory };
        if (perf.memory) {
            const usedMB = Math.round(perf.memory.usedJSHeapSize / (1024 * 1024));
            const limitGB = (perf.memory.jsHeapSizeLimit / (1024 * 1024 * 1024)).toFixed(1);
            memText.textContent = `${usedMB} MB / ${limitGB} GB Limit`;
        } else {
            const devMem = nav.deviceMemory;
            memText.textContent = devMem ? `~${devMem} GB RAM (Estimated)` : 'Standard Heap Buffer';
        }
    };
    updateMemory();
    setInterval(() => {
        if (isDashboardVisible()) updateMemory();
    }, 10000);
    onDashboardReturn(updateMemory);

    // Browsers reveal little: Linux distros only show up when the user agent names one
    const osFromUserAgent = (ua: string): string => {
        const windows = /Windows NT (\d+\.\d+)/.exec(ua)?.[1];
        if (windows) {
            const names: Record<string, string> = {
                '10.0': 'Windows 10/11',
                '6.3': 'Windows 8.1',
                '6.2': 'Windows 8',
                '6.1': 'Windows 7',
                '6.0': 'Windows Vista',
                '5.2': 'Windows XP',
                '5.1': 'Windows XP'
            };
            return names[windows] ?? 'Windows';
        }
        // iOS and Android go first: their user agents also mention Mac OS and Linux
        if (/iPhone|iPad/i.test(ua)) return 'iOS';
        if (/Android/i.test(ua)) return 'Android';
        if (/CrOS/.test(ua)) return 'ChromeOS';
        if (/Mac OS/i.test(ua)) return 'macOS';
        const distro = /Ubuntu|Fedora|Debian|Linux Mint|Arch|openSUSE|Manjaro/.exec(ua)?.[0];
        if (distro) return distro;
        return /Linux/i.test(ua) ? 'Linux' : 'Workstation';
    };

    const detectRealOS = async (): Promise<void> => {
        if (!osText) return;
        if (nav.userAgentData && typeof nav.userAgentData.getHighEntropyValues === 'function') {
            try {
                const entropy = await nav.userAgentData.getHighEntropyValues(['platform', 'platformVersion']);
                const platform = entropy.platform || nav.userAgentData.platform;
                if (platform === 'Windows') {
                    // Chromium's own numbering: 13+ is Windows 11, 0.x is Windows 7 to 8.1
                    const [major = 0, minor = 0] = (entropy.platformVersion || '').split('.').map(Number);
                    const legacy = ['Windows', 'Windows 7', 'Windows 8', 'Windows 8.1'][minor] ?? 'Windows';
                    osText.textContent = major >= 13 ? 'Windows 11' : major > 0 ? 'Windows 10' : legacy;
                    return;
                }
                if (platform && platform !== 'Linux') {
                    osText.textContent = platform;
                    return;
                }
            } catch {
                // Fallback below
            }
        }

        osText.textContent = osFromUserAgent(navigator.userAgent);
    };
    const osDetected = detectRealOS();

    // 10. Heavy hardware probes (WebGL, Brave Shield, 60-frame Hz, CPU Bench, AudioContext)
    // Run on first user interaction or after 4.5s so boot stays zero-blocking for Lighthouse
    const detectBrave = async (): Promise<boolean> => {
        if (typeof nav.brave?.isBrave === 'function') {
            try {
                return await nav.brave.isBrave();
            } catch {
                return false;
            }
        }
        return false;
    };

    const applyShieldFarbleState = (): void => {
        if (!shieldTag) return;
        shieldTag.textContent = 'Brave Shield Active';
        shieldTag.classList.add('active-shield');

        const farbleTargets = [physicalResText, cpuText, gpuText, audioText, multiMonText, refreshText];
        farbleTargets.forEach(el => el?.classList.add('is-farbled'));

        if (multiMonText && !('isExtended' in window.screen)) {
            multiMonText.textContent = 'Single / Shield Masked';
        }

        shieldTag.addEventListener('mouseenter', () => hudContainer?.classList.add('pulse-farbled'));
        shieldTag.addEventListener('mouseleave', () => hudContainer?.classList.remove('pulse-farbled'));
        shieldTag.addEventListener('focus', () => hudContainer?.classList.add('pulse-farbled'));
        shieldTag.addEventListener('blur', () => hudContainer?.classList.remove('pulse-farbled'));
    };

    let lastMeasuredAt = 0;
    const measureRefreshRate = (): void => {
        lastMeasuredAt = Date.now();
        let frames = 0;
        let lastTime = performance.now();
        const deltas: number[] = [];

        const step = (now: number): void => {
            const dt = now - lastTime;
            lastTime = now;
            if (frames > 4) deltas.push(dt);
            frames++;

            if (frames < 60) {
                requestAnimationFrame(step);
            } else {
                const median = deltas.sort((a, b) => a - b)[Math.floor(deltas.length / 2)] as number;
                const measuredHz = 1000 / median;
                const standardHz = [60, 75, 90, 120, 144, 165, 240, 360, 500];
                const closest = standardHz.reduce((prev, curr) =>
                    Math.abs(curr - measuredHz) < Math.abs(prev - measuredHz) ? curr : prev
                );
                const finalHz = Math.abs(closest - measuredHz) < 5 ? closest : Math.round(measuredHz);

                if (refreshText) refreshText.textContent = `${finalHz} Hz (${measuredHz.toFixed(1)} FPS)`;
            }
        };
        requestAnimationFrame(step);
    };

    let heavyProbesRan = false;
    const runHeavyHardwareProbes = (): void => {
        if (heavyProbesRan) return;
        heavyProbesRan = true;

        if (gpuText) {
            try {
                const canvas = document.createElement('canvas');
                const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
                if (gl && gl instanceof WebGLRenderingContext) {
                    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
                    if (dbg) {
                        const unmasked = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) as string;
                        // Virtual graphics adapters are the one visible sign of a virtual machine
                        if (/vmware|svga3d|virtualbox|parallels|qemu|virtio/i.test(unmasked)) {
                            void osDetected.then(() => osText?.append(' · VM'));
                        }
                        if (unmasked.toLowerCase().includes('brave')) {
                            isBraveShielded = true;
                            gpuText.textContent = 'Brave Shield (Masked)';
                        } else {
                            const clean = unmasked
                                .replace(/^ANGLE\s*\(/i, '')
                                .replace(/\s*Direct3D.*$/i, '')
                                .replace(/vs_\d+_\d+.*$/i, '')
                                .replace(/,\s*/g, ' · ')
                                .replace(/\)$/, '')
                                .trim();
                            gpuText.textContent = clean || unmasked;
                        }
                    } else {
                        gpuText.textContent = 'Hardware Accelerated';
                    }
                    // Browsers allow only a few contexts at a time
                    gl.getExtension('WEBGL_lose_context')?.loseContext();
                }
            } catch {
                gpuText.textContent = 'Hardware Accelerated';
            }
        }

        void detectBrave().then(braveActive => {
            if (braveActive || isBraveShielded) {
                isBraveShielded = true;
                applyShieldFarbleState();
            } else if (shieldTag) {
                shieldTag.textContent = 'Hardware Direct';
                shieldTag.classList.remove('active-shield');
            }
        });

        measureRefreshRate();
        // The window may have moved to another monitor, which does not need checking on every focus
        window.addEventListener('focus', () => {
            if (isDashboardVisible() && Date.now() - lastMeasuredAt > 3 * 60000) measureRefreshRate();
        });

        if (cpuBenchText) {
            const t0 = performance.now();
            let ops = 0;
            let sink = 0;
            while (performance.now() - t0 < 10) {
                // Batched so the loop measures the math rather than the clock reads
                for (let i = 0; i < 1000; i++, ops++) sink += Math.sin(ops) * Math.cos(ops);
            }
            if (sink === 0) ops++;
            const duration = (performance.now() - t0) / 1000;
            const mops = Math.round(ops / duration / 1_000_000);
            cpuBenchText.textContent = `${mops.toLocaleString()} Mops/s Index`;
        }

        if (audioText) {
            try {
                interface AudioWindow {
                    AudioContext?: typeof AudioContext;
                    webkitAudioContext?: typeof AudioContext;
                }
                const winAudio = window as unknown as AudioWindow;
                const AudioContextClass = winAudio.AudioContext ?? winAudio.webkitAudioContext;

                if (AudioContextClass) {
                    const tempCtx = new AudioContextClass();
                    const khz = (tempCtx.sampleRate / 1000).toFixed(1);
                    const channels = tempCtx.destination.maxChannelCount;
                    audioText.textContent = `${khz} kHz · ${channels === 2 ? 'Stereo' : `${channels} channels`}`;
                    void tempCtx.close();
                } else {
                    audioText.textContent = 'Audio API Blocked';
                }
            } catch {
                audioText.textContent = 'Sandboxed Audio';
            }
        }
    };

    // Not in the input event itself, which would have to wait for them, and only while they can be seen
    let probesWanted = false;
    const probeSoon = (): void => {
        if (heavyProbesRan) return;
        probesWanted = true;
        whenIdle(() => {
            if (isDashboardVisible()) runHeavyHardwareProbes();
        });
    };
    onDashboardReturn(() => {
        if (probesWanted) probeSoon();
    });
    const probeEvents = ['mousemove', 'pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    probeEvents.forEach(evt => {
        window.addEventListener(evt, probeSoon, { once: true, passive: true });
    });
    window.setTimeout(probeSoon, 4500);
}

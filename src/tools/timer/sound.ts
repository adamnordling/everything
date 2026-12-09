export type SoundId = 'chime' | 'beep' | 'bell' | 'digital' | 'soft';

export const SOUND_LABELS: Record<SoundId, string> = {
    chime: 'Chime',
    bell: 'Bell',
    beep: 'Beep',
    digital: 'Digital alarm',
    soft: 'Soft'
};

interface Note {
    freq: number;
    at: number;
    dur: number;
    type: OscillatorType;
    gain?: number;
}

const PATTERNS: Record<SoundId, { length: number; notes: Note[] }> = {
    chime: {
        length: 1.6,
        notes: [
            { freq: 1046.5, at: 0, dur: 0.9, type: 'sine' },
            { freq: 1318.5, at: 0.18, dur: 0.9, type: 'sine' },
            { freq: 1568, at: 0.36, dur: 1.1, type: 'sine' }
        ]
    },
    bell: {
        length: 2.4,
        notes: [
            { freq: 660, at: 0, dur: 2.2, type: 'sine' },
            { freq: 1320, at: 0, dur: 1.4, type: 'sine', gain: 0.3 },
            { freq: 1980, at: 0, dur: 0.9, type: 'sine', gain: 0.15 }
        ]
    },
    beep: {
        length: 1.2,
        notes: [0, 0.3, 0.6].map(at => ({ freq: 880, at, dur: 0.16, type: 'square' as const, gain: 0.5 }))
    },
    digital: {
        length: 1.4,
        notes: [0, 0.2, 0.4, 0.6, 0.8, 1.0].map((at, i) => ({
            freq: i % 2 === 0 ? 1000 : 1400,
            at,
            dur: 0.14,
            type: 'square' as const,
            gain: 0.45
        }))
    },
    soft: {
        length: 2,
        notes: [
            { freq: 440, at: 0, dur: 1.1, type: 'triangle' },
            { freq: 523.25, at: 0.35, dur: 1.4, type: 'triangle' }
        ]
    }
};

type AudioCtor = typeof AudioContext;

export interface Alarm {
    /** Create/resume the audio context. Must be called from a user gesture at least once. */
    prime: () => void;
    /** Plays the pattern `repeats` times (0 = until stopped). Returns a stop function. */
    play: (id: SoundId, volume: number, repeats: number) => () => void;
}

export function createAlarm(): Alarm {
    let ctx: AudioContext | null = null;

    const getCtx = (): AudioContext | null => {
        if (!ctx) {
            const legacy = (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
            const Ctor = (window as unknown as { AudioContext?: AudioCtor }).AudioContext ?? legacy;
            if (!Ctor) return null;
            ctx = new Ctor();
        }
        return ctx;
    };

    return {
        prime: (): void => {
            const c = getCtx();
            if (c?.state === 'suspended') void c.resume();
        },
        play: (id, volume, repeats): (() => void) => {
            const c = getCtx();
            if (!c) return () => undefined;
            if (c.state === 'suspended') void c.resume();

            const master = c.createGain();
            master.gain.value = Math.max(0, Math.min(1, volume)) * 0.6;
            master.connect(c.destination);
            const pattern = PATTERNS[id];
            const oscillators: OscillatorNode[] = [];
            let timer: number | undefined;
            let played = 0;
            let stopped = false;

            const once = (): void => {
                const t0 = c.currentTime + 0.02;
                for (const n of pattern.notes) {
                    const osc = c.createOscillator();
                    const g = c.createGain();
                    osc.type = n.type;
                    osc.frequency.value = n.freq;
                    const peak = n.gain ?? 1;
                    g.gain.setValueAtTime(0.0001, t0 + n.at);
                    g.gain.exponentialRampToValueAtTime(peak, t0 + n.at + 0.015);
                    g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.at + n.dur);
                    osc.connect(g).connect(master);
                    osc.start(t0 + n.at);
                    osc.stop(t0 + n.at + n.dur + 0.05);
                    oscillators.push(osc);
                }
                played++;
                if (repeats === 0 || played < repeats) {
                    timer = window.setTimeout(once, (pattern.length + 0.4) * 1000);
                }
            };

            once();
            return (): void => {
                if (stopped) return;
                stopped = true;
                window.clearTimeout(timer);
                master.gain.setTargetAtTime(0, c.currentTime, 0.02);
                window.setTimeout(() => {
                    oscillators.forEach(o => {
                        try {
                            o.stop();
                        } catch {
                            // Already stopped.
                        }
                    });
                    master.disconnect();
                }, 120);
            };
        }
    };
}

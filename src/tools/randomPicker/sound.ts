/** Tiny synthesized sound effects. No audio files. */

let ctx: AudioContext | null = null;
export const soundState = { muted: true };

function get(): AudioContext | null {
    if (soundState.muted) return null;
    if (!ctx) {
        const legacy = (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        const Ctor = (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ?? legacy;
        if (!Ctor) return null;
        ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0): void {
    const c = get();
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
}

function noise(dur: number, gain: number, delay = 0): void {
    const c = get();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = gain;
    src.buffer = buf;
    src.connect(g).connect(c.destination);
    src.start(c.currentTime + delay);
}

export const sfx = {
    prime: (): void => void get(),
    tick: (): void => {
        tone(1400, 0.03, 'square', 0.05);
    },
    click: (): void => {
        noise(0.04, 0.25);
    },
    rattle: (): void => {
        for (let i = 0; i < 7; i++) noise(0.045, 0.18, i * 0.11 + Math.random() * 0.03);
    },
    thud: (): void => {
        tone(110, 0.14, 'sine', 0.5);
    },
    ding: (): void => {
        tone(880, 0.5, 'sine', 0.25);
        tone(1320, 0.7, 'sine', 0.18, 0.08);
    },
    win: (): void => {
        [523, 659, 784, 1047].forEach((f, i) => {
            tone(f, 0.35, 'triangle', 0.22, i * 0.1);
        });
    },
    flip: (): void => {
        tone(2200, 0.1, 'sine', 0.12);
        tone(3000, 0.08, 'sine', 0.08, 0.05);
    }
};

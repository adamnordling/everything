import { copyText, req } from '../../core/dom';
import { button, el } from '../randomizer/ui';
import { randInt, shuffle } from '../randomizer/rng';
import { bytesToHex, utf8Bytes } from './codec';
import { WORDS } from './words';

const SETS = {
    lower: 'abcdefghijklmnopqrstuvwxyz',
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.?/'
};
const AMBIGUOUS = /[Il1O0o]/g;
const COMMON = [
    'password',
    '123456',
    '12345678',
    'qwerty',
    'abc123',
    'letmein',
    'welcome',
    'admin',
    'iloveyou',
    'monkey',
    'dragon',
    'football',
    'baseball',
    'master',
    'sunshine',
    'princess',
    'login',
    'passw0rd',
    'trustno1',
    'starwars'
];
const WALKS = ['qwerty', 'asdfgh', 'zxcvbn', 'qazwsx', '1qaz2wsx'];

interface PwOptions {
    length: number;
    lower: boolean;
    upper: boolean;
    digits: boolean;
    symbols: boolean;
    clear: boolean;
}

const pick = (s: string): string => s.charAt(randInt(s.length));

export function generatePassword(o: PwOptions): { value: string; bits: number } {
    const sets = (['lower', 'upper', 'digits', 'symbols'] as const)
        .filter(k => o[k])
        .map(k => (o.clear ? SETS[k].replace(AMBIGUOUS, '') : SETS[k]));
    const pool = sets.join('');
    if (pool.length === 0) return { value: '', bits: 0 };
    const chars = sets.map(pick); // at least one from every chosen set
    while (chars.length < o.length) chars.push(pick(pool));
    return { value: shuffle(chars).slice(0, o.length).join(''), bits: o.length * Math.log2(pool.length) };
}

export function generatePassphrase(
    words: number,
    sep: string,
    capitalize: boolean,
    number: boolean
): { value: string; bits: number } {
    const picked = Array.from({ length: words }, () => WORDS.at(randInt(WORDS.length)) ?? '');
    const parts = picked.map(w => (capitalize ? w.charAt(0).toUpperCase() + w.slice(1) : w));
    let bits = words * Math.log2(WORDS.length);
    if (number) {
        parts.push(String(randInt(100)).padStart(2, '0'));
        bits += Math.log2(100);
    }
    return { value: parts.join(sep), bits };
}

/** Rough strength estimate: character pool size times length, minus common weaknesses. */
export function estimate(pw: string): { bits: number; notes: string[] } {
    const notes: string[] = [];
    if (!pw) return { bits: 0, notes };
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/\d/.test(pw)) pool += 10;
    if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
    let bits = pw.length * Math.log2(Math.max(pool, 2));
    const lower = pw.toLowerCase();
    if (COMMON.some(c => lower.includes(c))) {
        bits = Math.min(bits, 14);
        notes.push('Contains a very common password. Attackers try these first.');
    }
    if (new Set(pw).size <= Math.max(2, pw.length / 4)) {
        bits *= 0.4;
        notes.push('Mostly repeated characters.');
    }
    if (WALKS.some(w => lower.includes(w))) {
        bits -= 15;
        notes.push('Contains a keyboard pattern.');
    }
    if (/(?:abc|bcd|cde|def|123|234|345|456|567|678|789)/i.test(pw)) {
        bits -= 8;
        notes.push('Contains an ascending sequence.');
    }
    if (/(?:19|20)\d{2}$/.test(pw)) {
        bits -= 12;
        notes.push('Ends in a year, which is easy to guess.');
    }
    if (pw.length < 12) notes.push('Shorter than 12 characters. Length matters most.');
    return { bits: Math.max(bits, 1), notes };
}

export function strengthLabel(bits: number): { label: string; tone: 'bad' | 'warn' | 'ok' } {
    if (bits < 36) return { label: 'Very weak', tone: 'bad' };
    if (bits < 50) return { label: 'Weak', tone: 'bad' };
    if (bits < 64) return { label: 'Fair', tone: 'warn' };
    if (bits < 80) return { label: 'Strong', tone: 'ok' };
    return { label: 'Very strong', tone: 'ok' };
}

/** Average time to guess at 10 billion tries per second (a fast offline attack on a weak hash). */
export function crackTime(bits: number): string {
    const seconds = 2 ** (bits - 1) / 1e10;
    if (seconds < 1) return 'instantly';
    const units: Array<[string, number]> = [
        ['second', 60],
        ['minute', 60],
        ['hour', 24],
        ['day', 365],
        ['year', 100]
    ];
    let v = seconds;
    for (const [name, size] of units) {
        if (v < size) return `${Math.round(v)} ${name}${Math.round(v) === 1 ? '' : 's'}`;
        v /= size;
    }
    return v > 1e6 ? 'longer than the age of the universe' : `${Math.round(v)} centuries`;
}

async function leakCount(pw: string): Promise<number> {
    const hash = bytesToHex(
        new Uint8Array(await crypto.subtle.digest('SHA-1', utf8Bytes(pw).slice().buffer))
    ).toUpperCase();
    const res = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store'
    });
    if (!res.ok) throw new Error('The breach service did not answer.');
    const suffix = hash.slice(5);
    for (const line of (await res.text()).split('\n')) {
        const [s = '', n = '0'] = line.trim().split(':');
        if (s === suffix) return Number(n);
    }
    return 0;
}

function meter(bits: number): HTMLElement {
    const s = strengthLabel(bits);
    const wrap = el('div', 'tk-meter');
    const track = el('div', 'tk-bar');
    const fill = el('div', `tk-bar-fill tk-fill-${s.tone}`);
    fill.style.width = `${Math.min(100, (bits / 100) * 100)}%`;
    track.appendChild(fill);
    wrap.append(
        track,
        el('span', `tk-pill tk-${s.tone}`, `${s.label} · ${Math.round(bits)} bits`),
        el('span', 'tk-sub', `Guessed in about ${crackTime(bits)} at 10 billion tries per second`)
    );
    return wrap;
}

export function mountPasswords(host: HTMLElement): void {
    host.innerHTML = `
        <div class="tool-tabs" id="tk-pw-tabs">
            <button type="button" data-m="password" class="active">Password</button>
            <button type="button" data-m="phrase">Passphrase</button>
            <button type="button" data-m="check">Check a password</button>
        </div>
        <div class="tk-card" data-pm="password">
            <div class="tk-row">
                <label class="tk-label" for="tk-pw-len">LENGTH <span id="tk-pw-len-val" class="font-mono"></span></label>
                <input id="tk-pw-len" type="range" min="8" max="64" value="20" class="tk-range" />
            </div>
            <div class="tk-row" id="tk-pw-sets"></div>
            <div id="tk-pw-out" class="tk-stack"></div>
            <div class="tk-actions" id="tk-pw-actions"></div>
        </div>
        <div class="tk-card" data-pm="phrase" hidden>
            <div class="tk-row">
                <label class="tk-label" for="tk-ph-n">WORDS <span id="tk-ph-n-val" class="font-mono"></span></label>
                <input id="tk-ph-n" type="range" min="3" max="10" value="5" class="tk-range" />
                <label class="tk-label" for="tk-ph-sep">SEPARATOR</label>
                <select id="tk-ph-sep" class="tk-select"><option value="-">-</option><option value=" ">space</option><option value=".">.</option><option value="_">_</option><option value="">none</option></select>
            </div>
            <div class="tk-row" id="tk-ph-opts"></div>
            <div id="tk-ph-out" class="tk-stack"></div>
            <div class="tk-actions" id="tk-ph-actions"></div>
            <p class="tk-hint" id="tk-ph-note"></p>
        </div>
        <div class="tk-card" data-pm="check" hidden>
            <div class="tk-head"><h3>How strong is it?</h3><span class="tk-sub">Analysed in this tab. The password is never sent anywhere unless you press the breach check.</span></div>
            <input id="tk-chk-in" type="password" class="tk-field font-mono" autocomplete="off" spellcheck="false" placeholder="Type or paste a password" />
            <label class="tk-check"><input type="checkbox" id="tk-chk-show" /> Show it</label>
            <div id="tk-chk-out" class="tk-stack"></div>
            <div class="tk-actions" id="tk-chk-actions"></div>
            <div id="tk-chk-leak"></div>
            <p class="tk-hint">Breach check: your browser sends only the first 5 characters of the password's SHA-1 hash to Have I Been Pwned and compares the rest locally (k-anonymity), so the service never learns the password.</p>
        </div>`;

    const showMode = (m: string): void => {
        host.querySelectorAll<HTMLButtonElement>('#tk-pw-tabs button').forEach(b =>
            b.classList.toggle('active', b.dataset['m'] === m)
        );
        host.querySelectorAll<HTMLElement>('[data-pm]').forEach(p => (p.hidden = p.dataset['pm'] !== m));
    };
    host.querySelectorAll<HTMLButtonElement>('#tk-pw-tabs button').forEach(b => {
        b.addEventListener('click', () => {
            showMode(b.dataset['m'] ?? 'password');
        });
    });

    const makeToggle = (
        hostEl: HTMLElement,
        label: string,
        checked: boolean,
        onChange: () => void
    ): HTMLInputElement => {
        const l = el('label', 'tk-check');
        const cb = el('input');
        cb.type = 'checkbox';
        cb.checked = checked;
        cb.addEventListener('change', onChange);
        l.append(cb, ` ${label}`);
        hostEl.appendChild(l);
        return cb;
    };

    const resultRow = (value: string, bits: number): HTMLElement => {
        const row = el('div', 'tk-result');
        const code = el('code', 'tk-pw font-mono', value);
        const copy = button('Copy', 'btn-action-pill', () => {
            copyText(value, copy);
        });
        const top = el('div', 'tk-result-top');
        top.append(code, copy);
        row.append(top, meter(bits));
        return row;
    };

    // password
    const len = req<HTMLInputElement>('#tk-pw-len', host);
    const lenVal = req('#tk-pw-len-val', host);
    const setsHost = req('#tk-pw-sets', host);
    const pwOut = req('#tk-pw-out', host);
    const regenPw = (): void => {
        lenVal.textContent = len.value;
        const r = generatePassword({
            length: Number(len.value),
            lower: lower.checked,
            upper: upper.checked,
            digits: digits.checked,
            symbols: symbols.checked,
            clear: clear.checked
        });
        pwOut.replaceChildren(
            r.value ? resultRow(r.value, r.bits) : el('p', 'tk-err', 'Pick at least one character type.')
        );
    };
    const lower = makeToggle(setsHost, 'a-z', true, regenPw);
    const upper = makeToggle(setsHost, 'A-Z', true, regenPw);
    const digits = makeToggle(setsHost, '0-9', true, regenPw);
    const symbols = makeToggle(setsHost, '!@#$', true, regenPw);
    const clear = makeToggle(setsHost, 'Avoid look-alikes (Il1O0)', false, regenPw);
    len.addEventListener('input', regenPw);
    req('#tk-pw-actions', host).appendChild(button('Generate another', 'btn-action-pill highlight', regenPw));

    // passphrase
    const n = req<HTMLInputElement>('#tk-ph-n', host);
    const nVal = req('#tk-ph-n-val', host);
    const sep = req<HTMLSelectElement>('#tk-ph-sep', host);
    const phOut = req('#tk-ph-out', host);
    const regenPh = (): void => {
        nVal.textContent = n.value;
        const r = generatePassphrase(Number(n.value), sep.value, cap.checked, num.checked);
        phOut.replaceChildren(resultRow(r.value, r.bits));
    };
    const cap = makeToggle(req('#tk-ph-opts', host), 'Capitalize words', false, regenPh);
    const num = makeToggle(req('#tk-ph-opts', host), 'Add a 2-digit number', false, regenPh);
    n.addEventListener('input', regenPh);
    sep.addEventListener('change', regenPh);
    req('#tk-ph-actions', host).appendChild(button('Generate another', 'btn-action-pill highlight', regenPh));
    req('#tk-ph-note', host).textContent =
        `Each word is drawn at random from a list of ${WORDS.length} (${Math.log2(WORDS.length).toFixed(1)} bits per word). Five or more words are easy to remember and hard to crack.`;

    // checker
    const chk = req<HTMLInputElement>('#tk-chk-in', host);
    const chkOut = req('#tk-chk-out', host);
    const leak = req('#tk-chk-leak', host);
    chk.addEventListener('input', () => {
        leak.replaceChildren();
        const e = estimate(chk.value);
        chkOut.replaceChildren();
        if (!chk.value) return;
        chkOut.appendChild(meter(e.bits));
        e.notes.forEach(t => chkOut.appendChild(el('div', 'tk-finding tk-warn', t)));
    });
    req<HTMLInputElement>('#tk-chk-show', host).addEventListener('change', ev => {
        chk.type = (ev.currentTarget as HTMLInputElement).checked ? 'text' : 'password';
    });
    req('#tk-chk-actions', host).appendChild(
        button('Check breach database', 'btn-action-pill highlight', () => {
            if (!chk.value) return;
            leak.replaceChildren(el('p', 'tk-hint', 'Checking…'));
            leakCount(chk.value)
                .then(c => {
                    leak.replaceChildren(
                        el(
                            'div',
                            `tk-finding tk-${c > 0 ? 'bad' : 'ok'}`,
                            c > 0
                                ? `Found in ${c.toLocaleString()} known data breaches. Do not use this password anywhere.`
                                : 'Not found in known breaches. That does not make it strong, only that it has not leaked.'
                        )
                    );
                })
                .catch(() => {
                    leak.replaceChildren(
                        el('div', 'tk-finding tk-warn', 'Could not reach the breach service. Check your connection.')
                    );
                });
        })
    );

    regenPw();
    regenPh();
}

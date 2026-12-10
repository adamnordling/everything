import { copyText, req } from '../../core/dom';
import { button, el } from '../randomizer/ui';
import { asBuffer, base32ToBytes, bytesToBase32, randomBytes } from './codec';

type Alg = 'SHA-1' | 'SHA-256' | 'SHA-512';
const URI_ALG: Record<Alg, string> = { 'SHA-1': 'SHA1', 'SHA-256': 'SHA256', 'SHA-512': 'SHA512' };

/** RFC 4226 HOTP; TOTP (RFC 6238) is HOTP over the current time step. */
export async function hotp(secret: Uint8Array, counter: number, digits: number, alg: Alg): Promise<string> {
    const msg = new DataView(new ArrayBuffer(8));
    msg.setBigUint64(0, BigInt(counter));
    const key = await crypto.subtle.importKey('raw', asBuffer(secret), { name: 'HMAC', hash: alg }, false, ['sign']);
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg.buffer));
    const offset = (mac.at(-1) ?? 0) & 15;
    const bin =
        (((mac.at(offset) ?? 0) & 0x7f) << 24) |
        ((mac.at(offset + 1) ?? 0) << 16) |
        ((mac.at(offset + 2) ?? 0) << 8) |
        (mac.at(offset + 3) ?? 0);
    return String(bin % 10 ** digits).padStart(digits, '0');
}

const group = (code: string): string => `${code.slice(0, code.length / 2)} ${code.slice(code.length / 2)}`;

export function mountTotp(host: HTMLElement): void {
    host.innerHTML = `
        <div class="tk-card">
            <div class="tk-head"><h3>Authenticator code generator</h3><span class="tk-sub">The same codes Google Authenticator, Authy and 1Password show. Secrets stay in this tab and are never saved.</span></div>
            <div class="tk-row">
                <label class="tk-label" for="tk-totp-secret">SECRET (BASE32)</label>
                <input id="tk-totp-secret" class="tk-field tk-grow font-mono" spellcheck="false" autocomplete="off" placeholder="JBSWY3DPEHPK3PXP" />
                <span id="tk-totp-btns"></span>
            </div>
            <div class="tk-row">
                <label class="tk-label" for="tk-totp-digits">DIGITS</label>
                <select id="tk-totp-digits" class="tk-select"><option>6</option><option>8</option></select>
                <label class="tk-label" for="tk-totp-period">PERIOD (S)</label>
                <input id="tk-totp-period" type="number" min="10" max="120" value="30" class="tk-field tk-num font-mono" />
                <label class="tk-label" for="tk-totp-alg">ALGORITHM</label>
                <select id="tk-totp-alg" class="tk-select"><option value="SHA-1">SHA-1 (standard)</option><option value="SHA-256">SHA-256</option><option value="SHA-512">SHA-512</option></select>
            </div>
            <div id="tk-totp-err" class="tk-err" hidden></div>
            <div class="tk-totp-live" id="tk-totp-live">
                <div class="tk-totp-code font-mono" id="tk-totp-code" aria-live="off">------</div>
                <div class="tk-bar"><div class="tk-bar-fill" id="tk-totp-fill"></div></div>
                <div class="tk-sub"><span id="tk-totp-left"></span> · next code <span class="font-mono" id="tk-totp-next"></span></div>
            </div>
        </div>
        <div class="tk-card">
            <div class="tk-head"><h3>Check a code</h3><span class="tk-sub">Tests whether a code from an app matches this secret, allowing for two steps of clock drift either way.</span></div>
            <div class="tk-row">
                <input id="tk-totp-check" class="tk-field font-mono" inputmode="numeric" maxlength="8" placeholder="123456" autocomplete="off" />
                <span id="tk-check-btn"></span>
            </div>
            <div id="tk-totp-result"></div>
        </div>
        <div class="tk-card">
            <div class="tk-head"><h3>Setup link for an authenticator app</h3><span class="tk-sub">Turn this into a QR code in QR Studio (Text) and scan it with your phone.</span></div>
            <div class="tk-row">
                <label class="tk-label" for="tk-totp-issuer">ISSUER</label>
                <input id="tk-totp-issuer" class="tk-field" value="MyApp" autocomplete="off" />
                <label class="tk-label" for="tk-totp-account">ACCOUNT</label>
                <input id="tk-totp-account" class="tk-field" value="user@example.com" autocomplete="off" />
            </div>
            <textarea id="tk-totp-uri" class="tk-input font-mono" rows="2" readonly></textarea>
            <div class="tk-actions" id="tk-uri-btns"></div>
        </div>`;

    const secretIn = req<HTMLInputElement>('#tk-totp-secret', host);
    const digitsSel = req<HTMLSelectElement>('#tk-totp-digits', host);
    const periodIn = req<HTMLInputElement>('#tk-totp-period', host);
    const algSel = req<HTMLSelectElement>('#tk-totp-alg', host);
    const err = req('#tk-totp-err', host);
    const live = req('#tk-totp-live', host);
    const codeEl = req('#tk-totp-code', host);
    const fill = req('#tk-totp-fill', host);
    const left = req('#tk-totp-left', host);
    const nextEl = req('#tk-totp-next', host);
    const checkIn = req<HTMLInputElement>('#tk-totp-check', host);
    const result = req('#tk-totp-result', host);
    const issuer = req<HTMLInputElement>('#tk-totp-issuer', host);
    const account = req<HTMLInputElement>('#tk-totp-account', host);
    const uriOut = req<HTMLTextAreaElement>('#tk-totp-uri', host);

    const params = (): { secret: Uint8Array; digits: number; period: number; alg: Alg } | null => {
        try {
            const secret = base32ToBytes(secretIn.value);
            if (secret.length === 0) throw new Error('empty');
            err.hidden = true;
            const period = Math.min(120, Math.max(10, Number(periodIn.value) || 30));
            const alg: Alg = algSel.value === 'SHA-256' ? 'SHA-256' : algSel.value === 'SHA-512' ? 'SHA-512' : 'SHA-1';
            return { secret, digits: digitsSel.value === '8' ? 8 : 6, period, alg };
        } catch (e) {
            if (secretIn.value.trim()) {
                err.hidden = false;
                err.textContent = e instanceof Error && e.message !== 'empty' ? e.message : 'Enter a Base32 secret.';
            } else err.hidden = true;
            return null;
        }
    };

    let lastStep = -1;
    let lastKey = '';
    const tick = (): void => {
        if (host.offsetParent === null) return; // another tab or tool is showing
        const p = params();
        live.classList.toggle('tk-dim', !p);
        if (!p) {
            codeEl.textContent = '------';
            fill.style.width = '0%';
            left.textContent = 'Enter a secret';
            nextEl.textContent = '------';
            return;
        }
        const nowS = Date.now() / 1000;
        const step = Math.floor(nowS / p.period);
        const remain = p.period - (nowS - step * p.period);
        fill.style.width = `${(remain / p.period) * 100}%`;
        fill.classList.toggle('tk-low', remain < 5);
        left.textContent = `${Math.ceil(remain)}s left`;
        const key = `${secretIn.value}|${p.digits}|${p.period}|${p.alg}`;
        if (step !== lastStep || key !== lastKey) {
            lastStep = step;
            lastKey = key;
            void Promise.all([hotp(p.secret, step, p.digits, p.alg), hotp(p.secret, step + 1, p.digits, p.alg)]).then(
                ([cur, nxt]) => {
                    codeEl.textContent = group(cur);
                    nextEl.textContent = group(nxt);
                }
            );
        }
    };
    window.setInterval(tick, 250);

    const updateUri = (): void => {
        const p = params();
        if (!p) {
            uriOut.value = '';
            return;
        }
        const label = `${encodeURIComponent(issuer.value)}:${encodeURIComponent(account.value)}`;
        uriOut.value = `otpauth://totp/${label}?secret=${bytesToBase32(p.secret)}&issuer=${encodeURIComponent(issuer.value)}&algorithm=${URI_ALG[p.alg]}&digits=${p.digits}&period=${p.period}`;
    };
    [secretIn, digitsSel, periodIn, algSel, issuer, account].forEach(n => {
        n.addEventListener('input', () => {
            updateUri();
            tick();
        });
    });

    req('#tk-totp-btns', host).append(
        button('Generate', 'btn-action-pill', () => {
            secretIn.value = bytesToBase32(randomBytes(20));
            updateUri();
            tick();
        }),
        button('Copy code', 'btn-action-pill', () => {
            copyText((codeEl.textContent ?? '').replace(/\s/g, ''));
        })
    );
    req('#tk-uri-btns', host).appendChild(
        button('Copy link', 'btn-action-pill', () => {
            copyText(uriOut.value);
        })
    );
    req('#tk-check-btn', host).appendChild(
        button('Check', 'btn-action-pill highlight', () => {
            const p = params();
            const typed = checkIn.value.replace(/\s/g, '');
            if (!p || !typed) {
                result.replaceChildren(el('div', 'tk-finding tk-warn', 'Enter a secret above and the code to check.'));
                return;
            }
            const step = Math.floor(Date.now() / 1000 / p.period);
            const offsets = [0, -1, 1, -2, 2];
            void Promise.all(offsets.map(o => hotp(p.secret, step + o, p.digits, p.alg))).then(codes => {
                const hit = codes.findIndex(c => c === typed);
                const o = offsets.at(hit);
                if (hit < 0 || o === undefined)
                    result.replaceChildren(
                        el(
                            'div',
                            'tk-finding tk-bad',
                            'No match. Wrong secret, wrong settings, or the clock is more than 2 steps off.'
                        )
                    );
                else if (o === 0)
                    result.replaceChildren(el('div', 'tk-finding tk-ok', 'Valid: matches the current code.'));
                else
                    result.replaceChildren(
                        el(
                            'div',
                            'tk-finding tk-warn',
                            `Matches ${Math.abs(o)} step${Math.abs(o) === 1 ? '' : 's'} ${o < 0 ? 'ago' : 'ahead'}. The device clock is about ${Math.abs(o) * p.period}s ${o < 0 ? 'behind' : 'ahead'}.`
                        )
                    );
            });
        })
    );
    updateUri();
    tick();
}

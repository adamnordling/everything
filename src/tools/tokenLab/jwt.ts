import { copyText, req } from '../../core/dom';
import { button, el } from '../randomizer/ui';
import {
    TIME_CLAIMS,
    analyze,
    decodeJwt,
    fmtRelative,
    signHs,
    verifyJwt,
    type DecodedJwt,
    type Finding
} from './jwtCore';

const nowSec = (): number => Math.floor(Date.now() / 1000);

function pre(value: unknown): HTMLElement {
    return el('pre', 'tk-code font-mono', JSON.stringify(value, null, 2));
}

function claimRows(d: DecodedJwt): HTMLElement {
    const list = el('div', 'tk-claims');
    const add = (name: string, value: string, hint?: string): void => {
        const row = el('div', 'tk-claim');
        row.append(el('span', 'tk-claim-name font-mono', name), el('span', 'tk-claim-val', value));
        if (hint) row.appendChild(el('span', 'tk-claim-hint', hint));
        list.appendChild(row);
    };
    for (const k of TIME_CLAIMS) {
        const v = d.payload[k];
        if (typeof v === 'number')
            add(
                k,
                new Date(v * 1000).toISOString().replace('T', ' ').replace('.000Z', ' UTC'),
                fmtRelative(v - nowSec())
            );
    }
    for (const k of ['iss', 'sub', 'aud', 'jti']) {
        const v = d.payload[k];
        if (typeof v === 'string' || typeof v === 'number') add(k, String(v));
        else if (Array.isArray(v)) add(k, v.map(String).join(', '));
    }
    return list;
}

function findingList(findings: Finding[]): HTMLElement {
    const list = el('div', 'tk-findings');
    for (const f of findings) {
        const row = el('div', `tk-finding tk-${f.tone}`);
        row.append(el('span', `tk-dot tk-${f.tone}`), el('span', '', f.text));
        list.appendChild(row);
    }
    return list;
}

function renderDecoded(out: HTMLElement, d: DecodedJwt): void {
    out.replaceChildren();
    const token = el('div', 'tk-token font-mono');
    token.append(
        el('span', 'tk-t1', d.parts[0]),
        '.',
        el('span', 'tk-t2', d.parts[1]),
        '.',
        el('span', 'tk-t3', d.parts[2])
    );
    out.appendChild(token);

    const grid = el('div', 'tk-two');
    const h = el('div', 'tk-box');
    h.append(el('span', 'tk-label tk-t1', 'HEADER'), pre(d.header));
    const p = el('div', 'tk-box');
    p.append(el('span', 'tk-label tk-t2', 'PAYLOAD'), pre(d.payload));
    grid.append(h, p);
    out.appendChild(grid);

    const claims = claimRows(d);
    if (claims.childElementCount > 0) {
        const box = el('div', 'tk-box');
        box.append(el('span', 'tk-label', 'KEY CLAIMS'), claims);
        out.appendChild(box);
    }
    const checks = el('div', 'tk-box');
    checks.append(el('span', 'tk-label', 'CHECKS'), findingList(analyze(d, nowSec())));
    out.appendChild(checks);
}

export function mountJwt(host: HTMLElement): void {
    host.innerHTML = `
        <div class="tk-card">
            <div class="tk-head"><h3>Decode a token</h3><span class="tk-sub">Nothing is sent anywhere. Decoding happens in this tab.</span></div>
            <textarea id="tk-jwt-in" class="tk-input font-mono" rows="4" spellcheck="false" autocomplete="off" placeholder="Paste a JWT (a Bearer prefix is fine)"></textarea>
            <div class="tk-actions" id="tk-jwt-actions"></div>
            <div id="tk-jwt-err" class="tk-err" hidden></div>
            <div id="tk-jwt-out" class="tk-stack"></div>
        </div>
        <div class="tk-card" id="tk-verify-card" hidden>
            <div class="tk-head"><h3>Verify the signature</h3><span class="tk-sub" id="tk-verify-hint"></span></div>
            <textarea id="tk-key" class="tk-input font-mono" rows="4" spellcheck="false" autocomplete="off"></textarea>
            <label class="tk-check" id="tk-b64-wrap"><input type="checkbox" id="tk-b64" /> Secret is Base64URL-encoded</label>
            <div class="tk-actions" id="tk-verify-actions"></div>
            <div id="tk-verify-out"></div>
        </div>
        <div class="tk-card">
            <div class="tk-head"><h3>Build a test token</h3><span class="tk-sub">HMAC only (HS256, HS384, HS512). For testing, never for real secrets.</span></div>
            <div class="tk-row">
                <label class="tk-label" for="tk-sign-alg">ALGORITHM</label>
                <select id="tk-sign-alg" class="tk-select"><option>HS256</option><option>HS384</option><option>HS512</option></select>
                <label class="tk-label" for="tk-sign-secret">SECRET</label>
                <input id="tk-sign-secret" class="tk-field font-mono" value="your-256-bit-secret" spellcheck="false" autocomplete="off" />
            </div>
            <div class="tk-two">
                <div><label class="tk-label" for="tk-sign-header">HEADER</label><textarea id="tk-sign-header" class="tk-input font-mono" rows="4" spellcheck="false">{ "typ": "JWT" }</textarea></div>
                <div><label class="tk-label" for="tk-sign-payload">PAYLOAD</label><textarea id="tk-sign-payload" class="tk-input font-mono" rows="4" spellcheck="false"></textarea></div>
            </div>
            <div class="tk-actions" id="tk-sign-actions"></div>
            <div id="tk-sign-err" class="tk-err" hidden></div>
            <textarea id="tk-sign-out" class="tk-input font-mono" rows="3" readonly hidden></textarea>
        </div>`;

    const input = req<HTMLTextAreaElement>('#tk-jwt-in', host);
    const err = req('#tk-jwt-err', host);
    const out = req('#tk-jwt-out', host);
    const verifyCard = req('#tk-verify-card', host);
    const keyIn = req<HTMLTextAreaElement>('#tk-key', host);
    const b64 = req<HTMLInputElement>('#tk-b64', host);
    const b64Wrap = req('#tk-b64-wrap', host);
    const verifyHint = req('#tk-verify-hint', host);
    const verifyOut = req('#tk-verify-out', host);
    const signAlg = req<HTMLSelectElement>('#tk-sign-alg', host);
    const signSecret = req<HTMLInputElement>('#tk-sign-secret', host);
    const signHeader = req<HTMLTextAreaElement>('#tk-sign-header', host);
    const signPayload = req<HTMLTextAreaElement>('#tk-sign-payload', host);
    const signErr = req('#tk-sign-err', host);
    const signOut = req<HTMLTextAreaElement>('#tk-sign-out', host);

    let current: DecodedJwt | null = null;

    const decode = (): void => {
        verifyOut.replaceChildren();
        if (!input.value.trim()) {
            current = null;
            err.hidden = true;
            out.replaceChildren();
            verifyCard.hidden = true;
            return;
        }
        try {
            const d = decodeJwt(input.value);
            current = d;
            err.hidden = true;
            renderDecoded(out, d);
            const alg = typeof d.header['alg'] === 'string' ? d.header['alg'] : '';
            const hmac = alg.startsWith('HS');
            verifyCard.hidden = alg.toLowerCase() === 'none' || alg === '';
            b64Wrap.hidden = !hmac;
            keyIn.rows = hmac ? 2 : 6;
            keyIn.placeholder = hmac ? 'Shared secret' : 'PEM public key, X.509 certificate, or JWK / JWKS JSON';
            verifyHint.textContent = hmac
                ? `${alg}: paste the shared secret.`
                : `${alg}: paste the issuer's public key.`;
        } catch (e) {
            current = null;
            out.replaceChildren();
            verifyCard.hidden = true;
            err.hidden = false;
            err.textContent = e instanceof Error ? e.message : 'Could not decode this token.';
        }
    };
    input.addEventListener('input', decode);

    const actions = req('#tk-jwt-actions', host);
    actions.append(
        button('Load example', 'btn-action-pill', () => {
            const t = nowSec();
            void signHs(
                { typ: 'JWT' },
                {
                    sub: '1234567890',
                    name: 'Ada Lovelace',
                    iss: 'https://example.com',
                    aud: 'demo-app',
                    iat: t,
                    exp: t + 3600
                },
                'your-256-bit-secret',
                'HS256'
            ).then(tok => {
                input.value = tok;
                keyIn.value = 'your-256-bit-secret';
                decode();
            });
        }),
        button('Clear', 'btn-action-pill', () => {
            input.value = '';
            decode();
        })
    );
    const copyHeader = button('Copy payload JSON', 'btn-action-pill', () => {
        if (current) copyText(JSON.stringify(current.payload, null, 2), copyHeader);
    });
    actions.appendChild(copyHeader);

    const vActions = req('#tk-verify-actions', host);
    vActions.appendChild(
        button('Verify', 'btn-action-pill highlight', () => {
            if (!current) return;
            verifyOut.replaceChildren(el('p', 'tk-hint', 'Checking…'));
            verifyJwt(current, keyIn.value, b64.checked)
                .then(r => {
                    verifyOut.replaceChildren(
                        el(
                            'div',
                            `tk-finding tk-${r.valid ? 'ok' : 'bad'}`,
                            r.valid
                                ? `Signature is valid (${r.note}). The token was signed with this key and has not been altered.`
                                : 'Signature does NOT match this key. The token was altered or signed with a different key.'
                        )
                    );
                })
                .catch((e: unknown) => {
                    verifyOut.replaceChildren(
                        el(
                            'div',
                            'tk-finding tk-bad',
                            e instanceof Error && e.message ? e.message : 'Could not use this key.'
                        )
                    );
                });
        })
    );

    // Builder
    const t = nowSec();
    signPayload.value = JSON.stringify({ sub: 'user-123', iat: t, exp: t + 3600 }, null, 2);
    const sActions = req('#tk-sign-actions', host);
    sActions.append(
        button('Sign token', 'btn-action-pill highlight', () => {
            signErr.hidden = true;
            try {
                const header: unknown = JSON.parse(signHeader.value);
                const payload: unknown = JSON.parse(signPayload.value);
                if (
                    typeof header !== 'object' ||
                    header === null ||
                    Array.isArray(header) ||
                    typeof payload !== 'object' ||
                    payload === null ||
                    Array.isArray(payload)
                ) {
                    throw new Error('Header and payload must be JSON objects.');
                }
                const alg = signAlg.value === 'HS384' ? 'HS384' : signAlg.value === 'HS512' ? 'HS512' : 'HS256';
                void signHs(
                    header as Record<string, unknown>,
                    payload as Record<string, unknown>,
                    signSecret.value,
                    alg
                ).then(tok => {
                    signOut.hidden = false;
                    signOut.value = tok;
                });
            } catch (e) {
                signErr.hidden = false;
                signErr.textContent =
                    e instanceof SyntaxError
                        ? 'Header or payload is not valid JSON.'
                        : e instanceof Error
                          ? e.message
                          : 'Could not sign.';
            }
        }),
        button('Copy token', 'btn-action-pill', () => {
            copyText(signOut.value);
        }),
        button('Decode it above', 'btn-action-pill', () => {
            if (!signOut.value) return;
            input.value = signOut.value;
            keyIn.value = signSecret.value;
            decode();
            input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        })
    );
}

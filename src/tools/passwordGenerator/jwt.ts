import { button, copyText, el, req, scrollBehavior } from '../../core/dom';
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
    return el('pre', 'pg-code font-mono', JSON.stringify(value, null, 2));
}

function claimRows(d: DecodedJwt): HTMLElement {
    const list = el('div', 'pg-claims');
    const add = (name: string, value: string, hint?: string): void => {
        const row = el('div', 'pg-claim');
        row.append(el('span', 'pg-claim-name font-mono', name), el('span', 'pg-claim-val', value));
        if (hint) row.appendChild(el('span', 'pg-claim-hint', hint));
        list.appendChild(row);
    };
    for (const k of TIME_CLAIMS) {
        const v = d.payload[k];
        if (typeof v !== 'number') continue;
        const date = new Date(v * 1000);
        // Beyond what a date can hold, such as a time given in microseconds
        if (Number.isNaN(date.getTime())) add(k, `${v} (not a valid time)`);
        else add(k, date.toISOString().replace('T', ' ').replace('.000Z', ' UTC'), fmtRelative(v - nowSec()));
    }
    for (const k of ['iss', 'sub', 'aud', 'jti']) {
        const v = d.payload[k];
        if (typeof v === 'string' || typeof v === 'number') add(k, String(v));
        else if (Array.isArray(v)) add(k, v.map(String).join(', '));
    }
    return list;
}

function findingList(findings: Finding[]): HTMLElement {
    const list = el('div', 'pg-findings');
    for (const f of findings) {
        const row = el('div', `pg-finding pg-${f.tone}`);
        row.append(el('span', `pg-dot pg-${f.tone}`), el('span', '', f.text));
        list.appendChild(row);
    }
    return list;
}

function renderDecoded(out: HTMLElement, d: DecodedJwt): void {
    out.replaceChildren();
    const token = el('div', 'pg-token font-mono');
    token.append(
        el('span', 'pg-t1', d.parts[0]),
        '.',
        el('span', 'pg-t2', d.parts[1]),
        '.',
        el('span', 'pg-t3', d.parts[2])
    );
    out.appendChild(token);

    const grid = el('div', 'pg-two');
    const h = el('div', 'pg-box');
    h.append(el('span', 'pg-label pg-t1', 'HEADER'), pre(d.header));
    const p = el('div', 'pg-box');
    p.append(el('span', 'pg-label pg-t2', 'PAYLOAD'), pre(d.payload));
    grid.append(h, p);
    out.appendChild(grid);

    const claims = claimRows(d);
    if (claims.childElementCount > 0) {
        const box = el('div', 'pg-box');
        box.append(el('span', 'pg-label', 'KEY CLAIMS'), claims);
        out.appendChild(box);
    }
    const checks = el('div', 'pg-box');
    checks.append(el('span', 'pg-label', 'CHECKS'), findingList(analyze(d, nowSec())));
    out.appendChild(checks);
}

export function mountJwt(host: HTMLElement): void {
    host.innerHTML = `
        <div class="pg-card">
            <div class="pg-head"><h3>Decode a token</h3><span class="pg-sub">Nothing is sent anywhere. Decoding happens in this tab.</span></div>
            <textarea id="pg-jwt-in" class="pg-input font-mono" rows="4" spellcheck="false" autocomplete="off" placeholder="Paste a JWT (a Bearer prefix is fine)"></textarea>
            <div class="pg-actions" id="pg-jwt-actions"></div>
            <div id="pg-jwt-err" class="pg-err" hidden></div>
            <div id="pg-jwt-out" class="pg-stack"></div>
        </div>
        <div class="pg-card" id="pg-verify-card" hidden>
            <div class="pg-head"><h3>Verify the signature</h3><span class="pg-sub" id="pg-verify-hint"></span></div>
            <textarea id="pg-key" class="pg-input font-mono" rows="4" spellcheck="false" autocomplete="off"></textarea>
            <label class="pg-check" id="pg-b64-wrap"><input type="checkbox" id="pg-b64" /> Secret is Base64URL-encoded</label>
            <div class="pg-actions" id="pg-verify-actions"></div>
            <div id="pg-verify-out"></div>
        </div>
        <div class="pg-card">
            <div class="pg-head"><h3>Build a test token</h3><span class="pg-sub">HMAC only (HS256, HS384, HS512). For testing, never for real secrets.</span></div>
            <div class="pg-row">
                <label class="pg-label" for="pg-sign-alg">ALGORITHM</label>
                <select id="pg-sign-alg" class="pg-select"><option>HS256</option><option>HS384</option><option>HS512</option></select>
                <label class="pg-label" for="pg-sign-secret">SECRET</label>
                <input id="pg-sign-secret" class="pg-field font-mono" value="your-256-bit-secret" spellcheck="false" autocomplete="off" />
            </div>
            <div class="pg-two">
                <div><label class="pg-label" for="pg-sign-header">HEADER</label><textarea id="pg-sign-header" class="pg-input font-mono" rows="4" spellcheck="false">{ "typ": "JWT" }</textarea></div>
                <div><label class="pg-label" for="pg-sign-payload">PAYLOAD</label><textarea id="pg-sign-payload" class="pg-input font-mono" rows="4" spellcheck="false"></textarea></div>
            </div>
            <div class="pg-actions" id="pg-sign-actions"></div>
            <div id="pg-sign-err" class="pg-err" hidden></div>
            <textarea id="pg-sign-out" class="pg-input font-mono" rows="3" readonly hidden></textarea>
        </div>`;

    const input = req<HTMLTextAreaElement>('#pg-jwt-in', host);
    const err = req('#pg-jwt-err', host);
    const out = req('#pg-jwt-out', host);
    const verifyCard = req('#pg-verify-card', host);
    const keyIn = req<HTMLTextAreaElement>('#pg-key', host);
    const b64 = req<HTMLInputElement>('#pg-b64', host);
    const b64Wrap = req('#pg-b64-wrap', host);
    const verifyHint = req('#pg-verify-hint', host);
    const verifyOut = req('#pg-verify-out', host);
    const signAlg = req<HTMLSelectElement>('#pg-sign-alg', host);
    const signSecret = req<HTMLInputElement>('#pg-sign-secret', host);
    const signHeader = req<HTMLTextAreaElement>('#pg-sign-header', host);
    const signPayload = req<HTMLTextAreaElement>('#pg-sign-payload', host);
    const signErr = req('#pg-sign-err', host);
    const signOut = req<HTMLTextAreaElement>('#pg-sign-out', host);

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

    const actions = req('#pg-jwt-actions', host);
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

    const vActions = req('#pg-verify-actions', host);
    vActions.appendChild(
        button('Verify', 'btn-action-pill highlight', () => {
            if (!current) return;
            verifyOut.replaceChildren(el('p', 'pg-hint', 'Checking…'));
            verifyJwt(current, keyIn.value, b64.checked)
                .then(r => {
                    verifyOut.replaceChildren(
                        el(
                            'div',
                            `pg-finding pg-${r.valid ? 'ok' : 'bad'}`,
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
                            'pg-finding pg-bad',
                            e instanceof Error && e.message ? e.message : 'Could not use this key.'
                        )
                    );
                });
        })
    );

    // Builder
    const t = nowSec();
    signPayload.value = JSON.stringify({ sub: 'user-123', iat: t, exp: t + 3600 }, null, 2);
    const showSignError = (e: unknown): void => {
        signErr.hidden = false;
        signErr.textContent =
            e instanceof SyntaxError
                ? 'Header or payload is not valid JSON.'
                : e instanceof Error && e.message
                  ? e.message
                  : 'Could not sign.';
    };
    const sActions = req('#pg-sign-actions', host);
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
                )
                    .then(tok => {
                        signOut.hidden = false;
                        signOut.value = tok;
                    })
                    .catch(showSignError);
            } catch (e) {
                showSignError(e);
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
            input.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
        })
    );
}

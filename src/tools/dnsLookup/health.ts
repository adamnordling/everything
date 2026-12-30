import { el } from '../../core/dom';
import { READABLE, resolve } from './doh';
import { RECORD_TYPES, normalizeHost, type DnsRecord, type RecordType } from './wire';

type Tone = 'ok' | 'warn' | 'bad' | 'info';
interface Check {
    tone: Tone;
    title: string;
    detail: string;
    fix?: string | undefined;
}

const DKIM_SELECTORS = ['default', 'google', 'selector1', 'selector2', 'k1', 'k2', 's1', 's2', 'mail', 'dkim', 'smtp'];
const TONE_LABEL: Record<Tone, string> = { ok: 'PASS', warn: 'WARN', bad: 'FAIL', info: 'INFO' };

async function ask(name: string, type: RecordType): Promise<{ records: DnsRecord[]; ad: boolean; rcode: number }> {
    let lastError: unknown;
    for (const resolver of READABLE) {
        try {
            const { response } = await resolve(resolver, name, RECORD_TYPES[type]);
            return { records: response.answers.filter(r => r.type === type), ad: response.ad, rcode: response.rcode };
        } catch (e) {
            lastError = e;
        }
    }
    throw lastError instanceof Error ? lastError : new Error('No resolver answered.');
}

const txtOf = (records: DnsRecord[], prefix: string): string[] =>
    records.map(r => r.data).filter(d => d.toLowerCase().startsWith(prefix));

function spfChecks(records: DnsRecord[]): Check[] {
    const spf = txtOf(records, 'v=spf1');
    if (spf.length === 0) {
        return [
            {
                tone: 'warn',
                title: 'SPF',
                detail: 'No SPF record found.',
                fix: 'Add a TXT record such as "v=spf1 include:your-mail-provider -all" so receivers can verify your senders.'
            }
        ];
    }
    const record = spf.at(0) ?? '';
    if (spf.length > 1) {
        return [
            {
                tone: 'bad',
                title: 'SPF',
                detail: `${spf.length} SPF records found. Only one is allowed, so receivers treat this as an error.`,
                fix: 'Merge them into a single TXT record.'
            }
        ];
    }
    const lookups = (record.match(/\b(include:|a\b|mx\b|ptr\b|exists:|redirect=)/gi) ?? []).length;
    const all = /([+\-~?]?)all\b/i.exec(record)?.[1] ?? '';
    const checks: Check[] = [];
    if (all === '-') checks.push({ tone: 'ok', title: 'SPF', detail: 'Valid record ending in -all (hard fail).' });
    else if (all === '~' || all === '')
        checks.push({
            tone: all === '' ? 'warn' : 'ok',
            title: 'SPF',
            detail:
                all === ''
                    ? 'No "all" mechanism at the end, so unlisted senders are not rejected.'
                    : 'Valid record ending in ~all (soft fail). -all is stricter.'
        });
    else
        checks.push({
            tone: 'bad',
            title: 'SPF',
            detail: `Ends in ${all || '+'}all, which lets anyone send as this domain.`,
            fix: 'End the record with -all or ~all.'
        });
    if (lookups > 10)
        checks.push({
            tone: 'bad',
            title: 'SPF lookups',
            detail: `About ${lookups} DNS-lookup mechanisms at the top level. The limit is 10 including nested includes.`,
            fix: 'Remove unused includes or flatten them.'
        });
    return checks;
}

function dmarcCheck(records: DnsRecord[]): Check {
    const rec = txtOf(records, 'v=dmarc1');
    if (rec.length === 0) {
        return {
            tone: 'warn',
            title: 'DMARC',
            detail: 'No DMARC record at _dmarc.',
            fix: 'Add a TXT record at _dmarc with "v=DMARC1; p=none; rua=mailto:you@example.com" and tighten the policy later.'
        };
    }
    const policy = /\bp=([a-z]+)/i.exec(rec.at(0) ?? '')?.[1]?.toLowerCase() ?? '';
    if (policy === 'reject' || policy === 'quarantine')
        return { tone: 'ok', title: 'DMARC', detail: `Policy is ${policy}.` };
    return {
        tone: 'warn',
        title: 'DMARC',
        detail: 'Policy is none, which only monitors and does not block spoofed mail.',
        fix: 'Move to p=quarantine, then p=reject, once reports look clean.'
    };
}

export async function runHealth(domain: string): Promise<Check[]> {
    const keys = ['A', 'AAAA', 'NS', 'MX', 'TXT', 'CAA', 'DS', 'SOA'] as const;
    const [base, dmarc, mtaSts, tlsRpt, dkim] = await Promise.all([
        Promise.all(keys.map(k => ask(domain, k).catch(() => null))),
        ask(`_dmarc.${domain}`, 'TXT').catch(() => null),
        ask(`_mta-sts.${domain}`, 'TXT').catch(() => null),
        ask(`_smtp._tls.${domain}`, 'TXT').catch(() => null),
        Promise.all(
            DKIM_SELECTORS.map(s =>
                ask(`${s}._domainkey.${domain}`, 'TXT')
                    .then(r => ({ s, hit: r.records.some(x => /v=dkim1|p=/i.test(x.data)) }))
                    .catch(() => ({ s, hit: false }))
            )
        )
    ]);
    const get = (k: (typeof keys)[number]): { records: DnsRecord[]; ad: boolean; rcode: number } | null =>
        base.at(keys.indexOf(k)) ?? null;

    const checks: Check[] = [];
    const a = get('A');
    const aaaa = get('AAAA');
    if (!a && !aaaa)
        return [{ tone: 'bad', title: 'Resolution', detail: 'No resolver could be reached. Check your connection.' }];

    const addrs = (a?.records.length ?? 0) + (aaaa?.records.length ?? 0);
    if (a?.rcode === 3)
        return [
            { tone: 'bad', title: 'Domain exists', detail: 'NXDOMAIN: this domain is not registered or not delegated.' }
        ];
    checks.push(
        addrs > 0
            ? {
                  tone: 'ok',
                  title: 'Resolves',
                  detail: `${a?.records.length ?? 0} IPv4 and ${aaaa?.records.length ?? 0} IPv6 address(es).`
              }
            : {
                  tone: 'info',
                  title: 'Resolves',
                  detail: 'No A or AAAA records at the apex. Fine for mail-only domains; websites usually need one.'
              }
    );
    if (addrs > 0)
        checks.push(
            (aaaa?.records.length ?? 0) > 0
                ? { tone: 'ok', title: 'IPv6', detail: 'AAAA record present.' }
                : { tone: 'info', title: 'IPv6', detail: 'No AAAA record, so IPv6-only networks cannot reach it.' }
        );

    const ns = get('NS')?.records ?? [];
    checks.push(
        ns.length >= 2
            ? {
                  tone: 'ok',
                  title: 'Nameservers',
                  detail: `${ns.length} nameservers: ${ns.map(r => r.data).join(', ')}.`
              }
            : {
                  tone: ns.length === 1 ? 'warn' : 'info',
                  title: 'Nameservers',
                  detail:
                      ns.length === 1
                          ? `Only one nameserver (${ns.at(0)?.data ?? ''}). Two or more are recommended for redundancy.`
                          : 'No NS records at this name (it may be a subdomain of another zone).'
              }
    );

    const ds = get('DS');
    const signed = (ds?.records.length ?? 0) > 0;
    checks.push(
        signed
            ? {
                  tone: ds?.ad ? 'ok' : 'warn',
                  title: 'DNSSEC',
                  detail: ds?.ad
                      ? 'DS record published and the resolver validated the chain.'
                      : 'DS record published, but the resolver did not report validation.'
              }
            : {
                  tone: 'info',
                  title: 'DNSSEC',
                  detail: 'Not signed (no DS record at the parent zone).',
                  fix: 'Enable DNSSEC at your DNS host, then add the DS record at your registrar.'
              }
    );

    checks.push(
        (get('CAA')?.records.length ?? 0) > 0
            ? {
                  tone: 'ok',
                  title: 'CAA',
                  detail: `Certificate issuance restricted: ${
                      get('CAA')
                          ?.records.map(r => r.data)
                          .join('; ') ?? ''
                  }`
              }
            : {
                  tone: 'info',
                  title: 'CAA',
                  detail: 'No CAA record, so any certificate authority may issue certificates.',
                  fix: 'Add a CAA record naming your CA, for example: 0 issue "letsencrypt.org".'
              }
    );

    const mx = get('MX')?.records ?? [];
    const txt = get('TXT')?.records ?? [];
    const nullMx = mx.length === 1 && /^0 \.?$/.test(mx.at(0)?.data ?? '');
    if (mx.length > 0 && !nullMx) {
        checks.push({ tone: 'ok', title: 'Mail (MX)', detail: mx.map(r => r.data).join(', ') });
        checks.push(...spfChecks(txt), dmarcCheck(dmarc?.records ?? []));
        const dkimHits = dkim.filter(d => d.hit).map(d => d.s);
        checks.push(
            dkimHits.length > 0
                ? { tone: 'ok', title: 'DKIM', detail: `Key found for selector: ${dkimHits.join(', ')}.` }
                : {
                      tone: 'info',
                      title: 'DKIM',
                      detail: `No key found under ${DKIM_SELECTORS.length} common selectors. Selector names are private, so yours may just be different.`
                  }
        );
        checks.push(
            txtOf(mtaSts?.records ?? [], 'v=stsv1').length > 0
                ? { tone: 'ok', title: 'MTA-STS', detail: 'Policy published, so senders must use TLS.' }
                : {
                      tone: 'info',
                      title: 'MTA-STS',
                      detail: 'Not set up. It forces encrypted delivery to your mail servers.'
                  }
        );
        if (txtOf(tlsRpt?.records ?? [], 'v=tlsrptv1').length > 0)
            checks.push({ tone: 'ok', title: 'TLS reporting', detail: 'TLS-RPT record present.' });
    } else {
        const locked = txtOf(txt, 'v=spf1').some(s => /^v=spf1\s+-all\s*$/i.test(s));
        checks.push({
            tone: locked ? 'ok' : 'info',
            title: 'Mail',
            detail: locked
                ? 'No mail servers and SPF is "-all": the domain cannot be used to send spoofed mail.'
                : 'No MX records, so this domain does not receive mail.',
            fix: locked
                ? undefined
                : 'If it never sends mail either, publish "v=spf1 -all" and a DMARC reject policy to stop spoofing.'
        });
    }
    return checks;
}

function renderChecks(out: HTMLElement, domain: string, checks: Check[]): void {
    out.replaceChildren();
    const count = (t: Tone): number => checks.filter(c => c.tone === t).length;
    const head = el('div', 'dl-result-head');
    head.appendChild(el('h3', 'dl-result-title font-mono', domain));
    const stats = el('div', 'dl-chips-row');
    stats.append(
        el('span', 'dl-pill dl-ok', `${count('ok')} pass`),
        el('span', 'dl-pill dl-warn', `${count('warn')} warn`),
        el('span', 'dl-pill dl-bad', `${count('bad')} fail`)
    );
    head.appendChild(stats);
    out.appendChild(head);
    const list = el('div', 'dl-checks');
    for (const c of checks) {
        const row = el('div', `dl-check dl-tone-${c.tone}`);
        row.appendChild(el('span', `dl-badge dl-${c.tone} font-mono`, TONE_LABEL[c.tone]));
        const body = el('div', 'dl-check-body');
        body.append(el('strong', '', c.title), el('p', '', c.detail));
        if (c.fix) body.appendChild(el('p', 'dl-fix', `Fix: ${c.fix}`));
        row.appendChild(body);
        list.appendChild(row);
    }
    out.appendChild(list);
}

export function mountHealth(host: HTMLElement): { run: (domain: string) => void } {
    host.innerHTML = `
        <div class="dl-card">
            <form class="dl-form" id="dl-hl-form">
                <input id="dl-hl-input" class="dl-input font-mono" placeholder="yourdomain.com" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Domain to check" />
                <button type="submit" class="btn-action-pill highlight">Check domain</button>
            </form>
            <p class="dl-hint">Looks at nameservers, DNSSEC, CAA, and email protection (SPF, DKIM, DMARC, MTA-STS). Everything is read from public DNS.</p>
        </div>
        <div id="dl-hl-out"></div>`;
    const form = host.querySelector<HTMLFormElement>('#dl-hl-form');
    const input = host.querySelector<HTMLInputElement>('#dl-hl-input');
    const out = host.querySelector<HTMLElement>('#dl-hl-out');
    if (!form || !input || !out) return { run: () => undefined };

    let token = 0;
    const run = (value: string): void => {
        input.value = value;
        const domain = normalizeHost(value);
        if (!domain) {
            out.replaceChildren(el('p', 'dl-empty dl-bad-text', 'Enter a valid domain name.'));
            return;
        }
        const id = ++token;
        out.replaceChildren(el('p', 'dl-empty', 'Running checks…'));
        void runHealth(domain)
            .then(checks => {
                if (id === token) renderChecks(out, domain, checks);
            })
            .catch(() => {
                if (id === token)
                    out.replaceChildren(
                        el('p', 'dl-empty dl-bad-text', 'The checks failed. Check your connection and try again.')
                    );
            });
    };
    form.addEventListener('submit', e => {
        e.preventDefault();
        run(input.value);
    });
    return { run };
}

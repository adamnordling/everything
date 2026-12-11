// DNS speed test run in PowerShell (a browser cannot send real DNS queries), plus what each provider does.
import { PROVIDERS } from '../dashboard/ts/dns';
import type { Profile } from './hardwareData';
import { command, list, note, step } from './ui';

/** These cannot be tested or set as ordinary DNS from the shared list's entry alone. */
const PLAIN_V4: Record<string, string[]> = {
    NextDNS: ['45.90.28.0', '45.90.30.0'],
    'Mullvad DNS': []
};

const providers = PROVIDERS.map(p => ({ ...p, v4: PLAIN_V4[p.name] ?? p.v4 }));

export function dnsTestScript(): string {
    const servers = providers
        .filter(p => p.v4[0])
        .map(p => `    '${p.name}' = '${p.v4[0]}'`)
        .join('\n');
    return `& {
  $servers = [ordered]@{
${servers}
  }
  # The adapter that carries your internet traffic, and the DNS it is set to right now
  $route = Get-NetRoute -DestinationPrefix '0.0.0.0/0' | Sort-Object RouteMetric | Select-Object -First 1
  $current = (Get-DnsClientServerAddress -InterfaceIndex $route.InterfaceIndex -AddressFamily IPv4).ServerAddresses
  if ($current) { $servers['In use now'] = $current[0] }
  $domains = 'google.com','youtube.com','microsoft.com','steampowered.com','discord.com','wikipedia.org','amazon.com','cloudflare.com'
  $times = @{}; $failed = @{}
  foreach ($name in $servers.Keys) { $times[$name] = @(); $failed[$name] = 0 }
  Write-Host 'Testing, about a minute...' -ForegroundColor Cyan
  # Servers take turns, so a hiccup on your line hits all of them alike
  foreach ($round in 1..4) {
    foreach ($domain in $domains) {
      foreach ($name in $servers.Keys) {
        $watch = [Diagnostics.Stopwatch]::StartNew()
        try {
          $null = Resolve-DnsName $domain -Type A -Server $servers[$name] -DnsOnly -NoHostsFile -QuickTimeout -ErrorAction Stop
          if ($round -gt 1) { $times[$name] += $watch.Elapsed.TotalMilliseconds }
        } catch { if ($round -gt 1) { $failed[$name]++ } }
      }
    }
  }
  $servers.Keys | ForEach-Object {
    $sorted = @($times[$_] | Sort-Object)
    [PSCustomObject]@{
      Provider = $_
      Address = $servers[$_]
      'Typical ms' = if ($sorted.Count) { [Math]::Round($sorted[[int][Math]::Floor($sorted.Count / 2)], 1) } else { 'no answer' }
      'Slow ms' = if ($sorted.Count) { [Math]::Round($sorted[[int][Math]::Floor($sorted.Count * 0.9)], 1) } else { '-' }
      Failed = $failed[$_]
    }
  } | Sort-Object Failed, { if ($_.'Typical ms' -is [string]) { 1e9 } else { $_.'Typical ms' } } | Format-Table -AutoSize
}`;
}

const providerList = (): string =>
    `<div class="wo-dns">${providers
        .map(p => {
            const addresses = p.v4.length
                ? `<div><code>${p.v4.join('</code> <code>')}</code></div>${p.v6.length ? `<div class="wo-dns-v6">IPv6: ${p.v6.join(', ')}</div>` : ''}`
                : '<div class="wo-dns-v6">Encrypted only (no ordinary address), so it is not in the test.</div>';
            return `<div><strong>${p.name}</strong>${addresses}<p>${p.blurb}</p><p><em>Blocks:</em> ${p.filtering}</p><p><em>Privacy:</em> ${p.privacy}</p></div>`;
        })
        .join('')}</div>`;

export function renderDns(p: Profile): string {
    const adapter = p.net === 'wifi' ? 'your Wi-Fi network' : p.net === 'ethernet' ? 'Ethernet' : 'your connection';
    const set =
        p.os === 'win11'
            ? [
                  `Settings ➔ Network & internet ➔ click ${adapter} ➔ next to <strong>DNS server assignment</strong> press <strong>Edit</strong> ➔ <strong>Manual</strong> ➔ IPv4 on.`,
                  'Type the first address as <strong>Preferred</strong> and the second as <strong>Alternate</strong>. Set “DNS over HTTPS” to <strong>On (automatic template)</strong> to encrypt your lookups, if it is offered.'
              ]
            : [
                  `Press <kbd>Win</kbd>+<kbd>R</kbd>, run <code>ncpa.cpl</code>, right-click ${adapter} ➔ Properties ➔ <strong>Internet Protocol Version 4</strong> ➔ Properties.`,
                  'Choose “Use the following DNS server addresses” and type the first and second address. Windows 10 cannot encrypt DNS here.'
              ];

    return step(
        'DNS: which is fastest for you?',
        `${note('DNS turns names like youtube.com into addresses. A faster one makes sites start loading sooner; it does <strong>not</strong> change your download speed or ping in games.')}
        ${note('Turn off any VPN, then paste this into PowerShell. It asks every provider below for the same sites, plus the one you use now. <strong>Typical ms</strong> is what matters, lower is better; skip any with failures. Differences of a few milliseconds are not worth caring about. It changes nothing.')}
        ${command('PowerShell: DNS speed test', dnsTestScript(), 'Copy test')}
        ${note('<strong>“In use now”</strong> is whatever your PC is set to at the moment you run it; its address tells you which. An address like 192.168.x.x is your router, which passes lookups on and remembers answers, so it often wins. Any other address matching a provider below is that provider.')}
        <div class="wo-subhead">To use the one you pick</div>
        ${list(set, 'ol')}
        ${note('<strong>Undo:</strong> set it back to <strong>Automatic</strong>. Keep automatic on work or school networks.')}
        <div class="wo-subhead">What each one does</div>
        ${providerList()}`
    );
}

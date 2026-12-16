/**
 * Builds the PC Builder's part files from a copy of BuildCores OpenDB (CC BY-NC-SA 4.0). Run it only to refresh
 * them; the site and the build do not use it. It needs Node 22.18 or newer.
 *
 *     git clone https://github.com/buildcores/buildcores-open-db <folder outside this repo>
 *     node src/tools/pcBuilder/catalogue/build.mts <that folder>
 *
 * The columns must match what ../data.ts (graphics cards) and ../search.ts (the rest) read.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** A part as the database holds it; every field is checked or cleaned before use. */
type Raw = Record<string, any>;
type Cell = string | number;
type Read = (o: Raw, name: string) => Cell[] | null;

const OUT = new URL('./', import.meta.url);
const BOARD_SIZES: Record<string, string> = {
    ATX: 'ATX',
    'Micro ATX': 'mATX',
    'Mini-ITX': 'ITX',
    'Mini ITX': 'ITX',
    EATX: 'EATX'
};

const text = (value: unknown): string =>
    String(value ?? '')
        .replaceAll('�', '')
        .split(/\s+/)
        .filter(Boolean)
        .join(' ');
/** 0 stands for unknown. */
const number = (value: unknown): number => (typeof value === 'number' && value > 0 ? value : 0);
const flag = (value: unknown): number => (value ? 1 : 0);
/** A socket or power supply shape, without spaces, so that a list of them can be split again. */
const code = (value: unknown): string => text(value).replaceAll(' ', '');
const upper = (values: unknown[] | undefined): string[] => (values ?? []).map(v => text(v).toUpperCase());
const isWhite = (o: Raw): number => {
    const colors = upper(o.color);
    return flag(colors.includes('WHITE') && !colors.includes('BLACK'));
};
const hasRgb = (o: Raw): number => flag(upper(o.lighting).some(v => v.includes('RGB')));

/** The Amazon.se product number, or ''. */
function asin(o: Raw): string {
    const listings: Raw[] = o.identifiers?.retailer_listings ?? [];
    const found = listings.find(
        l => l.source === 'amazon' && l.channel === 'se' && /^[A-Z0-9]{10}$/.test(String(l.source_product_id))
    );
    return found ? String(found.source_product_id) : '';
}

const gpu: Read = o => {
    const { length, tdp, memory, cooling = '' } = o;
    if (!(length && tdp && memory)) return null;
    const fans = /^(\d) Fan/.exec(cooling ?? '')?.[1];
    const drawn = fans ? Number(fans) : cooling === 'Passive' ? 0 : cooling === 'Blower' ? 1 : 2;
    const lit = (o.lighting ?? []).some((l: unknown) => l && l !== 'None');
    return [o.chipset ?? '', memory, length, tdp, drawn, flag(lit), isWhite(o)];
};

const cpu: Read = o => {
    const spec: Raw = o.specifications ?? {};
    // The most it draws; where that is missing, AMD's is about 1.35 times the TDP
    const watts = number(spec.ppt) || Math.round(number(spec.tdp) * 1.35);
    const graphics = text(spec.integratedGraphics?.model);
    if (!(o.socket && watts)) return null;
    return [
        code(o.socket),
        watts,
        flag(graphics && graphics !== 'None'),
        flag(spec.includesCooler),
        flag(o.microarchitecture === 'Zen 5')
    ];
};

const cooler: Read = o => {
    const sockets = (o.cpu_sockets ?? []).map(code).join(' ');
    if (!sockets) return null;
    const water = o.water_cooled;
    return [water ? 0 : number(o.height), sockets, water ? number(o.radiator_size) : 0, hasRgb(o), isWhite(o)];
};

const board: Read = (o, name) => {
    const size = BOARD_SIZES[o.form_factor];
    const memory: Raw = o.memory ?? {};
    const wireless = o.wireless_networking;
    // 1 has Wi-Fi, 0 has none, -1 unknown
    const wifi = wireless ? flag(wireless !== 'None') : /wi-?fi|\bAX\b|\bAC\b/i.test(name) ? 1 : -1;
    if (!(size && o.socket && memory.ram_type)) return null;
    const chipset = text(o.chipset).replace(/^(AMD|Intel) /, '');
    return [code(o.socket), size, wifi, chipset, memory.ram_type, number(memory.slots), number(o.fan_headers?.case_fan)];
};

const ram: Read = o => {
    const form: string = o.form_factor ?? '';
    const modules = o.modules?.quantity;
    // Desktop memory only: laptop and server memory do not fit these boards
    if (!form.includes('DIMM') || form.includes('SO-DIMM') || o.registered === 'Registered') return null;
    if (!(o.capacity && o.ram_type && modules)) return null;
    return [
        o.capacity,
        o.ram_type,
        modules,
        number(o.speed),
        number(o.cas_latency),
        flag(o.rgb),
        number(o.height)
    ];
};

const ssd: Read = o =>
    o.capacity ? [o.capacity, text(o.storage_type), text(o.form_factor), text(o.interface)] : null;

const psu: Read = o => {
    if (!o.wattage) return null;
    const rating = text(o.efficiency_rating).replace('80+', '').trim();
    return [o.wattage, rating, text(o.modular), number(o.length), code(o.form_factor).replace('/EPS', '')];
};

const pcCase: Read = o => {
    const sizes: string[] = (o.supported_motherboard_form_factors ?? []).flatMap((s: string) => BOARD_SIZES[s] ?? []);
    if (!sizes.length) return null;
    return [
        [...new Set(sizes)].join(' '),
        number(o.max_video_card_length),
        number(o.max_cpu_cooler_height),
        isWhite(o),
        (o.supported_power_supply_form_factors ?? []).map(code).join(' '),
        number(o.max_psu_length)
    ];
};

const fans: Read = o => {
    const { size, quantity } = o;
    // Smaller and larger ones are not case fans, or not a single fan
    if (!(size >= 80 && size <= 230 && quantity)) return null;
    const rgb = hasRgb(o) || flag(/RGB|Multicolor/i.test(o.led ?? ''));
    return [size, quantity, rgb, isWhite(o), flag(o.pwm)];
};

const KINDS: Record<string, { folder: string; read: Read; columns: string[] }> = {
    gpu: { folder: 'GPU', read: gpu, columns: ['chipset', 'vram', 'length', 'watts', 'fans', 'lit', 'white'] },
    cpu: { folder: 'CPU', read: cpu, columns: ['socket', 'watts', 'graphics', 'cooler', 'zen5'] },
    cooler: { folder: 'CPUCooler', read: cooler, columns: ['height', 'sockets', 'radiator', 'rgb', 'white'] },
    board: { folder: 'Motherboard', read: board, columns: ['socket', 'size', 'wifi', 'chipset', 'ramType', 'ramSlots', 'fanHeaders'] },
    ram: { folder: 'RAM', read: ram, columns: ['gb', 'type', 'modules', 'speed', 'cas', 'rgb', 'height'] },
    ssd: { folder: 'Storage', read: ssd, columns: ['gb', 'type', 'form', 'interface'] },
    psu: { folder: 'PSU', read: psu, columns: ['watts', 'rating', 'modular', 'length', 'form'] },
    fans: { folder: 'CaseFan', read: fans, columns: ['size', 'count', 'rgb', 'white', 'pwm'] },
    case: { folder: 'PCCase', read: pcCase, columns: ['sizes', 'maxGpu', 'maxCooler', 'white', 'psuForms', 'maxPsu'] }
};

const root = process.argv[2];
if (!root) throw new Error('Usage: node src/tools/pcBuilder/catalogue/build.mts <folder with buildcores-open-db>');
const commit = execFileSync('git', ['-C', root, 'rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim();

for (const [slot, { folder, read, columns }] of Object.entries(KINDS)) {
    const rows = new Map<string, Cell[]>();
    const dir = join(root, 'open-db', folder);
    for (const file of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
        const o = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Raw;
        const name = text(o.metadata?.name);
        const spec = name ? read(o, name) : null;
        if (!spec) continue;
        const key = JSON.stringify([name.toLowerCase(), ...spec]);
        // Graphics cards keep the store number last, the rest third
        const row = slot === 'gpu' ? [o.opendb_id, name, ...spec, asin(o)] : [o.opendb_id, name, asin(o), ...spec];
        if (!rows.has(key)) rows.set(key, row);
    }
    const sortKey = (row: Cell[]): string => String(row[1]).toLowerCase();
    const data = {
        source: `BuildCores OpenDB (https://github.com/buildcores/buildcores-open-db), commit ${commit}`,
        license: 'CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/)',
        changes: 'Only parts with the specs the PC Builder needs, duplicates removed, reduced to the fields it uses.',
        columns: slot === 'gpu' ? ['id', 'name', ...columns, 'asinSe'] : ['id', 'name', 'asinSe', ...columns],
        parts: [...rows.values()].sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0))
    };
    // One part per line, so that a refresh shows as a readable diff
    const body = JSON.stringify(data).replaceAll('],[', '],\n[');
    writeFileSync(new URL(`${slot}.json`, OUT), `${body}\n`);
    console.log(slot, rows.size, 'parts,', Math.round(Buffer.byteLength(body) / 1024), 'KB');
}

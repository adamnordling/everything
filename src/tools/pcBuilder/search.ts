/**
 * Every part type, searched in catalogue files made from BuildCores OpenDB (CC BY-NC-SA 4.0) by
 * catalogue/build.mts. The files hold specs and no prices, and each is downloaded when its field is first used.
 */
import { savesData } from '../../core/dom';
import { CURRENT_CHIP, PARTS, SLOTS, cardOf, type CardRow, type Parts, type Row, type Size, type Slot } from './data';
import gpuUrl from './catalogue/gpu.json?url';
import cpuUrl from './catalogue/cpu.json?url';
import coolerUrl from './catalogue/cooler.json?url';
import boardUrl from './catalogue/board.json?url';
import ramUrl from './catalogue/ram.json?url';
import ssdUrl from './catalogue/ssd.json?url';
import psuUrl from './catalogue/psu.json?url';
import caseUrl from './catalogue/case.json?url';
import fansUrl from './catalogue/fans.json?url';

type Part = Parts[Slot];
type Catalogued = Exclude<Slot, 'gpu'>;

const SHOWN = 60;

/** The hand-picked parts, offered without searching. Copied before any searched part joins PARTS. */
export const RECOMMENDED = Object.fromEntries((Object.keys(SLOTS) as Slot[]).map(slot => [slot, [...PARTS[slot]]])) as {
    [S in Slot]: Parts[S][];
};

/** One estimate per processor model, taken from the hand-picked ones. */
const CPU_PRICES = RECOMMENDED.cpu.map(part => {
    const model = part.name.replace(/ \(.*/, '').replace(/^(AMD|Intel) /, '');
    return { model: new RegExp(`${model}(?!\\w)`, 'i'), price: part.price };
});

/** A row's columns; the kinds are checked before a saved row gets here. */
const text = (row: Row, i: number): string => String(row[i]);
const num = (row: Row, i: number): number => Number(row[i]);
const capacity = (gb: number): string => (gb >= 1000 ? `${String(Math.round(gb / 100) / 10)} TB` : `${String(gb)} GB`);

/** What all parts but graphics cards share; `specs` is shown in the list and on the chosen part. */
function baseOf(
    row: Row,
    specs: (string | false)[],
    price: number | null = null
): { id: string; name: string; price: number | null; url?: string; short: string; note: string; row: Row } {
    const asin = text(row, 2);
    const short = specs.filter(Boolean).join(', ');
    const estimate = price === null ? 'No price checked for this part.' : 'The price is typical for this model.';
    return {
        id: `od-${text(row, 0)}`,
        name: text(row, 1),
        price,
        ...(asin ? { url: `https://www.amazon.se/dp/${asin}` } : {}),
        short,
        note: `${short}. ${estimate}`,
        row
    };
}

/**
 * For each part type: its file, the kinds of the columns after id, name and store number (s text, n number), and
 * how a row becomes a part. 0 and '' in a row stand for unknown.
 */
const KINDS: { [S in Catalogued]: { url: string; columns: string; make: (row: Row) => Parts[S] } } = {
    cpu: {
        url: cpuUrl,
        columns: 'snnnn',
        make: row => {
            const socket = text(row, 3);
            const watts = num(row, 4);
            const graphics = num(row, 5) === 1;
            const cooler = num(row, 6) === 1;
            const price = CPU_PRICES.find(p => p.model.test(text(row, 1)))?.price ?? null;
            const specs = [socket, `${String(watts)} W`, !graphics && 'no graphics', cooler && 'cooler included'];
            return { ...baseOf(row, specs, price), socket, watts, graphics, cooler, zen5: num(row, 7) === 1 };
        }
    },
    cooler: {
        url: coolerUrl,
        columns: 'nsnnn',
        make: row => {
            const height = num(row, 3);
            const sockets = text(row, 4).split(' ');
            const radiator = num(row, 5);
            const specs = [
                radiator ? `${String(radiator)} mm radiator` : height > 0 && `${String(height)} mm tall`,
                sockets.includes('AM5') && 'AM5',
                sockets.includes('LGA1851') && 'LGA1851'
            ];
            return {
                ...baseOf(row, specs),
                height: height || null,
                sockets,
                ...(radiator ? { radiator } : {}),
                rgb: num(row, 6) === 1,
                white: num(row, 7) === 1
            };
        }
    },
    board: {
        url: boardUrl,
        columns: 'ssnssnn',
        make: row => {
            const socket = text(row, 3);
            const size = text(row, 4) as Size;
            const wifi = num(row, 5);
            const chipset = text(row, 6);
            const ram = text(row, 7);
            return {
                ...baseOf(row, [socket, chipset, size, ram, wifi === 1 && 'Wi-Fi']),
                socket,
                size,
                wifi: wifi < 0 ? null : wifi === 1,
                chipset,
                ram,
                slots: num(row, 8) || null,
                ...(num(row, 9) ? { fanHeaders: num(row, 9) } : {})
            };
        }
    },
    ram: {
        url: ramUrl,
        columns: 'nsnnnnn',
        make: row => {
            const gb = num(row, 3);
            const type = text(row, 4);
            const modules = num(row, 5);
            const speed = num(row, 6);
            const cas = num(row, 7);
            const specs = [
                `${String(gb)} GB (${String(modules)}×${String(gb / modules)})`,
                speed ? `${type}-${String(speed)}` : type,
                cas > 0 && `CL${String(cas)}`
            ];
            const height = num(row, 9);
            return { ...baseOf(row, specs), gb, type, modules, rgb: num(row, 8) === 1, ...(height ? { height } : {}) };
        }
    },
    ssd: {
        url: ssdUrl,
        columns: 'nsss',
        make: row => {
            const form = text(row, 5);
            const link = text(row, 6);
            return {
                ...baseOf(row, [capacity(num(row, 3)), text(row, 4), form, link]),
                // An M.2 drive sits on the board even when it uses SATA
                sata: link.startsWith('SATA') && !form.startsWith('M.2')
            };
        }
    },
    psu: {
        url: psuUrl,
        columns: 'nssns',
        make: row => {
            const watts = num(row, 3);
            const modular = text(row, 5);
            const length = num(row, 6);
            const cables = modular === 'Full' ? 'fully modular' : modular === 'Semi-Modular' && 'semi-modular';
            return {
                ...baseOf(row, [`${String(watts)} W`, text(row, 4), cables]),
                watts,
                ...(length ? { length } : {}),
                ...(text(row, 7) ? { form: text(row, 7) } : {})
            };
        }
    },
    fans: {
        url: fansUrl,
        columns: 'nnnnn',
        make: row => {
            const size = num(row, 3);
            const count = num(row, 4);
            const rgb = num(row, 5) === 1;
            const specs = [`${String(count)} × ${String(size)} mm`, num(row, 7) === 1 && 'PWM', rgb && 'RGB'];
            return { ...baseOf(row, specs), size, count, rgb };
        }
    },
    case: {
        url: caseUrl,
        columns: 'snnnsn',
        make: row => {
            const sizes = text(row, 3).split(' ') as Size[];
            const maxGpu = num(row, 4);
            const maxCooler = num(row, 5);
            const psuForms = text(row, 7);
            const maxPsu = num(row, 8);
            const specs = [
                sizes.join('/'),
                maxGpu > 0 && `card up to ${String(maxGpu)} mm`,
                maxCooler > 0 && `cooler up to ${String(maxCooler)} mm`
            ];
            return {
                ...baseOf(row, specs),
                sizes,
                maxGpu: maxGpu || null,
                maxCooler: maxCooler || null,
                radiator: null,
                fans: null,
                white: num(row, 6) === 1,
                ...(psuForms ? { psuForms: psuForms.split(' ') } : {}),
                ...(maxPsu ? { maxPsu } : {})
            };
        }
    }
};

const partOf = (slot: Slot, row: Row): Part => (slot === 'gpu' ? cardOf(row as CardRow) : KINDS[slot].make(row));

/** The maker of the chip, so that searching for it works whatever the card is called. */
function makerOf(name: string): string {
    if (/geforce|rtx|gtx|quadro/.test(name)) return 'nvidia';
    if (/radeon|\brx\b/.test(name)) return 'amd';
    return /\barc\b/.test(name) ? 'intel' : '';
}

/** The text a part is found by; sizes also without their space, as in "32gb". */
function searchable(part: Part): string {
    const own = `${part.name} ${'chip' in part ? part.chip : (part.short ?? '')}`.toLowerCase();
    const joined = own.replace(/(\d) (gb|tb|w|mm)\b/g, '$1$2');
    return `${own} ${joined} ${'chip' in part ? makerOf(own) : ''}`;
}

/** Whether it is of a kind still sold today. */
function isCurrent(part: Part): boolean {
    if ('chip' in part) return CURRENT_CHIP.test(part.chip);
    if ('socket' in part) return /^(AM5|LGA1851)$/.test(part.socket);
    if ('sockets' in part) return part.sockets.includes('AM5');
    if ('modules' in part) return part.type === 'DDR5';
    return true;
}

interface Entry {
    part: Part;
    text: string;
}

async function load(slot: Slot): Promise<Entry[]> {
    const response = await fetch(slot === 'gpu' ? gpuUrl : KINDS[slot].url);
    if (!response.ok) throw new Error(`Catalogue: ${String(response.status)}`);
    const { parts } = (await response.json()) as { parts: Row[] };
    // Current ones first, and by name within each
    return parts
        .map(row => partOf(slot, row))
        .sort((a, b) => Number(isCurrent(b)) - Number(isCurrent(a)))
        .map(part => ({ part, text: searchable(part) }));
}

const loading = new Map<Slot, Promise<Entry[]>>();
const loaded = new Set<Slot>();

/** Whether a search of this kind answers at once. */
export const isLoaded = (slot: Slot): boolean => loaded.has(slot);

/** Every part of a kind, fetched once. */
function entriesOf(slot: Slot): Promise<Entry[]> {
    let entries = loading.get(slot);
    if (!entries) {
        entries = load(slot)
            .then(all => {
                loaded.add(slot);
                return all;
            })
            .catch((error: unknown) => {
                loading.delete(slot); // so that the next search tries again
                throw error;
            });
        loading.set(slot, entries);
    }
    return entries;
}

/** Fetches a kind ahead, so that the first search answers at once. */
export function preloadParts(slot: Slot): void {
    if (!savesData()) entriesOf(slot).catch(() => undefined);
}

/** The first matches, and how many there are in all. */
export async function findParts(slot: Slot, typed: string): Promise<{ parts: Part[]; total: number }> {
    const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
    const all = await entriesOf(slot);
    const found = all.filter(entry => words.every(word => entry.text.includes(word)));
    return { parts: found.slice(0, SHOWN).map(entry => entry.part), total: found.length };
}

/** Makes a part from a catalogue pickable like the listed ones. */
export function addPart(slot: Slot, part: Part): void {
    const known = PARTS[slot] as Part[];
    if (!known.some(other => other.id === part.id)) known.push(part);
}

/** A part saved on an earlier visit, rebuilt from its row so that its price estimate is today's. */
export function storedPart(slot: Slot, row: unknown): Part | undefined {
    // Graphics rows hold the store number last, the others third
    const kinds = slot === 'gpu' ? 'sssnnnnnns' : `sss${KINDS[slot].columns}`;
    if (!Array.isArray(row) || row.length !== kinds.length) return undefined;
    const fits = row.every((value: unknown, i) =>
        kinds[i] === 's' ? typeof value === 'string' : typeof value === 'number' && Number.isFinite(value)
    );
    if (!fits) return undefined;
    const asin = String(row[slot === 'gpu' ? 9 : 2]);
    return /^([A-Z0-9]{10})?$/.test(asin) ? partOf(slot, row as Row) : undefined;
}

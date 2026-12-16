import { PARTS, SLOTS, type Parts, type Picks, type Slot } from './data';

export type Build = { [S in Slot]?: Parts[S] | undefined };

export interface Issue {
    level: 'error' | 'warn' | 'tip';
    text: string;
    /** The parts to mark in the drawing. */
    slots: Slot[];
}

const find = <S extends Slot>(slot: S, id: string | undefined): Parts[S] | undefined =>
    PARTS[slot].find(part => part.id === id);

/** `packs` is how many of the chosen fan pack are bought. */
export function buildOf(picks: Picks, packs = 1): Build {
    const pack = find('fans', picks.fans);
    return {
        fans: pack && {
            ...pack,
            count: pack.count * packs,
            price: pack.price === null ? null : pack.price * packs
        },
        cpu: find('cpu', picks.cpu),
        cooler: find('cooler', picks.cooler),
        board: find('board', picks.board),
        ram: find('ram', picks.ram),
        gpu: find('gpu', picks.gpu),
        ssd: find('ssd', picks.ssd),
        psu: find('psu', picks.psu),
        case: find('case', picks.case)
    };
}

/** Estimated draw under load, with 100 W for the board, memory, drives and fans. */
export const drawOf = (b: Build): number => (b.cpu || b.gpu ? (b.cpu?.watts ?? 0) + (b.gpu?.watts ?? 0) + 100 : 0);

/** The draw plus 30 % headroom, rounded up to a size that is sold. */
export const psuFor = (b: Build): number => Math.ceil((drawOf(b) * 1.3) / 50) * 50;

/** A built-in cooler or graphics makes that slot optional. */
export function missing(b: Build): Slot[] {
    return (Object.keys(SLOTS) as Slot[]).filter(slot => {
        if (b[slot] || slot === 'fans') return false;
        if (slot === 'cooler') return !b.cpu?.cooler;
        if (slot === 'gpu') return !b.cpu?.graphics;
        return true;
    });
}

export function check(b: Build): Issue[] {
    const issues: Issue[] = [];
    const add = (level: Issue['level'], text: string, ...slots: Slot[]): void => {
        issues.push({ level, text, slots });
    };
    const { cpu, cooler, board, ram, gpu, psu } = b;
    const box = b.case;

    if (cpu && board && cpu.socket !== board.socket)
        add('error', `The processor needs an ${cpu.socket} motherboard; this one is ${board.socket}.`, 'cpu', 'board');
    if (cpu && cooler && !cooler.sockets.includes(cpu.socket))
        add('error', `The cooler does not fit the ${cpu.socket} socket.`, 'cooler');
    if (cpu && !cpu.graphics && !gpu)
        add('error', 'This processor has no built-in graphics, so you need a graphics card.', 'gpu');
    if (board && ram && board.ram !== ram.type)
        add('error', `The motherboard takes ${board.ram} memory; this is ${ram.type}.`, 'ram', 'board');
    if (board?.slots && ram && ram.modules > board.slots)
        add('error', `The memory is ${String(ram.modules)} sticks; the board has ${String(board.slots)} slots.`, 'ram');
    if (board && box && !box.sizes.includes(board.size))
        add('error', `The case does not take ${board.size} motherboards.`, 'board', 'case');
    if (gpu && box?.maxGpu && gpu.length > box.maxGpu)
        add('error', `The graphics card is ${String(gpu.length)} mm; the case fits ${String(box.maxGpu)} mm.`, 'gpu');
    if (cooler?.height && box?.maxCooler && cooler.height > box.maxCooler)
        add('error', `The cooler is ${String(cooler.height)} mm; the case fits ${String(box.maxCooler)} mm.`, 'cooler');
    if (psu && psu.watts < drawOf(b))
        add('error', `The power supply is too small for an estimated ${String(drawOf(b))} W.`, 'psu');
    else if (psu && psu.watts < psuFor(b)) add('warn', `Little headroom. Pick at least ${String(psuFor(b))} W.`, 'psu');

    if (psu && box) {
        // The hand-picked power supplies are all ATX
        const form = psu.form ?? 'ATX';
        if (box.psuForms && !box.psuForms.includes(form)) {
            if (form.startsWith('SFX') && box.psuForms.includes('ATX'))
                add('warn', `An ${form} power supply needs an adapter bracket in this case.`, 'psu');
            else add('error', `The case does not take ${form} power supplies.`, 'psu', 'case');
        } else if (!box.psuForms && box.sizes.every(size => size === 'ITX'))
            add('tip', 'Could not check the power supply shape: small cases often take only SFX ones.', 'case');
        if (box.maxPsu && psu.length && psu.length > box.maxPsu)
            add(
                'error',
                `The power supply is ${String(psu.length)} mm; the case fits ${String(box.maxPsu)} mm.`,
                'psu'
            );
    }
    // No cooler lists how tall the memory under it may be, so this is a rule of thumb
    if (ram?.height && ram.height > 44 && cooler && !cooler.radiator)
        add('tip', `The memory is ${String(ram.height)} mm tall. Check that the cooler leaves room for it.`, 'ram');
    if (gpu && box && !box.maxGpu)
        add('tip', 'Could not check that the graphics card fits: the case length limit is unknown.', 'case');
    if (cooler && !cooler.radiator && box && !(cooler.height && box.maxCooler))
        add('tip', 'Could not check that the cooler fits under the side panel: a height is unknown.', 'cooler');
    if (cooler?.radiator && box && (!box.radiator || cooler.radiator > box.radiator))
        add('warn', `Check that the case takes a ${String(cooler.radiator)} mm radiator.`, 'cooler', 'case');
    if (cpu && cooler && cpu.watts >= 200 && !cooler.radiator)
        add('warn', 'This processor runs very hot. A liquid cooler is recommended.', 'cooler');
    if (cpu?.zen5 && board?.chipset.startsWith('B650'))
        add('warn', 'A B650 board may need a BIOS update before it starts with a Ryzen 9000 processor.', 'board');
    if (cpu && !cpu.graphics && gpu) add('tip', 'No built-in graphics: a faulty card leaves you without a picture.');
    if (board?.wifi === false) add('tip', 'No Wi-Fi on this board. Plan for a network cable or an adapter.');
    if (ram && ram.gb < 32) add('tip', '32 GB of memory is recommended for new games and heavy multitasking.', 'ram');
    if (gpu && gpu.vram < 12) add('tip', '8 GB of graphics memory can run short at 1440p.', 'gpu');
    if (cpu?.cooler && !cooler) add('tip', 'The included cooler works; a tower cooler is quieter.');
    checkFans(b, add);
    return issues;
}

/** Whether the computer gets enough air, and whether the chosen fans can be connected. */
function checkFans(b: Build, add: (level: Issue['level'], text: string, ...slots: Slot[]) => void): void {
    const { fans, board, case: box } = b;
    const count = fans?.count ?? 0;
    if (box?.fans === false && count < 3)
        add(
            'warn',
            count
                ? 'This case comes without fans; use at least three: two in front and one at the back.'
                : 'This needs extra fans: the case comes without any. Add at least three.',
            'fans'
        );
    else if (box && box.fans === null && !count)
        add('tip', 'Could not tell whether this case includes fans. Check, or add at least three.', 'fans');
    else if (box?.fans && !count && drawOf(b) >= 500)
        add('tip', 'A powerful build: an extra fan or two helps keep it cool.', 'fans');
    if (fans && board?.fanHeaders && count > board.fanHeaders)
        add(
            'warn',
            `The board has ${String(board.fanHeaders)} case fan connectors for ${String(count)} fans; use a splitter or hub.`,
            'fans'
        );
    if (fans && fans.size !== 120 && fans.size !== 140)
        add('tip', `Check that the case has places for ${String(fans.size)} mm fans.`, 'fans');
}

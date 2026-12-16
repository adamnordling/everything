import { copyText, escapeHtml as esc, keepFocus, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import { CHECKED, PARTS, PRESETS, SLOTS, type Parts, type Picks, type Slot } from './data';
import { buildOf, check, drawOf, missing, psuFor, type Build, type Issue } from './check';
import { CASE, scene } from './preview';
import { initStage } from './stage';
import { addPart, storedPart } from './search';
import { attachPartSearch } from './combo';
import { createCables, inTheBox } from './cables';
import template from './pcBuilderView.html?raw';
import './pcBuilder.css';

const STORAGE_KEY = 'everything:pc-builder:v1';
const money = new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 });
const slots = Object.keys(SLOTS) as Slot[];
/** Prices change often, so they are shown rounded, as estimates. */
const about = (price: number | null): string =>
    price === null ? 'no estimate' : `≈ ${money.format(Math.round(price / 100) * 100)}`;

/** A graphics card without a price is told apart by its length. */
const lengthOf = (part: Parts[Slot]): string => ('chip' in part ? `${String(part.length)} mm` : '');

const MAX_PACKS = 6;

interface State {
    picks: Picks;
    /** How many of the chosen fan pack. */
    packs: number;
}

function load(): State {
    const stored = readRecord(STORAGE_KEY);
    const saved = stored['picks'];
    const picks: Picks = {};
    for (const [slot, id] of Object.entries(typeof saved === 'object' && saved !== null ? saved : {})) {
        if (slots.includes(slot as Slot) && typeof id === 'string') picks[slot as Slot] = id;
    }
    // Parts chosen from the search are saved as their rows, so that no catalogue is needed to show them again
    const rows = stored['found'];
    for (const slot of slots) {
        const row = typeof rows === 'object' && rows !== null ? (rows as Record<string, unknown>)[slot] : undefined;
        const part = storedPart(slot, row);
        if (part) addPart(slot, part);
    }
    const packs = Number(stored['packs']);
    return { picks, packs: Number.isInteger(packs) && packs >= 1 && packs <= MAX_PACKS ? packs : 1 };
}

/** A one-line strip: the mouse can drag or wheel it (touch already swipes), and the ends that hide more fade. */
function initStrip(strip: HTMLElement): void {
    // As on the dashboard's weather strip: the wheel scrolls sideways, and at either end the page
    strip.addEventListener(
        'wheel',
        event => {
            const move = event.deltaY + event.deltaX;
            const room = move < 0 ? strip.scrollLeft : strip.scrollWidth - strip.clientWidth - strip.scrollLeft;
            if (move !== 0 && room > 1) {
                event.preventDefault();
                strip.scrollLeft += move;
            }
        },
        { passive: false }
    );

    const edges = (): void => {
        strip.classList.toggle('fade-left', strip.scrollLeft > 4);
        strip.classList.toggle('fade-right', strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 4);
    };
    strip.addEventListener('scroll', edges, { passive: true });
    new ResizeObserver(edges).observe(strip);
    new MutationObserver(edges).observe(strip, { childList: true });

    let from: { x: number; left: number } | undefined;
    let dragged = false;
    strip.addEventListener('pointerdown', event => {
        dragged = false;
        if (event.pointerType === 'mouse' && event.button === 0)
            from = { x: event.clientX, left: strip.scrollLeft };
    });
    strip.addEventListener('pointermove', event => {
        if (!from) return;
        const dx = event.clientX - from.x;
        if (!dragged) {
            if (Math.abs(dx) < 5) return;
            // Captured only once it is a drag, so that a plain click still reaches its button
            dragged = true;
            strip.setPointerCapture(event.pointerId);
            strip.classList.add('is-dragging');
        }
        strip.scrollLeft = from.left - dx;
    });
    const end = (): void => {
        from = undefined;
        strip.classList.remove('is-dragging');
    };
    strip.addEventListener('pointerup', end);
    strip.addEventListener('pointercancel', end);
    // A press that left before it became a drag must not carry on when the mouse returns
    strip.addEventListener('pointerleave', () => {
        if (!dragged) end();
    });
    strip.addEventListener(
        'click',
        event => {
            // detail is 0 for a keyboard press, which is never the end of a drag
            if (dragged && event.detail) event.stopPropagation();
        },
        true
    );
}

export function initPcBuilder(view: HTMLElement): void {
    view.innerHTML = template;
    const list = req('#pc-parts', view);
    const stage = req('#pc-stage', view);
    const model = req('#pc-model', view);
    const powerButton = req('#pc-power', view);
    const panelButton = req('#pc-panel', view);
    const boot = req('#pc-boot', view);
    const summary = req('#pc-summary', view);
    const state = load();
    const cables = createCables(req('#pc-wires', view), req('#pc-chips', view), req('#pc-cable-info', view), () => {
        // The side comes off to show the cables
        setPanel(false);
        boot.textContent = '';
    });

    const linkOf = (part: Parts[Slot]): string =>
        part.url ?? `https://komponentkoll.se/search?t=${encodeURIComponent(part.name)}`;

    function row(slot: Slot, build: Build, issues: Issue[]): string {
        const part = build[slot];
        const level = issues.find(i => i.slots.includes(slot) && i.level === 'error') ? ' is-bad' : '';
        const included = part ? inTheBox(slot, build) : '';
        const name = SLOTS[slot].toLowerCase();
        const field = `<div class="pc-combo">
            <input id="pc-${slot}" type="text" class="handbook-input" data-key="pick:${slot}" value="${esc(part?.name ?? '')}" placeholder="Search" spellcheck="false" autocomplete="off" role="combobox" aria-controls="pc-options-${slot}" aria-autocomplete="list" aria-expanded="false" />
            ${part ? `<button type="button" class="pc-remove" data-key="clear:${slot}" data-remove="${slot}" aria-label="Remove the ${name}">×</button>` : ''}
            <ul id="pc-options-${slot}" class="pc-options" role="listbox" popover="manual"></ul>
        </div>`;
        // The fans are sold in packs, so the number of packs is chosen too
        const pack = slot === 'fans' && part ? PARTS.fans.find(p => p.id === part.id)?.count : undefined;
        const packs = pack
            ? `<label class="pc-packs">Packs
                   <select data-key="packs" data-packs>${Array.from({ length: MAX_PACKS }, (_, i) => `<option value="${String(i + 1)}"${i + 1 === state.packs ? ' selected' : ''}>${String(i + 1)} (${String((i + 1) * pack)} fan${(i + 1) * pack > 1 ? 's' : ''})</option>`).join('')}</select>
               </label>`
            : '';
        const details = part
            ? `<p>${esc(part.note)}</p>
               ${packs}
               ${included ? `<p class="pc-note">In the box: ${esc(included)}.</p>` : ''}
               <div class="pc-price">
                   <strong>${about(part.price)}</strong>
                   <a href="${esc(linkOf(part))}" target="_blank" rel="noopener noreferrer">${linkOf(part).includes('amazon.se') ? 'Find on Amazon.se' : "Check today's price"} ↗</a>
               </div>`
            : '';
        return `<li class="pc-row${level}">
            <label for="pc-${slot}">${SLOTS[slot]}</label>
            ${field}
            ${details}
        </li>`;
    }

    function total(build: Build): string {
        const sum = slots.reduce((all, slot) => all + (build[slot]?.price ?? 0), 0);
        const unpriced = slots.filter(slot => build[slot]?.price === null).length;
        return `${about(sum)}${unpriced ? ` + ${String(unpriced)} without a price` : ''}`;
    }

    function report(build: Build, issues: Issue[]): string {
        const empty = missing(build);
        const errors = issues.filter(i => i.level === 'error').length;
        const status = errors
            ? `<p class="pc-status is-bad">${String(errors)} problem${errors > 1 ? 's' : ''} to fix</p>`
            : empty.length
              ? `<p class="pc-status">Still missing: ${empty.map(s => SLOTS[s].toLowerCase()).join(', ')}</p>`
              : '<p class="pc-status is-good">Complete, and no conflicts found</p>';
        const draw = drawOf(build);
        return `<p class="pc-total">${total(build)}</p>
            ${status}
            ${draw ? `<p>Estimated draw ${String(draw)} W · recommended power supply ${String(psuFor(build))} W or more</p>` : ''}
            <ul class="pc-issues">${issues.map(i => `<li class="is-${i.level}">${esc(i.text)}</li>`).join('')}</ul>`;
    }

    function setPower(on: boolean): void {
        stage.classList.toggle('is-on', on);
        req('#pc-power-label', view).textContent = on ? 'Power off' : 'Power on';
        powerButton.setAttribute('aria-pressed', String(on));
    }

    function setPanel(on: boolean): void {
        stage.classList.toggle('is-open', !on);
        panelButton.setAttribute('aria-pressed', String(on));
    }

    /** Starts only a complete build without conflicts, and says why when it cannot. */
    function pressPower(): void {
        const build = buildOf(state.picks, state.packs);
        const problem = check(build).find(issue => issue.level === 'error');
        const empty = missing(build);
        if (problem) boot.textContent = `It will not start: ${problem.text}`;
        else if (empty.length)
            boot.textContent = `It will not start without: ${empty.map(s => SLOTS[s].toLowerCase()).join(', ')}.`;
        else {
            const on = !stage.classList.contains('is-on');
            setPower(on);
            boot.textContent = on ? 'It starts.' : '';
        }
    }

    function pickPart(slot: Slot, id: string): void {
        state.picks[slot] = id;
        if (slot === 'fans') state.packs = 1;
        cables.reset(slot);
        save();
    }

    /** Fades the edge of the parts box where more is hidden. */
    function fadeParts(): void {
        list.dataset['fade'] = [
            list.scrollTop > 2 ? 'top' : '',
            list.scrollTop + list.clientHeight < list.scrollHeight - 2 ? 'bottom' : ''
        ]
            .filter(Boolean)
            .join(' ');
    }

    function draw(): void {
        const build = buildOf(state.picks, state.packs);
        const issues = check(build);
        const bad = new Set(issues.filter(i => i.level === 'error').flatMap(i => i.slots));
        const scrolled = list.scrollTop;
        list.innerHTML = slots.map(slot => row(slot, build, issues)).join('');
        list.scrollTop = scrolled;
        fadeParts();
        model.innerHTML = scene(build, bad);
        for (const slot of slots) {
            attachPartSearch(
                slot,
                req<HTMLInputElement>(`#pc-${slot}`, view),
                req(`#pc-options-${slot}`, view),
                part => (part.price === null ? (part.short ?? lengthOf(part)) : about(part.price)),
                part => {
                    addPart(slot, part);
                    pickPart(slot, part.id);
                }
            );
        }
        cables.sync(build);
        // A complete build without conflicts starts by itself
        setPower(!bad.size && !missing(build).length);
        boot.textContent = '';
        summary.innerHTML = report(build, issues);
    }

    const save = (): void => {
        const build = buildOf(state.picks, state.packs);
        const found = Object.fromEntries(slots.flatMap(slot => (build[slot]?.row ? [[slot, build[slot].row]] : [])));
        writeJson(STORAGE_KEY, { ...state, found });
        keepFocus(view, draw);
    };

    view.addEventListener('change', event => {
        const target = event.target as HTMLSelectElement;
        if (!target.matches('[data-packs]')) return;
        state.packs = Number(target.value);
        save();
    });

    view.addEventListener('click', event => {
        const target = event.target as Element;
        const preset = target.closest<HTMLElement>('[data-preset]')?.dataset['preset'];
        const cable = target.closest<HTMLElement>('[data-cable]')?.dataset['cable'];
        const all = target.closest<HTMLElement>('[data-cables]')?.dataset['cables'];
        const remove = target.closest<HTMLElement>('[data-remove]')?.dataset['remove'] as Slot | undefined;
        if (remove) pickPart(remove, '');
        else if (target.closest('#pc-power, [data-power]')) pressPower();
        else if (target.closest('#pc-panel')) setPanel(stage.classList.contains('is-open'));
        else if (cable) cables.toggle(cable);
        else if (all) cables.setAll(all === 'on');
        else if (preset) {
            state.picks = { ...PRESETS.find(p => p.name === preset)?.picks };
            state.packs = 1;
            cables.reset();
            save();
        } else if (target.closest('#pc-clear')) {
            state.picks = {};
            state.packs = 1;
            cables.reset();
            save();
        } else if (target.closest('#pc-copy')) {
            const build = buildOf(state.picks, state.packs);
            const lines = slots.flatMap(s => {
                const part = build[s];
                if (!part) return [];
                const count = s === 'fans' ? `, ${String(build.fans?.count)} in all` : '';
                return [`${SLOTS[s]}: ${part.name}${count} – ${about(part.price)}`];
            });
            if (lines.length) copyText([...lines, `Total: ${total(build)}`].join('\n'), req('#pc-copy', view));
        }
    });

    req('#pc-presets', view).innerHTML = PRESETS.map(
        p => `<button type="button" class="btn-action-pill" data-preset="${esc(p.name)}">${esc(p.name)}</button>`
    ).join('');
    req('#pc-checked', view).textContent = CHECKED;
    stage.style.setProperty('--case-w', `${String(CASE.w)}px`);
    stage.style.setProperty('--case-h', `${String(CASE.h)}px`);
    initStage(view);
    list.addEventListener('scroll', fadeParts, { passive: true });
    new ResizeObserver(fadeParts).observe(list);
    view.querySelectorAll<HTMLElement>('.pc-strip').forEach(initStrip);
    draw();
}

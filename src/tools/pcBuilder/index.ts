import { copyText, escapeHtml as esc, keepFocus, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import { CHECKED, PARTS, PRESETS, SLOTS, type Parts, type Picks, type Slot } from './data';
import { buildOf, check, drawOf, missing, psuFor, type Build, type Issue } from './check';
import { CASE, scene } from './preview';
import { initStage } from './stage';
import { createCables, inTheBox } from './cables';
import template from './pcBuilderView.html?raw';
import './pcBuilder.css';

const STORAGE_KEY = 'everything:pc-builder:v1';
const money = new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 });
const slots = Object.keys(SLOTS) as Slot[];
/** Prices change often, so they are shown rounded, as estimates. */
const about = (price: number): string => `≈ ${money.format(Math.round(price / 100) * 100)}`;

function load(): Picks {
    const stored = readRecord(STORAGE_KEY)['picks'];
    const picks: Picks = {};
    for (const [slot, id] of Object.entries(typeof stored === 'object' && stored !== null ? stored : {})) {
        if (slots.includes(slot as Slot) && typeof id === 'string') picks[slot as Slot] = id;
    }
    return picks;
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
    const state = { picks: load() };

    const cables = createCables(req('#pc-wires', view), req('#pc-chips', view), req('#pc-cable-info', view), () => {
        // The side comes off to show the cables
        setPanel(false);
        boot.textContent = '';
    });

    const linkOf = (part: Parts[Slot]): string =>
        part.url ?? `https://komponentkoll.se/search?t=${encodeURIComponent(part.name)}`;

    function row(slot: Slot, build: Build, issues: Issue[]): string {
        const part = build[slot];
        const options = PARTS[slot].map(
            p => `<option value="${p.id}"${p === part ? ' selected' : ''}>${esc(`${p.name} · ${about(p.price)}`)}</option>`
        );
        const level = issues.find(i => i.slots.includes(slot) && i.level === 'error') ? ' is-bad' : '';
        const included = part ? inTheBox(slot, build) : '';
        const details = part
            ? `<p>${esc(part.note)}</p>
               ${included ? `<p class="pc-note">In the box: ${esc(included)}.</p>` : ''}
               <div class="pc-price">
                   <strong>${about(part.price)}</strong>
                   <a href="${esc(linkOf(part))}" target="_blank" rel="noopener noreferrer">Check today's price ↗</a>
               </div>`
            : '';
        return `<li class="pc-row${level}">
            <label for="pc-${slot}">${SLOTS[slot]}</label>
            <select id="pc-${slot}" data-key="pick:${slot}" data-pick="${slot}">
                <option value="">Choose…</option>${options.join('')}
            </select>
            ${details}
        </li>`;
    }

    const total = (build: Build): number => slots.reduce((sum, slot) => sum + (build[slot]?.price ?? 0), 0);

    function report(build: Build, issues: Issue[]): string {
        const empty = missing(build);
        const errors = issues.filter(i => i.level === 'error').length;
        const status = errors
            ? `<p class="pc-status is-bad">${String(errors)} problem${errors > 1 ? 's' : ''} to fix</p>`
            : empty.length
              ? `<p class="pc-status">Still missing: ${empty.map(s => SLOTS[s].toLowerCase()).join(', ')}</p>`
              : '<p class="pc-status is-good">Complete, and no conflicts found</p>';
        const draw = drawOf(build);
        return `<p class="pc-total">${about(total(build))}</p>
            ${status}
            ${draw ? `<p>Estimated draw ${String(draw)} W · recommended power supply ${String(psuFor(build))} W or more</p>` : ''}
            <ul class="pc-issues">${issues.map(i => `<li class="is-${i.level}">${esc(i.text)}</li>`).join('')}</ul>`;
    }

    function setPower(on: boolean): void {
        stage.classList.toggle('is-on', on);
        powerButton.textContent = on ? 'Power off' : 'Power on';
        powerButton.setAttribute('aria-pressed', String(on));
    }

    function setPanel(on: boolean): void {
        stage.classList.toggle('is-open', !on);
        panelButton.setAttribute('aria-pressed', String(on));
    }

    /** Starts only a complete build without conflicts, and says why when it cannot. */
    function pressPower(): void {
        const build = buildOf(state.picks);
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

    function draw(): void {
        const build = buildOf(state.picks);
        const issues = check(build);
        const bad = new Set(issues.filter(i => i.level === 'error').flatMap(i => i.slots));
        list.innerHTML = slots.map(slot => row(slot, build, issues)).join('');
        model.innerHTML = scene(build, bad);
        cables.sync(build);
        // A complete build without conflicts starts by itself
        setPower(!bad.size && !missing(build).length);
        boot.textContent = '';
        summary.innerHTML = report(build, issues);
    }

    const save = (): void => {
        writeJson(STORAGE_KEY, state);
        keepFocus(view, draw);
    };

    view.addEventListener('change', event => {
        const target = event.target as HTMLSelectElement;
        const slot = target.dataset['pick'] as Slot | undefined;
        if (!slot) return;
        state.picks[slot] = target.value;
        cables.reset(slot);
        save();
    });

    view.addEventListener('click', event => {
        const target = event.target as Element;
        const preset = target.closest<HTMLElement>('[data-preset]')?.dataset['preset'];
        const cable = target.closest<HTMLElement>('[data-cable]')?.dataset['cable'];
        const all = target.closest<HTMLElement>('[data-cables]')?.dataset['cables'];
        if (target.closest('#pc-power, [data-power]')) pressPower();
        else if (target.closest('#pc-panel')) setPanel(stage.classList.contains('is-open'));
        else if (cable) cables.toggle(cable);
        else if (all) cables.setAll(all === 'on');
        else if (preset) {
            state.picks = { ...PRESETS.find(p => p.name === preset)?.picks };
            cables.reset();
            save();
        } else if (target.closest('#pc-clear')) {
            state.picks = {};
            cables.reset();
            save();
        } else if (target.closest('#pc-copy')) {
            const build = buildOf(state.picks);
            const lines = slots.flatMap(s => {
                const part = build[s];
                if (!part) return [];
                return [`${SLOTS[s]}: ${part.name} – ${about(part.price)}`];
            });
            if (lines.length)
                copyText(
                    [...lines, `Total: ${about(total(build))}`].join('\n'),
                    req('#pc-copy', view)
                );
        }
    });

    req('#pc-presets', view).innerHTML = PRESETS.map(
        p => `<button type="button" class="btn-action-pill" data-preset="${p.name}">${p.name}</button>`
    ).join('');
    req('#pc-checked', view).textContent = CHECKED;
    stage.style.setProperty('--case-w', `${String(CASE.w)}px`);
    stage.style.setProperty('--case-h', `${String(CASE.h)}px`);
    initStage(view);
    // As on the dashboard's weather strip: the wheel scrolls the cable row sideways, and at either end the page
    const strip = req('#pc-chips', view);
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
    draw();
}

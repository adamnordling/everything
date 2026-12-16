import { req } from '../../core/dom';
import { CASE } from './preview';

/** Turning the computer: by dragging, with the arrow keys or with the arrow buttons. */

/** Where it first stands: seen from a corner, slightly from above. */
const START = { yaw: -32, pitch: -14 };
/** Which way each button turns it: across, then up or down. */
const ARROWS: ReadonlyArray<readonly [string, string, number, number]> = [
    ['Turn left', 'M14 6l-6 6 6 6', -1, 0],
    ['Turn right', 'M10 6l6 6-6 6', 1, 0],
    ['Look from higher', 'M6 14l6-6 6 6', 0, -1],
    ['Look from lower', 'M6 10l6 6 6-6', 0, 1]
];

export function initStage(view: HTMLElement): void {
    const stage = req('#pc-stage', view);
    const scene = req('#pc-scene', view);
    const buttons = req('#pc-angles', view);
    let { yaw, pitch } = START;
    let fit = 0.6;

    // Set on the scene itself: a CSS variable would make the browser restyle every face on each drag step
    const paint = (): void => {
        const size = `scale3d(${String(fit)}, ${String(fit)}, ${String(fit)})`;
        scene.style.transform = `${size} rotateX(${String(pitch)}deg) rotateY(${String(yaw)}deg)`;
    };

    const turn = (nextYaw: number, nextPitch: number): void => {
        yaw = nextYaw;
        // Far enough down to see the graphics card's fans, without flipping over
        pitch = Math.max(-45, Math.min(40, nextPitch));
        paint();
    };

    buttons.innerHTML = ARROWS.map(
        ([label, path], i) =>
            `<button type="button" class="btn-action-pill pc-arrow" data-turn="${String(i)}" aria-label="${label}"><svg class="pc-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" /></svg></button>`
    ).join('');
    buttons.addEventListener('click', event => {
        const at = (event.target as Element).closest<HTMLElement>('[data-turn]')?.dataset['turn'];
        const arrow = at === undefined ? undefined : ARROWS[Number(at)];
        if (!arrow) return;
        const [, , across, down] = arrow;
        // Across stops at every eighth of a turn, so the side, front and back are all met head on
        const eighth = across > 0 ? Math.floor(yaw / 45) + 1 : Math.ceil(yaw / 45) - 1;
        turn(across ? eighth * 45 : yaw, pitch + down * 15);
    });

    let from: { x: number; y: number; yaw: number; pitch: number } | undefined;
    let dragged = false;

    stage.addEventListener('pointerdown', event => {
        from = { x: event.clientX, y: event.clientY, yaw, pitch };
        dragged = false;
    });
    stage.addEventListener('pointermove', event => {
        if (!from) return;
        const dx = event.clientX - from.x;
        const dy = event.clientY - from.y;
        if (!dragged) {
            if (Math.hypot(dx, dy) < 5) return;
            // Captured only once it is a drag, so that a plain click still reaches the part under it
            dragged = true;
            stage.setPointerCapture(event.pointerId);
            stage.classList.add('is-dragging');
        }
        turn(from.yaw + dx * 0.5, from.pitch - dy * 0.3);
    });
    const end = (): void => {
        from = undefined;
        stage.classList.remove('is-dragging');
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener(
        'click',
        event => {
            if (dragged) event.stopPropagation();
        },
        true
    );
    stage.addEventListener('keydown', event => {
        const step: Record<string, [number, number]> = {
            ArrowLeft: [-15, 0],
            ArrowRight: [15, 0],
            ArrowUp: [0, -8],
            ArrowDown: [0, 8]
        };
        const by = step[event.key];
        if (!by) return;
        event.preventDefault();
        turn(yaw + by[0], pitch + by[1]);
    });

    new ResizeObserver(() => {
        // Room for the case seen corner-on, and for the wall socket and loose cables around it
        fit = Math.min(stage.clientWidth / (CASE.w * 1.6), stage.clientHeight / (CASE.h * 1.3));
        paint();
    }).observe(stage);

    turn(yaw, pitch);
}

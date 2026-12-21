import { el } from '../../core/dom';
import './confetti.css';

/** A burst of confetti over the page, gone after a few seconds. The stylesheet drops it for reduced motion. */
export function confetti(pieces: number): void {
    const layer = el('div', 'cf-confetti');
    layer.ariaHidden = 'true';
    for (let i = 0; i < pieces; i++) {
        const piece = el('span');
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.background = `hsl(${Math.random() * 360} 90% 60%)`;
        piece.style.animationDelay = `${Math.random() * 0.6}s`;
        piece.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
        piece.style.setProperty('--drift', `${Math.random() * 240 - 120}px`);
        layer.append(piece);
    }
    document.body.append(layer);
    window.setTimeout(() => {
        layer.remove();
    }, 4000);
}

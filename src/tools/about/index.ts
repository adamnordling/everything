import './about.css';
import template from './aboutView.html?raw';

/** Static page: the tool cards are plain hash links, which the router already handles. */
export function initAbout(): void {
    const stage = document.getElementById('view-tool-about');
    if (stage && !stage.hasChildNodes()) stage.innerHTML = template;
}

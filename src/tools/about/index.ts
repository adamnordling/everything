import { createSectionRail } from '../../core/sectionRail';
import './about.css';

/** What each panel of the page is called on the rail, in page order. */
const LABELS = ['About', 'Private', 'Fast', 'Open source', 'Tools'];

/** The page is static markup in index.html, so crawlers can read it; only its CSS and rail load on demand. */
export function initAbout(panel: HTMLElement): void {
    const sections = [...panel.querySelectorAll<HTMLElement>('.ab-page .ab-panel')].flatMap((target, i) => {
        const label = LABELS[i];
        return label ? [{ label, target }] : [];
    });
    createSectionRail(panel, panel, 'About')(sections);
}

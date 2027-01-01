import { el, req, savesData, whenIdle, whenShown } from '../../core/dom';
import { preloadImages } from '../../core/preloadImages';
import { readRecord, writeJson } from '../../core/storage';
import { glance } from './glance';
import { whenUpdated } from './fetch';
import { closeDetail } from './popover';
import { PRODUCTS, type Notes, type Product, type Version } from './sources';
import './patchNotes.css';
import template from './patchNotesView.html?raw';

const SECTIONS = ['games', 'programming'] as const;
const STORAGE_KEY = 'everything:patch-notes:v1';
/** How often a new release is looked for; the saved lists are only asked for again once they are an hour old. */
const CHECK_MS = 15 * 60_000;
/** For this long after opening, a patch that turns out to be newer takes the place of the one on screen. */
const SETTLE_MS = 10_000;
/** A load that is faster than this is not announced. */
const SLOW_MS = 150;
/** How long a version is pointed at before its notes are fetched ahead. */
const POINT_MS = 120;
/** How many of each product's versions are fetched before anyone points at them. */
const AHEAD = 10;
/** Of these the pictures too, before the tool is opened; the others' follow then, as each version has hundreds. */
const WITH_PICTURES = 3;

interface Saved {
    section: (typeof SECTIONS)[number];
    product: string;
    version: string;
}

function loadSaved(): Saved {
    const raw = readRecord(STORAGE_KEY);
    const version = raw['version'];
    return {
        section: SECTIONS.find(s => s === raw['section']) ?? 'games',
        product: PRODUCTS.find(p => p.id === raw['product'])?.id ?? '',
        version: typeof version === 'string' ? version : ''
    };
}

const message = (error: unknown): string => (error instanceof Error ? error.message : 'Something went wrong');

/** The picture at the top: the patch's own artwork when the source has one, else colour alone. */
function banner(product: Product, notes: Notes): HTMLElement {
    const hero = el('header', 'pn-hero');
    hero.style.setProperty('--hue', String(product.hue));
    if (notes.image) {
        const image = el('img', 'pn-hero-image');
        image.alt = '';
        image.referrerPolicy = 'no-referrer';
        image.addEventListener('error', () => {
            image.remove();
        });
        image.src = notes.image;
        hero.append(image);
    }
    const text = el('div', 'pn-hero-text');
    text.append(el('span', 'pn-hero-product', product.name), el('h2', 'pn-title', notes.title));
    if (notes.date) text.append(el('p', 'pn-date', notes.date));
    if (notes.headlines.length) {
        const list = el('ul', 'pn-headlines');
        list.append(...notes.headlines.map(line => el('li', undefined, line)));
        text.append(list);
    }
    hero.append(text);
    return hero;
}

const within = (part: DocumentFragment | undefined): string[] =>
    [...(part?.querySelectorAll('img') ?? [])].map(icon => icon.src);

/** The addresses of the pictures a version shows, in the order of the page. */
const picturesIn = ({ image, summary }: Notes): string[] =>
    [
        image,
        ...summary.groups.flatMap(g => [...g.changes.map(c => c.icon), ...g.notes.flatMap(n => within(n.line))]),
        ...[...summary.skins, ...summary.chromas, ...summary.collections.flatMap(c => c.items)].map(s => s.image)
    ].filter(url => url !== undefined);

/** Those that only show when something is pointed at. */
const hoverPicturesIn = ({ summary }: Notes): string[] =>
    summary.groups.flatMap(g => [...g.changes, ...g.notes].flatMap(entry => within(entry.detail)));

/** Fades the top and bottom edge of a list while there is more to scroll to. */
function fade(box: HTMLElement): void {
    box.classList.toggle('is-more', box.scrollHeight - box.scrollTop - box.clientHeight > 4);
    box.classList.toggle('is-past', box.scrollTop > 4);
}

export function initPatchNotes(view: HTMLElement): void {
    view.innerHTML = template;
    const saved = loadSaved();
    const main = req('#pn-main', view);
    const status = req('#pn-status', view);
    const versionsBox = req('#pn-versions', view);
    /** Counts requests, so that a slow answer for an earlier choice is dropped. */
    let turn = 0;
    let versions: Version[] = [];
    let open: { product: Product; version: Version } | undefined;
    let list: HTMLElement | undefined;
    let openedAt = 0;
    let sayTimer: number | undefined;
    let pointTimer: number | undefined;

    const say = (text: string, retry?: () => void): void => {
        window.clearTimeout(sayTimer);
        status.hidden = !text;
        status.textContent = text;
        if (text && retry) {
            const again = el('button', 'btn-text-link', 'Try again');
            again.type = 'button';
            again.addEventListener('click', retry);
            status.append(' ', again);
        }
    };

    /** Not said for what is saved on the device, which is there before anyone could read it. */
    const sayIfSlow = (text: string): void => {
        window.clearTimeout(sayTimer);
        sayTimer = window.setTimeout(() => {
            say(text);
        }, SLOW_MS);
    };

    const save = (change: Partial<Saved>): void => {
        Object.assign(saved, change);
        writeJson(STORAGE_KEY, saved);
    };

    /** Fills the menus and answers which product is open: the saved one, else the first of the section. */
    function renderMenus(): Product {
        const inSection = PRODUCTS.filter(p => p.section === saved.section);
        const product = inSection.find(p => p.id === saved.product) ?? inSection[0] ?? PRODUCTS[0];
        if (!product) throw new Error('No products');
        view.querySelectorAll<HTMLButtonElement>('#pn-section button').forEach(b => {
            b.classList.toggle('active', b.dataset['section'] === saved.section);
        });
        req('#pn-products', view).replaceChildren(
            ...inSection.map(p => {
                const button = el('button', `preset-chip-btn${p === product ? ' active' : ''}`, p.name);
                button.type = 'button';
                button.setAttribute('aria-pressed', String(p === product));
                button.addEventListener('click', () => {
                    save({ product: p.id, version: '' });
                    void load();
                });
                return button;
            })
        );
        return product;
    }

    function renderVersions(product: Product, current: Version): void {
        list = el('div', 'pn-versions-list');
        list.tabIndex = 0;
        list.setAttribute('aria-label', 'Versions');
        const box = list;
        box.addEventListener('scroll', () => {
            fade(box);
        });
        box.append(
            ...versions.map(v => {
                const button = el('button', `pn-version${v === current ? ' active' : ''}`, v.label);
                button.type = 'button';
                if (v === current) button.setAttribute('aria-current', 'true');
                button.addEventListener('click', () => {
                    save({ version: v.id });
                    void showVersion(product, v);
                });
                button.addEventListener('pointerenter', () => {
                    window.clearTimeout(pointTimer);
                    pointTimer = window.setTimeout(() => {
                        void product.notes(v, v === versions[0]).catch(() => undefined);
                    }, POINT_MS);
                });
                button.addEventListener('pointerleave', () => {
                    window.clearTimeout(pointTimer);
                });
                return button;
            })
        );
        versionsBox.replaceChildren(el('h2', 'pn-versions-title', 'Versions'), box);
        // Once it has a height: the tool is also opened ahead, out of sight
        const shown = new ResizeObserver(() => {
            if (!box.clientHeight) return;
            shown.disconnect();
            // Only the list scrolls, never the page
            const active = box.querySelector<HTMLElement>('.active');
            if (active) box.scrollTop = active.offsetTop - box.clientHeight / 2 + active.offsetHeight / 2;
            fade(box);
        });
        shown.observe(box);
    }

    async function showVersion(product: Product, version: Version): Promise<void> {
        const mine = ++turn;
        const isSame = open?.product === product && open.version.id === version.id;
        open = { product, version };
        if (!isSame) {
            renderVersions(product, version);
            main.setAttribute('aria-busy', 'true');
        }
        sayIfSlow(`Loading ${version.label}…`);
        try {
            const notes = await product.notes(version, version === versions[0]);
            if (mine !== turn) return;
            // Some summaries hold every note; the others are followed by the full text
            const text = el('div', 'pn-text');
            if (notes.body) text.append(notes.body);
            const source = el('p', 'pn-note');
            const link = el('a', undefined, notes.link.label);
            link.href = notes.link.url;
            link.target = '_blank';
            link.rel = 'noopener';
            source.append('Read it on ', link, '.');
            say('');
            const page = document.createElement('div');
            page.append(banner(product, notes), glance(notes) ?? '', ...(notes.body ? [text] : []), source);
            // A newer answer often says the same, and must not disturb someone who is reading
            if (page.innerHTML === main.innerHTML) return;
            closeDetail();
            main.replaceChildren(...page.childNodes);
        } catch (error) {
            if (mine !== turn) return;
            main.replaceChildren();
            say(`Could not load these notes: ${message(error)}.`, () => void showVersion(product, version));
        } finally {
            if (mine === turn) main.removeAttribute('aria-busy');
        }
    }

    async function load(): Promise<void> {
        const product = renderMenus();
        const mine = ++turn;
        versions = [];
        openedAt = Date.now();
        open = undefined;
        versionsBox.replaceChildren();
        main.replaceChildren();
        if (product.pending) {
            say('');
            const card = el('section', 'pn-soon');
            card.append(el('h3', undefined, `${product.name} is coming`), el('p', undefined, product.pending));
            main.append(card);
            return;
        }
        sayIfSlow(`Loading ${product.name}…`);
        try {
            const found = await product.versions();
            if (mine !== turn) return;
            const first = found.find(v => v.id === saved.version) ?? found[0];
            if (!first) {
                say('No versions were found.');
                return;
            }
            versions = found;
            await showVersion(product, first);
        } catch (error) {
            if (mine !== turn) return;
            say(`Could not load the versions: ${message(error)}.`, () => void load());
        }
    }

    view.querySelectorAll<HTMLButtonElement>('#pn-section button').forEach(b => {
        b.addEventListener('click', () => {
            const section = SECTIONS.find(s => s === b.dataset['section']);
            if (!section || section === saved.section) return;
            save({ section, product: '', version: '' });
            void load();
        });
    });

    /** Picks up a release that came out while the tool was open, without redrawing the notes being read. */
    async function checkForNew(): Promise<void> {
        if (document.hidden || !view.offsetParent || !open) return;
        const { product, version } = open;
        try {
            const found = await product.versions();
            if (open.product !== product || !found[0] || found[0].id === versions[0]?.id) return;
            versions = found;
            const same = found.find(v => v.id === version.id) ?? version;
            open = { product, version: same };
            renderVersions(product, same);
        } catch {
            // The next check tries again
        }
    }

    /** Draws what is open again from the newer answers that have come in. */
    async function refresh(): Promise<void> {
        if (!open) return;
        const { product, version } = open;
        const mine = turn;
        const found = await product.versions().catch(() => versions);
        if (mine !== turn) return;
        const isNew = !saved.version && Date.now() - openedAt < SETTLE_MS;
        const next = (isNew ? found[0] : undefined) ?? found.find(v => v.id === version.id) ?? version;
        const isLonger = found[0]?.id !== versions[0]?.id;
        versions = found;
        if (isLonger) renderVersions(product, next);
        await showVersion(product, next);
    }

    /** Fetches the newest notes of every product, so that switching between them is instant. */
    async function preload(): Promise<void> {
        if (savesData()) return;
        const opened = whenShown(view);
        const preloadProduct = async (product: Product): Promise<void> => {
            const found = (await product.versions().catch(() => [])).slice(0, AHEAD);
            // Twice, as the addresses of the skins' pictures only come after the notes; the notes are saved by then
            for (const [i, version] of [...found.entries(), ...found.entries()]) {
                await new Promise<void>(resolve => {
                    whenIdle(resolve);
                });
                // One that fails is asked for again when it is opened
                const notes = await product.notes(version, i === 0).catch(() => undefined);
                if (!notes) continue;
                const isEarly = i < WITH_PICTURES;
                const add = (): void => {
                    preloadImages(picturesIn(notes), isEarly ? 'first' : 'rest', 'patch-notes');
                    preloadImages(hoverPicturesIn(notes), 'rest', 'patch-notes');
                };
                if (isEarly) add();
                else void opened.then(add);
            }
        };
        await Promise.all(PRODUCTS.filter(p => !p.pending).map(preloadProduct));
    }

    whenUpdated(() => void refresh());
    window.setInterval(() => void checkForNew(), CHECK_MS);
    window.addEventListener('resize', () => {
        if (list) fade(list);
    });
    void load().then(preload);
}

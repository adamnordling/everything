import { GROUPS, TOOLS, toolsIn } from './tools.ts';

/** Build-time only: fills the tool markers in index.html, so the page ships as plain static HTML. */

type Listed = ReturnType<typeof toolsIn>[number];

const escape = (text: string): string =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const viewOf = (id: string): string => (id === 'dashboard' ? id : `tool-${id}`);

function icon(tool: Listed, extra = ''): string {
    const size = tool.style === 'filled' ? 15 : 16;
    const cap = tool.style === 'round' || tool.style === 'cap' ? ' stroke-linecap="round"' : '';
    const join = tool.style === 'round' || tool.style === 'join' ? ' stroke-linejoin="round"' : '';
    const paint =
        tool.style === 'filled'
            ? 'fill="currentColor"'
            : `fill="none" stroke="currentColor" stroke-width="2"${cap}${join}`;
    return `<svg ${extra}width="${size}" height="${size}" viewBox="0 0 24 24" ${paint}>${tool.icon}</svg>`;
}

function navItem(tool: Listed): string {
    // The dashboard starts out marked as the open view
    const active = tool.id === 'dashboard' ? ' active' : '';
    const keywords = tool.keywords ? ` data-keywords="${escape(tool.keywords)}"` : '';
    return `<a class="nav-item${active}" href="#${tool.id}" data-view="${viewOf(tool.id)}"${keywords}><span class="nav-icon-badge">${icon(tool)}</span><span>${escape(tool.name)}</span></a>`;
}

const nav = (): string =>
    GROUPS.map(group => {
        const name = escape(group.toUpperCase());
        // Every category can be closed but the first, which holds the dashboard
        const title =
            group === 'Overview'
                ? `<div class="nav-section-title">${name}</div>`
                : `<button type="button" class="nav-section-title" data-group="${escape(group)}" data-count="${String(toolsIn(group).length)}" aria-expanded="true">${name}</button>`;
        return `${title}\n${toolsIn(group).map(navItem).join('\n')}`;
    }).join('\n');

const about = (): string =>
    GROUPS.map(group => {
        const cards = toolsIn(group).flatMap(tool =>
            tool.summary
                ? [
                      `<a class="ab-tool" href="#${tool.id}"><strong>${icon(tool, 'aria-hidden="true" ')} ${escape(tool.name)}</strong><span>${escape(tool.summary)}</span></a>`
                  ]
                : []
        );
        return `<h3 class="ab-group">${escape(group)}</h3>\n<div class="ab-grid">\n${cards.join('\n')}\n</div>`;
    }).join('\n');

/** The dashboard and About panels are written out in index.html; every other view is filled when first opened. */
const panels = (): string =>
    TOOLS.filter(t => t.id !== 'dashboard' && t.id !== 'about')
        .map(t => `<div class="view-panel" id="view-tool-${t.id}"></div>`)
        .join('\n');

const features = (): string =>
    JSON.stringify(GROUPS.flatMap(toolsIn).flatMap(t => (t.feature ? [`${t.name}: ${t.feature}`] : []))).replace(
        /</g,
        '\\u003c'
    );

export function fillToolMarkers(html: string): string {
    return html
        .replace('<!-- tools:count -->', () =>
            String(TOOLS.filter(t => t.id !== 'dashboard' && t.id !== 'about').length)
        )
        .replace('<!-- tools:nav -->', nav)
        .replace('<!-- tools:about -->', about)
        .replace('<!-- tools:panels -->', panels)
        .replace('"tools:features"', features);
}

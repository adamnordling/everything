import type { TreeNode } from './parsers';

const CHUNK = 200;
const EXPAND_ALL_BUDGET = 3000;

interface NodeState {
    node: TreeNode;
    li: HTMLLIElement;
    ul: HTMLUListElement | null;
    loaded: number;
    all: TreeNode[] | null;
}

const states = new WeakMap<HTMLLIElement, NodeState>();

function buildNode(node: TreeNode): HTMLLIElement {
    const li = document.createElement('li');
    li.className = `pv-node pv-k-${node.kind}`;
    const row = document.createElement('div');
    row.className = 'pv-node-row';

    const hasKids = node.count > 0;
    const toggle = document.createElement(hasKids ? 'button' : 'span');
    toggle.className = 'pv-toggle';
    toggle.textContent = hasKids ? '▸' : '';
    if (hasKids) {
        (toggle as HTMLButtonElement).type = 'button';
        toggle.setAttribute('aria-label', 'Toggle');
    }

    const key = document.createElement('span');
    key.className = 'pv-key';
    key.textContent = node.label;
    const val = document.createElement('span');
    val.className = 'pv-val';
    val.textContent = node.preview;
    row.append(toggle, key, val);
    li.appendChild(row);

    const state: NodeState = { node, li, ul: null, loaded: 0, all: null };
    states.set(li, state);
    if (hasKids) {
        toggle.addEventListener('click', () => {
            setOpen(li, !li.classList.contains('is-open'));
        });
    }
    return li;
}

function loadMore(state: NodeState): void {
    if (!state.ul) return;
    state.all ??= state.node.children();
    const slice = state.all.slice(state.loaded, state.loaded + CHUNK);
    state.ul.querySelector('.pv-more')?.remove();
    slice.forEach(child => state.ul?.appendChild(buildNode(child)));
    state.loaded += slice.length;
    if (state.loaded < state.all.length) {
        const more = document.createElement('li');
        more.className = 'pv-more';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-action-pill';
        btn.textContent = `Show ${Math.min(CHUNK, state.all.length - state.loaded)} more (${state.all.length - state.loaded} left)`;
        btn.addEventListener('click', () => {
            loadMore(state);
        });
        more.appendChild(btn);
        state.ul.appendChild(more);
    }
}

function setOpen(li: HTMLLIElement, open: boolean): void {
    const state = states.get(li);
    if (!state || state.node.count === 0) return;
    if (open && !state.ul) {
        state.ul = document.createElement('ul');
        state.ul.className = 'pv-tree-children';
        li.appendChild(state.ul);
        loadMore(state);
    }
    li.classList.toggle('is-open', open);
    const t = li.querySelector('.pv-toggle');
    if (t) t.textContent = open ? '▾' : '▸';
}

export interface TreeHandle {
    expandAll: () => void;
    collapseAll: () => void;
}

export function mountTree(host: HTMLElement, root: TreeNode): TreeHandle {
    host.replaceChildren();
    const ul = document.createElement('ul');
    ul.className = 'pv-tree';
    const rootLi = buildNode(root);
    ul.appendChild(rootLi);
    host.appendChild(ul);
    setOpen(rootLi, true);

    return {
        expandAll: (): void => {
            let budget = EXPAND_ALL_BUDGET;
            const open = (li: HTMLLIElement): void => {
                if (budget-- <= 0) return;
                setOpen(li, true);
                li.querySelectorAll(':scope > .pv-tree-children > .pv-node').forEach(child => {
                    open(child as HTMLLIElement);
                });
            };
            open(rootLi);
        },
        collapseAll: (): void => {
            ul.querySelectorAll<HTMLLIElement>('.pv-node.is-open').forEach(li => {
                setOpen(li, false);
            });
            setOpen(rootLi, true);
        }
    };
}

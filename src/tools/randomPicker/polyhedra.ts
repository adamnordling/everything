/** Real 3D polyhedral dice built from CSS-transformed faces. */

import { el } from './ui';

type V3 = [number, number, number];
export type PolyKind = 'd4' | 'd8' | 'd10' | 'd12' | 'd20';

const PHI = (1 + Math.sqrt(5)) / 2;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V3): V3 => {
    const l = len(a);
    return [a[0] / l, a[1] / l, a[2] / l];
};
const centroid = (pts: V3[]): V3 => [
    pts.reduce((s, p) => s + p[0], 0) / pts.length,
    pts.reduce((s, p) => s + p[1], 0) / pts.length,
    pts.reduce((s, p) => s + p[2], 0) / pts.length
];

const SCALE: Record<PolyKind, number> = { d4: 44, d8: 52, d10: 48, d12: 46, d20: 50 };
const HUE: Record<PolyKind, number> = { d4: 36, d8: 168, d10: 268, d12: 336, d20: 232 };

function faces(kind: PolyKind): V3[][] {
    if (kind === 'd4') {
        const v: V3[] = [
            [1, 1, 1],
            [1, -1, -1],
            [-1, 1, -1],
            [-1, -1, 1]
        ];
        return [
            [v[0] as V3, v[1] as V3, v[2] as V3],
            [v[0] as V3, v[1] as V3, v[3] as V3],
            [v[0] as V3, v[2] as V3, v[3] as V3],
            [v[1] as V3, v[2] as V3, v[3] as V3]
        ];
    }
    if (kind === 'd8') {
        const out: V3[][] = [];
        for (const sx of [1, -1])
            for (const sy of [1, -1])
                for (const sz of [1, -1])
                    out.push([
                        [sx, 0, 0],
                        [0, sy, 0],
                        [0, 0, sz]
                    ]);
        return out;
    }
    if (kind === 'd20') {
        const v: V3[] = [];
        for (const a of [1, -1]) for (const b of [PHI, -PHI]) v.push([0, a, b], [a, b, 0], [b, 0, a]);
        const edge = Math.min(...v.flatMap((p, i) => v.slice(i + 1).map(q => len(sub(p, q)))));
        const near = (p: V3, q: V3): boolean => Math.abs(len(sub(p, q)) - edge) < 1e-6;
        const out: V3[][] = [];
        for (let i = 0; i < v.length; i++) {
            for (let j = i + 1; j < v.length; j++) {
                for (let k = j + 1; k < v.length; k++) {
                    if (near(v[i] as V3, v[j] as V3) && near(v[j] as V3, v[k] as V3) && near(v[i] as V3, v[k] as V3))
                        out.push([v[i] as V3, v[j] as V3, v[k] as V3]);
                }
            }
        }
        return out;
    }
    if (kind === 'd12') {
        const iv = 1 / PHI;
        const v: V3[] = [];
        for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) v.push([a, b, c]);
        for (const a of [1, -1])
            for (const b of [1, -1]) v.push([0, a * iv, b * PHI], [a * iv, b * PHI, 0], [a * PHI, 0, b * iv]);
        const normals: V3[] = [];
        for (const a of [1, -1])
            for (const b of [1, -1]) normals.push([a, 0, b * PHI], [0, a * PHI, b], [a * PHI, b, 0]);
        return normals.map(n => {
            const best = Math.max(...v.map(p => dot(p, n)));
            return v.filter(p => dot(p, n) > best - 1e-6);
        });
    }
    // d10: pentagonal trapezohedron with planar kite faces.
    const c36 = Math.cos(Math.PI / 5);
    const z0 = (1 - c36) / (1 + c36);
    const ring = (k: number, z: number, off: number): V3 => [
        Math.cos(((k * 72 + off) * Math.PI) / 180),
        Math.sin(((k * 72 + off) * Math.PI) / 180),
        z
    ];
    const out: V3[][] = [];
    for (let k = 0; k < 5; k++) {
        out.push([[0, 0, 1], ring(k, z0, 0), ring(k, -z0, 36), ring(k + 1, z0, 0)]);
        out.push([[0, 0, -1], ring(k, -z0, 36), ring(k + 1, z0, 0), ring(k + 1, -z0, 36)]);
    }
    return out;
}

export interface Poly {
    root: HTMLElement;
    spinner: HTMLElement;
    body: HTMLElement;
    /** CSS transform that turns face `i` toward the viewer, upright, with a slight tilt for depth. */
    orient: string[];
}

export function buildPoly(kind: PolyKind, labels: string[]): Poly {
    const S = SCALE[kind];
    const svgNs = 'http://www.w3.org/2000/svg';
    const root = el('div', 'rp-die rp-poly');
    const spinner = el('div', 'rp-spinner');
    const body = el('div', 'rp-pbody');
    const orient: string[] = [];
    const geo = faces(kind);
    const maxR = Math.max(...geo.flat().map(len));

    geo.forEach((raw, i) => {
        const pts = raw.map((p): V3 => [p[0] / maxR, p[1] / maxR, p[2] / maxR]);
        const c = centroid(pts);
        // Normal from the face edges (the vertex centroid is not on the normal axis for kite faces), pointing outward.
        let n = unit(cross(sub(pts[1] as V3, pts[0] as V3), sub(pts[2] as V3, pts[0] as V3)));
        if (dot(n, c) < 0) n = [-n[0], -n[1], -n[2]];
        // Orient the face so its first vertex (the apex of a kite) points up on screen.
        const toTop = sub(pts[0] as V3, c);
        const dTop = dot(toTop, n);
        const w = unit([-(toTop[0] - n[0] * dTop), -(toTop[1] - n[1] * dTop), -(toTop[2] - n[2] * dTop)]);
        const u = cross(w, n);
        const flat = pts
            .map(p => {
                const d = sub(p, c);
                return { x: dot(d, u) * S, y: dot(d, w) * S };
            })
            .sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
        const halfW = Math.max(...flat.map(p => Math.abs(p.x)));
        const halfH = Math.max(...flat.map(p => Math.abs(p.y)));
        const W = halfW * 2;
        const H = halfH * 2;
        const inradius = Math.min(
            ...flat.map((p, j) => {
                const q = flat[(j + 1) % flat.length] as { x: number; y: number };
                const ex = q.x - p.x;
                const ey = q.y - p.y;
                return Math.abs(p.x * ey - p.y * ex) / Math.hypot(ex, ey);
            })
        );

        const face = el('div', 'rp-pface');
        face.style.width = `${W}px`;
        face.style.height = `${H}px`;
        face.style.margin = `${-halfH}px 0 0 ${-halfW}px`;
        face.style.transform = `matrix3d(${u[0]},${u[1]},${u[2]},0,${w[0]},${w[1]},${w[2]},0,${n[0]},${n[1]},${n[2]},0,${c[0] * S},${c[1] * S},${c[2] * S},1)`;
        const svg = document.createElementNS(svgNs, 'svg');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', String(W));
        svg.setAttribute('height', String(H));
        const poly = document.createElementNS(svgNs, 'polygon');
        poly.setAttribute('points', flat.map(p => `${(p.x + halfW).toFixed(2)},${(p.y + halfH).toFixed(2)}`).join(' '));
        poly.setAttribute('fill', `hsl(${HUE[kind]} 62% ${i % 2 === 0 ? 44 : 38}%)`);
        poly.setAttribute('stroke', 'rgba(255,255,255,0.55)');
        poly.setAttribute('stroke-width', '1.6');
        poly.setAttribute('stroke-linejoin', 'round');
        svg.appendChild(poly);
        const label = el('span', 'rp-pface-num font-mono', labels[i]);
        label.style.fontSize = `${Math.max(9, inradius * ((labels[i] as string).length > 1 ? 0.95 : 1.2))}px`;
        face.append(svg, label);
        body.appendChild(face);

        orient.push(
            `rotateX(-16deg) rotateY(14deg) matrix3d(${u[0]},${w[0]},${n[0]},0,${u[1]},${w[1]},${n[1]},0,${u[2]},${w[2]},${n[2]},0,0,0,0,1)`
        );
    });

    spinner.appendChild(body);
    root.append(el('div', 'rp-shadow'), spinner);
    return { root, spinner, body, orient };
}

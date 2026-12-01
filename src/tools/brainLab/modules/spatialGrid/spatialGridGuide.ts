export function getSpatialGridGuideHtml(): string {
    return `
        <div class="bl-guide-grid">
            <div class="bl-guide-card">
                <div class="bl-guide-badge">1 · SPATIAL CHUNKING (CONSTELLATIONS)</div>
                <h4>Group Numbers Into Shapes, Not Coordinates</h4>
                <p>
                    Never try to remember "row 2 col 4". Connect <code>1 → 2 → 3</code> into a geometric shape
                    (a triangle, line, or <code>L</code>) and <code>4 → 5 → 6</code> into a second shape. Two shapes
                    fit easily in visual working memory.
                </p>
                <div class="bl-guide-example">
                    Example: <code>1-2-3</code> = tight triangle top-left · <code>4-5</code> = diagonal bottom-right
                </div>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">2 · ICONIC SNAPSHOT (AYUMU EFFECT)</div>
                <h4>Don't Subvocalize Positions Out Loud</h4>
                <p>
                    Narrating positions in your head is far slower than visual snapshot memory. Absorb the whole grid
                    with a soft gaze, lock onto <code>2</code> and <code>3</code> with your eyes, then strike
                    <code>1 → 2 → 3</code> rapidly before the iconic trace fades (~700 ms).
                </p>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">3 · CORSI FORWARD VS REVERSE SPAN</div>
                <h4>Storage vs Active Manipulation</h4>
                <p>
                    <strong>Forward Corsi</strong> measures pure visuospatial span (~5–7 blocks average). Turning on
                    <strong>Reverse Order</strong> forces your prefrontal cortex to actively invert the sequence in real
                    time.
                </p>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">4 · TIMED FLASH MODE</div>
                <h4>Train Pure Visual Encoding Speed</h4>
                <p>
                    In <strong>Chimp Flash</strong>, tiles mask automatically before you click <code>1</code>. This
                    prevents staring at the board for 10 seconds and forces faster pattern chunking under pressure.
                </p>
            </div>
        </div>
    `;
}

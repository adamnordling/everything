export function getAimPrecisionGuideHtml(): string {
    return `
        <div class="bl-guide-grid">
            <div class="bl-guide-card">
                <div class="bl-guide-badge">1 · SMOOTH STOPPING POWER</div>
                <h4>95% Accuracy Beats Frantic Flicking</h4>
                <p>
                    Panic-flicking teaches sloppy over-corrections. Aim to click cleanly at <strong>93–98%
                    accuracy</strong> first—speed rises naturally as your hand learns to decelerate onto the bullseye.
                </p>
            </div>
            <div class="bl-guide-card">
                <div class="bl-guide-badge">2 · RAW 1:1 INPUT SETUP</div>
                <h4>Disable Mouse Acceleration</h4>
                <p>
                    Keep Windows <em>"Enhance pointer precision"</em> <strong>OFF</strong> (<code>main.cpl</code>) so
                    every physical centimeter on your mousepad maps to an identical cursor distance regardless of speed.
                </p>
            </div>
            <div class="bl-guide-card">
                <div class="bl-guide-badge">3 · GRIDSHOT READ-AHEAD</div>
                <h4>Eyes Lead Your Hand by 1 Target</h4>
                <p>
                    In <strong>Gridshot</strong>, shift your eyes to the <em>second</em> target the moment your cursor
                    enters the first target—don't wait for the hit animation before planning the next vector.
                </p>
            </div>
            <div class="bl-guide-card">
                <div class="bl-guide-badge">4 · DESKTOP ERGONOMICS</div>
                <h4>Arm vs Wrist Pivot</h4>
                <p>
                    Use your forearm/elbow for wide screen travel and fine wrist/finger micro-adjustments for small
                    <code>22px</code> targets (the exact size of close buttons and IDE tabs).
                </p>
            </div>
        </div>
    `;
}

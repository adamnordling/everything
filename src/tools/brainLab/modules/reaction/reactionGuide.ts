export function getReactionGuideHtml(): string {
    return `
        <div class="bl-guide-grid">
            <div class="bl-guide-card">
                <div class="bl-guide-badge">1 · NASA PVT TELEMETRY</div>
                <h4>Your Daily CNS Readiness Indicator</h4>
                <p>
                    Just like your PC telemetry HUD tracks CPU/ping, a 30-second Psychomotor Vigilance Task (PVT)
                    measures sleep debt, hydration, and cognitive fatigue before deep coding or gaming.
                </p>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">2 · MEDIAN + VARIANCE (SPREAD)</div>
                <h4>Consistency Matters More Than 1 Lucky Click</h4>
                <p>
                    A sharp nervous system shows tight spread (<code>SD &lt; 25 ms</code>) with zero lapses
                    (<code>&gt; 350 ms</code>). Sleep deprivation often leaves your best trial fast while spiking your
                    variance and micro-lapses.
                </p>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">3 · CHOICE RT &amp; GO / NO-GO</div>
                <h4>Separating Motor Reflex From Decision Speed</h4>
                <p>
                    <strong>Simple RT</strong> (~170–230 ms) measures pure perception-to-finger speed.
                    <strong>Choice RT</strong> adds ~100 ms of decision routing, while <strong>Go/No-Go</strong> tests
                    whether you can brake an already-primed motor impulse.
                </p>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">4 · HARDWARE &amp; INPUT TIPS</div>
                <h4>PointerDown Accuracy &amp; Pre-Tension</h4>
                <p>
                    This drill records on <code>pointerdown</code> / <code>keydown</code> so mouse-button release delay
                    never inflates your score. Keep your finger lightly resting on <kbd>Space</kbd> without pressing
                    down prematurely (false starts &lt; 100 ms are penalized).
                </p>
            </div>
        </div>
    `;
}

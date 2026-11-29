export function getFlashFocusGuideHtml(): string {
    return `
        <div class="bl-guide-grid">
            <div class="bl-guide-card">
                <div class="bl-guide-badge">NIH ACTIVE STUDY · PROCESSING SPEED</div>
                <h4>Why Divided Visual Speed Matters</h4>
                <p>
                    The 20-year follow-up of the NIH ACTIVE trial found <strong>Useful Field of View (UFOV)</strong>
                    speed training produced the most durable real-world cognitive gains of any tested intervention.
                </p>
            </div>
            <div class="bl-guide-card">
                <div class="bl-guide-badge">TECHNIQUE · SOFT WIDE GAZE</div>
                <h4>Relax Your Fovea, Capture the Whole Ring</h4>
                <p>
                    Do <strong>not</strong> try to dart your eyes to the outer ring during a 120ms flash—saccades take
                    ~200ms anyway! Keep eyes softly locked on the center crosshair and absorb the outer flash with
                    peripheral awareness.
                </p>
            </div>
        </div>
    `;
}

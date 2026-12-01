export function getStroopGuideHtml(): string {
    return `
        <div class="bl-guide-grid">
            <div class="bl-guide-card">
                <div class="bl-guide-badge">1 · EXECUTIVE INHIBITION (ACC &amp; DLPFC)</div>
                <h4>Override the Automatic Reading Reflex</h4>
                <p>
                    Literate brains read words automatically before conscious control kicks in. Suppressing the word
                    <code>"BLUE"</code> to click <strong>RED</strong> ink recruits your anterior cingulate cortex to
                    resolve conflict under time pressure.
                </p>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">2 · MIN-MAX TRICK · SOFT-FOCUS PIXELS</div>
                <h4>Inspect the Hue, Not the Whole Word</h4>
                <p>
                    Reading requires scanning left-to-right across the letters. Instead, soften your gaze on the center
                    stroke of a single letter and treat it like an abstract colored icon rather than text.
                </p>
                <div class="bl-guide-example">
                    Don't read <code>G-R-E-E-N</code> — just register the <strong>amber ink pigment</strong> on the
                    middle letter.
                </div>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">3 · INTERFERENCE &amp; SWITCH COST (MS)</div>
                <h4>Measure Your Prefrontal Conflict Gap</h4>
                <p>
                    The post-run scorecard compares your <strong>Congruent</strong> (word = ink) vs
                    <strong>Incongruent</strong> (word ≠ ink) speed. Beginners lose <code>150–300 ms</code> to
                    interference; trained focus shrinks that gap below <code>80 ms</code>.
                </p>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">4 · TASK SWITCH RULE FLIP</div>
                <h4>Read the Rule Banner First, Drop Old Context</h4>
                <p>
                    In <strong>Task Switch</strong> mode, the rule flips randomly between <code>MATCH INK</code> and
                    <code>MATCH WORD</code>. Always clear the old rule first (~100 ms reset) before pressing—trying to
                    keep both rules active triggers false clicks.
                </p>
            </div>
        </div>
    `;
}

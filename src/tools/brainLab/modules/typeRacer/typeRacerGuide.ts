export function getTypeRacerGuideHtml(): string {
    return `
        <div class="bl-guide-grid">
            <div class="bl-guide-card">
                <div class="bl-guide-badge">1 · HOME ROW &amp; VISUAL READ-AHEAD</div>
                <h4>Eyes Lead Your Fingers by 1–2 Words</h4>
                <p>
                    Keep index fingers anchored on <kbd>F</kbd> and <kbd>J</kbd>. Never look down at the keys—read
                    ahead to the next word while your hands finish the current word as a single motor chord.
                </p>
            </div>
            <div class="bl-guide-card">
                <div class="bl-guide-badge">2 · ACCURACY FIRST (97%+)</div>
                <h4>Fixing Typos Costs 3× More Time</h4>
                <p>
                    Slow down slightly to stay at <strong>97%+ accuracy</strong>. In real editors, wipe a broken word in
                    one stroke with <kbd>Ctrl+Backspace</kbd> (or <kbd>Ctrl+W</kbd> in bash/zsh).
                </p>
            </div>
            <div class="bl-guide-card">
                <div class="bl-guide-badge">3 · CODE SYNTAX &amp; TERMINAL CLI</div>
                <h4>Drill Pinky/Ring Symbols Without Looking</h4>
                <p>
                    <strong>Code Syntax</strong> &amp; <strong>Terminal CLI</strong> target the hardest real-world keys:
                    <code>=&gt; !== {} [] () | &amp;&amp; -- ~/</code>. Practicing these daily turns slow symbol hunting
                    into muscle memory.
                </p>
            </div>
            <div class="bl-guide-card">
                <div class="bl-guide-badge">4 · MOBILE TOUCH TYPING TIPS</div>
                <h4>Two-Thumb Rhythm &amp; Glide</h4>
                <p>
                    On phones, <strong>two-thumb tapping</strong> beats one-thumb hunting by ~2×—alternate thumbs on
                    Space. Use <strong>Swipe/Glide</strong> for English prose, and tap directly for Code &amp; CLI.
                </p>
            </div>
        </div>
    `;
}

export function getWordleGuideHtml(): string {
    return `
        <div class="bt-guide-grid">
            <div class="bt-guide-card">
                <div class="bt-guide-badge">1 · INFORMATION THEORY (MAX ENTROPY)</div>
                <h4>Burn 10 Unique High-Frequency Letters Early</h4>
                <p>
                    Avoid duplicate letters on Guess 1. Strong English openers test <code>E, A, R, O, T, L, I, S, N</code>;
                    strong Swedish openers test <code>E, A, R, T, N, S, L, I, K</code>.
                </p>
                <div class="bt-guide-example">
                    EN: <code>SALET</code> → <code>CRONY</code> · SV: <code>STARE</code> → <code>LINJE</code> / <code>SKÄMT</code>
                </div>
            </div>

            <div class="bt-guide-card">
                <div class="bt-guide-badge">2 · WHAT HARD MODE ACTUALLY DOES</div>
                <h4>Must Reuse Every Revealed Clue</h4>
                <p>
                    In <strong>Hard Mode</strong>, any <strong>Green</strong> letter must stay in its exact position and
                    any <strong>Yellow</strong> letter must be included in every subsequent guess. This blocks "burner
                    probe words" and makes <code>_ATCH / _ÄNGA</code> traps genuinely dangerous!
                </p>
            </div>

            <div class="bt-guide-card">
                <div class="bt-guide-badge">3 · NORMAL MODE PROBE TRICK</div>
                <h4>Test 4 Ambiguous Letters With One Word</h4>
                <p>
                    In Normal Mode, if you have <code>_ATCH</code> left with <code>B, C, M, W</code> possible and 2
                    guesses left, play <code>CLIMB</code> or <code>COMBW</code>-style probes to rule out 3–4 candidates
                    simultaneously.
                </p>
            </div>

            <div class="bt-guide-card">
                <div class="bt-guide-badge">4 · DUPLICATE LETTERS</div>
                <h4>Green + Gray on the Same Letter</h4>
                <p>
                    If your guess has two <code>E</code>s and one turns <strong>Green</strong> while the second turns
                    <strong>Gray</strong>, there is guaranteed to be only <strong>one</strong> <code>E</code> in the
                    target word.
                </p>
            </div>
        </div>
    `;
}

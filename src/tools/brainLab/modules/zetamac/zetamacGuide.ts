export function getZetamacGuideHtml(): string {
    return `
        <div class="bl-guide-grid">
            <div class="bl-guide-card">
                <div class="bl-guide-badge">1 · LEFT-TO-RIGHT ADDITION &amp; SUBTRACTION</div>
                <h4>Stop Carrying from Right to Left</h4>
                <p>
                    School taught us to add the ones digit first and carry in reverse. Your brain speaks numbers
                    <strong>left-to-right</strong>, so carrying backwards destroys working memory.
                </p>
                <div class="bl-guide-example">
                    <code>47 + 38</code> → <code>47 + 30 = 77</code> → <code>77 + 8 = <strong>85</strong></code><br />
                    <code>124 - 67</code> → <code>124 - 60 = 64</code> → <code>64 - 7 = <strong>57</strong></code>
                </div>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">2 · ROUND &amp; COMPENSATE</div>
                <h4>Snap Near-Round Numbers (8s, 9s, 98s)</h4>
                <p>
                    Any number ending in <code>7, 8, 9</code> is slower to add directly than rounding up to the nearest
                    ten and subtracting the overshoot.
                </p>
                <div class="bl-guide-example">
                    <code>83 + 29</code> → <code>83 + 30 - 1 = <strong>112</strong></code><br />
                    <code>94 - 38</code> → <code>94 - 40 + 2 = <strong>56</strong></code>
                </div>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">3 · DISTRIBUTIVE MULTIPLICATION</div>
                <h4>Split the Big Factor Left-to-Right</h4>
                <p>
                    Multiply the tens chunk first so you lock in the leading digits immediately, then add the ones.
                    Works up to 2-digit × 2-digit effortlessly.
                </p>
                <div class="bl-guide-example">
                    <code>12 × 67</code> → <code>12×60 (720) + 12×7 (84) = <strong>804</strong></code><br />
                    <code>8 × 94</code> → <code>8×90 (720) + 8×4 (32) = <strong>752</strong></code>
                </div>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">4 · DIFFERENCE OF SQUARES (a² − b²)</div>
                <h4>Quant Shortcut for Symmetric Factors</h4>
                <p>
                    Whenever two factors sit symmetrically around a clean midpoint <code>m</code>, use
                    <code>(m − d)(m + d) = m² − d²</code>. Instant solve for hard pairs!
                </p>
                <div class="bl-guide-example">
                    <code>19 × 21</code> → <code>20² - 1² = 400 - 1 = <strong>399</strong></code><br />
                    <code>18 × 22</code> → <code>20² - 2² = 400 - 4 = <strong>396</strong></code><br />
                    <code>27 × 33</code> → <code>30² - 3² = 900 - 9 = <strong>891</strong></code>
                </div>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">5 · DOUBLING &amp; HALVING + ×5 / ×25</div>
                <h4>Reshape Ugly Products</h4>
                <p>
                    Halve an even factor and double the other until you hit a <code>10</code>, <code>100</code>, or a
                    trivial single-digit multiplier.
                </p>
                <div class="bl-guide-example">
                    <code>16 × 25</code> → <code>8 × 50</code> → <code>4 × 100 = <strong>400</strong></code><br />
                    <code>14 × 35</code> → <code>7 × 70 = <strong>490</strong></code>
                </div>
            </div>

            <div class="bl-guide-card">
                <div class="bl-guide-badge">6 · ANCHOR DIVISION &amp; ZETAMAC MIN-MAX</div>
                <h4>Solve Reverse Products via Anchors</h4>
                <p>
                    For division, anchor at <code>10×</code> or <code>5×</code> the divisor, then check the residual.
                    Always verify the <strong>units digit</strong> (<code>7 × _ = _6</code> must end in <code>8</code>).
                </p>
                <div class="bl-guide-example">
                    <code>684 ÷ 9</code> → <code>9×70 = 630</code>, left <code>54</code> (<code>9×6</code>) → <code><strong>76</strong></code><br />
                    <code>408 ÷ 12</code> → <code>12×30 = 360</code>, left <code>48</code> (<code>12×4</code>) → <code><strong>34</strong></code>
                </div>
            </div>
        </div>
    `;
}

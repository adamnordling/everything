const card = (badge: string, title: string, text: string, example = ''): string => `
    <div class="bt-guide-card">
        <div class="bt-guide-badge">${badge}</div>
        <h4>${title}</h4>
        <p>${text}</p>
        ${example ? `<div class="bt-guide-example">${example}</div>` : ''}
    </div>`;

export function getLogicGuideHtml(): string {
    return `
        <div class="bt-guide-grid">
            ${card(
                '1 · MATRICES',
                'Check one property at a time',
                'Go through shape, fill, number, rotation and lines, one by one, along the rows. Strike out every option that breaks a rule you have found; often one is left before you have them all.',
                'Line grids: try <strong>add</strong>, then <strong>keep shared</strong>, then <strong>cancel shared</strong>.'
            )}
            ${card(
                '2 · NUMBER SERIES',
                'Differences first',
                'Write the gaps between the numbers. Constant: adding. Growing steadily: look at the gaps of the gaps. Exploding: multiplication. Zigzag: two series taking turns, so read every other number.',
                '<code>3 7 13 21</code> → gaps <code>4 6 8</code> → next <code>31</code>.'
            )}
            ${card(
                '3 · DEDUCTION',
                'Draw circles, then try to break it',
                'Draw each group as a circle. If you can draw a picture that fits the statements but not the conclusion, it does not follow. “All A are B” never means “all B are A”.'
            )}
            ${card(
                '4 · DATA',
                'Estimate, then calculate',
                'Read the question before the table. Percentage change divides by the <strong>old</strong> value; a share divides by the <strong>total</strong>. A rough estimate often removes most options.'
            )}
            ${card(
                '5 · TEST DAY',
                'Accuracy, then speed',
                'Adaptive tests get harder when you answer well, so feeling stuck is normal. Do not spend your whole time on one item: decide, move on. Sleep well, sit somewhere quiet, and read the test’s own instructions on guessing.'
            )}
            ${card(
                '6 · WHAT PRACTICE DOES',
                'Familiarity, not a higher IQ',
                'Practice mainly removes surprise about formats and time pressure. These puzzles are our own, so no real test will repeat them, and scores here cannot be compared with a test’s norm group.'
            )}
        </div>
    `;
}

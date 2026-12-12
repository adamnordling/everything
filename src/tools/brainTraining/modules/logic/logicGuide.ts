import { drawBlock, drawDots, drawFigure, drawLines, drawNested, figureRow, grid } from './logicGen';

const card = (badge: string, title: string, text: string, example = ''): string => `
    <div class="bt-guide-card">
        <div class="bt-guide-badge">${badge}</div>
        <h4>${title}</h4>
        <p>${text}</p>
        ${example ? `<div class="bt-guide-example">${example}</div>` : ''}
    </div>`;

const figure = (shape: 'circle' | 'square' | 'triangle', fill: 'none' | 'half' | 'solid', count = 1): string =>
    drawFigure({ shape, fill, count, angle: 0 });

/** Worked pictures, drawn by the same code as the test itself. */
const examples = (): Record<'oneOfEach' | 'lines' | 'nested' | 'moving' | 'turned', string> => ({
    oneOfEach: grid([
        figure('circle', 'solid'),
        figure('square', 'solid'),
        figure('triangle', 'solid'),
        figure('square', 'solid'),
        figure('triangle', 'solid'),
        figure('circle', 'solid'),
        figure('triangle', 'solid'),
        figure('circle', 'solid'),
        ''
    ]),
    // Cell 1 plus cell 2: the bits are the lines each cell holds
    lines: grid([1, 2, 3, 4, 8, 12, 5, 10, 0].map(drawLines)),
    nested: grid([
        drawNested('circle', 'triangle', 'solid'),
        drawNested('square', 'circle', 'solid'),
        drawNested('triangle', 'square', 'solid'),
        drawNested('square', 'square', 'solid'),
        drawNested('triangle', 'triangle', 'solid'),
        drawNested('circle', 'circle', 'solid'),
        drawNested('triangle', 'circle', 'solid'),
        drawNested('circle', 'square', 'solid'),
        ''
    ]),
    moving: figureRow([0, 1, 3, 6, 2].map(spot => drawDots(spot))),
    turned: figureRow([drawBlock(0, 0, false), drawBlock(0, 90, false), drawBlock(0, 0, true)])
});

export function getLogicGuideHtml(): string {
    const pictures = examples();
    return `
        <div class="bt-guide-grid">
            ${card(
                'MATRICES · THE RULES',
                'There are only a few rule families',
                'Most matrix items are built from these:<br /><strong>1. Constant:</strong> something stays the same along a row.<br /><strong>2. Progression:</strong> a count, size or angle changes by a fixed step.<br /><strong>3. One of each:</strong> three values appear once per row, in shuffled order.<br /><strong>4. Add or subtract:</strong> cell 1 and cell 2 combine into cell 3.<br /><strong>5. Two of a kind:</strong> a value appears twice per row, and the third cell is empty of it.'
            )}
            ${card(
                'MATRICES · EXAMPLE',
                'One of each',
                'Every row and column holds a circle, a square and a triangle. Find which one the last row lacks.',
                `${pictures.oneOfEach}Answer: a square.`
            )}
            ${card(
                'MATRICES · METHOD',
                'One property, then the next',
                'Never read a whole figure at once. Pick one property (shape), solve its rule, strike out the options that break it, then take the next (fill, number, angle, position). You often have the answer before you have every rule.',
                'Order to try: number → shape → fill → rotation → position → lines.'
            )}
            ${card(
                'MATRICES · LINES',
                'Overlay the first two cells',
                'When cells are made of lines or dots, compare cell 1 and cell 2 with cell 3 in a finished row. Follow one line at a time: present, present → what happens?',
                `${pictures.lines}<strong>Add:</strong> everything from both (the rule in this picture, so the answer is the last row’s two cells laid on top of each other).<br /><strong>Keep shared:</strong> only lines in both.<br /><strong>Cancel shared:</strong> only lines in exactly one.<br /><strong>Subtract:</strong> cell 1 minus cell 2.`
            )}
            ${card(
                'MATRICES · OVERTHINKING',
                'The simplest rule that fits wins',
                'A rule is right when it explains <strong>both</strong> finished rows and picks exactly one option. Stop there. If your rule needs an exception, or only works for one row, drop it instead of patching it. Stuck on rows? Read down the columns. Still stuck after half your time: remove the impossible options, guess, move on.'
            )}
            ${card(
                'MATRICES · TWO LAYERS',
                'Split the figure in parts',
                'A shape inside a shape is two puzzles. Solve the outer one alone, then the inner one, then the fill. The same goes for any figure with parts that change at their own pace. Counting cells can also add or subtract: check whether cell 3 is cell 1 plus or minus cell 2.',
                `${pictures.nested}Answer: a square with a triangle inside.`
            )}
            ${card(
                'FIGURE SERIES',
                'Follow one thing through the row',
                'Track a single object from frame to frame and write down each move: 1, 1, 1 or 1, 2, 3. Then track the next object; two often move in opposite directions. Fills and shapes usually repeat in a cycle of two or three. Count positions, do not judge them by eye.',
                `${pictures.moving}Moves 1, 2, 3, 4, so the next is 5 steps on.`
            )}
            ${card(
                'ROTATION',
                'Walk around the outline',
                'Do not turn the whole shape in your head. Pick a landmark, such as the end of the long arm, and ask which side the short part is on as you walk along it: left or right. Turning never changes that; mirroring always does.',
                `${pictures.turned}The third one is mirrored.`
            )}
            ${card(
                'SERIES · ORDER OF ATTACK',
                'Four checks, always in this order',
                '<strong>1. Gaps.</strong> Same gap: addition. Gaps that grow evenly: check the gaps of the gaps.<br /><strong>2. Ratios.</strong> Fast growth means multiplying.<br /><strong>3. Every other number.</strong> Zigzags are usually two series.<br /><strong>4. Previous terms.</strong> Try adding the two before.',
                '<code>2 5 10 17 26</code> → gaps <code>3 5 7 9</code> → <code>37</code><br /><code>4 30 7 27 10 24</code> → two series → <code>13</code>'
            )}
            ${card(
                'SERIES · HARD ONES',
                'Mixed and growing operations',
                'If gaps look like nonsense, compare each number with double or triple the one before. If two operations alternate, the gaps repeat in pairs. Long series with big swings often hide two interleaved ones.',
                '<code>3 7 15 31</code> → ×2 +1 → <code>63</code><br /><code>5 14 11 20 17</code> → +9 −3 → <code>26</code><br /><code>6 12 36 144</code> → ×2 ×3 ×4 → <code>720</code>'
            )}
            ${card(
                'TEST DAY',
                'Budget your time per item',
                'Divide the time by the number of items before you start; 35 items in 40 minutes is about a minute each, and early ones should take less. Check whether wrong answers cost points and whether you can go back. In adaptive tests it gets harder when you do well, so feeling stuck is normal. Have paper ready if it is allowed, sleep well, and do the example items slowly.'
            )}
            ${card(
                'NOT TRAINED HERE',
                'Some tests have more',
                'Matrigma and Alva Labs use matrices. Larger packages, such as SHL or Aon, can also include reading statements, tables with percentages, or their own mini games. If an invitation names the test, do the vendor’s free example items first.'
            )}
            ${card(
                'WHAT PRACTICE DOES',
                'Familiarity, not a higher IQ',
                'Practice removes surprise about formats and time pressure. After each miss, read the rule and name its family. These puzzles are our own, so no real test will repeat them, and scores here cannot be compared with a test’s norm group.'
            )}
        </div>
    `;
}

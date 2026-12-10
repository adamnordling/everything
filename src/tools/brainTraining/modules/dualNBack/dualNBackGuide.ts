export function getDualNBackGuideHtml(): string {
    return `
        <div class="bt-guide-grid">
            <div class="bt-guide-card">
                <div class="bt-guide-badge">WORKING MEMORY UPDATING</div>
                <h4>Don't Rehearse Every Step Verbally</h4>
                <p>
                    Beginners repeat a noisy inner monologue ("top-left C, bottom B..."). Above <code>2-Back</code>,
                    let visual rhythm take over: hold a sliding snapshot of the last <code>N</code> beats rather than
                    a sentence.
                </p>
            </div>
            <div class="bt-guide-card">
                <div class="bt-guide-badge">ADAPTIVE TARGET</div>
                <h4>Stay in the "80% Challenge Zone"</h4>
                <p>
                    If you score <strong>85%+</strong> on <code>2-Back</code>, bump to <code>3-Back</code>. Working
                    memory adapts only when pushed slightly beyond comfortable capacity.
                </p>
            </div>
        </div>
    `;
}

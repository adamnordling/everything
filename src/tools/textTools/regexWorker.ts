/** Runs the pattern off the main thread, so one that never finishes can be stopped. */

export interface RegexJob {
    pattern: string;
    flags: string;
    text: string;
    replacement: string;
}

export interface RegexMatch {
    index: number;
    value: string;
    /** Capture groups by number or name; undefined when a group did not take part. */
    groups: Array<[string, string | undefined]>;
}

export type RegexAnswer = { error: string } | { matches: RegexMatch[]; total: number; replaced: string };

const MAX_MATCHES = 500;

self.onmessage = (event: MessageEvent<RegexJob>): void => {
    const { pattern, flags, text, replacement } = event.data;
    let answer: RegexAnswer;
    try {
        const regex = new RegExp(pattern, flags);
        const found = flags.includes('g') ? [...text.matchAll(regex)] : [regex.exec(text)].filter(m => m !== null);
        answer = {
            total: found.length,
            replaced: text.replace(regex, replacement),
            matches: found.slice(0, MAX_MATCHES).map(m => ({
                index: m.index,
                value: m[0],
                groups: [
                    ...m.slice(1).map((g, i): [string, string | undefined] => [String(i + 1), g]),
                    ...Object.entries(m.groups ?? {})
                ]
            }))
        };
    } catch (error) {
        answer = { error: error instanceof Error ? error.message : 'Invalid pattern' };
    }
    self.postMessage(answer);
};

// The time limit on a pattern must not include loading this file
self.postMessage('ready');

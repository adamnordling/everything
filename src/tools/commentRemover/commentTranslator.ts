export type TranslationEnginePreference = 'auto' | 'on-device' | 'cloud';

export interface HumanLangOption {
    code: string;
    label: string;
}

export const HUMAN_LANGUAGES: HumanLangOption[] = [
    { code: 'en', label: 'English' },
    { code: 'sv', label: 'Swedish (Svenska)' },
    { code: 'de', label: 'German (Deutsch)' },
    { code: 'es', label: 'Spanish (Español)' },
    { code: 'fr', label: 'French (Français)' },
    { code: 'pt', label: 'Portuguese (Português)' },
    { code: 'it', label: 'Italian (Italiano)' },
    { code: 'nl', label: 'Dutch (Nederlands)' },
    { code: 'pl', label: 'Polish (Polski)' },
    { code: 'no', label: 'Norwegian (Norsk)' },
    { code: 'da', label: 'Danish (Dansk)' },
    { code: 'fi', label: 'Finnish (Suomi)' },
    { code: 'uk', label: 'Ukrainian (Українська)' },
    { code: 'ru', label: 'Russian (Русский)' },
    { code: 'zh', label: 'Chinese (中文)' },
    { code: 'ja', label: 'Japanese (日本語)' },
    { code: 'ko', label: 'Korean (한국어)' },
    { code: 'ar', label: 'Arabic (العربية)' }
];

interface BrowserLanguageDetector {
    detect: (input: string) => Promise<Array<{ detectedLanguage: string; confidence: number }>>;
    destroy?: () => void;
}

interface BrowserLanguageDetectorStatic {
    availability?: () => Promise<string>;
    create: () => Promise<BrowserLanguageDetector>;
}

interface BrowserTranslator {
    translate: (input: string) => Promise<string>;
    destroy?: () => void;
}

interface BrowserTranslatorStatic {
    availability?: (opts: { sourceLanguage: string; targetLanguage: string }) => Promise<string>;
    create: (opts: {
        sourceLanguage: string;
        targetLanguage: string;
        monitor?: (m: EventTarget) => void;
    }) => Promise<BrowserTranslator>;
}

function getGlobalApi(name: string): unknown {
    const record = globalThis as Record<string, unknown>;
    const candidate = record[name];
    if (typeof candidate === 'object' || typeof candidate === 'function') {
        return candidate;
    }
    return null;
}

export function getLangDisplayName(code: string): string {
    const clean = code.toLowerCase().split('-')[0];
    return HUMAN_LANGUAGES.find(l => l.code === clean)?.label ?? code.toUpperCase();
}

export function heuristicDetectLanguage(text: string): { code: string; confidence: number } {
    const sample = text.trim();
    if (!sample) return { code: 'en', confidence: 0.5 };

    if (/[\u3040-\u30ff]/.test(sample)) return { code: 'ja', confidence: 0.98 };
    if (/[\uac00-\ud7af]/.test(sample)) return { code: 'ko', confidence: 0.98 };
    if (/[\u4e00-\u9fff]/.test(sample)) return { code: 'zh', confidence: 0.96 };
    if (/[\u0600-\u06ff]/.test(sample)) return { code: 'ar', confidence: 0.97 };
    if (/[іїєґ]/i.test(sample)) return { code: 'uk', confidence: 0.95 };
    if (/[\u0400-\u04ff]/.test(sample)) return { code: 'ru', confidence: 0.92 };

    const lower = ` ${sample.toLowerCase()} `;
    const scores: Record<string, number> = {
        en: 0,
        sv: 0,
        de: 0,
        fr: 0,
        es: 0,
        pt: 0,
        it: 0,
        nl: 0,
        pl: 0,
        no: 0,
        da: 0,
        fi: 0
    };

    const addHits = (lang: string, re: RegExp, weight: number): void => {
        const matches = lower.match(re);
        if (matches) scores[lang] = (scores[lang] ?? 0) + matches.length * weight;
    };

    addHits('sv', /[åäö]/g, 3);
    addHits('sv', /\b(?:och|att|det|för|som|med|inte|är|hämta|användare|kontrollera|skapa|spara)\b/g, 4);

    addHits('de', /[äöüß]/g, 3);
    addHits('de', /\b(?:und|der|die|das|ist|nicht|mit|für|prüfen|benutzer|laden|speichern|fehler)\b/g, 4);

    addHits('fr', /[éèêàçùûîô]/g, 2);
    addHits('fr', /\b(?:les|des|une|pour|dans|avec|est|vérifier|utilisateur|charger|erreur)\b/g, 4);

    addHits('es', /[ñ¿¡áéíóú]/g, 3);
    addHits('es', /\b(?:los|las|para|con|que|por|una|verificar|usuario|cargar|guardar)\b/g, 4);

    addHits('pt', /[ãõç]/g, 3);
    addHits('pt', /\b(?:não|para|com|uma|verificar|usuário|carregar|salvar)\b/g, 4);

    addHits('it', /\b(?:che|per|con|non|della|sono|verifica|utente|carica|salva)\b/g, 4);
    addHits('nl', /\b(?:het|een|van|voor|met|niet|gebruiker|controleren|opslaan)\b/g, 4);
    addHits('pl', /[łąęśćźżó]/g, 3);
    addHits('pl', /\b(?:nie|jest|dla|sprawdź|użytkownik|pobierz|zapisz)\b/g, 4);
    addHits('no', /[æøå]/g, 3);
    addHits('no', /\b(?:ikke|og|til|med|bruker|sjekk|hente)\b/g, 4);
    addHits('fi', /\b(?:ja|ei|että|käyttäjä|tarkista|lataa|tallenna)\b/g, 4);
    addHits('en', /\b(?:the|and|for|with|this|that|from|check|user|return|fetch|save|error|fix)\b/g, 3);

    let bestCode = 'en';
    let bestScore = 0;
    let totalScore = 0;
    for (const [code, score] of Object.entries(scores)) {
        totalScore += score;
        if (score > bestScore) {
            bestScore = score;
            bestCode = code;
        }
    }

    const confidence = totalScore > 0 ? Math.min(0.99, Math.max(0.55, bestScore / totalScore)) : 0.5;
    return { code: bestCode, confidence: Number(confidence.toFixed(2)) };
}

export async function detectCommentLanguage(
    text: string
): Promise<{ code: string; confidence: number; via: 'browser-ai' | 'heuristic' }> {
    const detectorApi = getGlobalApi('LanguageDetector') as BrowserLanguageDetectorStatic | null;
    if (detectorApi) {
        try {
            const avail = detectorApi.availability ? await detectorApi.availability() : 'available';
            if (avail === 'available' || avail === 'readily') {
                const detector = await detectorApi.create();
                try {
                    const results = await detector.detect(text.slice(0, 1500));
                    if (
                        results.length > 0 &&
                        (results[0] as { detectedLanguage: string; confidence: number }).detectedLanguage !== 'und'
                    ) {
                        return {
                            code: (
                                results[0] as { detectedLanguage: string; confidence: number }
                            ).detectedLanguage.split('-')[0] as string,
                            confidence: Number(
                                (results[0] as { detectedLanguage: string; confidence: number }).confidence.toFixed(2)
                            ),
                            via: 'browser-ai'
                        };
                    }
                } finally {
                    detector.destroy?.();
                }
            }
        } catch {
            // Fall through to fast offline heuristic
        }
    }

    const fallback = heuristicDetectLanguage(text);
    return { ...fallback, via: 'heuristic' };
}

function protectCodeTokens(text: string): { masked: string; tokens: string[] } {
    const tokens: string[] = [];
    const masked = text.replace(
        /(@(?:param|returns?|throws?|type|typedef|example|see|deprecated|license)\b(?:\s+\{[^}]+\})?(?:\s+\w+)?|`[^`]+`|\{\{[^}]+\}\}|\{[^}\s]{1,32}\}|https?:\/\/\S+)/g,
        match => {
            const idx = tokens.length;
            tokens.push(match);
            return `__TOK${idx}__`;
        }
    );
    return { masked, tokens };
}

function restoreCodeTokens(text: string, tokens: string[]): string {
    return text.replace(/__TOK\s*(\d+)\s*__/gi, (full, idxStr: string) => {
        const idx = parseInt(idxStr, 10);
        return tokens[idx] ?? full;
    });
}

/** Splits by sentence, else by word, else (as in Chinese or Japanese) into fixed pieces. */
function splitForRequest(text: string): { parts: string[]; glue: string } {
    for (const gap of [/(?<=[.!?\n])\s+/, /\s+/]) {
        const parts = text.split(gap).filter(Boolean);
        if (parts.length > 1) return { parts, glue: ' ' };
    }
    const letters = Array.from(text);
    const parts: string[] = [];
    // A letter takes at most 4 bytes, so 100 always fit in one request
    for (let i = 0; i < letters.length; i += 100) parts.push(letters.slice(i, i + 100).join(''));
    return { parts, glue: '' };
}

async function translateViaMyMemory(text: string, sourceLang: string, targetLang: string): Promise<string> {
    const encodedLen = new TextEncoder().encode(text).length;
    if (encodedLen > 450) {
        const { parts, glue } = splitForRequest(text);
        const translatedParts: string[] = [];
        let buffer = '';
        for (const part of parts) {
            const candidate = buffer ? `${buffer}${glue}${part}` : part;
            if (new TextEncoder().encode(candidate).length > 420 && buffer) {
                translatedParts.push(await translateViaMyMemory(buffer, sourceLang, targetLang));
                buffer = part;
            } else {
                buffer = candidate;
            }
        }
        if (buffer) {
            translatedParts.push(await translateViaMyMemory(buffer, sourceLang, targetLang));
        }
        return translatedParts.join(glue);
    }

    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(
        `${sourceLang}|${targetLang}`
    )}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) {
        throw new Error(`Translation API returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
    };
    if (data.responseStatus && data.responseStatus !== 200) {
        throw new Error(`MyMemory limit or error (${data.responseStatus})`);
    }
    const out = data.responseData?.translatedText?.trim();
    return out && out.length > 0 ? out : text;
}

export interface BatchTranslateResult {
    translations: string[];
    engineUsed: 'browser-ai' | 'mymemory' | 'passthrough';
}

export async function translateCommentBatch(
    texts: string[],
    sourceLang: string,
    targetLang: string,
    preference: TranslationEnginePreference,
    protectTokens: boolean,
    onProgress?: (done: number, total: number, status: string) => void
): Promise<BatchTranslateResult> {
    if (texts.length === 0 || sourceLang === targetLang) {
        return { translations: [...texts], engineUsed: 'passthrough' };
    }

    let browserTranslator: BrowserTranslator | null = null;
    if (preference !== 'cloud') {
        const translatorApi = getGlobalApi('Translator') as BrowserTranslatorStatic | null;
        if (translatorApi) {
            try {
                const avail = translatorApi.availability
                    ? await translatorApi.availability({ sourceLanguage: sourceLang, targetLanguage: targetLang })
                    : 'available';
                if (avail !== 'unavailable') {
                    onProgress?.(0, texts.length, 'Initializing on-device browser AI model...');
                    browserTranslator = await translatorApi.create({
                        sourceLanguage: sourceLang,
                        targetLanguage: targetLang,
                        monitor(m: EventTarget): void {
                            m.addEventListener('downloadprogress', (ev: Event) => {
                                const prog = ev as Event & { loaded?: number };
                                const pct = Math.round((prog.loaded ?? 0) * 100);
                                onProgress?.(0, texts.length, `Downloading local AI model (${pct}%)...`);
                            });
                        }
                    });
                }
            } catch {
                browserTranslator = null;
            }
        }
    }

    if (preference === 'on-device' && !browserTranslator) {
        throw new Error(
            `On-device Browser AI is unavailable for ${sourceLang.toUpperCase()} -> ${targetLang.toUpperCase()} in this browser. Switch engine to Auto or Cloud.`
        );
    }

    const cache = new Map<string, string>();
    const results: string[] = new Array<string>(texts.length);
    const engineUsed: 'browser-ai' | 'mymemory' = browserTranslator ? 'browser-ai' : 'mymemory';

    try {
        for (let i = 0; i < texts.length; i++) {
            const raw = texts[i] as string;
            if (!raw.trim()) {
                results[i] = raw;
                continue;
            }

            const cached = cache.get(raw);
            if (cached !== undefined) {
                results[i] = cached;
                onProgress?.(i + 1, texts.length, `Translating ${i + 1} / ${texts.length}...`);
                continue;
            }

            const { masked, tokens } = protectTokens ? protectCodeTokens(raw) : { masked: raw, tokens: [] };
            let translated = browserTranslator
                ? await browserTranslator.translate(masked)
                : await translateViaMyMemory(masked, sourceLang, targetLang);

            if (protectTokens && tokens.length > 0) {
                translated = restoreCodeTokens(translated, tokens);
            }

            cache.set(raw, translated);
            results[i] = translated;
            onProgress?.(i + 1, texts.length, `Translating ${i + 1} / ${texts.length}...`);
        }
    } finally {
        browserTranslator?.destroy?.();
    }

    return { translations: results, engineUsed };
}

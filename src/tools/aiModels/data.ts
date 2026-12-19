/**
 * Models and prices from OpenRouter's public list, which needs no key and allows browser requests. The list also
 * carries Artificial Analysis indices and Design Arena ratings for the models they have tested.
 */

import { openCache, savedAt, stamped } from '../../core/timedCache';

const URL = 'https://openrouter.ai/api/v1/models';
const STORE = 'ai-models-v1';
const FRESH_MS = 60 * 60_000;

interface RawArena {
    arena: string;
    category: string;
    elo: number | null;
}

interface RawModel {
    id: string;
    name: string;
    created: number;
    description?: string | null;
    context_length?: number | null;
    hugging_face_id?: string | null;
    is_open_weight?: boolean | null;
    knowledge_cutoff?: string | null;
    expiration_date?: string | null;
    alias_target?: unknown;
    architecture?: { input_modalities?: string[]; output_modalities?: string[] };
    pricing?: Record<string, string | undefined>;
    top_provider?: { max_completion_tokens?: number | null };
    supported_parameters?: string[];
    reasoning?: unknown;
    benchmarks?: {
        artificial_analysis?: Record<string, number | null>;
        design_arena?: RawArena[];
    };
}

export interface Model {
    /** OpenRouter's id, such as `anthropic/claude-opus-5.5` or `vendor/model:free`. */
    id: string;
    name: string;
    vendor: string;
    /** Epoch ms. */
    created: number;
    description: string;
    context: number;
    maxOutput: number | null;
    /** Dollars per million tokens. */
    input: number;
    output: number;
    cacheRead: number | null;
    batch: { input: number; output: number } | null;
    free: boolean;
    /** A free copy of a model that is also sold: the paid one is the one to list. */
    duplicate: boolean;
    open: boolean;
    hf: string | null;
    inputModes: string[];
    outputModes: string[];
    reasoning: boolean;
    tools: boolean;
    structured: boolean;
    cutoff: string | null;
    /** Epoch ms of the day it is switched off, if announced. */
    retires: number | null;
    /** Artificial Analysis indices by name (`coding`), Design Arena ratings as `da:arena/category`. */
    scores: Record<string, number>;
}

export interface Dataset {
    models: Model[];
    /** Epoch ms of the answer. */
    savedAt: number;
    /** The network failed, so this is an older answer. */
    stale: boolean;
}

const NAMES: Record<string, string> = {
    anthropic: 'Anthropic',
    openai: 'OpenAI',
    google: 'Google',
    meta: 'Meta',
    'meta-llama': 'Meta',
    mistralai: 'Mistral',
    deepseek: 'DeepSeek',
    'x-ai': 'xAI',
    qwen: 'Qwen',
    moonshotai: 'Moonshot AI',
    'z-ai': 'Z.ai',
    minimax: 'MiniMax',
    nvidia: 'NVIDIA',
    microsoft: 'Microsoft',
    cohere: 'Cohere',
    amazon: 'Amazon',
    perplexity: 'Perplexity',
    xiaomi: 'Xiaomi',
    baidu: 'Baidu',
    tencent: 'Tencent',
    bytedance: 'ByteDance',
    ibm: 'IBM',
    ai21: 'AI21',
    nousresearch: 'Nous Research',
    'prime-intellect': 'Prime Intellect'
};

const vendorName = (prefix: string): string =>
    NAMES[prefix] ??
    prefix.replace(/(^|[-_])(\p{L})/gu, (_, gap: string, c: string) => (gap ? ' ' : '') + c.toUpperCase());

const num = (value: unknown): number | null => {
    const n = typeof value === 'string' || typeof value === 'number' ? Number(value) : NaN;
    return Number.isFinite(n) ? n : null;
};

/** Dollars per million tokens from OpenRouter's dollars per token. */
const perMillion = (value: unknown): number | null => {
    const n = num(value);
    return n === null ? null : Math.round(n * 1e9) / 1e3;
};

function scoresOf(raw: RawModel): Record<string, number> {
    const scores: Record<string, number> = {};
    for (const [key, value] of Object.entries(raw.benchmarks?.artificial_analysis ?? {})) {
        if (typeof value === 'number' && key.endsWith('_index')) scores[key.slice(0, -'_index'.length)] = value;
    }
    for (const row of raw.benchmarks?.design_arena ?? []) {
        if (typeof row.elo === 'number') scores[`da:${row.arena}/${row.category}`] = row.elo;
    }
    return scores;
}

function build(rows: RawModel[]): Model[] {
    const usable = rows.filter(
        r =>
            !r.id.startsWith('~') &&
            !r.alias_target &&
            !/:(batch|tee)$/.test(r.id) &&
            Object.values(r.pricing ?? {}).every(v => (num(v) ?? 0) >= 0)
    );
    const batches = new Map<string, { input: number | null; output: number | null }>();
    for (const r of rows) {
        if (r.id.endsWith(':batch')) {
            batches.set(r.id.slice(0, -':batch'.length), {
                input: perMillion(r.pricing?.['prompt']),
                output: perMillion(r.pricing?.['completion'])
            });
        }
    }
    const ids = new Set(usable.map(r => r.id));
    const byId = new Map(usable.map(r => [r.id, r]));
    const now = Date.now();

    return usable.flatMap<Model>(raw => {
        const expires = raw.expiration_date ? Date.parse(raw.expiration_date) : NaN;
        if (Number.isFinite(expires) && expires < now) return [];

        const input = perMillion(raw.pricing?.['prompt']) ?? 0;
        const output = perMillion(raw.pricing?.['completion']) ?? 0;
        const [base = raw.id, variant] = raw.id.split(':');
        const sibling = variant === 'free' ? byId.get(base) : undefined;
        const batch = batches.get(raw.id);
        const params = new Set(raw.supported_parameters ?? []);
        const own = scoresOf(raw);

        return [
            {
                id: raw.id,
                name: raw.name.replace(/^[^:]+:\s*/, '').replace(/\s*\(free\)$/i, ''),
                vendor: vendorName(raw.id.split('/')[0] ?? ''),
                created: raw.created * 1000,
                description: (raw.description ?? '').trim(),
                context: raw.context_length ?? 0,
                maxOutput: raw.top_provider?.max_completion_tokens ?? null,
                input,
                output,
                cacheRead: perMillion(raw.pricing?.['input_cache_read']),
                batch:
                    batch?.input != null && batch.output != null ? { input: batch.input, output: batch.output } : null,
                free: input === 0 && output === 0,
                duplicate: variant === 'free' && ids.has(base),
                open: raw.is_open_weight === true,
                hf: raw.hugging_face_id ?? null,
                inputModes: raw.architecture?.input_modalities ?? ['text'],
                outputModes: raw.architecture?.output_modalities ?? ['text'],
                reasoning: params.has('reasoning') || params.has('include_reasoning') || Boolean(raw.reasoning),
                tools: params.has('tools'),
                structured: params.has('structured_outputs') || params.has('response_format'),
                cutoff: raw.knowledge_cutoff ?? null,
                retires: Number.isFinite(expires) ? expires : null,
                // A free copy has the tests of the paid model when it has none of its own
                scores: Object.keys(own).length > 0 || !sibling ? own : scoresOf(sibling)
            }
        ];
    });
}

function parse(text: string): RawModel[] {
    const body = JSON.parse(text) as { data?: unknown };
    if (!Array.isArray(body.data)) throw new Error('Unexpected answer');
    return body.data as RawModel[];
}

/** The model list, from the cache when it is under an hour old, and from the cache as a last resort. */
export async function loadModels(force = false): Promise<Dataset> {
    const store = await openCache(STORE);
    const hit = await store?.match(URL);
    const saved = savedAt(hit);
    if (hit && !force && Date.now() - saved < FRESH_MS) {
        return { models: build(parse(await hit.text())), savedAt: saved, stale: false };
    }
    try {
        const res = await fetch(URL, { signal: AbortSignal.timeout(20_000) });
        if (!res.ok) throw new Error(String(res.status));
        const text = await res.text();
        const models = build(parse(text));
        await store?.put(URL, stamped(text)).catch(() => undefined);
        return { models, savedAt: Date.now(), stale: false };
    } catch (error) {
        if (!hit) throw error;
        return { models: build(parse(await hit.text())), savedAt: saved, stale: true };
    }
}

import { svgCompare, svgPipeline, svgSequence, svgTriad, type Diagram } from './shared';

export const aiEngineeringDiagrams = {
    'llm-token-bpe': (): string =>
        svgPipeline(
            [
                { title: '"strawberry"', sub: 'Raw text', color: 'var(--text-secondary)' },
                { title: 'BPE Split', sub: '[str][aw][berry]', color: 'var(--accent-amber)' },
                { title: 'Token IDs', sub: '[192, 41, 88]', color: 'var(--accent-brand)' }
            ],
            'BPE subword tokenization'
        ),
    'llm-attention-kv': (): string =>
        svgCompare(
            'PREFILL O(N²)',
            'All prompt tokens',
            'Builds K & V cache',
            'DECODE (KV-Cache)',
            '1 new token vs VRAM',
            'Lost in middle risk',
            'var(--accent-amber)',
            'var(--accent-mint)'
        ),
    'llm-sampling': (): string =>
        svgTriad(
            [
                { title: 'Temp = 0', sub: 'Deterministic', color: 'var(--accent-mint)' },
                { title: 'Top-p (0.9)', sub: 'Nucleus mass', color: 'var(--accent-brand)' },
                { title: 'JSON FSM', sub: 'Constrained out', color: 'var(--accent-sky)' }
            ],
            'LLM sampling and constrained decoding'
        ),
    'rag-pipeline': (): string =>
        svgPipeline(
            [
                { title: 'Chunk', sub: 'Split + Meta', color: 'var(--accent-sky)' },
                { title: 'Embed', sub: 'Vector + BM25', color: 'var(--accent-brand)' },
                { title: 'Rerank', sub: 'Top-K chunks', color: 'var(--accent-amber)' },
                { title: 'Generate', sub: 'Cited answer', color: 'var(--accent-mint)' }
            ],
            'RAG pipeline'
        ),
    'rag-hybrid-rerank': (): string =>
        svgPipeline(
            [
                { title: 'BM25 + Vec', sub: 'Exact + Meaning', color: 'var(--accent-brand)' },
                { title: 'RRF Merge', sub: 'Top 50', color: 'var(--accent-amber)' },
                { title: 'Cross-Enc', sub: 'High-acc Top 5', color: 'var(--accent-mint)' }
            ],
            'Hybrid search with RRF and reranker'
        ),
    'llm-tool-mcp': (): string =>
        svgSequence(
            'LLM',
            'Host / MCP',
            [
                { dir: 'right', text: '{ tool: "sql", args }', color: 'var(--accent-brand)' },
                { dir: 'right', text: 'Validate & Run Locally', color: 'var(--accent-amber)' },
                { dir: 'left', text: 'Tool Result Context', color: 'var(--accent-mint)' }
            ],
            'Tool calling and MCP execution'
        ),
    'agent-vs-workflow': (): string =>
        svgCompare(
            'WORKFLOW (Fixed)',
            'Deterministic steps',
            'Cheap & reliable',
            'AGENT LOOP',
            'Model picks next tool',
            'Needs step cap + gate',
            'var(--accent-mint)',
            'var(--accent-amber)'
        ),
    'llm-evals': (): string =>
        svgTriad(
            [
                { title: 'Retrieval', sub: 'Recall@K · MRR', color: 'var(--accent-sky)' },
                { title: 'Assertions', sub: 'JSON / Regex', color: 'var(--accent-mint)' },
                { title: 'LLM Judge', sub: 'Faithfulness', color: 'var(--accent-brand)' }
            ],
            'AI evaluation layers'
        ),
    'owasp-llm-inject': (): string =>
        svgCompare(
            'DIRECT / INDIRECT',
            'Prompt + Doc in',
            'ONE flat token stream',
            'DEFENSES',
            'Least-priv tools',
            'Human gate + Escape',
            'var(--accent-rose)',
            'var(--accent-mint)'
        ),
    'ai-rag-poison': (): string =>
        svgPipeline(
            [
                { title: 'Query', sub: 'tenant_id=A', color: 'var(--accent-brand)' },
                { title: 'ACL Filter', sub: 'Pre-filter DB!', color: 'var(--accent-mint)' },
                { title: 'Sanitized', sub: 'No cross-leak', color: 'var(--accent-sky)' }
            ],
            'Multi-tenant RAG security'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;

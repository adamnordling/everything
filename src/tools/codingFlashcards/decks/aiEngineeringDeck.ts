import type { FlashcardDeck } from '../types';

export const AI_ENGINEERING_DECK: FlashcardDeck = {
    id: 'ai-engineering',
    category: 'languages',
    categoryLabel: 'Languages, Systems & AI',
    title: 'AI Engineering & LLM Systems',
    subtitle: 'Transformers, KV-cache, RAG pipelines, hybrid search, agents, evals & LLM security',
    cards: [
        {
            id: 'ai-1',
            topic: 'Fundamentals',
            prompt: 'How does BPE Tokenization work and why do LLMs struggle with character counting & spelling?',
            answer: 'LLMs don\'t see characters—they see integer IDs for subword chunks (e.g. `"strawberry"` -> 2–3 tokens). Counting letters inside a single opaque token ID fails without tool use or character splitting.',
            visual: { type: 'diagram', diagram: 'llm-token-bpe' }
        },
        {
            id: 'ai-2',
            topic: 'Architecture',
            prompt: 'Self-Attention & KV-Cache: why is prefill quadratic O(N^2) while decoding uses KV-cache?',
            answer: 'Prefill compares every input token to every other token (`Q·K^T` = O(N^2)). Caching past Key & Value tensors in GPU VRAM lets each newly generated token only compute against cached K/V—trading VRAM for speed.',
            visual: { type: 'diagram', diagram: 'llm-attention-kv' }
        },
        {
            id: 'ai-3',
            topic: 'Inference',
            prompt: 'Temperature vs Top-p (Nucleus Sampling) vs Top-k',
            answer: 'Temperature scales logit sharpness (`0` = deterministic greedy). Top-p dynamically keeps the smallest set of tokens whose cumulative probability >= `p` (e.g. `0.9`), cutting long-tail nonsense.',
            visual: { type: 'diagram', diagram: 'llm-sampling' }
        },
        {
            id: 'ai-4',
            topic: 'RAG',
            prompt: 'When should you use **RAG** vs **Prompting** vs **Fine-Tuning**?',
            answer: 'Prompting: task format & rules. RAG: dynamic, private, or citable external knowledge (cheaper, auditable, updatable in seconds). Fine-Tuning: teaching consistent style, domain tone, or compact specialized behavior.',
            visual: { type: 'diagram', diagram: 'rag-pipeline' }
        },
        {
            id: 'ai-5',
            topic: 'RAG',
            prompt: 'Walk through a production **RAG Ingestion & Query Pipeline**',
            answer: 'Ingest: Parse -> Chunk (with overlap/metadata) -> Embed -> Vector + Keyword Index. Query: Embed query -> Retrieve Top-K -> Rerank -> Inject grounded context with citations -> Generate.',
            visual: { type: 'diagram', diagram: 'rag-pipeline' }
        },
        {
            id: 'ai-6',
            topic: 'RAG',
            prompt: 'Why does pure Vector Search (Cosine Similarity) fail on IDs/error codes, and how does **Hybrid Search** fix it?',
            answer: 'Dense embeddings capture semantic meaning, not exact strings like `ERR_VAN_9003` or part numbers. Hybrid Search runs **BM25 keyword + Vector** in parallel, merges via Reciprocal Rank Fusion (RRF), and Reranks.',
            visual: { type: 'diagram', diagram: 'rag-hybrid-rerank' }
        },
        {
            id: 'ai-7',
            topic: 'RAG',
            prompt: 'Bi-Encoder (Embeddings) vs Cross-Encoder (Reranker): why use both?',
            answer: 'Bi-Encoder embeds query & docs independently (milliseconds across millions of chunks via HNSW index). Cross-Encoder reads `(query, doc)` together for much higher accuracy, but only runs on the top ~50 candidates.',
            visual: { type: 'diagram', diagram: 'rag-hybrid-rerank' }
        },
        {
            id: 'ai-8',
            topic: 'RAG',
            prompt: 'What is the "Lost in the Middle" problem in long-context prompts & RAG?',
            answer: 'LLMs recall facts best at the very START and very END of the context window, and miss evidence buried in the middle—so put top-reranked chunks at the edges and prune irrelevant noise.',
            visual: { type: 'diagram', diagram: 'llm-attention-kv' }
        },
        {
            id: 'ai-9',
            topic: 'Agents & Tools',
            prompt: 'How do **Structured Outputs** (Constrained Decoding) differ from asking "please reply in JSON"?',
            answer: 'Constrained decoding masks invalid tokens at the logits/FSM level before sampling so the model is mathematically forced to emit valid JSON matching your JSON Schema.',
            visual: { type: 'diagram', diagram: 'llm-sampling' }
        },
        {
            id: 'ai-10',
            topic: 'Agents & Tools',
            prompt: 'How does **Function / Tool Calling** & **MCP (Model Context Protocol)** actually execute?',
            answer: 'The LLM NEVER runs code itself. It outputs a structured `{ tool, args }` intent; YOUR host runtime validates & executes the function/MCP server, feeds the tool result back as a message, and the LLM continues.',
            visual: { type: 'diagram', diagram: 'llm-tool-mcp' }
        },
        {
            id: 'ai-11',
            topic: 'Agents & Tools',
            prompt: 'Deterministic Workflow vs Autonomous Agent Loop: when to choose each?',
            answer: 'Use deterministic workflows (routing, chaining, folder-scoped context) for predictable, repeatable tasks (cheaper, reliable). Reserve open-ended agent loops for unpredictable paths—always with step caps & human gates.',
            visual: { type: 'diagram', diagram: 'agent-vs-workflow' }
        },
        {
            id: 'ai-12',
            topic: 'Quality',
            prompt: 'How do you build **Evals** for an AI system (Unit vs LLM-as-a-Judge vs Retrieval metrics)?',
            answer: 'Split Retrieval evals (Recall@K, MRR) from Generation evals: deterministic assertions for JSON/regex, golden dataset + LLM-as-a-Judge rubrics for faithfulness/hallucination & groundedness.',
            visual: { type: 'diagram', diagram: 'llm-evals' }
        },
        {
            id: 'ai-13',
            topic: 'AI Security',
            prompt: 'Direct vs **Indirect Prompt Injection** (OWASP LLM01)',
            answer: 'Direct: user types adversarial instructions. Indirect: attacker hides instructions inside a webpage, email, or PDF retrieved by RAG/tools—tricking the agent into exfiltrating private data.',
            visual: { type: 'diagram', diagram: 'owasp-llm-inject' }
        },
        {
            id: 'ai-14',
            topic: 'AI Security',
            prompt: "Why can't system prompts alone defend against Prompt Injection?",
            answer: 'Transformers concatenate system prompt, user input, and retrieved docs into ONE flat token stream—there is no hardware privilege boundary like Ring 0/3. Defend via least-privilege tools, human approval & output checks.',
            visual: { type: 'diagram', diagram: 'owasp-llm-inject' }
        },
        {
            id: 'ai-15',
            topic: 'AI Security',
            prompt: 'Excessive Agency (OWASP LLM06) & Insecure Output Handling (LLM05)',
            answer: 'Excessive Agency: giving an LLM raw SQL write or unrestricted shell/email tools without scoping or confirmation. Output Handling: treating LLM text as trusted HTML/SQL—creating XSS or SQLi.',
            visual: { type: 'diagram', diagram: 'owasp-llm-inject' }
        },
        {
            id: 'ai-16',
            topic: 'AI Security',
            prompt: 'Multi-tenant RAG Data Leakage & **RAG Poisoning**',
            answer: 'Never filter tenant permissions AFTER LLM generation—enforce ACLs inside the vector DB pre-filter (`WHERE tenant_id = ?`). Sanitize & provenance-tag ingested docs to block poisoned instructions.',
            visual: { type: 'diagram', diagram: 'ai-rag-poison' }
        },
        {
            id: 'ai-17',
            topic: 'Optimization',
            prompt: 'Prompt Caching & Semantic Caching: how do you slash LLM latency & API cost?',
            answer: 'Prefix/Prompt caching reuses KV-cache states for shared static system prompts/docs across requests. Semantic caching embeds incoming queries and returns cached answers when cosine similarity > threshold.',
            visual: { type: 'diagram', diagram: 'llm-attention-kv' }
        },
        {
            id: 'ai-18',
            topic: 'Optimization',
            prompt: 'What is **Quantization** (FP16 ➔ INT8 / INT4) when serving open-weights models?',
            answer: 'Compresses model weights from 16-bit floats to 4/8-bit integers—cutting VRAM footprint by 2–4x and speeding up memory-bandwidth-bound token generation with minimal accuracy drop.',
            visual: { type: 'diagram', diagram: 'llm-sampling' }
        },
        {
            id: 'ai-19',
            topic: 'ML Core',
            prompt: 'Precision vs Recall vs F1-Score (and which matters more for Malware/Fraud detection?)',
            answer: 'Precision = of flagged positives, how many are real (`TP/(TP+FP)`). Recall = of all real positives, how many did we catch (`TP/(TP+FN)`). High Recall is critical when missing an attack is costly.',
            visual: { type: 'diagram', diagram: 'llm-evals' }
        },
        {
            id: 'ai-20',
            topic: 'ML Core',
            prompt: 'Overfitting vs Underfitting (Bias-Variance Trade-off) & Data Leakage in ML',
            answer: 'Underfitting = high bias (too simple). Overfitting = high variance (memorizes training noise). Data Leakage = letting test-set features/stats bleed into training, inflating fake accuracy.',
            visual: { type: 'diagram', diagram: 'llm-evals' }
        }
    ]
};

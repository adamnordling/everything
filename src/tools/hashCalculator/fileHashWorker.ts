import {
    Crc32Stream,
    Md5Stream,
    Sha1Stream,
    Sha256Stream,
    Sha512Stream,
    type DigestSet,
    type HashAlgoId
} from './hashCore';

export interface FileHashWorkerRequest {
    file: File;
    /** The digests to make here; other workers read the same file for the rest. */
    algos: HashAlgoId[];
}

export type FileHashWorkerMessage =
    | { type: 'progress'; bytesRead: number }
    | { type: 'done'; elapsedMs: number; digests: Partial<DigestSet> }
    | { type: 'error'; error: string };

interface DigestStream {
    update(chunk: Uint8Array): void;
    digest(): Uint8Array;
}

const STREAMS: Record<HashAlgoId, () => DigestStream> = {
    crc32: () => new Crc32Stream(),
    md5: () => new Md5Stream(),
    sha1: () => new Sha1Stream(),
    sha256: () => new Sha256Stream(),
    sha384: () => new Sha512Stream('384'),
    sha512: () => new Sha512Stream('512')
};

/** The browser's own digests: much faster, but they need the whole file in memory. */
const NATIVE: Partial<Record<HashAlgoId, string>> = {
    sha1: 'SHA-1',
    sha256: 'SHA-256',
    sha384: 'SHA-384',
    sha512: 'SHA-512'
};
/** Every worker holds the file, so larger ones are read in chunks instead. */
const MAX_NATIVE_BYTES = 64 * 1024 * 1024;

const CHUNK_SIZE = 4 * 1024 * 1024;
const workerScope = self as unknown as DedicatedWorkerGlobalScope;

async function digestWhole(file: File, algos: HashAlgoId[]): Promise<Partial<DigestSet>> {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const digests: Partial<DigestSet> = {};
    for (const algo of algos) {
        const native = NATIVE[algo];
        if (native) {
            digests[algo] = new Uint8Array(await crypto.subtle.digest(native, bytes));
        } else {
            const stream = STREAMS[algo]();
            stream.update(bytes);
            digests[algo] = stream.digest();
        }
    }
    return digests;
}

const send = (message: FileHashWorkerMessage): void => {
    workerScope.postMessage(message);
};

workerScope.addEventListener('message', (event: MessageEvent<FileHashWorkerRequest>) => {
    void (async (): Promise<void> => {
        const { file, algos } = event.data;
        const t0 = performance.now();

        try {
            // Browsers offer the native digests on secure pages only
            if (file.size <= MAX_NATIVE_BYTES && workerScope.isSecureContext) {
                const digests = await digestWhole(file, algos);
                send({ type: 'done', elapsedMs: Math.round(performance.now() - t0), digests });
                return;
            }

            const streams = algos.map(algo => ({ algo, stream: STREAMS[algo]() }));

            const total = file.size;
            let offset = 0;
            const read = (start: number): Promise<ArrayBuffer> =>
                file.slice(start, Math.min(total, start + CHUNK_SIZE)).arrayBuffer();
            let pending = total > 0 ? read(0) : null;

            while (pending) {
                const chunk = new Uint8Array(await pending);
                // The next read runs while this chunk is hashed
                const next = offset + chunk.length;
                pending = next < total ? read(next) : null;

                for (const { stream } of streams) stream.update(chunk);

                offset += chunk.length;
                send({ type: 'progress', bytesRead: offset });
            }

            const digests: Partial<DigestSet> = {};
            for (const { algo, stream } of streams) digests[algo] = stream.digest();
            send({ type: 'done', elapsedMs: Math.round(performance.now() - t0), digests });
        } catch (err) {
            send({ type: 'error', error: err instanceof Error ? err.message : 'File hashing failed' });
        }
    })();
});

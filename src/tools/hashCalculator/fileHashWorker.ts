import { Crc32Stream, Md5Stream, Sha1Stream, Sha256Stream, Sha512Stream } from './hashCore';

export interface FileHashWorkerRequest {
    jobId: string;
    file: File;
}

export type FileHashWorkerMessage =
    | {
          jobId: string;
          type: 'progress';
          bytesRead: number;
          totalBytes: number;
      }
    | {
          jobId: string;
          type: 'done';
          elapsedMs: number;
          sha256: ArrayBuffer;
          sha384: ArrayBuffer;
          sha512: ArrayBuffer;
          sha1: ArrayBuffer;
          md5: ArrayBuffer;
          crc32: ArrayBuffer;
      }
    | {
          jobId: string;
          type: 'error';
          error: string;
      };

const CHUNK_SIZE = 4 * 1024 * 1024;
const workerScope = self as unknown as DedicatedWorkerGlobalScope;

function toOwnedBuffer(bytes: Uint8Array): ArrayBuffer {
    return new Uint8Array(bytes).buffer;
}

workerScope.addEventListener('message', (event: MessageEvent<FileHashWorkerRequest>) => {
    void (async (): Promise<void> => {
        const { jobId, file } = event.data;
        const t0 = performance.now();

        try {
            const crc = new Crc32Stream();
            const md5 = new Md5Stream();
            const sha1 = new Sha1Stream();
            const sha256 = new Sha256Stream();
            const sha384 = new Sha512Stream('384');
            const sha512 = new Sha512Stream('512');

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

                crc.update(chunk);
                md5.update(chunk);
                sha1.update(chunk);
                sha256.update(chunk);
                sha384.update(chunk);
                sha512.update(chunk);

                offset += chunk.length;
                const progMsg: FileHashWorkerMessage = {
                    jobId,
                    type: 'progress',
                    bytesRead: offset,
                    totalBytes: total
                };
                workerScope.postMessage(progMsg);
            }

            const d256 = toOwnedBuffer(sha256.digest());
            const d384 = toOwnedBuffer(sha384.digest());
            const d512 = toOwnedBuffer(sha512.digest());
            const d1 = toOwnedBuffer(sha1.digest());
            const dMd5 = toOwnedBuffer(md5.digest());
            const dCrc = toOwnedBuffer(crc.digest());

            const doneMsg: FileHashWorkerMessage = {
                jobId,
                type: 'done',
                elapsedMs: Math.round(performance.now() - t0),
                sha256: d256,
                sha384: d384,
                sha512: d512,
                sha1: d1,
                md5: dMd5,
                crc32: dCrc
            };
            workerScope.postMessage(doneMsg, [d256, d384, d512, d1, dMd5, dCrc]);
        } catch (err) {
            const errMsg: FileHashWorkerMessage = {
                jobId,
                type: 'error',
                error: err instanceof Error ? err.message : 'File hashing failed'
            };
            workerScope.postMessage(errMsg);
        }
    })();
});

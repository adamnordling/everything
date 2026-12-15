export interface IcoFrame {
    size: number;
    pngBytes: Uint8Array;
}

export function encodeIcoBinary(frames: IcoFrame[]): ArrayBuffer {
    const count = frames.length;
    const headerSize = 6;
    const entrySize = 16;
    const dirSize = headerSize + count * entrySize;

    let totalPayload = 0;
    for (const f of frames) {
        totalPayload += f.pngBytes.byteLength;
    }

    const buffer = new ArrayBuffer(dirSize + totalPayload);
    const view = new DataView(buffer);
    const outBytes = new Uint8Array(buffer);

    // ICONDIR header
    view.setUint16(0, 0, true); // Reserved = 0
    view.setUint16(2, 1, true); // Type = 1 (ICO)
    view.setUint16(4, count, true); // Image count

    let offset = dirSize;
    for (let i = 0; i < count; i++) {
        const frame = frames[i] as IcoFrame;
        const dirPos = headerSize + i * entrySize;
        const dimByte = frame.size >= 256 ? 0 : frame.size;

        view.setUint8(dirPos, dimByte); // Width
        view.setUint8(dirPos + 1, dimByte); // Height
        view.setUint8(dirPos + 2, 0); // Color palette
        view.setUint8(dirPos + 3, 0); // Reserved
        view.setUint16(dirPos + 4, 1, true); // Color planes
        view.setUint16(dirPos + 6, 32, true); // Bits per pixel
        view.setUint32(dirPos + 8, frame.pngBytes.byteLength, true); // Image byte size
        view.setUint32(dirPos + 12, offset, true); // Offset from start of file

        outBytes.set(frame.pngBytes, offset);
        offset += frame.pngBytes.byteLength;
    }

    return buffer;
}

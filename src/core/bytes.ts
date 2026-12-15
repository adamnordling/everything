export function bytesToHex(bytes: Uint8Array, upper = false): string {
    const hex = Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
    return upper ? hex.toUpperCase() : hex;
}

export function bytesToBase64(bytes: Uint8Array): string {
    let bin = '';
    for (const x of bytes) bin += String.fromCharCode(x);
    return btoa(bin);
}

export const bytesToBase64Url = (bytes: Uint8Array): string =>
    bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

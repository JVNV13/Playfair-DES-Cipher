// DES engine (FIPS 46-3). Every value is kept as a string of "0"/"1" so each stage can be shown on screen.
// All permutation tables are 1-based, exactly as printed in the standard.

export const IP = [
  58, 50, 42, 34, 26, 18, 10, 2, 60, 52, 44, 36, 28, 20, 12, 4,
  62, 54, 46, 38, 30, 22, 14, 6, 64, 56, 48, 40, 32, 24, 16, 8,
  57, 49, 41, 33, 25, 17, 9, 1, 59, 51, 43, 35, 27, 19, 11, 3,
  61, 53, 45, 37, 29, 21, 13, 5, 63, 55, 47, 39, 31, 23, 15, 7];
export const FP = [
  40, 8, 48, 16, 56, 24, 64, 32, 39, 7, 47, 15, 55, 23, 63, 31,
  38, 6, 46, 14, 54, 22, 62, 30, 37, 5, 45, 13, 53, 21, 61, 29,
  36, 4, 44, 12, 52, 20, 60, 28, 35, 3, 43, 11, 51, 19, 59, 27,
  34, 2, 42, 10, 50, 18, 58, 26, 33, 1, 41, 9, 49, 17, 57, 25];
export const E = [
  32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11, 12, 13, 12, 13, 14, 15, 16, 17,
  16, 17, 18, 19, 20, 21, 20, 21, 22, 23, 24, 25, 24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1];
export const P = [
  16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10,
  2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25];
export const PC1 = [
  57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18, 10, 2, 59, 51, 43, 35, 27, 19, 11, 3, 60, 52, 44, 36,
  63, 55, 47, 39, 31, 23, 15, 7, 62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37, 29, 21, 13, 5, 28, 20, 12, 4];
export const PC2 = [
  14, 17, 11, 24, 1, 5, 3, 28, 15, 6, 21, 10, 23, 19, 12, 4, 26, 8, 16, 7, 27, 20, 13, 2,
  41, 52, 31, 37, 47, 55, 30, 40, 51, 45, 33, 48, 44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32];
export const SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1];
export const SBOX = [
  [[14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7], [0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8], [4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0], [15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13]],
  [[15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10], [3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10, 6, 9, 11, 5], [0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15], [13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9]],
  [[10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8], [13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1], [13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7], [1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12]],
  [[7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15], [13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9], [10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4], [3, 15, 0, 6, 10, 1, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14]],
  [[2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9], [14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6], [4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14], [11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3]],
  [[12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11], [10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8], [9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6], [4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13]],
  [[4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1], [13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6], [1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2], [6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12]],
  [[13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7], [1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2], [7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8], [2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11]]];

export const permute = (bits, table) => table.map(n => bits[n - 1]).join("");
export const xor = (a, b) => [...a].map((bit, i) => bit === b[i] ? "0" : "1").join("");
export const toHex = bits => bits.match(/.{4}/g).map(n => parseInt(n, 2).toString(16)).join("").toUpperCase();
export const diffCount = (a, b) => [...a].reduce((n, bit, i) => n + (bit !== b[i]), 0);
export const bytesToBits = bytes => Array.from(bytes, b => b.toString(2).padStart(8, "0")).join("");
export const bytesToHex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
export const bitsToBytes = bits => (bits.match(/.{8}/g) || []).map(b => parseInt(b, 2));
const rotate = (bits, n) => bits.slice(n) + bits.slice(0, n);

export function keySchedule(keyBits) {
  const pc1 = permute(keyBits, PC1);
  let C = pc1.slice(0, 28), D = pc1.slice(28);
  const C0 = C, D0 = D;
  const rounds = SHIFTS.map((shift, i) => {
    C = rotate(C, shift); D = rotate(D, shift);
    return { i: i + 1, shift, C, D, K: permute(C + D, PC2) };
  });
  return { keyBits, pc1, C0, D0, rounds };
}

export function feistel(R, K) {
  const expanded = permute(R, E), mixed = xor(expanded, K);
  const boxes = mixed.match(/.{6}/g).map((bits, n) => {
    const row = parseInt(bits[0] + bits[5], 2), col = parseInt(bits.slice(1, 5), 2), value = SBOX[n][row][col];
    return { bits, row, col, value, out: value.toString(2).padStart(4, "0") };
  });
  const substituted = boxes.map(b => b.out).join("");
  return { expanded, mixed, boxes, substituted, out: permute(substituted, P) };
}

// Decryption is the very same circuit with the round keys fed in reverse order.
export function traceBlock(input, schedule, mode) {
  const afterIP = permute(input, IP);
  let L = afterIP.slice(0, 32), R = afterIP.slice(32);
  const rounds = [];
  for (let i = 1; i <= 16; i++) {
    const keyIndex = mode === "encrypt" ? i : 17 - i, K = schedule.rounds[keyIndex - 1].K, f = feistel(R, K);
    const newL = R, newR = xor(L, f.out);
    rounds.push({ i, keyIndex, K, L, R, f, newL, newR, changed: diffCount(L + R, newL + newR) });
    L = newL; R = newR;
  }
  const swapped = R + L;
  return { input, afterIP, rounds, swapped, output: permute(swapped, FP) };
}

export function parseHex(text) {
  const hex = text.replace(/^\s*0x/i, "").replace(/[\s:,-]/g, "");
  if (!/^[0-9a-f]*$/i.test(hex)) throw new Error("Hex may only contain 0–9 and A–F.");
  if (hex.length % 2) throw new Error("Hex needs an even number of digits (two per byte).");
  return (hex.match(/../g) || []).map(h => parseInt(h, 16));
}

export function parseKey(text, format) {
  const bytes = format === "hex" ? parseHex(text) : [...new TextEncoder().encode(text)];
  if (bytes.length !== 8) throw new Error(`A DES key is exactly 8 bytes (${format === "hex" ? "16 hex digits" : "8 characters"}). Yours is ${bytes.length} byte${bytes.length === 1 ? "" : "s"}.`);
  return bytes;
}

// Text is padded with PKCS#7. Hex is treated as raw blocks so textbook test vectors match exactly.
export function parseMessage(text, mode, format) {
  if (mode === "decrypt" || format === "hex") {
    const bytes = parseHex(text), what = mode === "decrypt" ? "Ciphertext" : "A hex message";
    if (!bytes.length) throw new Error(mode === "decrypt" ? "Paste a ciphertext in hex to begin." : "Add a message to begin.");
    if (bytes.length % 8) throw new Error(`${what} must be whole 8-byte blocks (a multiple of 16 hex digits). Yours has ${bytes.length * 2} digits.`);
    return { bytes, padding: 0 };
  }
  const bytes = [...new TextEncoder().encode(text)];
  if (!bytes.length) throw new Error("Add a message to begin.");
  const padding = 8 - bytes.length % 8;
  return { bytes: [...bytes, ...Array(padding).fill(padding)], padding };
}

export function unpad(bytes) {
  const n = bytes[bytes.length - 1];
  return n >= 1 && n <= 8 && bytes.slice(-n).every(b => b === n) ? bytes.slice(0, -n) : null;
}

export function runDES({ message, key, mode, messageFormat, keyFormat }) {
  const keyBytes = parseKey(key, keyFormat), { bytes, padding } = parseMessage(message, mode, messageFormat);
  const schedule = keySchedule(bytesToBits(keyBytes)), blocks = [];
  for (let i = 0; i < bytes.length; i += 8) blocks.push(bytes.slice(i, i + 8));
  const outBytes = blocks.flatMap(b => bitsToBytes(traceBlock(bytesToBits(b), schedule, mode).output));
  let text = null;
  if (mode === "decrypt" && messageFormat === "text") {
    const plain = unpad(outBytes);
    try { if (plain) text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(new Uint8Array(plain)); } catch { text = null; }
  }
  return { mode, messageFormat, blocks, padding, schedule, outBytes, hex: bytesToHex(outBytes), text, weakKey: new Set(schedule.rounds.map(r => r.K)).size === 1 };
}

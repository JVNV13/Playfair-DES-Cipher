import { runDES, traceBlock, bytesToBits, bytesToHex, toHex, parseHex, IP, FP, P, PC1, SBOX, SHIFTS } from "./des.js";
import "./rain.js";

const $ = id => document.getElementById(id);
const state = { mode: "encrypt", format: { key: "text", message: "text" }, data: null, trace: null, block: 0, index: 0, box: 0, playing: false, timer: null };
const STAGES = ["INPUT", "KEYS", "IP", ...SHIFTS.map((_, i) => `R${i + 1}`), "SWAP", "FP"];
const FIRST_ROUND = 3, SWAP = 19, LAST = STAGES.length - 1;
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);
const hex2 = n => n.toString(16).padStart(2, "0").toUpperCase();
const spaced = hex => hex.match(/.{1,16}/g).join(" ");

/* ---------- bit drawing ---------- */
// A run of bits split into groups. `attrs(i)` may return extra attributes for bit i (0-based).
function bits(str, size, attrs = () => "") {
  let html = "";
  for (let g = 0; g < str.length; g += size) html += `<span class="bit-group">${[...str.slice(g, g + size)].map((b, j) => `<i class="bit b${b}" ${attrs(g + j)}>${b}</i>`).join("")}</span>`;
  return html;
}
// An 8-column grid where each bit shows its position, so a permutation can be followed by eye.
function bitGrid(str, { table, half, role, columns = 8, skip = () => false }) {
  return `<div class="bit-grid" style="--cols:${columns}">${[...str].map((b, i) => {
    const source = table ? table[i] : i + 1;
    const tone = half ? (i < str.length / 2 ? " left" : " right") : "";
    return `<span class="cellbit b${b}${tone}${skip(i) ? " skipped" : ""}" data-${role}="${source}" data-pos="${i + 1}" style="--i:${i}"><b>${b}</b><small>${source}</small></span>`;
  }).join("")}</div>`;
}
const halves = (l, r, ln, rn) => `<div class="halves"><div class="half left"><small>${ln}</small><code>${toHex(l)}</code></div><div class="half right"><small>${rn}</small><code>${toHex(r)}</code></div></div>`;

function permutationView(before, after, table, name, { half = false, splitBefore = false } = {}) {
  return `<div class="perm"><figure><figcaption>Before <code>${toHex(before)}</code></figcaption>${bitGrid(before, { role: "src", half: splitBefore })}</figure>
    <div class="perm-arrow" aria-hidden="true">${name}<span>→</span></div>
    <figure><figcaption>After <code>${toHex(after)}</code></figcaption>${bitGrid(after, { table, role: "src", half })}</figure></div>
    <p class="trace-note" id="traceNote">Hover or tap any bit to see where it moves. The small number is its position before ${name}.</p>`;
}

/* ---------- stages ---------- */
function inputStage() {
  const { data, trace } = state, block = data.blocks[state.block], enc = data.mode === "encrypt";
  const padFrom = state.block === data.blocks.length - 1 ? 8 - data.padding : 8;
  const asText = enc && data.messageFormat === "text";
  const show = b => b > 32 && b < 127 ? esc(String.fromCharCode(b)) : b === 32 ? "space" : "·";
  return {
    title: enc ? "Message to bits" : "Ciphertext to bits",
    caption: asText
      ? `Each character becomes a byte of 8 bits. ${data.padding ? `${data.padding} padding byte${data.padding > 1 ? "s" : ""} (${hex2(data.padding)}) fill the last block. ` : ""}DES works on 8 bytes, 64 bits, at a time.`
      : "Every two hex digits are one byte of 8 bits. DES works on 8 bytes, 64 bits, at a time.",
    html: `<div class="byte-row">${block.map((b, i) => `<div class="byte${i >= padFrom ? " pad" : ""}" style="--i:${i}">${asText ? `<strong>${i >= padFrom ? "pad" : show(b)}</strong>` : ""}<code>${hex2(b)}</code><span class="byte-bits">${bits(bytesToBits([b]), 4)}</span></div>`).join("")}</div>
      <p class="readout">Block <code>${toHex(trace.input)}</code></p>`
  };
}

function keyStage() {
  const s = state.data.schedule, dec = state.data.mode === "decrypt";
  return {
    title: "Making the 16 round keys",
    caption: `PC-1 drops the 8 parity bits and reorders the other 56 into halves C and D. Each round rotates both halves left by 1 or 2, then PC-2 picks 48 bits as the round key.${dec ? " To decrypt, the same keys are used from K16 down to K1." : ""}`,
    html: `<div class="perm"><figure><figcaption>Key <code>${toHex(s.keyBits)}</code></figcaption>${bitGrid(s.keyBits, { role: "src", skip: i => i % 8 === 7 })}</figure>
      <div class="perm-arrow" aria-hidden="true">PC-1<span>→</span></div>
      <figure><figcaption>C<sub>0</sub> and D<sub>0</sub></figcaption>${bitGrid(s.pc1, { table: PC1, role: "src", half: true })}</figure></div>
      <p class="trace-note" id="traceNote">Hover or tap any bit to see where it moves. Faded bits are the parity bits that get dropped.</p>
      <div class="scroll-x"><table class="key-table"><thead><tr><th>KEY</th><th>ROTATE</th><th>C (28 BITS)</th><th>D (28 BITS)</th><th>ROUND KEY</th>${dec ? "<th>USED IN</th>" : ""}</tr></thead><tbody>
      ${s.rounds.map(r => `<tr><td>K${r.i}</td><td>${"◂".repeat(r.shift)} ${r.shift}</td><td class="tone-left">${r.C}</td><td class="tone-right">${r.D}</td><td class="out-cell">${toHex(r.K)}</td>${dec ? `<td>R${17 - r.i}</td>` : ""}</tr>`).join("")}
      </tbody></table></div>`
  };
}

function feistelDiagram(r) {
  const box = (x, y, label, value, cls) => `<g class="fbox ${cls}"><rect x="${x}" y="${y}" width="190" height="44" rx="3"/><text class="flabel" x="${x + 10}" y="${y + 27}">${label}</text><text class="fvalue" x="${x + 180}" y="${y + 28}" text-anchor="end">${value}</text></g>`;
  return `<div class="scroll-x"><svg class="feistel" viewBox="0 0 780 196" role="img" aria-label="Round ${r.i}: the right half becomes the new left half. The left half XOR f of the right half becomes the new right half.">
    <path class="wire left" d="M115 46 V66"/>
    <path class="wire right" d="M665 46 V112 L115 138 V148"/>
    <path class="wire right" d="M665 80 H500" marker-end="url(#fa)"/>
    <path class="wire f" d="M330 80 H134" marker-end="url(#fa)"/>
    <path class="wire key" d="M415 34 V56" marker-end="url(#fa)"/>
    <path class="wire f" d="M115 94 V108 L665 138 V148"/>
    <defs><marker id="fa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
    <circle class="xor" cx="115" cy="80" r="14"/><path class="xor" d="M115 66V94M101 80H129"/>
    <g class="fbox f"><rect x="336" y="60" width="158" height="40" rx="3"/><text class="flabel" x="348" y="85">f</text><text class="fvalue" x="484" y="85" text-anchor="end">${toHex(r.f.out)}</text></g>
    <text class="fkey" x="415" y="24" text-anchor="middle">K${r.keyIndex} ${toHex(r.K)}</text>
    ${box(20, 2, `L${r.i - 1}`, toHex(r.L), "left")}${box(570, 2, `R${r.i - 1}`, toHex(r.R), "right")}
    ${box(20, 150, `L${r.i}`, toHex(r.newL), "right")}${box(570, 150, `R${r.i}`, toHex(r.newR), "f")}
  </svg></div>`;
}

function roundStage(n) {
  const r = state.trace.rounds[n - 1];
  const row = (label, hint, str, size, attrs, cls = "") => `<div class="lane ${cls}"><div class="lane-label"><b>${label}</b><small>${hint}</small></div>${bits(str, size, attrs)}</div>`;
  const edge = i => i % 6 === 0 || i % 6 === 5 ? "data-edge" : "";
  return {
    title: `Round ${n} of 16`,
    caption: `R${n - 1} moves straight across to become L${n}. It also goes through f with key K${r.keyIndex}, and the answer is XORed with L${n - 1} to make R${n}. ${r.changed} of 64 bits changed.`,
    html: `${feistelDiagram(r)}
      <h3>Inside f</h3>
      <div class="scroll-x"><div class="lanes">
      ${row(`R${n - 1}`, "32 bits", r.R, 4)}
      ${row("Expand", "32 → 48", r.f.expanded, 6, edge)}
      ${row(`K${r.keyIndex}`, "48 bits", r.K, 6, undefined, "key")}
      ${row("XOR ⊕", "Expand ⊕ key", r.f.mixed, 6, i => r.f.expanded[i] !== r.f.mixed[i] ? "data-flip" : "")}
      <div class="lane sbox-lane"><div class="lane-label"><b>S-boxes</b><small>6 bits → 4 bits</small></div>${r.f.boxes.map((b, i) => `<button class="sbox${i === state.box ? " selected" : ""}" data-box="${i}" aria-pressed="${i === state.box}">S${i + 1}<span>${b.out}</span></button>`).join("")}</div>
      ${row("Permute P", "32 bits", r.f.out, 4, i => `title="from S-box output bit ${P[i]}"`)}
      ${row(`L${n - 1}`, "32 bits", r.L, 4)}
      ${row(`= R${n}`, `P ⊕ L${n - 1}`, r.newR, 4, i => r.f.out[i] === "1" ? "data-flip" : "", "final")}
      </div></div>
      <p class="trace-note">Faint yellow bits in Expand are copies borrowed for the neighbouring group. Yellow bits in the XOR rows were flipped.</p>
      <div id="sboxView">${sboxView(r)}</div>`
  };
}

function sboxView(r) {
  const i = state.box, b = r.f.boxes[i];
  return `<h3>S-box ${i + 1}</h3><p class="sbox-text">Input <code><mark>${b.bits[0]}</mark>${b.bits.slice(1, 5)}<mark>${b.bits[5]}</mark></code>: the outer bits <code>${b.bits[0]}${b.bits[5]}</code> choose row ${b.row}, the inner bits <code>${b.bits.slice(1, 5)}</code> choose column ${b.col}. The cell holds ${b.value}, which is <code>${b.out}</code>.</p>
    <div class="scroll-x"><table class="sbox-table"><thead><tr><th></th>${[...Array(16).keys()].map(c => `<th class="${c === b.col ? "hit" : ""}">${c}</th>`).join("")}</tr></thead><tbody>${SBOX[i].map((row, ri) => `<tr><th class="${ri === b.row ? "hit" : ""}">${ri}</th>${row.map((v, c) => `<td class="${ri === b.row && c === b.col ? "target" : ri === b.row || c === b.col ? "line" : ""}">${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function stageView(i) {
  const t = state.trace;
  if (i === 0) return inputStage();
  if (i === 1) return keyStage();
  if (i === 2) return {
    title: "Initial permutation (IP)",
    caption: "The 64 bits are shuffled by a fixed table. The result is cut into a left half L0 and a right half R0. No key is used here.",
    html: permutationView(t.input, t.afterIP, IP, "IP", { half: true }) + halves(t.afterIP.slice(0, 32), t.afterIP.slice(32), "L0", "R0")
  };
  if (i === SWAP) return {
    title: "Final swap",
    caption: "After round 16 the halves trade places one last time. This is what lets the same steps run backwards to decrypt.",
    html: `<p class="swap-label">After round 16</p>${halves(t.swapped.slice(32), t.swapped.slice(0, 32), "L16", "R16")}
      <svg class="swap-art" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true"><path class="wire left" d="M100 0 C100 45 300 25 300 70"/><path class="wire right" d="M300 0 C300 45 100 25 100 70"/></svg>
      <p class="swap-label">Swapped</p><div class="flip-tones">${halves(t.swapped.slice(0, 32), t.swapped.slice(32), "R16", "L16")}</div>`
  };
  if (i === LAST) return {
    title: "Final permutation (FP)",
    caption: `FP is the exact reverse of IP. Its output is the ${state.data.mode === "encrypt" ? "ciphertext" : "plaintext"} block.`,
    html: permutationView(t.swapped, t.output, FP, "FP", { splitBefore: true }) + `<p class="readout">Output block <code>${toHex(t.output)}</code></p><p class="readout final-message">Final message <code>${esc($("output").textContent)}</code></p>`
  };
  return roundStage(i - FIRST_ROUND + 1);
}

/* ---------- rendering ---------- */
function renderChips() {
  $("stages").innerHTML = STAGES.map((s, i) => `<button class="stage-chip" data-step="${i}">${s}</button>`).join("");
}
function renderRounds() {
  const strip = (now, before) => `<div class="strip">${[...now].map((b, i) => `<i class="${b === "1" ? "on" : ""}${before && before[i] !== b ? " flip" : ""}"></i>`).join("")}</div>`;
  const ip = state.trace.afterIP;
  const start = `<tr data-step="2" tabindex="0"><td>IP</td><td></td><td></td><td class="tone-left">${toHex(ip.slice(0, 32))}</td><td class="tone-right">${toHex(ip.slice(32))}</td><td>${strip(ip)}</td><td></td></tr>`;
  $("roundRows").innerHTML = start + state.trace.rounds.map(r => `<tr data-step="${r.i + FIRST_ROUND - 1}" tabindex="0"><td>${r.i}</td><td><small>K${r.keyIndex}</small> ${toHex(r.K)}</td><td>${toHex(r.f.out)}</td><td class="tone-left">${toHex(r.newL)}</td><td class="tone-right">${toHex(r.newR)}</td><td>${strip(r.newL + r.newR, r.L + r.R)}</td><td class="changed"><span style="--n:${r.changed / 64}"></span>${r.changed}</td></tr>`).join("");
}
function goTo(index) {
  if (!state.trace) return;
  state.index = Math.max(0, Math.min(index, LAST));
  const view = stageView(state.index), stage = $("stage");
  $("stageTitle").textContent = view.title; $("stageCaption").textContent = view.caption;
  stage.innerHTML = view.html; stage.classList.remove("enter"); void stage.offsetWidth; stage.classList.add("enter");
  document.querySelectorAll(".stage-chip").forEach((c, i) => {
    c.classList.toggle("done", i < state.index); c.classList.toggle("selected", i === state.index);
    if (i === state.index) { c.setAttribute("aria-current", "step"); const box = $("stages"); box.scrollLeft = c.offsetLeft - box.offsetLeft - box.clientWidth / 2 + c.offsetWidth / 2; } else c.removeAttribute("aria-current");
  });
  document.querySelectorAll("#roundRows tr").forEach(tr => {
    const step = Number(tr.dataset.step); tr.classList.toggle("selected", step === state.index); tr.classList.toggle("future", step > state.index);
  });
  $("progressBar").style.width = `${state.index / LAST * 100}%`;
  if (state.index === LAST) stopPlaying();
}
function renderBlock(i) { state.block = i; state.trace = traceBlock(bytesToBits(state.data.blocks[i]), state.data.schedule, state.data.mode); renderRounds(); }

function renderResult() {
  const d = state.data, enc = d.mode === "encrypt", asText = !enc && d.messageFormat === "text" && d.text !== null;
  state.result = enc || !asText ? d.hex : d.text;
  $("resultMode").textContent = enc ? "CIPHERTEXT, HEX" : asText ? "PLAINTEXT" : "PLAINTEXT, HEX";
  $("output").textContent = asText ? d.text : spaced(d.hex);
  const n = `${d.blocks.length} block${d.blocks.length === 1 ? "" : "s"} of 64 bits. `;
  $("resultNote").textContent = enc ? `${n}Press play above to watch how it was made.`
    : asText ? `${n}In hex, with padding: ${spaced(d.hex)}`
    : d.messageFormat === "text" ? `${n}This does not decode to padded text. The key may be wrong, or the message was encrypted from hex. Showing raw bytes.` : `${n}Raw bytes, no padding removed.`;
  const empty = asText && d.text === "";
  if (empty) $("output").innerHTML = '<span class="result-placeholder">The decrypted message is empty.</span>';
}

/* ---------- running ---------- */
function build() {
  stopPlaying();
  try {
    state.data = runDES({ message: $("messageInput").value, key: $("keyInput").value, mode: state.mode, messageFormat: state.format.message, keyFormat: state.format.key });
  } catch (err) { updateHints(); notice(err.message, true); return; }
  state.ran = snapshot();
  const count = state.data.blocks.length;
  $("blockPicker").hidden = count < 2;
  $("blockSelect").innerHTML = state.data.blocks.map((_, i) => `<option value="${i}">${i + 1} of ${count}</option>`).join("");
  renderBlock(0); renderResult(); goTo(0); updateHints();
  notice(state.data.weakKey ? "This is a weak key: all 16 round keys are identical, so encrypting twice gives the message back." : "");
}
const snapshot = () => JSON.stringify([state.mode, state.format, $("keyInput").value, $("messageInput").value]);
function notice(text, isError = false) { $("inputNotice").textContent = text; $("inputNotice").classList.toggle("error", isError); }
function updateHints() {
  const enc = state.mode === "encrypt", hexMsg = !enc || state.format.message === "hex";
  const count = (text, hex) => { if (!hex) return new TextEncoder().encode(text).length; try { return parseHex(text).length; } catch { return null; } };
  const k = count($("keyInput").value, state.format.key === "hex"), m = count($("messageInput").value, hexMsg);
  $("keyHint").textContent = k === null ? "Not valid hex" : `${k} / 8 bytes`; $("keyHint").classList.toggle("bad", k !== 8);
  $("messageLabel").textContent = enc ? "PLAINTEXT" : "CIPHERTEXT (HEX)";
  $("messageHint").textContent = m === null ? "Not valid hex" : `${m} byte${m === 1 ? "" : "s"}${enc ? "" : `, output as ${state.format.message}`}`;
  $("messageHint").classList.toggle("bad", m === null || (hexMsg && m % 8 !== 0));
  if (state.ran && state.ran !== snapshot()) notice("Input changed. Press Run DES to update.");
  else if (!$("inputNotice").classList.contains("error")) notice("");
}
function setFormat(target, format) {
  state.format[target] = format;
  document.querySelectorAll(`[data-format-for="${target}"] button`).forEach(b => { const on = b.dataset.format === format; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
}
// Switching Text/Hex converts what is already typed, when that is possible without losing anything.
function convert(value, to) {
  if (to === "hex") return bytesToHex(new TextEncoder().encode(value));
  let bytes;
  try { bytes = parseHex(value); } catch { return value; } // not hex at all, so it was typed as text
  try { const s = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(new Uint8Array(bytes)); return /[\u0000-\u0008\u000b-\u001f\u007f]/.test(s) ? null : s; } catch { return null; }
}
function setMode(mode) {
  if (mode === state.mode) return;
  // Carry the finished result over, so switching mode undoes the message just made.
  const carry = state.data && state.ran === snapshot() ? state.result : null;
  if (carry !== null && mode === "encrypt" && state.data.messageFormat === "text" && state.data.text === null) setFormat("message", "hex");
  state.mode = mode;
  document.querySelectorAll(".mode").forEach(b => { b.classList.toggle("active", b.dataset.mode === mode); b.setAttribute("aria-pressed", b.dataset.mode === mode); });
  document.querySelector('[data-format-for="message"]').setAttribute("aria-label", mode === "encrypt" ? "Plaintext format" : "Show the plaintext as");
  if (carry !== null) $("messageInput").value = carry;
  build();
}

/* ---------- player ---------- */
const pace = () => 2800 / Number($("speedInput").value);
function startTimer() { clearInterval(state.timer); state.timer = setInterval(() => goTo(state.index + 1), pace()); }
function stopPlaying() { state.playing = false; clearInterval(state.timer); $("playIcon").textContent = "▶"; $("playButton").setAttribute("aria-label", "Play walkthrough"); }
function togglePlay() {
  if (!state.trace) return;
  if (state.playing) { stopPlaying(); return; }
  if (state.index >= LAST) goTo(0);
  state.playing = true; $("playIcon").textContent = "Ⅱ"; $("playButton").setAttribute("aria-label", "Pause walkthrough"); startTimer();
}

/* ---------- events ---------- */
$("runButton").addEventListener("click", build);
$("keyInput").addEventListener("keydown", e => { if (e.key === "Enter") build(); });
$("messageInput").addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) build(); });
[$("keyInput"), $("messageInput")].forEach(el => el.addEventListener("input", () => { $("inputNotice").classList.remove("error"); updateHints(); }));
document.querySelectorAll(".mode").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
document.querySelectorAll(".format-switch").forEach(group => group.addEventListener("click", e => {
  const format = e.target.dataset.format, target = group.dataset.formatFor;
  if (!format || format === state.format[target]) return;
  // While decrypting, the message box is always hex: this switch only decides how the result is shown.
  if (target === "key" || state.mode === "encrypt") {
    const input = $(target === "key" ? "keyInput" : "messageInput"), value = convert(input.value, format);
    if (value === null) { notice("These bytes are not readable as text, so they stay in hex.", true); return; }
    input.value = value;
  }
  setFormat(target, format); $("inputNotice").classList.remove("error"); build();
}));
$("randomKey").addEventListener("click", () => {
  // Set the last bit of each byte to odd parity, as the standard asks.
  const bytes = crypto.getRandomValues(new Uint8Array(8)).map(b => { const ones = (b >> 1).toString(2).replace(/0/g, "").length; return (b & 0xFE) | (ones % 2 ? 0 : 1); });
  setFormat("key", "hex"); $("keyInput").value = bytesToHex(bytes); $("inputNotice").classList.remove("error"); updateHints();
});
$("exampleButton").addEventListener("click", () => {
  setFormat("key", "hex"); setFormat("message", "hex");
  $("keyInput").value = "133457799BBCDFF1"; $("messageInput").value = "0123456789ABCDEF";
  state.ran = null;
  if (state.mode === "encrypt") build(); else setMode("encrypt");
});
$("stages").addEventListener("click", e => { const c = e.target.closest("[data-step]"); if (c) { stopPlaying(); goTo(Number(c.dataset.step)); } });
const openRow = e => { const tr = e.target.closest("tr[data-step]"); if (!tr) return; stopPlaying(); goTo(Number(tr.dataset.step)); document.querySelector(".inspector").scrollIntoView({ block: "start", behavior: "smooth" }); };
$("roundRows").addEventListener("click", openRow);
$("roundRows").addEventListener("keydown", e => { if (e.key === "Enter") openRow(e); });
$("blockSelect").addEventListener("change", e => { renderBlock(Number(e.target.value)); goTo(state.index); });
$("stage").addEventListener("click", e => {
  const b = e.target.closest("[data-box]"); if (!b) return;
  stopPlaying(); state.box = Number(b.dataset.box);
  document.querySelectorAll(".sbox").forEach(x => { x.classList.toggle("selected", x === b); x.setAttribute("aria-pressed", x === b); });
  $("sboxView").innerHTML = sboxView(state.trace.rounds[state.index - FIRST_ROUND]);
});
$("stage").addEventListener("pointerover", e => {
  const cell = e.target.closest("[data-src]"); if (!cell) return;
  const grids = $("stage").querySelectorAll(".bit-grid"), src = cell.dataset.src;
  $("stage").querySelectorAll(".traced").forEach(c => c.classList.remove("traced"));
  $("stage").querySelectorAll(`[data-src="${src}"]`).forEach(c => c.classList.add("traced"));
  const dest = grids[1].querySelector(`[data-src="${src}"]`);
  $("traceNote").textContent = dest ? `Bit ${src} moves to position ${dest.dataset.pos}.` : `Bit ${src} is a parity bit, so it is dropped.`;
});
$("backButton").addEventListener("click", () => { stopPlaying(); goTo(state.index - 1); });
$("nextButton").addEventListener("click", () => { stopPlaying(); goTo(state.index + 1); });
$("restartButton").addEventListener("click", () => { stopPlaying(); goTo(0); });
$("playButton").addEventListener("click", togglePlay);
$("speedInput").addEventListener("input", e => { $("speedValue").textContent = `${e.target.value}×`; if (state.playing) startTimer(); });
$("copyButton").addEventListener("click", async () => {
  const button = $("copyButton"), label = button.querySelector("span");
  try { await navigator.clipboard.writeText(state.result ?? ""); button.classList.add("copied"); label.textContent = "Copied"; } catch { label.textContent = "Copy blocked"; }
  setTimeout(() => { button.classList.remove("copied"); label.textContent = "Copy result"; }, 1400);
});
const glossary = $("glossary");
$("glossaryButton").addEventListener("click", () => glossary.showModal());
glossary.querySelector(".close-dialog").addEventListener("click", () => glossary.close());
document.addEventListener("keydown", e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || glossary.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Space") { if (e.target.tagName !== "BUTTON" && e.target.tagName !== "A") { e.preventDefault(); togglePlay(); } }
  else if (e.key === "ArrowRight") { stopPlaying(); goTo(state.index + 1); } else if (e.key === "ArrowLeft") { stopPlaying(); goTo(state.index - 1); } else if (e.key.toLowerCase() === "r") { stopPlaying(); goTo(0); }
});

renderChips(); build();

// PPC (Xenon) image -> C++ for wasm. usage: recomp.js workdir outdir
const fs = require('fs'), path = require('path');
const [, , W, OUT] = process.argv;
const img = fs.readFileSync(W + '/image.bin'), meta = JSON.parse(fs.readFileSync(W + '/meta.json'));
const B = meta.base, rd = a => img.readUInt32BE(a - B), hx = a => a.toString(16);
const sec = n => meta.secs.find(s => s.name === n);
const T0 = B + sec('.text').va, T1 = T0 + (sec('.text').vs & ~3), N = (T1 - T0) >> 2;
const inT = a => a >= T0 && a < T1 && !(a & 3);
const code = new Uint32Array(N); for (let i = 0; i < N; i++) code[i] = rd(T0 + i * 4);
// the one change to game code: main menu keeps slot 6 on in the full game too (it is the Extras sign now)
if (rd(0x820a2ab4) !== 0x4182004c) throw Error('patch spot'); code[(0x820a2ab4 - T0) >> 2] = 0x60000000;
const at = a => code[(a - T0) >> 2];

// ---------- functions ----------
const pd = [], P = sec('.pdata');
for (let a = B + P.va; a < B + P.va + P.vs; a += 8) { const s = rd(a), w = rd(a + 4); if (!s) continue; pd.push([s, s + ((w >>> 8) & 0x3fffff) * 4]); }
pd.sort((a, b) => a[0] - b[0]);
const starts = new Set(), entries = new Set(), covered = new Uint8Array(N);
for (const [s, e] of pd) { starts.add(s); if (inT(e)) starts.add(e); for (let a = s; a < e; a += 4) covered[(a - T0) >> 2] = 1; }
const thunks = new Map();
for (const i of meta.imps) if (i.type === 1) { thunks.set(i.addr, i); starts.add(i.addr); starts.add(i.addr + 16); }
const addEntry = a => { if (!inT(a)) return; entries.add(a); if (!covered[(a - T0) >> 2]) starts.add(a); };
addEntry(meta.entry); starts.add(T0);
const sx16 = v => (v << 16) >> 16;
// branch targets
for (let i = 0; i < N; i++) {
  const w = code[i], op = w >>> 26, a = T0 + i * 4;
  if (op === 18) { const t = (((w & 0x3fffffc) << 6 >> 6) + ((w & 2) ? 0 : a)) >>> 0; if (w & 1) { addEntry(t); addEntry(a + 4); } }
  else if (op === 16 && (w & 1)) { addEntry(((sx16(w & 0xfffc)) + a) >>> 0); addEntry(a + 4); }
  else if (op === 19 && (w & 1)) { const x = (w >>> 1) & 1023; if (x === 16 || x === 528) addEntry(a + 4); }
}
// after-call sites must not split uncovered leaf functions
for (let i = 1; i < N; i++) { const a = T0 + i * 4, w = code[i - 1]; const call = ((w >>> 26) === 18 || (w >>> 26) === 16) && (w & 1) || (w >>> 26) === 19 && (w & 1); if (call && !covered[i] && starts.has(a) && !thunks.has(a)) { if (!pd.some(p => p[0] === a)) starts.delete(a); } }
// pointers in data
for (let o = 0x400; o + 4 <= img.length; o += 4) { const v = img.readUInt32BE(o); if (inT(v) && v !== T0) { const p = B + o; if (p >= B + P.va && p < B + P.va + P.vs) continue; if (p >= T0 && p < T1 && covered[(p - T0) >> 2] && 0) continue; addEntry(v); } }
// lis/addi constants, jump tables
let nTab = 0, badTab = [];
{
  let hi = new Array(32).fill(null);
  for (let i = 0; i < N; i++) {
    const w = code[i], op = w >>> 26, d = (w >>> 21) & 31, ra = (w >>> 16) & 31;
    if (starts.has(T0 + i * 4)) hi.fill(null);
    if (op === 15 && ra === 0) hi[d] = (w << 16) >>> 0;
    else if (op === 14 && ra && hi[ra] != null) { const v = (hi[ra] + sx16(w)) >>> 0; if (inT(v)) addEntry(v); if (d === ra) hi[d] = null; }
    else if (op === 24 && hi[d] != null) { const v = (hi[d] | (w & 0xffff)) >>> 0; if (inT(v)) addEntry(v); }
  }
  // jump tables: find bctr, simulate back
  for (let i = 8; i < N; i++) {
    if (code[i] !== 0x4e800420) continue;
    const a = T0 + i * 4; let lim = -1, base = null, tab = null, kind = 0, shift = 0; const regs = {};
    let j = i - 1; const lo = Math.max(0, i - 24);
    for (; j >= lo; j--) { const w = code[j]; if (w >>> 26 === 10) break; }   // cmplwi
    if (j < lo) { badTab.push(a); continue; }
    lim = code[j] & 0xffff;
    for (let k = j + 1; k < i; k++) {
      const w = code[k], op = w >>> 26, d = (w >>> 21) & 31, ra = (w >>> 16) & 31, rb = (w >>> 11) & 31, xo = (w >>> 1) & 1023;
      if (op === 15 && !ra) regs[d] = (w << 16) >>> 0;
      else if (op === 14 && regs[ra] != null) regs[d] = (regs[ra] + sx16(w)) >>> 0;
      else if (op === 24 && regs[d] != null) regs[ra] = (regs[d] | (w & 0xffff)) >>> 0;
      else if (op === 31 && (xo === 87 || xo === 279 || xo === 23)) { tab = regs[ra] ?? regs[rb]; kind = xo; regs[d] = null; }
      else if (op === 21 && kind) { shift = (w >>> 11) & 31; }
      else if (op === 31 && xo === 266 && kind) base = regs[ra] ?? regs[rb];
    }
    if (!tab || (kind !== 23 && base == null)) { badTab.push(a); continue; }
    nTab++;
    for (let k = 0; k <= lim; k++) {
      const t = kind === 23 ? rd(tab + k * 4) : ((kind === 87 ? img[tab - B + k] : img.readUInt16BE(tab - B + k * 2)) << shift) + base;
      if (inT(t)) entries.add(t); else console.log('odd table', hx(a), hx(t));
    }
  }
}
try { for (const l of fs.readFileSync(W + '/extra_entries.txt', 'utf8').split(/\s+/)) if (l) addEntry(parseInt(l, 16)); } catch { }
const S = [...starts].filter(inT).sort((a, b) => a - b); S.push(T1);
const fnOf = new Uint32Array(N); for (let k = 0; k < S.length - 1; k++) for (let a = S[k]; a < S[k + 1]; a += 4) fnOf[(a - T0) >> 2] = k;
// cross-function plain branches
for (let i = 0; i < N; i++) {
  const w = code[i], op = w >>> 26, a = T0 + i * 4; let t;
  if (op === 18) t = (((w & 0x3fffffc) << 6 >> 6) + ((w & 2) ? 0 : a)) >>> 0; else if (op === 16) t = (sx16(w & 0xfffc) + a) >>> 0; else continue;
  if (inT(t) && (fnOf[(t - T0) >> 2] !== fnOf[i] || t <= a)) entries.add(t);
}
for (const s of S) if (s < T1) entries.add(s);
console.log('funcs', S.length - 1, 'entries', entries.size, 'tables', nTab, 'indirect tail', badTab.length);

// ---------- register save helpers (inlined) ----------
const saveH = new Map();
{
  // std r14..r31,-0x98(r1).. ; stw r12,-8(r1) ; blr
  const find = pat => { for (let i = 0; i + pat.length <= N; i++) { let k = 0; while (k < pat.length && code[i + k] === pat[k]) k++; if (k === pat.length) return T0 + i * 4; } return 0; };
  const sg = [], lg = [], sf = [], lf = [];
  for (let r = 14; r < 32; r++) {
    const o = -(0x98 - (r - 14) * 8) & 0xffff; sg.push((0xf8010000 | r << 21 | o) >>> 0); lg.push((0xe8010000 | r << 21 | o) >>> 0);
    const q = -(0x90 - (r - 14) * 8) & 0xffff; sf.push((0xd80c0000 | r << 21 | q) >>> 0); lf.push((0xc80c0000 | r << 21 | q) >>> 0);
  }
  const A = find([...sg, 0x9181fff8, 0x4e800020]), L = find([...lg, 0x8181fff8, 0x7d8803a6, 0x4e800020]), F = find([...sf, 0x4e800020]), G = find([...lf, 0x4e800020]);
  console.log('helpers', hx(A), hx(L), hx(F), hx(G));
  for (let r = 14; r < 32; r++) { const o = (r - 14) * 4; if (A) saveH.set(A + o, ['sg', r]); if (L) saveH.set(L + o, ['lg', r]); if (F) saveH.set(F + o, ['sf', r]); if (G) saveH.set(G + o, ['lf', r]); }
}
const helperC = ([k, r]) => {
  let s = '';
  for (let i = r; i < 32; i++) {
    const o = 0x98 - (i - 14) * 8, q = 0x90 - (i - 14) * 8;
    s += k === 'sg' ? `S64(R1-${o},r(${i}));` : k === 'lg' ? `r(${i})=L64(R1-${o});` : k === 'sf' ? `SF64((u32)r(12)-${q},f(${i}));` : `f(${i})=LF64((u32)r(12)-${q});`;
  }
  if (k === 'sg') s += 'S32(R1-8,(u32)r(12));'; if (k === 'lg') s += 'r(12)=L32(R1-8);C.lr=(u32)r(12);';
  return s;
};

// ---------- instruction emit ----------
const unk = new Map();
const mask64 = (mb, me) => { let m = 0n; if (mb <= me) for (let i = mb; i <= me; i++) m |= 1n << BigInt(63 - i); else { for (let i = 0; i <= me; i++) m |= 1n << BigInt(63 - i); for (let i = mb; i < 64; i++) m |= 1n << BigInt(63 - i); } return '0x' + m.toString(16) + 'ull'; };
const mask32 = (mb, me) => { let m = 0; for (let i = mb; ; i = (i + 1) & 31) { m |= 1 << (31 - i); if (i === me) break; } return '0x' + (m >>> 0).toString(16) + 'u'; };
function ins(w, a) {
  const op = w >>> 26, D = (w >>> 21) & 31, A = (w >>> 16) & 31, Bb = (w >>> 11) & 31, Cc = (w >>> 6) & 31, rc = w & 1, si = sx16(w), ui = w & 0xffff;
  const d = `r(${D})`, ra = `r(${A})`, rb = `r(${Bb})`, r0 = A ? ra : '0ull', ea = A ? `(u32)${ra}+(${si})` : `(u32)(${si})`, eax = A ? `(u32)${ra}+(u32)${rb}` : `(u32)${rb}`;
  const R = x => rc ? x + `CR0(${/^r\((\d+)\)/.exec(x)[0]});` : x;
  const fD = `f(${D})`, fA = `f(${A})`, fB = `f(${Bb})`, fC = `f(${Cc})`;
  const bad = () => { const k = `op${op}` + (op === 31 || op === 19 || op === 63 ? ' xo' + ((w >>> 1) & 1023) : op === 59 ? ' xo' + ((w >>> 1) & 31) : op >= 4 && op <= 6 ? ' ' + hx(w & 0x7ff) : ''); (unk.get(k) ?? unk.set(k, []).get(k)).push(a); return `TRAP(0x${hx(a)}u);`; };
  switch (op) {
    case 2: case 3: return `TW(${D},${op === 2 ? '(s64)' + ra : '(s32)' + ra},${si},0x${hx(a)}u);`;
    case 4: case 5: case 6: return vmx(w, a, op, bad);
    case 7: return `${d}=(u64)((s64)${ra}*${si});`;
    case 8: return `{u32 t=(u32)${ra};C.ca=(u32)(${si})>=t;${d}=(u64)(s64)(${si})-${ra};}`;
    case 10: return D & 1 ? `CMPU(${D >> 2},${ra},(u64)${ui}ull);` : `CMPU(${D >> 2},(u32)${ra},${ui}u);`;
    case 11: return D & 1 ? `CMPS(${D >> 2},(s64)${ra},(s64)(${si}));` : `CMPS(${D >> 2},(s32)${ra},(${si}));`;
    case 12: case 13: return `{u32 t=(u32)${ra};C.ca=(u32)(t+(u32)(${si}))<t;${d}=${ra}+(u64)(s64)(${si});}` + (op === 13 ? `CR0(${d});` : '');
    case 14: return `${d}=${r0}+(u64)(s64)(${si});`;
    case 15: return `${d}=${r0}+(u64)(s64)(${si}*65536);`;
    case 17: return `SC(0x${hx(a)}u);`;
    case 20: { const mb = Cc, me = (w >>> 1) & 31, m = mask32(mb, me); return R(`${ra}=(u32)(((u32)${ra}&~${m})|(ROL32((u32)${d},${Bb})&${m}));`); }
    case 21: { const mb = Cc, me = (w >>> 1) & 31; return R(`${ra}=(u32)(ROL32((u32)${d},${Bb})&${mask32(mb, me)});`); }
    case 23: { const mb = Cc, me = (w >>> 1) & 31; return R(`${ra}=(u32)(ROL32((u32)${d},(u32)${rb}&31)&${mask32(mb, me)});`); }
    case 24: return w === 0x60000000 ? '' : `${ra}=${d}|${ui}ull;`;
    case 25: return `${ra}=${d}|0x${hx(ui)}0000ull;`;
    case 26: return `${ra}=${d}^${ui}ull;`; case 27: return `${ra}=${d}^0x${hx(ui)}0000ull;`;
    case 28: return `${ra}=${d}&${ui}ull;CR0(${ra});`; case 29: return `${ra}=${d}&0x${hx(ui)}0000ull;CR0(${ra});`;
    case 30: {
      const xo = (w >>> 2) & 7, sh = Bb | ((w >>> 1) & 1) << 5, mb = Cc | ((w >>> 5) & 1) << 5;
      if (xo === 0) return R(`${ra}=ROL64(${d},${sh})&${mask64(mb, 63)};`); if (xo === 1) return R(`${ra}=ROL64(${d},${sh})&${mask64(0, mb)};`);
      if (xo === 2) return R(`${ra}=ROL64(${d},${sh})&${mask64(mb, 63 - sh)};`); if (xo === 3) { const m = mask64(mb, 63 - sh); return R(`${ra}=(${ra}&~${m})|(ROL64(${d},${sh})&${m});`); }
      const x4 = (w >>> 1) & 15; if (x4 === 8) return R(`${ra}=ROL64(${d},(u32)${rb}&63)&${mask64(mb, 63)};`); if (x4 === 9) return R(`${ra}=ROL64(${d},(u32)${rb}&63)&${mask64(0, mb)};`); return bad();
    }
    case 32: return `${d}=L32(${ea});`; case 33: return `{u32 e=${ea};${d}=L32(e);${ra}=e;}`;
    case 34: return `${d}=L8(${ea});`; case 35: return `{u32 e=${ea};${d}=L8(e);${ra}=e;}`;
    case 36: return `S32(${ea},(u32)${d});`; case 37: return `{u32 e=${ea};S32(e,(u32)${d});${ra}=e;}`;
    case 38: return `S8(${ea},${d});`; case 39: return `{u32 e=${ea};S8(e,${d});${ra}=e;}`;
    case 40: return `${d}=L16(${ea});`; case 41: return `{u32 e=${ea};${d}=L16(e);${ra}=e;}`;
    case 42: return `${d}=(u64)(s64)(s16)L16(${ea});`; case 43: return `{u32 e=${ea};${d}=(u64)(s64)(s16)L16(e);${ra}=e;}`;
    case 44: return `S16(${ea},${d});`; case 45: return `{u32 e=${ea};S16(e,${d});${ra}=e;}`;
    case 46: { let s = `{u32 e=${ea};`; for (let i = D; i < 32; i++) s += `r(${i})=L32(e+${(i - D) * 4});`; return s + '}'; }
    case 47: { let s = `{u32 e=${ea};`; for (let i = D; i < 32; i++) s += `S32(e+${(i - D) * 4},(u32)r(${i}));`; return s + '}'; }
    case 48: return `${fD}=LF32(${ea});`; case 49: return `{u32 e=${ea};${fD}=LF32(e);${ra}=e;}`;
    case 50: return `${fD}=LF64(${ea});`; case 51: return `{u32 e=${ea};${fD}=LF64(e);${ra}=e;}`;
    case 52: return `SF32(${ea},${fD});`; case 53: return `{u32 e=${ea};SF32(e,${fD});${ra}=e;}`;
    case 54: return `SF64(${ea},${fD});`; case 55: return `{u32 e=${ea};SF64(e,${fD});${ra}=e;}`;
    case 58: { const x = w & 3, e = A ? `(u32)${ra}+(${sx16(w & 0xfffc)})` : `(u32)(${sx16(w & 0xfffc)})`; return x === 0 ? `${d}=L64(${e});` : x === 1 ? `{u32 e=${e};${d}=L64(e);${ra}=e;}` : x === 2 ? `${d}=(u64)(s64)(s32)L32(${e});` : bad(); }
    case 62: { const x = w & 3, e = A ? `(u32)${ra}+(${sx16(w & 0xfffc)})` : `(u32)(${sx16(w & 0xfffc)})`; return x === 0 ? `S64(${e},${d});` : x === 1 ? `{u32 e=${e};S64(e,${d});${ra}=e;}` : bad(); }
    case 59: {
      const f1 = x => `${fD}=(double)(float)(${x});` + (rc ? 'CR1();' : '');
      switch ((w >>> 1) & 31) {
        case 18: return f1(`${fA}/${fB}`); case 20: return f1(`${fA}-${fB}`); case 21: return f1(`${fA}+${fB}`); case 22: return f1(`__builtin_sqrt(${fB})`);
        case 24: return f1(`1.0/${fB}`); case 25: return f1(`${fA}*${fC}`); case 28: return f1(`${fA}*${fC}-${fB}`); case 29: return f1(`${fA}*${fC}+${fB}`);
        case 30: return f1(`-(${fA}*${fC}-${fB})`); case 31: return f1(`-(${fA}*${fC}+${fB})`);
      } return bad();
    }
    case 63: {
      const f1 = x => `${fD}=${x};` + (rc ? 'CR1();' : '');
      switch ((w >>> 1) & 31) {
        case 18: return f1(`${fA}/${fB}`); case 20: return f1(`${fA}-${fB}`); case 21: return f1(`${fA}+${fB}`); case 22: return f1(`__builtin_sqrt(${fB})`);
        case 23: return f1(`${fA}>=0.0?${fC}:${fB}`); case 25: return f1(`${fA}*${fC}`); case 26: return f1(`1.0/__builtin_sqrt(${fB})`);
        case 28: return f1(`${fA}*${fC}-${fB}`); case 29: return f1(`${fA}*${fC}+${fB}`); case 30: return f1(`-(${fA}*${fC}-${fB})`); case 31: return f1(`-(${fA}*${fC}+${fB})`);
      }
      switch ((w >>> 1) & 1023) {
        case 0: case 32: return `FCMP(${D >> 2},${fA},${fB});`;
        case 12: return f1(`(double)(float)${fB}`); case 14: return f1(`D(FCTIW(${fB}))`); case 15: return f1(`D(FCTIWZ(${fB}))`);
        case 814: return f1(`D(FCTID(${fB}))`); case 815: return f1(`D(FCTIDZ(${fB}))`); case 846: return f1(`(double)(s64)U(${fB})`);
        case 40: return f1(`-${fB}`); case 72: return f1(fB); case 136: return f1(`-__builtin_fabs(${fB})`); case 264: return f1(`__builtin_fabs(${fB})`);
        case 583: return `${fD}=D((u64)C.fpscr);`; case 711: return `C.fpscr=(u32)U(${fB});`; case 38: return `C.fpscr|=1u<<${31 - D};`; case 70: return `C.fpscr&=~(1u<<${31 - D});`;
        case 134: return `C.fpscr=(C.fpscr&~(15u<<${28 - (D >> 2) * 4}))|(${Bb >> 1}u<<${28 - (D >> 2) * 4});`; case 64: return `C.cr[${D >> 2}]=CRF{0,0,0,0};`;
      } return bad();
    }
    case 19: {
      const xo = (w >>> 1) & 1023, b = n => `CB${n & 3}(${n >> 2})`;
      const f = { 33: `!(${b(A)}|${b(Bb)})`, 129: `${b(A)}&!${b(Bb)}`, 193: `${b(A)}^${b(Bb)}`, 225: `!(${b(A)}&${b(Bb)})`, 257: `${b(A)}&${b(Bb)}`, 289: `!(${b(A)}^${b(Bb)})`, 417: `${b(A)}|!${b(Bb)}`, 449: `${b(A)}|${b(Bb)}` }[xo];
      if (f) return `${b(D)}=${f};`; if (xo === 0) return `C.cr[${D >> 2}]=C.cr[${A >> 2}];`; if (xo === 150) return ''; return bad();
    }
    case 31: break;
    default: return bad();
  }
  const xo = (w >>> 1) & 1023, xo9 = xo & 511, eadc = eax;
  if (xo === 413 && 0) return '';
  switch (xo) {
    case 0: return D & 1 ? `CMPS(${D >> 2},(s64)${ra},(s64)${rb});` : `CMPS(${D >> 2},(s32)${ra},(s32)${rb});`;
    case 32: return D & 1 ? `CMPU(${D >> 2},${ra},${rb});` : `CMPU(${D >> 2},(u32)${ra},(u32)${rb});`;
    case 4: case 68: return `TW(${D},${xo === 4 ? '(s32)' : '(s64)'}${ra},${xo === 4 ? '(s32)' : '(s64)'}${rb},0x${hx(a)}u);`;
    case 19: if (w & 0x100000) { const m = (w >>> 12) & 255, k = Math.clz32(m) - 24; return `${d}=(u64)CRGET(${k})<<${28 - k * 4};`; } return `${d}=mfcr();`;
    case 144: { const m = (w >>> 12) & 255; let s = ''; for (let k = 0; k < 8; k++) if (m & (0x80 >> k)) s += `CRSET(${k},(u32)${d}>>${28 - k * 4});`; return s; }
    case 20: return `${d}=lwarx(${eax});`; case 84: return `${d}=ldarx(${eax});`; case 150: return `stwcx(${eax},(u32)${d});`; case 214: return `stdcx(${eax},${d});`;
    case 21: return `${d}=L64(${eax});`; case 23: return `${d}=L32(${eax});`; case 87: return `${d}=L8(${eax});`; case 279: return `${d}=L16(${eax});`; case 343: return `${d}=(u64)(s64)(s16)L16(${eax});`; case 341: return `${d}=(u64)(s64)(s32)L32(${eax});`;
    case 53: return `{u32 e=${eax};${d}=L64(e);${ra}=e;}`; case 55: return `{u32 e=${eax};${d}=L32(e);${ra}=e;}`; case 119: return `{u32 e=${eax};${d}=L8(e);${ra}=e;}`; case 311: return `{u32 e=${eax};${d}=L16(e);${ra}=e;}`; case 375: return `{u32 e=${eax};${d}=(u64)(s64)(s16)L16(e);${ra}=e;}`;
    case 534: return `${d}=__builtin_bswap32(L32(${eax}));`; case 790: return `${d}=__builtin_bswap16(L16(${eax}));`; case 532: return `${d}=__builtin_bswap64(L64(${eax}));`;
    case 149: return `S64(${eax},${d});`; case 151: return `S32(${eax},(u32)${d});`; case 215: return `S8(${eax},${d});`; case 407: return `S16(${eax},${d});`;
    case 181: return `{u32 e=${eax};S64(e,${d});${ra}=e;}`; case 183: return `{u32 e=${eax};S32(e,(u32)${d});${ra}=e;}`; case 247: return `{u32 e=${eax};S8(e,${d});${ra}=e;}`; case 439: return `{u32 e=${eax};S16(e,${d});${ra}=e;}`;
    case 662: return `S32(${eax},__builtin_bswap32((u32)${d}));`; case 918: return `S16(${eax},__builtin_bswap16((u16)${d}));`; case 660: return `S64(${eax},__builtin_bswap64(${d}));`;
    case 535: return `${fD}=LF32(${eax});`; case 567: return `{u32 e=${eax};${fD}=LF32(e);${ra}=e;}`; case 599: return `${fD}=LF64(${eax});`; case 631: return `{u32 e=${eax};${fD}=LF64(e);${ra}=e;}`;
    case 663: return `SF32(${eax},${fD});`; case 695: return `{u32 e=${eax};SF32(e,${fD});${ra}=e;}`; case 727: return `SF64(${eax},${fD});`; case 759: return `{u32 e=${eax};SF64(e,${fD});${ra}=e;}`; case 983: return `S32(${eax},(u32)U(${fD}));`;
    case 24: return R(`${ra}=(u32)(((u32)${rb}&32)?0u:(u32)${d}<<((u32)${rb}&31));`); case 27: return R(`${ra}=((u32)${rb}&64)?0ull:${d}<<((u32)${rb}&63);`);
    case 536: return R(`${ra}=(u32)(((u32)${rb}&32)?0u:(u32)${d}>>((u32)${rb}&31));`); case 539: return R(`${ra}=((u32)${rb}&64)?0ull:${d}>>((u32)${rb}&63);`);
    case 792: return R(`${ra}=SRAW((u32)${d},(u32)${rb}&63);`); case 824: return R(`${ra}=SRAW((u32)${d},${Bb});`);
    case 794: return R(`${ra}=SRAD(${d},(u32)${rb}&127);`); case 826: case 827: return R(`${ra}=SRAD(${d},${Bb | (w >>> 1 & 1) << 5});`);
    case 26: return R(`${ra}=CLZ32((u32)${d});`); case 58: return R(`${ra}=CLZ64(${d});`);
    case 28: return R(`${ra}=${d}&${rb};`); case 60: return R(`${ra}=${d}&~${rb};`); case 124: return R(`${ra}=~(${d}|${rb});`); case 284: return R(`${ra}=~(${d}^${rb});`); case 316: return R(`${ra}=${d}^${rb};`); case 412: return R(`${ra}=${d}|~${rb};`); case 476: return R(`${ra}=~(${d}&${rb});`);
    case 444: return D === Bb && !rc ? (D === A ? '' : `${ra}=${d};`) : R(`${ra}=${d}|${rb};`);
    case 922: return R(`${ra}=(u64)(s64)(s16)${d};`); case 954: return R(`${ra}=(u64)(s64)(s8)${d};`); case 986: return R(`${ra}=(u64)(s64)(s32)${d};`);
    case 339: { const n = A | Bb << 5; return n === 8 ? `${d}=C.lr;` : n === 9 ? `${d}=C.ctr;` : n === 1 ? `${d}=((u64)C.so<<31)|((u64)C.ca<<29);` : n === 256 ? `${d}=0;` : bad(); }
    case 467: { const n = A | Bb << 5; return n === 8 ? `C.lr=(u32)${d};` : n === 9 ? `C.ctr=${d};` : n === 1 ? `C.so=(${d}>>31)&1;C.ca=(${d}>>29)&1;` : n === 256 ? '' : bad(); }
    case 371: return `${d}=mftb();`; case 83: return `${d}=C.msr;`; case 146: case 178: return `C.msr=(u32)${d};`;
    case 54: case 86: case 246: case 278: case 470: case 598: case 854: case 982: return '';
    case 1014: return w & 0x200000 ? `ZERO(${eadc},128);` : `ZERO(${eadc},32);`;
  }
  switch (xo9) {
    case 266: return R(`${d}=${ra}+${rb};`); case 40: return R(`${d}=${rb}-${ra};`); case 104: return R(`${d}=0-${ra};`);
    case 10: return R(`{u32 t=(u32)${ra};C.ca=(u32)(t+(u32)${rb})<t;}`.slice(0, 0) + `${d}=ADDC(${ra},${rb},0);`); case 8: return R(`${d}=ADDC(~${ra},${rb},1);`);
    case 138: return R(`${d}=ADDC(${ra},${rb},C.ca);`); case 136: return R(`${d}=ADDC(~${ra},${rb},C.ca);`); case 202: return R(`${d}=ADDC(${ra},0,C.ca);`); case 200: return R(`${d}=ADDC(~${ra},0,C.ca);`); case 234: return R(`${d}=ADDC(${ra},~0ull,C.ca);`); case 232: return R(`${d}=ADDC(~${ra},~0ull,C.ca);`);
    case 235: return R(`${d}=(u64)((s64)(s32)${ra}*(s64)(s32)${rb});`); case 233: return R(`${d}=${ra}*${rb};`);
    case 75: return R(`${d}=(u32)(((s64)(s32)${ra}*(s64)(s32)${rb})>>32);`); case 11: return R(`${d}=(u32)(((u64)(u32)${ra}*(u64)(u32)${rb})>>32);`); case 9: return R(`${d}=MULHDU(${ra},${rb});`); case 73: return R(`${d}=MULHD(${ra},${rb});`);
    case 491: return R(`${d}=DIVW((s32)${ra},(s32)${rb});`); case 459: return R(`${d}=(u32)${rb}?(u32)${ra}/(u32)${rb}:0u;`); case 489: return R(`${d}=DIVD((s64)${ra},(s64)${rb});`); case 457: return R(`${d}=${rb}?${ra}/${rb}:0ull;`);
  }
  // vmx mem
  const v = `v(${D})`;
  switch (xo) {
    case 6: return `${v}=LVSL(${eax});`; case 38: return `${v}=LVSR(${eax});`; case 103: case 359: return `${v}=LVX(${eax});`; case 7: case 39: case 71: return `${v}=LVX(${eax});`;
    case 231: case 487: return `SVX(${eax},${v});`; case 199: return `STVEWX(${eax},${v});`; case 167: return `STVEHX(${eax},${v});`; case 135: return `STVEBX(${eax},${v});`;
    case 519: case 775: return `${v}=LVLX(${eax});`; case 551: case 807: return `${v}=LVRX(${eax});`; case 647: case 903: return `STVLX(${eax},${v});`; case 679: case 935: return `STVRX(${eax},${v});`;
  }
  return bad();
}
function vmx(w, a, op, bad) {
  const D = (w >>> 21) & 31, A = (w >>> 16) & 31, Bb = (w >>> 11) & 31, Cc = (w >>> 6) & 31;
  const VD = `v(${D | (w >>> 2 & 3) << 5})`, VA = `v(${A | (w >>> 5 & 1) << 5 | (w >>> 10 & 1) << 6})`, VB = `v(${Bb | (w & 3) << 5})`;
  const eax = A ? `(u32)r(${A})+(u32)r(${Bb})` : `(u32)r(${Bb})`, sI = (A << 27) >> 27;
  if (op === 4) {
    const m = { 3: `${VD}=LVSL(${eax});`, 67: `${VD}=LVSR(${eax});`, 131: `${VD}=LVX(${eax});`, 195: `${VD}=LVX(${eax});`, 707: `${VD}=LVX(${eax});`, 387: `STVEWX(${eax},${VD});`, 451: `SVX(${eax},${VD});`, 963: `SVX(${eax},${VD});`, 1027: `${VD}=LVLX(${eax});`, 1539: `${VD}=LVLX(${eax});`, 1091: `${VD}=LVRX(${eax});`, 1603: `${VD}=LVRX(${eax});`, 1283: `STVLX(${eax},${VD});`, 1795: `STVLX(${eax},${VD});`, 1347: `STVRX(${eax},${VD});`, 1859: `STVRX(${eax},${VD});` }[w & 0x7f3];
    if (m) return m;
    if (w & 16) return `${VD}=SLDOI<${(w >>> 6) & 15}>(${VA},${VB});`;
    const d = `v(${D})`, x = `v(${A})`, y = `v(${Bb})`, z = `v(${Cc})`;
    switch (w & 63) { case 46: return `${d}=VMADD(${x},${z},${y});`; case 47: return `${d}=VNMSUB(${x},${z},${y});`; case 44: return `${d}=SLDOI<${Cc & 15}>(${x},${y});`; case 43: return `${d}=VPERM(${x},${y},${z});`; case 42: return `${d}=VSEL(${x},${y},${z});`; case 34: return `${d}=VMLADDUHM(${x},${y},${z});`; case 38: case 39: case 40: case 41: case 32: case 33: case 36: case 37: return bad(); }
    const xo = w & 0x7ff, cx = xo & 0x3ff, rc = (w >>> 10) & 1;
    const cmp = { 0x6: 'VCMPEQUB', 0x46: 'VCMPEQUH', 0x86: 'VCMPEQUW', 0xc6: 'VCMPEQFP', 0x1c6: 'VCMPGEFP', 0x206: 'VCMPGTUB', 0x246: 'VCMPGTUH', 0x286: 'VCMPGTUW', 0x2c6: 'VCMPGTFP', 0x306: 'VCMPGTSB', 0x346: 'VCMPGTSH', 0x386: 'VCMPGTSW', 0x3c6: 'VCMPBFP' }[cx];
    if (cmp) return `${d}=${cmp}(${x},${y});` + (rc ? `CR6(${d});` : '');
    const n2 = { 0: 'VADDUBM', 64: 'VADDUHM', 128: 'VADDUWM', 512: 'VADDUBS', 576: 'VADDUHS', 640: 'VADDUWS', 768: 'VADDSBS', 832: 'VADDSHS', 896: 'VADDSWS', 1024: 'VSUBUBM', 1088: 'VSUBUHM', 1152: 'VSUBUWM', 1536: 'VSUBUBS', 1600: 'VSUBUHS', 1664: 'VSUBUWS', 1856: 'VSUBSHS', 1920: 'VSUBSWS', 10: 'VADDFP', 74: 'VSUBFP', 1034: 'VMAXFP', 1098: 'VMINFP', 12: 'VMRGHB', 76: 'VMRGHH', 140: 'VMRGHW', 268: 'VMRGLB', 332: 'VMRGLH', 396: 'VMRGLW', 14: 'VPKUHUM', 78: 'VPKUWUM', 142: 'VPKUHUS', 206: 'VPKUWUS', 270: 'VPKSHUS', 334: 'VPKSWUS', 398: 'VPKSHSS', 462: 'VPKSWSS', 1028: 'VAND', 1092: 'VANDC', 1156: 'VOR', 1220: 'VXOR', 1284: 'VNOR', 2: 'VMAXUB', 66: 'VMAXUH', 130: 'VMAXUW', 258: 'VMAXSB', 322: 'VMAXSH', 386: 'VMAXSW', 514: 'VMINUB', 578: 'VMINUH', 642: 'VMINUW', 770: 'VMINSB', 834: 'VMINSH', 898: 'VMINSW', 260: 'VSLB', 324: 'VSLH', 388: 'VSLW', 516: 'VSRB', 580: 'VSRH', 644: 'VSRW', 772: 'VSRAB', 836: 'VSRAH', 900: 'VSRAW', 132: 'VRLW', 1026: 'VAVGUB', 1090: 'VAVGUH', 1036: 'VSLO', 1100: 'VSRO', 452: 'VSL', 708: 'VSR' }[xo];
    if (n2) return `${d}=${n2}(${x},${y});`;
    const n1 = { 266: 'VREFP', 330: 'VRSQRTEFP', 522: 'VRFIN', 586: 'VRFIZ', 650: 'VRFIP', 714: 'VRFIM', 526: 'VUPKHSB', 590: 'VUPKHSH', 654: 'VUPKLSB', 718: 'VUPKLSH', 394: 'VEXPTEFP', 458: 'VLOGEFP' }[xo];
    if (n1) return `${d}=${n1}(${y});`;
    switch (xo) { case 524: return `${d}=VSPLTB(${y},${A & 15});`; case 588: return `${d}=VSPLTH(${y},${A & 7});`; case 652: return `${d}=VSPLTW<${A & 3}>(${y});`; case 780: return `${d}=wasm_i8x16_splat(${sI});`; case 844: return `${d}=wasm_i16x8_splat(${sI});`; case 908: return `${d}=wasm_i32x4_splat(${sI});`; case 778: return `${d}=VCFUX(${y},${A});`; case 842: return `${d}=VCFSX(${y},${A});`; case 906: return `${d}=VCTUXS(${y},${A});`; case 970: return `${d}=VCTSXS(${y},${A});`; case 1540: return `${d}=wasm_i32x4_splat(0);`; case 1604: return ''; }
    return bad();
  }
  if (op === 5) {
    if (!(w & 0x210)) return `${VD}=VPERM(${VA},${VB},v(${(w >>> 6) & 7}));`;
    const k = w & 0x3d0; if (k === 0xd0) return `${VD}=VMADD(${VA},${VB},${VD});`; if (k === 0x110) return `${VD}=VMADD(${VA},${VD},${VB});`; if (k === 0x150) return `${VD}=VNMSUB(${VA},${VB},${VD});`; if (k === 0x350) return `${VD}=VSEL(${VA},${VB},${VD});`;
    const n = { 0x10: 'VADDFP', 0x50: 'VSUBFP', 0x90: 'VMULFP', 0x190: 'VMSUM3', 0x1d0: 'VMSUM4', 0x200: 'VPKSHSS', 0x210: 'VAND', 0x240: 'VPKSHUS', 0x250: 'VANDC', 0x280: 'VPKSWSS', 0x290: 'VNOR', 0x2c0: 'VPKSWUS', 0x2d0: 'VOR', 0x300: 'VPKUHUM', 0x310: 'VXOR', 0x340: 'VPKUHUS', 0x380: 'VPKUWUM', 0x390: 'VSLO', 0x3c0: 'VPKUWUS', 0x3d0: 'VSRO' }[k];
    return n ? `${VD}=${n}(${VA},${VB});` : bad();
  }
  const k3 = { 0x230: ['VCTSXS', 1], 0x270: ['VCTUXS', 1], 0x2b0: ['VCFSX', 1], 0x2f0: ['VCFUX', 1], 0x330: ['VRFIM'], 0x370: ['VRFIN'], 0x3b0: ['VRFIP'], 0x3f0: ['VRFIZ'], 0x630: ['VREFP'], 0x670: ['VRSQRTEFP'], 0x6b0: ['VEXPTEFP'], 0x6f0: ['VLOGEFP'], 0x7f0: ['VUPKD3D', 1] }[w & 0x7f0];
  if (k3) return `${VD}=${k3[0]}(${VB}${k3[1] ? ',' + A : ''});`;
  if ((w & 0x7f0) === 0x730) return `${VD}=VSPLTW<${A & 3}>(${VB});`; if ((w & 0x7f0) === 0x770) return `${VD}=wasm_i32x4_splat(${sI});`;
  if ((w & 0x630) === 0x210) { const p = A | (w >>> 6 & 7) << 5; return `${VD}=VPERMWI<${p}>(${VB});`; }
  if ((w & 0x730) === 0x610) return `${VD}=VPKD3D(${VD},${VB},${A >> 2},${A & 3},${(w >>> 6) & 3});`;
  if ((w & 0x730) === 0x710) return `${VD}=VRLIMI<${A & 15},${(w >>> 6) & 3}>(${VD},${VB});`;
  const kc = { 0: 'VCMPEQFP', 0x80: 'VCMPGEFP', 0x100: 'VCMPGTFP', 0x180: 'VCMPBFP', 0x200: 'VCMPEQUW' }[w & 0x390];
  if (kc) return `${VD}=${kc}(${VA},${VB});` + (w & 64 ? `CR6(${VD});` : '');
  const n = { 0x50: 'VRLW', 0xd0: 'VSLW', 0x150: 'VSRAW', 0x1d0: 'VSRW', 0x280: 'VMAXFP', 0x2c0: 'VMINFP', 0x300: 'VMRGHW', 0x340: 'VMRGLW' }[w & 0x3d0];
  if (n) return `${VD}=${n}(${VA},${VB});`;
  if ((w & 0x3d0) === 0x380) return `${VD}=VUPKHSB(${VB});`; if ((w & 0x3d0) === 0x3c0) return `${VD}=VUPKLSB(${VB});`;
  return bad();
}

// ---------- emit functions ----------
fs.mkdirSync(OUT, { recursive: true });
const table = new Uint32Array(N).fill(0xffffffff), decl = [], hooks = {};
try { Object.assign(hooks, JSON.parse(fs.readFileSync(W + '/hooks.json', 'utf8'))); } catch { }
const files = []; let cur = [], curLen = 0;
const flush = () => { if (cur.length) files.push(cur.join('')); cur = []; curLen = 0; };
for (let k = 0; k < S.length - 1; k++) {
  const s = S[k], e = S[k + 1], name = 'f_' + hx(s); decl.push(name);
  const th = thunks.get(s); let o = '';
  if (th) { table[(s - T0) >> 2] = (k << 16) >>> 0; cur.push(`void ${name}(u32){C.pc=C.lr;HLE(${(th.lib.startsWith('xam') ? 0x10000 : 0) | th.ord});}\n`); continue; }
  const hk = hooks[hx(s)];
  if (hk) { table[(s - T0) >> 2] = (k << 16) >>> 0; cur.push(`void ${name}(u32){C.pc=C.lr;${hk}}\n`); continue; }
  const ents = [], labels = new Set();
  for (let a = s; a < e; a += 4) {
    if (entries.has(a)) ents.push(a);
    const w = at(a), op = w >>> 26; let t = 0;
    if (op === 18) t = (((w & 0x3fffffc) << 6 >> 6) + ((w & 2) ? 0 : a)) >>> 0; else if (op === 16) t = (sx16(w & 0xfffc) + a) >>> 0;
    if (t && !(w & 1) && t >= s && t < e) labels.add(t);
  }
  ents.forEach((a, i) => { labels.add(a); table[(a - T0) >> 2] = ((k << 16) | i) >>> 0; });
  o += `void ${name}(u32 s){`;
  if (ents.length > 1) o += 'switch(s){' + ents.map((a, i) => i ? `case ${i}:goto L${hx(a)};` : '').join('') + '}\n';
  const go = (t, a) => t >= s && t < e ? (t <= a ? `{if(--budget<0){C.pc=0x${hx(t)}u;return;}goto L${hx(t)};}` : `goto L${hx(t)};`) : saveH.has(t) && saveH.get(t)[0] === 'lg' ? `{${helperC(saveH.get(t))}C.pc=C.lr;return;}` : `{C.pc=0x${hx(t)}u;return;}`;
  let dead = false;
  for (let a = s; a < e; a += 4) {
    const w = at(a), op = w >>> 26;
    if (labels.has(a)) { o += `L${hx(a)}:;`; dead = false; }
    if (dead) continue;
    if (op === 18) {
      const t = (((w & 0x3fffffc) << 6 >> 6) + ((w & 2) ? 0 : a)) >>> 0;
      if (w & 1) {
        if (saveH.has(t)) { o += helperC(saveH.get(t)) + '\n'; continue; }
        o += `C.lr=0x${hx(a + 4)}u;C.pc=0x${hx(t)}u;return;\n`;
      } else o += go(t, a) + '\n'; dead = true; continue;
    }
    if (op === 16 || op === 19 && ((w >>> 1 & 1023) === 16 || (w >>> 1 & 1023) === 528)) {
      const BO = (w >>> 21) & 31, BI = (w >>> 16) & 31, c = []; let pre = '';
      if (!(BO & 4)) { pre = 'C.ctr--;'; c.push((BO & 2) ? '(u32)C.ctr==0' : '(u32)C.ctr!=0'); }
      if (!(BO & 16)) c.push((BO & 8 ? '' : '!') + `CB${BI & 3}(${BI >> 2})`);
      let act;
      if (op === 16) { const t = (sx16(w & 0xfffc) + a) >>> 0; act = w & 1 ? `{C.lr=0x${hx(a + 4)}u;C.pc=0x${hx(t)}u;return;}` : go(t, a); }
      else { const lr = (w >>> 1 & 1023) === 16; act = `{u32 t=${lr ? 'C.lr' : '(u32)C.ctr'}&~3u;` + (w & 1 ? `C.lr=0x${hx(a + 4)}u;` : '') + 'C.pc=t;return;}'; }
      o += pre + (c.length ? `if(${c.join('&&')})` : '') + act + '\n'; if (!c.length) dead = true; continue;
    }
    if (w === 0) { o += `TRAP(0x${hx(a)}u);`; dead = true; continue; }
    const c = ins(w, a); if (c) o += c + '\n';
    if (c.startsWith('TRAP')) dead = true;
  }
  if (!dead) o += e < T1 ? `C.pc=0x${hx(e)}u;` : '';
  o += '}\n'; cur.push(o); curLen += o.length; if (curLen > 700000) flush();
}
flush();
files.forEach((f, i) => { const p = `${OUT}/p${String(i).padStart(3, '0')}.cpp`, t = '#include "ppc.h"\n' + f; let old = ''; try { old = fs.readFileSync(p, 'utf8'); } catch { } if (old !== t) fs.writeFileSync(p, t); });
fs.writeFileSync(OUT + '/table.cpp', '#include "ppc.h"\n' + decl.map(n => `void ${n}(u32);`).join('\n') + `\nextern const Fn fns[]={${decl.join(',')}};\n`);
// sparse table: (index, value) varint deltas -> embed as raw file for JS loader
fs.writeFileSync(W + '/table.bin', Buffer.from(table.buffer));
fs.writeFileSync(W + '/funcs.json', JSON.stringify(S.map(hx)));
console.log('files', files.length, 'bytes', files.reduce((a, b) => a + b.length, 0));
const uk = [...unk].sort((a, b) => b[1].length - a[1].length); console.log('unknown kinds', uk.length); for (const [n, l] of uk.slice(0, 40)) console.log(n, l.length, l.slice(0, 4).map(hx).join(' '));

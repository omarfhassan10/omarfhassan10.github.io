// Takes the sound out of a chosen video without touching the picture. Works for MP4 and MOV: the samples of every sound track are written over with zeros
// and the track is marked as empty space ('free'), so no player finds it. Nothing moves in the file, so all other places stay right.
//   mute(buffer)   gives 'none' (there was no sound), 'out' (it is out now) or 'in' (another kind of file, or one that is not clear: untouched)
export function mute(buf) {
  const d = new DataView(buf), b = new Uint8Array(buf), end = buf.byteLength, name = p => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]), U = p => d.getUint32(p);
  const boxes = (a, z) => { const L = []; let p = a; while (p + 8 <= z) { let n = U(p), h = 8; if (n === 1) { if (p + 16 > z) return null; n = U(p + 8) * 2 ** 32 + U(p + 12); h = 16; } else if (n === 0) n = z - p; if (n < h || p + n > z) return null; L.push({ t: name(p + 4), at: p, a: p + h, z: p + n }); p += n; } return L; };
  try {
    if (end > 4 && U(0) === 0x1A45DFA3) { const s = new TextDecoder('latin1').decode(b.subarray(0, Math.min(end, 262144))); return /A_(OPUS|VORBIS|AAC|MPEG|PCM|FLAC|AC3)/.test(s) ? 'in' : 'none'; } /* WebM: the sound lies between the pictures. It stays */
    const top = boxes(0, end); if (!top || !top.some(x => x.t === 'moov')) return 'in'; const data = top.filter(x => x.t === 'mdat'), in1 = (x, t) => (boxes(x.a, x.z) || []).find(y => y.t === t), todo = [];
    for (const m of top.filter(x => x.t === 'moov')) for (const k of (boxes(m.a, m.z) || []).filter(x => x.t === 'trak')) {
      const md = in1(k, 'mdia'), hd = md && in1(md, 'hdlr'); if (!hd) return 'in'; if (name(hd.a + 8) !== 'soun') continue; if (top.some(x => x.t === 'moof')) return 'in';
      const st = in1(in1(md, 'minf'), 'stbl'), [cs, sz, c4, c8] = ['stsc', 'stsz', 'stco', 'co64'].map(t => in1(st, t)), co = c4 || c8; if (!cs || !sz || !co) return 'in';
      const one = U(sz.a + 4), n = U(sz.a + 8), nc = U(co.a + 4), nr = U(cs.a + 4), at = i => c4 ? U(co.a + 8 + i * 4) : U(co.a + 8 + i * 8) * 2 ** 32 + U(co.a + 12 + i * 8), P = []; let s = 0, r = 0;
      if (sz.a + 12 + (one ? 0 : n * 4) > sz.z || co.a + 8 + nc * (c4 ? 4 : 8) > co.z || cs.a + 8 + nr * 12 > cs.z || !nr && nc) return 'in';
      for (let i = 0; i < nc && s < n; i++) { while (r + 1 < nr && U(cs.a + 8 + (r + 1) * 12) <= i + 1) r++; const k = U(cs.a + 12 + r * 12); let p = at(i); const a = p; for (let j = 0; j < k && s < n; j++, s++) p += one || U(sz.a + 12 + s * 4); if (!data.some(x => a >= x.a && p <= x.z)) return 'in'; P.push([a, p]); }
      todo.push({ k, P });
    }
    if (!todo.length) return 'none'; for (const { k, P } of todo) { for (const [a, z] of P) b.fill(0, a, z); b.set([102, 114, 101, 101], k.at + 4); } return 'out';
  } catch { return 'in'; }
}

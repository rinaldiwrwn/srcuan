// Mengenali lot borongan dan jumlah jamnya dari judul.
const N = s => s.normalize("NFKC");
export const borongan = j => { const t = N(j); if (/ペア/.test(t) && !/まとめ/.test(t)) return false; return /まとめ|大量/.test(t) || [...t.matchAll(/(\d{1,3})\s*(?:本|点)\s*(?:セット|組|入|ジャンク|動作|!|$)/g)].some(m => +m[1] >= 2); };
export const jumlah = j => { const q = [...N(j).matchAll(/(\d{1,3})\s*(?:本|点|個)/g)].map(m => +m[1]).filter(x => x > 1 && x <= 500); return q.length ? Math.max(...q) : null; };

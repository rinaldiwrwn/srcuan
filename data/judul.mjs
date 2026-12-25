// Mengenali lot borongan dan jumlah jamnya dari judul.
const N = s => s.normalize("NFKC");
export const borongan = j => { const t = N(j); if (/ペア/.test(t) && !/まとめ/.test(t)) return false; return /まとめ|大量/.test(t) || [...t.matchAll(/(\d{1,3})\s*(?:本|点)\s*(?:セット|組|入|ジャンク|動作|!|$)/g)].some(m => +m[1] >= 2); };
export const jumlah = j => { const q = [...N(j).matchAll(/(\d{1,3})\s*(?:本|点|個)/g)].map(m => +m[1]).filter(x => x > 1 && x <= 500); return q.length ? Math.max(...q) : null; };

// Merek apa saja yang disebut di judul. bukanSatuan: tidak dihitung untuk lot satuan (tetap dihitung di borongan).
// sendiri: hanya dihitung kalau tidak ada merek lain, karena katanya juga tertulis di dial merek lain (Geneve).
export const pembacaMerek = merek => {
  const r = Object.entries(merek).map(([k, m]) => [k, new RegExp(m.cocok, "i"), m.bukan && new RegExp(m.bukan, "i"), m.bukanSatuan && new RegExp(m.bukanSatuan, "i"), m.sendiri]);
  return (judul, isBorongan) => {
    const t = N(judul), ada = r.filter(([, a, b, c, d]) => !d && a.test(t) && !b?.test(t) && (isBorongan || !c?.test(t))).map(([k]) => k);
    return ada.length ? ada : r.filter(([, a, b, , d]) => d && a.test(t) && !b?.test(t)).map(([k]) => k);
  };
};

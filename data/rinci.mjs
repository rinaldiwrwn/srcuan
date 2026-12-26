// Membaca halaman satu lot Yahoo! Auctions atau PayPay Fleamarket. Dipakai oleh pengambil data dan server Cloudflare.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const S = x => Math.round(Date.parse(x) / 1000), jalur = u => u?.match(/images\.auctions\.yahoo\.co\.jp\/image\/([^?]+)/)?.[1];
const ENT = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", yen: "¥" };
// deskripsi penjual (HTML bebas) menjadi teks biasa
export function teksBiasa(h) {
  if (!h) return undefined;
  const t = String(h).replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<br[^>]*>|<\/(p|div|tr|table|li|h\d|center)>/gi, "\n").replace(/<\/t[dh]>/gi, " ").replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (m, d, x, n) => { const c = d ? +d : x ? parseInt(x, 16) : 0; return c ? (c < 0x110000 ? String.fromCodePoint(c) : "") : ENT[n.toLowerCase()] ?? m; })
    .split(/\r?\n/).map(b => b.replace(/[ \t\u00a0\u3000]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return t.length > 8000 ? t.slice(0, 8000) + "…" : t || undefined;
}
// null bila halamannya sudah tidak ada; "jual" berarti sudah ditutup atau terjual
export async function rinci(s, id) {
  const r = await fetch((s === "y" ? "https://auctions.yahoo.co.jp/jp/auction/" : "https://paypayfleamarket.yahoo.co.jp/item/") + id, { headers: { "Accept-Language": "ja", "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
  const hilang = r.status === 404 || r.status === 410; // lelang yang sudah tutup bisa menjawab 404 tapi datanya masih lengkap
  if (!r.ok && !hilang) throw Error(`${s} HTTP ${r.status}`);
  const m = (await r.text()).match(/__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) { if (hilang) return null; throw Error(s + " tanpa data"); }
  const p = JSON.parse(m[1]).props, st = p.initialState || p.pageProps?.initialState;
  if (s === "p") {
    const i = st?.itemsState?.items?.item;
    if (i?.id !== id) return null;
    const foto = (i.images || []).map(g => g.url);
    return { s, id, t: i.title, p: i.price, a: 0, k: 0, l: S(i.openDate || i.createDate) || undefined, f: jalur(foto[0]), foto, des: teksBiasa(i.description?.replace(/</g, "&lt;")), jual: i.status !== "OPEN" };
  }
  const i = st?.item?.detail?.item;
  if (!i) return null;
  const tetap = i.bidorbuy > 0 && i.bidorbuy <= i.price, langsung = i.taxinBidorbuy ?? i.bidorbuy, foto = (i.img || []).map(g => g.image);
  return { s, id, t: i.title, p: i.taxinPrice ?? i.price, a: tetap ? 0 : 1, n: tetap ? undefined : i.bids, bn: !tetap && i.bidorbuy > i.price ? langsung : undefined,
    k: i.chargeForShipping === "seller" ? 0 : -1, e: S(i.endTime), l: S(i.startTime), f: jalur(foto[0]), foto, des: teksBiasa(i.descriptionHtml), jual: i.status !== "open" };
}

// Rekomendasi asli Yahoo untuk sebuah barang. Nomor PayPay juga dikenali; untuk Mercari cukup judulnya.
export async function mirip(s, id, judul) {
  const q = new URLSearchParams({ recommendId: "WEB_ITEM_RECOMMEND", limit: 60, isAdultCategory: false });
  if (s !== "m") q.set("auctionId", id);
  if (judul) q.set("title", judul);
  const r = await fetch("https://auctions.yahoo.co.jp/api/recommend/v1/recommend/items?" + q, { headers: { "Accept-Language": "ja", "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw Error("rekomendasi HTTP " + r.status);
  return ((await r.json()).items || []).filter(x => x.auctionId && x.title && x.auctionId !== id).map(x => {
    const tetap = x.isFixedPrice || x.isFleamarketItem;
    return { s: x.isFleamarketItem ? "p" : "y", id: x.auctionId, t: x.title, p: x.price, a: tetap ? 0 : 1, n: tetap ? undefined : x.bidCount || 0,
      bn: !tetap && x.buyNowPrice > x.price ? x.buyNowPrice : undefined, k: x.isFreeShipping ? 0 : -1, e: tetap ? undefined : S(x.endTime), f: jalur(x.imageUrl) };
  });
}

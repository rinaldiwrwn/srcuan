// Mengubah hasil pencarian mentah menjadi listing ringkas, lalu menggabungkannya dengan data sebelumnya.
import { terjemah } from "./terjemah.mjs";
const N = s => s.normalize("NFKC"), S = x => Math.round(Date.parse(x) / 1000), HARI = 86400;
const JAM_Y = new Set([23260, 23264, 23268, 23272]), JAM_M = new Set(["414", "415", "419", "265", "266", "270", "1482", "1483", "1484", "1731", "1732", "1733"]);
const BUANG = /ベルトのみ|文字盤のみ|空箱|箱のみ|ケースのみ|ムーブメントのみ|部品のみ|裏蓋のみ|カタログ|置時計|掛時計|掛け時計|目覚|置き時計|懐中時計のみ|ストップウォッチ|工具|取扱説明書|パッキン|風防のみ|替えベルト|バネ棒|WATCH PARTS|純正部品|コマのみ|風防.*(枚|まとめ)|懐中時計.*パーツ|リューズのみ|針のみ|調整用部品|予備コマ|調整コマ|余りコマ用|エンドピース|修理交換用|修理部品|修理用|巻真|揺動レバー|純正 ?コマ|値札|ディスプレイスタンド/i;
const SUKU = /888001|リューズ.*(セット|まとめ)|竜頭 *(SS|\d+個)|純正 *尾錠|腕時計 尾錠|純正風防|専用ブレス|(パーツ|部品) *(まとめ|$)|部品.*まとめ|まとめ.*パーツ|パーツ *(大量)?まとめ|地板|関連まとめ|コーラス用|長針|剣まとめ|カットガラス.*互換|ネコポス送料無料|ベルト\/ブレスセット|温度計|時計BOX|プライスタグ|ムーブメント.*(個|点|まとめ)|SEIKO ベルト$|ブレス ベルト +SEIKO$|純正金属バンド|クロコダイル ベルト|高級メッシュバンド|扇子|歯車.*部品|キチ車/i;
// lot jam utuh berlabel "部品取り" (untuk diambil part-nya) sengaja dipertahankan
export function sukuCadang(judul) {
  const t = N(judul).replace(/(部品|パーツ) ?取り?/g, "");
  if (BUANG.test(N(judul))) return true;
  if (!SUKU.test(t)) return false;
  if (/434点|ムーブメント 文字盤|時計BOX/.test(t)) return true;
  return !(/\d本|大量まとめ売り|大量 セット|箱付き 付属パーツ|計20点|12点 腕時計/.test(t) || (/\d[0-9A-Z]{3}-\d/.test(t) && !/用|竜頭|個|BOX/.test(t)));
}
export const borongan = j => { const t = N(j); if (/ペア/.test(t) && !/まとめ/.test(t)) return false; return /まとめ|大量/.test(t) || [...t.matchAll(/(\d{1,3})\s*(?:本|点)\s*(?:セット|組|入|ジャンク|動作|!|$)/g)].some(m => +m[1] >= 2); };
const jumlah = j => { const q = [...N(j).matchAll(/(\d{1,3})\s*(?:本|点|個)/g)].map(m => +m[1]).filter(x => x > 1 && x <= 500); return q.length ? Math.max(...q) : null; };
const jalurFoto = u => u?.match(/images\.auctions\.yahoo\.co\.jp\/image\/([^?]+)/)?.[1];

// s sumber, id, t judul, i judul Indonesia, m merek, p harga, a lelang, n bid, bn beli langsung, o harga lama,
// k ongkir (0 gratis, >0 yen, -1 belum dicantumkan, -2 ditanggung pembeli), e tutup, l dipasang, b borongan, q jumlah, f foto
export function ringkas(mentah, merek, now) {
  const pola = Object.entries(merek).map(([k, m]) => [k, new RegExp(m.cocok, "i")]), hasil = new Map();
  const tambah = o => {
    const m = pola.filter(([, r]) => r.test(N(o.t))).map(([k]) => k);
    if (!m.length || sukuCadang(o.t)) return;
    o.m = m; o.i = terjemah(o.t); o.b = borongan(o.t) ? 1 : 0;
    if (o.b) o.q = jumlah(o.t);
    for (const k in o) if (o[k] === undefined || o[k] === null) delete o[k];
    hasil.set(o.id, o);
  };
  for (const i of mentah.y) {
    if (!i.categoryPath.some(c => JAM_Y.has(c.id)) || S(i.endTime) < now) continue;
    const f = i.isFixedPrice, lama = i.lastInitPriceNoTax;
    tambah({ s: "y", id: i.auctionId, t: i.title, p: i.price, a: f ? 0 : 1, n: f ? undefined : i.bidCount, bn: !f && i.buyNowPrice > i.price ? i.buyNowPrice : undefined,
      o: f && lama > i.initPriceNoTax && i.price === i.initPriceNoTax ? lama : undefined, // hanya dibandingkan kalau sama-sama tanpa pajak
      k: i.isFreeShipping ? 0 : i.hasShippingFee && i.currentPriceShippingFee != null ? i.currentPriceShippingFee : -1, e: S(i.endTime), l: S(i.startTime), f: jalurFoto(i.imageUrl) });
  }
  for (const i of mentah.m) {
    if (!JAM_M.has(String(i.categoryId))) continue;
    const a = i.auction; if (a && S(a.bidDeadline) < now) continue;
    const toko = i.itemType === "ITEM_TYPE_BEYOND";
    tambah({ s: "m", id: i.id, sh: toko ? 1 : undefined, t: i.name, p: a ? +(a.highestBid && a.highestBid !== "0" ? a.highestBid : i.price) : +i.price, a: a ? 1 : 0, n: a ? +a.totalBid : undefined,
      k: i.shippingPayerId === "2" ? 0 : i.shippingPayerId === "1" ? -2 : -1, e: a ? S(a.bidDeadline) : undefined, l: +i.created, f: toko ? i.thumbnails?.[0] : undefined });
  }
  for (const i of mentah.p) if (i.category.path.some(c => c.id === 5190 || c.id === 5192)) tambah({ s: "p", id: i.id, t: i.title, p: i.price, a: 0, k: 0, l: S(i.openTime), f: jalurFoto(i.thumbnailImageUrl) });
  return hasil;
}

/* Tambahan saat digabung: v terakhir terlihat di pencarian, c terakhir dicek, j terjual, z harga akhir sudah dicek.
   Dihapus: lelang 5 hari setelah tutup; harga tetap 5 hari setelah terjual atau terakhir terlihat. */
export function gabung(baru, lama, now, sumberGagal = new Set()) {
  const semua = new Map(baru);
  for (const o of lama) {
    if (semua.has(o.id)) continue;
    const x = { ...o, v: o.v ?? now };
    if (sumberGagal.has(o.s)) x.v = now; // sumbernya sedang gagal diambil, jangan dihitung hilang
    if (o.a ? o.e < now - 5 * HARI : (o.j ?? x.v) < now - 5 * HARI) continue;
    semua.set(o.id, x);
  }
  return [...semua.values()];
}
export const perluDicek = (items, now, sumber, maks) => items.filter(o => o.s === sumber && !o.sh && o.v && (o.a ? o.e < now && !o.z : !o.j))
  .sort((a, b) => b.a - a.a || (a.c ?? 0) - (b.c ?? 0)).slice(0, maks);
export function catat(o, r, now) {
  o.c = now;
  if (r === null) { if (o.a) o.z = 1; else o.j = now; return; }
  if (r.p) o.p = r.p;
  if (o.a) { if (r.n != null) o.n = r.n; if (r.e) o.e = r.e; if (r.jual || o.e < now) o.z = 1; } // lelang yang diperpanjang dicek lagi nanti
  else if (r.jual) o.j = now;
}

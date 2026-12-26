// Mengubah hasil pencarian mentah menjadi listing ringkas, lalu menggabungkannya dengan data sebelumnya.
import { terjemah } from "./terjemah.mjs";
import { borongan, jumlah, pembacaMerek } from "./judul.mjs";
const N = s => s.normalize("NFKC"), S = x => Math.round(Date.parse(x) / 1000), HARI = 86400;
const JAM_Y = new Set([23260, 23264, 23268, 23272]), JAM_M = new Set(["414", "415", "419", "265", "266", "270", "1482", "1483", "1484", "1731", "1732", "1733"]);
const BUANG = /ベルトのみ|文字盤のみ|空箱|箱のみ|ケースのみ|ムーブメントのみ|部品のみ|裏蓋のみ|カタログ|置時計|掛時計|掛け時計|目覚|置き時計|懐中時計のみ|ストップウォッチ|工具|取扱説明書|パッキン|風防のみ|替えベルト|バネ棒|WATCH PARTS|純正部品|コマのみ|風防.*(枚|まとめ)|懐中時計.*パーツ|リューズのみ|針のみ|調整用部品|予備コマ|調整コマ|余りコマ用|エンドピース|修理交換用|修理部品|修理用|巻真|揺動レバー|純正 ?コマ|値札|ディスプレイスタンド/i;
const SUKU = /888001|リューズ.*(セット|まとめ)|竜頭 *(SS|\d+個)|純正 *尾錠|腕時計 尾錠|純正風防|専用ブレス|(パーツ|部品) *(まとめ|$)|部品.*まとめ|まとめ.*パーツ|パーツ *(大量)?まとめ|地板|関連まとめ|コーラス用|長針|剣まとめ|カットガラス.*互換|ネコポス送料無料|ベルト\/ブレスセット|温度計|時計BOX|プライスタグ|ムーブメント.*(個|点|まとめ)|SEIKO ベルト$|ブレス ベルト +SEIKO$|純正金属バンド|クロコダイル ベルト|高級メッシュバンド|扇子|歯車.*部品|キチ車/i;
// Aksesori: PASTI selalu dibuang; MUNGKIN hanya dibuang kalau judulnya tidak menunjukkan jam utuh. Borongan tidak disaring di sini.
const PASTI = /純正品 尾錠|回転錘|コゼバネ|\d個 新品\d|ガラス径|\. ガラス\.|キャリバー ?& ?文字盤|腕時計 保証書$|時計 タグ$|タグ プレート|半コマ|コマ足し|SSコマ|純正コマ|(?<![+・、&] ?)純正(ストラップ(?!付)|(マット)?クロコダイル.{0,6}ベルト(?!付))|裏押さ?え|古い保証書|モデル ?BOX$|(カーフ|レザー|革) ?ベルト \d+mm 腕時計|冊子 取説|雑誌|腕時計王|時計 ?(Begin|ビギン)|LOW ?BEAT|ウォッチセンサー|\d冊|ネックウォーマー|巾着|ノベルティ|クリーナー|クロス.*(拭き|クリーニング)|ポーチ.*収納|調整ピン|プッシュピン|タグのみ|純正タグ|純正付属品|時計付属品|(ケース|裏蓋)、.*風防|(駒|コマ).*(二つ|[2-9]つ)(?!付)|時計広告|商品タグ|同形状\/加工|駒 ?※|※ ?\d ?コマ|のコマ|腕時計用.{0,3}取り?扱い?説明書|時計箱|収納ケース|カードケース|冊子ケース|証明冊子|保証書入れ|巻き芯|天真|補修用|\d個.*純正パーツ|純正パーツ.*(バックル|\d個)/i;
const MUNGKIN = /裏蓋(?!鏡|刻印|.{0,4}[傷キ])|ラグ幅|文字盤のみ|時計文字盤|ノベルティ|非売品|パイプ ?セット|(ベルト|バンド|ブレス).*(パーツ|部品|駒|コマ)|(ベルト|バンド|ブレス|ストラップ).*(\d ?(mm|ミリ)|片側|未使用)|純正 ?(SS|ステンレス)? ?(革|レザー)?(ベルト|バンド|尾錠|箱|ボックス|BOX)|バックル|尾錠|リュー?ズ|竜頭|風防|部品|パーツ|(BOX|箱|ボックス).{0,3}(BOX|箱|ケース|ボックス)|取り?扱い?説明書|ギャランティ/i;
const UTUH = /腕時計(?!用)|自動巻|手巻|ゼンマイ|オートマ|稼働|稼動|動作|不動|QZ|クォーツ|クオーツ|QUARTZ|AUTOMATIC|レディース|メンズ|ボーイズ|デイト|クロノグラフ|スモセコ|\d針|電池|付|石|ウォッチ|Ref/i;
const aksesori = t => PASTI.test(t) || (MUNGKIN.test(t) && !UTUH.test(t));
// lot jam utuh berlabel "部品取り" (untuk diambil part-nya) sengaja dipertahankan
export function sukuCadang(judul) {
  const t = N(judul).replace(/(部品|パーツ) ?取り?/g, "");
  if (BUANG.test(N(judul)) || (!borongan(judul) && aksesori(N(judul)))) return true;
  if (!SUKU.test(t)) return false;
  if (/434点|ムーブメント 文字盤|時計BOX/.test(t)) return true;
  return !(/\d本|大量まとめ売り|大量 セット|箱付き 付属パーツ|計20点|12点 腕時計/.test(t) || (/\d[0-9A-Z]{3}-\d/.test(t) && !/用|竜頭|個|BOX/.test(t)));
}
const jalurFoto = u => u?.match(/images\.auctions\.yahoo\.co\.jp\/image\/([^?]+)/)?.[1];

// s sumber, id, t judul, i judul Indonesia, m merek, p harga, a lelang, n bid, bn beli langsung, o harga lama,
// k ongkir (0 gratis, >0 yen, -1 belum dicantumkan, -2 ditanggung pembeli), e tutup, l dipasang, b borongan, q jumlah, f foto
export function ringkas(mentah, merek, now) {
  const kenali = pembacaMerek(merek), hasil = new Map();
  const tambah = o => {
    const b = borongan(o.t), m = kenali(o.t, b);
    if (!m.length || sukuCadang(o.t)) return;
    o.m = m; o.i = terjemah(o.t); o.b = b ? 1 : 0;
    if (o.b) o.q = jumlah(o.t);
    for (const k in o) if (o[k] === undefined || o[k] === null) delete o[k];
    hasil.set(o.id, o);
  };
  for (const i of mentah.y) {
    if (!i.categoryPath.some(c => JAM_Y.has(c.id)) || S(i.endTime) < now) continue;
    const f = i.isFixedPrice, lama = i.lastInitPriceNoTax, flea = i.isFleamarketItem; // barang PayPay Fleamarket yang ikut tampil di Yahoo
    tambah({ s: flea ? "p" : "y", id: i.auctionId, t: i.title, p: i.price, a: f ? 0 : 1, n: f ? undefined : i.bidCount, bn: !f && i.buyNowPrice > i.price ? i.buyNowPrice : undefined,
      o: f && lama > i.initPriceNoTax && i.price === i.initPriceNoTax ? lama : undefined, // hanya dibandingkan kalau sama-sama tanpa pajak
      k: i.isFreeShipping ? 0 : i.hasShippingFee && i.currentPriceShippingFee != null ? i.currentPriceShippingFee : -1, e: flea ? undefined : S(i.endTime), l: S(i.startTime), f: jalurFoto(i.imageUrl) });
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
    if (semua.has(o.id) || sukuCadang(o.t)) continue;
    const x = { ...o, v: o.v ?? now };
    if (x.s === "y" && x.e > now + 30 * HARI) { x.s = "p"; delete x.e; } // catatan lama: barang PayPay yang tercatat sebagai Yahoo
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

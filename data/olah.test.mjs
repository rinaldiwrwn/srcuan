import test from "node:test"; import assert from "node:assert/strict";
import { gabung, perluDicek, catat, sukuCadang } from "./olah.mjs"; import { borongan } from "./judul.mjs";
const H = 86400, now = 1e9, L = (id, x) => ({ id, t: "jam", s: "y", a: 1, e: now + 10, p: 1, ...x });
test("lelang dihapus 5 hari setelah tutup", () => {
  const r = gabung(new Map(), [L("a", { e: now - 4.9 * H }), L("b", { e: now - 5.1 * H }), L("c")], now).map(o => o.id);
  assert.deepEqual(r, ["a", "c"]);
});
test("harga tetap dihapus 5 hari setelah terjual atau terakhir terlihat", () => {
  const T = (id, x) => L(id, { a: 0, e: undefined, ...x });
  const r = gabung(new Map(), [T("a", { j: now - 4 * H, v: now - 9 * H }), T("b", { j: now - 6 * H }), T("c", { v: now - 6 * H }), T("d", {})], now).map(o => o.id);
  assert.deepEqual(r, ["a", "d"]);
});
test("data baru menang, dan sumber yang gagal tidak dihitung hilang", () => {
  const r = gabung(new Map([["a", L("a", { p: 9 })]]), [L("a", { v: 5, p: 1 }), L("b", { a: 0, v: now - 9 * H })], now, new Set(["y"]));
  assert.equal(r[0].p, 9); assert.equal(r[0].v, undefined); assert.equal(r[1].v, now);
});
test("harga akhir lelang dicatat sekali; yang diperpanjang dicek lagi", () => {
  const a = L("a", { e: now - 5, v: now }), b = L("b", { e: now - 5, v: now });
  assert.equal(perluDicek([a, b], now, "y", 9).length, 2);
  catat(a, { p: 500, n: 7, e: now - 5, jual: true }, now); catat(b, { p: 300, n: 3, e: now + 300, jual: false }, now);
  assert.deepEqual([a.p, a.n, a.z, b.p, b.e, b.z], [500, 7, 1, 300, now + 300, undefined]);
  assert.equal(perluDicek([a, b], now, "y", 9).length, 0);
});
test("suku cadang dibuang, lot jam utuh untuk diambil part-nya tetap", () => {
  assert.ok(sukuCadang("HB6192 SEIKO パーツ まとめて 351236")); assert.ok(sukuCadang("ジュベニア 純正尾錠 ゴールド 15mm用"));
  assert.ok(!sukuCadang("腕時計 まとめ売り 27本 セット SEIKO 他 パーツ取り")); assert.ok(!sukuCadang("【1円〜】ジャンク腕時計16点まとめ セイコー 部品取り"));
  for (const t of ["稀少・時計広告！1957年シーマ時計広告/Cyma Navystar/Watch/R", "ボーム＆メルシエ 腕時計用 取扱い説明書 #1988", "ORIS☆オリス 純正 ベルト バンド 美品 こげ茶☆", "ENICAR エニカ リューズ SS 2個 新品10", "ウォルサム 7.5mm 純正品 尾錠 シルバー メンズ 腕時計 crown バックル", "WALTHAM ウォルサム ゼンマイ 1個 新品10 未使用品", "OMEGA オメガ Ω クロス ハンカチ クリーニング 時計 拭き", "ロレックス オメガ ホイヤー 腕時計王", "オメガ シーマスター オリジナル裏蓋35ミリ時計用。"]) assert.ok(sukuCadang(t), t);
  for (const t of ["CYMA スモセコ 電池交換済 純正革ベルト", "ORIS 腕時計 自動巻き 箱 取扱い説明書 付属", "ENICAR 手巻き 新品ベルト 18mm 稼働品", "Mondia 自動巻き 風防キズ", "LONGINES 手巻き 腕時計 裏蓋刻印あり ラグ幅18mm", "OMEGA デビル 自動巻 非売品ケース付", "OMEGA DE VILLE ゴールド文字盤 コマ5個付き", "SEIKO LUKIA ルキア 白文字盤 裏蓋鏡", "ZENITH クロノマスター エルプリメロ 純正ブレス＋純正ストラップ 付属品完備"]) assert.ok(!sukuCadang(t), t);
  assert.ok(borongan("SEIKO 腕時計 5本セット")); assert.ok(!borongan("SEIKO 腕時計"));
});
import { pembacaMerek } from "./judul.mjs"; import { readFileSync } from "node:fs";
test("merek dikenali tanpa tercampur", () => {
  const k = pembacaMerek(JSON.parse(readFileSync(new URL("merek.json", import.meta.url))));
  const uji = [["TAG HEUER プロフェッショナル", 0, []], ["TAG HEUER 他 まとめ", 1, ["heuer"]], ["HEUER カレラ 手巻き", 0, ["heuer"]], ["OMEGA GENEVE 手巻き", 0, ["omega"]], ["JEAN PERRET ジャンペレ GENEVE", 0, ["jeanperret"]], ["ジャン・ペレ 腕時計", 0, ["jeanperret"]], ["PERRELET ペルレ", 0, []], ["ハミルトン カーキ", 0, ["hamilton"]], ["コンコルド サラトガ", 0, ["concord"]], ["コンコルド クチバシクリップ", 0, []], ["WALTHAM CONCORD 自動巻き", 0, ["waltham"]], ["OMEGA × SWATCH MoonSwatch", 0, []], ["LONGINES-WITTNAUER 手巻き", 0, ["longines", "wittnauer"]], ["GENEVE 17石 手巻き", 0, ["geneve"]], ["FAVRE-LEUBA GENEVE", 0, ["f"]],
    ["ユニバーサル ジュネーブ ポールルーター", 0, ["universal"]], ["オメガ シーマスター", 0, ["omega"]], ["CYMA シーマ 手巻き", 0, ["cyma"]], ["ETERNAL 腕時計", 0, []], ["SEIKO LE VENT ルヴァン", 0, ["s", "levent"]], ["ORIS オリス ポインターデイト", 0, ["oris"]], ["CORUM モンセルヴァン", 0, ["corum"]], ["mondiale GINZA", 0, []]];
  for (const [t, b, m] of uji) assert.deepEqual(k(t, b).sort(), m.sort(), t);
});

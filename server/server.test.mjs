// Menjalankan server dengan basis data SQLite di memori dan jaringan tiruan.
import test from "node:test"; import assert from "node:assert/strict"; import { DatabaseSync } from "node:sqlite";
import { teksBiasa } from "../data/rinci.mjs";
import server, { tiapMenit, Penjaga, pembaruan } from "./index.mjs";
const sql = new DatabaseSync(":memory:");
const siapkan = q => { let v = []; const x = { bind: (...a) => (v = a, x), run: async () => ({ results: sql.prepare(q).all(...v) }), all: async () => ({ results: sql.prepare(q).all(...v) }) }; return x; };
const env = { KODE: "kode-panjang-tes é", DB: { prepare: siapkan, batch: async a => { const r = []; for (const x of a) r.push(await x.run()); return r; } } };
const now = Math.floor(Date.now() / 1000), iso = e => new Date(e * 1000).toISOString();
let halaman = {}, ntfy = [], ntfyStatus = 200;
globalThis.fetch = async (u, o) => {
  if (String(u).startsWith("https://ntfy.sh")) { if (ntfyStatus === 200) ntfy.push(JSON.parse(o.body)); return new Response("{}", { status: ntfyStatus }); }
  const i = halaman[String(u).split("/").at(-1)]; if (!i) return new Response("", { status: 404 });
  return new Response(`<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { initialState: { item: { detail: { item: i } } } } } })}</script>`);
};
const yahoo = (id, x) => halaman[id] = { title: "SEIKO 腕時計 5本セット", price: 1000, taxinPrice: 1100, bids: 3, endTime: iso(now + 500), startTime: iso(now - 9e4), status: "open", img: [{ image: "https://auctions.c.yimg.jp/images.auctions.yahoo.co.jp/image/a/b.jpg" }], ...x };
const minta = async (m, p, body, kode = env.KODE) => { const r = await server.fetch(new Request("https://x.dev" + p, { method: m, headers: { Authorization: "Bearer " + encodeURIComponent(kode), Origin: "https://rinaldiwrwn.github.io" }, body: body && JSON.stringify(body) }), env); return [r.status, await r.json(), r.headers]; };
const L = (id, x) => ({ s: "y", id, t: "jam", i: "jam", a: 1, e: now + 500, p: 5, n: 0, m: ["s"], ...x });
const baris = id => sql.prepare("SELECT * FROM lot WHERE id=?").get(id);

test("kode wajib benar", async () => { assert.equal((await minta("GET", "/lot?s=y&id=y12345", null, "salah"))[0], 401); });
test("lot diambil lengkap; id aneh ditolak", async () => {
  yahoo("y12345"); const [s, o, h] = await minta("GET", "/lot?s=y&id=y12345");
  assert.equal(s, 200); assert.deepEqual([o.p, o.n, o.b, o.q, o.m, o.foto.length], [1100, 3, 1, 5, ["s"], 1]); assert.equal(h.get("Access-Control-Allow-Origin"), "https://rinaldiwrwn.github.io");
  assert.equal((await minta("GET", "/lot?s=y&id=../x"))[0], 400); assert.equal((await minta("GET", "/lot?s=y&id=y99999"))[0], 404);
});
test("rekomendasi: jenis, sumber, dan aksesori", async () => {
  const asli = globalThis.fetch; let url; const x = (auctionId, o) => ({ auctionId, title: "ORIS 腕時計 手巻き", price: 900, endTime: iso(now + 99), bidCount: 2, buyNowPrice: null, imageUrl: "https://auc-pctr.c.yimg.jp/i/auctions.c.yimg.jp/images.auctions.yahoo.co.jp/image/a/b.jpg?x=1", ...o });
  globalThis.fetch = async u => { url = String(u); return Response.json({ items: [x("y12345"), x("a11111"), x("z22222", { isFleamarketItem: true, isFixedPrice: true }), x("b33333", { title: "稀少・時計広告！1957年" })] }); };
  const [s, r] = await minta("GET", "/mirip?s=y&id=y12345&t=ORIS"); await minta("GET", "/mirip?s=m&id=m12345&t=ORIS"); globalThis.fetch = asli;
  assert.equal(s, 200); assert.deepEqual(r.items.map(o => [o.id, o.s, o.a, o.n, o.f]), [["a11111", "y", 1, 2, "a/b.jpg"], ["z22222", "p", 0, undefined, "a/b.jpg"]]); assert.doesNotMatch(url, /auctionId/);
  assert.equal((await minta("GET", "/mirip?s=m&id=m12345"))[0], 400);
});
test("favorit dan simpanan: gabung tidak menghapus, hapus menghapus, data tipis tidak menimpa", async () => {
  await minta("POST", "/koleksi", { ubah: [{ id: "y12345", fav: 1, sim: 1, data: L("y12345") }] });
  await minta("POST", "/koleksi", { ubah: [{ id: "y12345", fav: 1, sim: 0, gabung: 1, data: { s: "y", id: "y12345" } }] });
  assert.deepEqual([baris("y12345").sim, baris("y12345").e, JSON.parse(baris("y12345").data).t], [1, now + 500, "jam"]);
  const r = await minta("POST", "/koleksi", { ubah: [{ id: "y12345", fav: 0, sim: 0, data: L("y12345") }] }); assert.deepEqual(r[1].items, []);
});
test("notifikasi sekali saja, dengan harga terbaru; gagal dicoba lagi", async () => {
  await minta("POST", "/koleksi", { ubah: [{ id: "y12345", fav: 1, data: L("y12345") }, { id: "y20000", fav: 1, data: L("y20000", { e: now + 5000 }) }, { id: "y21000", fav: 1, data: L("y21000", { e: now + 700 }) }, { id: "y30000", sim: 1, data: L("y30000") }] });
  ntfyStatus = 429; await tiapMenit(env); assert.equal(baris("y12345").nt, 0);
  ntfyStatus = 200; await tiapMenit(env); await tiapMenit(env);
  assert.equal(ntfy.length, 1); assert.match(ntfy[0].message, /1\.100, 3 bid/); assert.match(ntfy[0].title, /9 menit/);
});
test("lelang yang mundur atau sudah ditutup tidak dinotifikasi", async () => {
  ntfy = []; yahoo("y40000", { endTime: iso(now + 5000) }); yahoo("y50000", { status: "closed" });
  await minta("POST", "/koleksi", { ubah: [{ id: "y40000", fav: 1, data: L("y40000") }, { id: "y50000", fav: 1, data: L("y50000") }] });
  await tiapMenit(env); assert.equal(ntfy.length, 0); assert.equal(baris("y40000").e, now + 5000);
});
test("dipasang ulang: waktu baru dan notifikasi aktif lagi; favorit dihapus 30 hari, simpanan tidak", async () => {
  const t = now - now % 600; yahoo("y60000", { endTime: iso(now + 9e4) });
  await minta("POST", "/koleksi", { ubah: [{ id: "y60000", fav: 1, data: L("y60000", { e: t - 100 }) }, { id: "y70000", fav: 1, data: L("y70000", { e: now - 31 * 86400 }) }, { id: "y80000", fav: 1, sim: 1, data: L("y80000", { e: now - 31 * 86400 }) }] });
  sql.exec("UPDATE lot SET nt=1 WHERE id='y60000'"); await tiapMenit(env, t);
  assert.deepEqual([baris("y60000").e, baris("y60000").nt, baris("y70000"), baris("y80000").fav, baris("y80000").sim], [now + 9e4, 0, undefined, 0, 1]);
});
test("tugas otomatis lewat Penjaga mencatat status, dan harga tercatat dipakai bila Yahoo menolak", async () => {
  const asli = globalThis.fetch; ntfy = []; sql.exec("DELETE FROM lot"); await minta("POST", "/koleksi", { ubah: [{ id: "y90000", fav: 1, data: L("y90000") }] });
  globalThis.fetch = async (u, o) => String(u).includes("yahoo") ? new Response("", { status: 451 }) : asli(u, o);
  const e = { ...env, PENJAGA: { idFromName: x => x, get: () => new Penjaga(null, env) } }; await server.scheduled(null, e); globalThis.fetch = asli;
  assert.match(ntfy[0].message, /harga terakhir tercatat/); assert.match(await (await server.fetch(new Request("https://x.dev/"), env)).text(), /salah: .*y HTTP 451\nterakhir: /);
});
test("pembaruan data: diam tanpa token, mencatat hasil tanpa membocorkan token", async () => {
  const asli = globalThis.fetch; let n = 0, kode = 204, isi;
  globalThis.fetch = async (u, o) => { n++; isi = [String(u), o.headers.Authorization, o.body]; return new Response(null, { status: kode }); };
  const lihat = async () => (await server.fetch(new Request("https://x.dev/"), env)).text();
  await pembaruan(env); assert.equal(n, 0);
  const e = { ...env, TOKEN_GITHUB: " rahasia-tes\n" }; await pembaruan(e); assert.match(isi[0], /perbarui\.yml\/dispatches$/); assert.equal(isi[1], "Bearer rahasia-tes"); assert.match(await lihat(), /pembaruan: .* diminta/);
  kode = 401; await pembaruan(e); globalThis.fetch = asli; const t = await lihat(); assert.match(t, /ditolak GitHub \(HTTP 401\)/); assert.doesNotMatch(t, /rahasia/);
});
test("deskripsi: HTML penjual menjadi teks, ikut di /lot, tidak ikut tersimpan", async () => {
  assert.equal(teksBiasa("<STYLE>a{}</STYLE><TABLE><TR><TD>型番</TD><TD>H1&nbsp;&amp;2</TD></TR></TABLE><BR><BR><BR>不動&#12290;<script>x()</script>"), "型番 H1 &2\n\n不動。");
  yahoo("y12345", { descriptionHtml: "稼働<BR>品" }); assert.equal((await minta("GET", "/lot?s=y&id=y12345"))[1].des, "稼働\n品");
  yahoo("y70000", { descriptionHtml: "rahasia panjang" }); await minta("POST", "/koleksi", { ubah: [{ id: "y70000", fav: 1, data: L("y70000") }] }); await tiapMenit(env); assert.doesNotMatch(baris("y70000").data, /rahasia/);
});
test("terjemahan: dibagi, disimpan, pindah model, dan jatah habis", async () => {
  let n = 0; const AI = { run: async (m, x) => { n++; if (m.includes("mistral")) throw Error("410 Gone"); return { choices: [{ message: { content: "ID" + x.messages[1].content.length } }] }; } }, KODE = env.KODE;
  env.AI = AI; let r = await minta("POST", "/terjemah", { teks: "あ\n".repeat(3) }); assert.deepEqual([r[0], r[1].teks, n], [200, "ID6", 2]);
  await minta("POST", "/terjemah", { teks: "あ\n".repeat(3) }); assert.equal(n, 2);
  r = await minta("POST", "/terjemah", { teks: ("あ".repeat(99) + "\n").repeat(20) }); assert.equal(r[1].teks.split("\n").length, 2);
  env.AI = { run: async () => { throw Error("4006: you have used up your daily free allocation of 10,000 neurons"); } }; r = await minta("POST", "/terjemah", { teks: "別" }); assert.equal(r[0], 503); assert.match(r[1].pesan, /Jatah/); delete env.AI;
  assert.equal((await minta("POST", "/terjemah", { teks: "" }))[0], 400);
});
test("ntfy 429 dialihkan ke lokasi lain", async () => {
  const asli = globalThis.fetch; let k = 0; sql.exec("DELETE FROM lot"); yahoo("y80000"); await minta("POST", "/koleksi", { ubah: [{ id: "y80000", fav: 1, data: L("y80000") }] });
  globalThis.fetch = async (u, o) => String(u).startsWith("https://ntfy.sh") ? new Response("{}", { status: ++k < 3 ? 429 : 200 }) : asli(u, o);
  const e = { ...env }; e.PENJAGA = { idFromName: x => x, get: () => ({ fetch: (u, o) => new Penjaga(null, e).fetch(new Request(u, o)) }) }; await tiapMenit(e); globalThis.fetch = asli;
  assert.equal(k, 3); assert.equal(baris("y80000").nt, 1);
});

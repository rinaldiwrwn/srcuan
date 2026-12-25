// Mengambil listing terbaru lalu menulis situs/data.json. Data lama dibaca dari situs yang sedang tayang, jadi tidak menumpuk di riwayat git.
import { readFileSync, writeFileSync } from "node:fs";
import { mercari, paypay, yahoo, satu } from "./sumber.mjs";
import { ringkas, gabung, perluDicek, catat } from "./olah.mjs";
const di = f => new URL(f, import.meta.url), W = ms => new Promise(r => setTimeout(r, ms));
const merek = JSON.parse(readFileSync(di("merek.json"))), CEK = 50;
const ulang = async f => { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k === 2) throw e; await W(2000 * (k + 1)); } };

async function dataLama() {
  if (!process.env.SITUS) return [];
  const r = await ulang(async () => { const r = await fetch(`${process.env.SITUS}data.json?t=${Date.now()}`); if (!r.ok && r.status !== 404) throw Error("data lama HTTP " + r.status); return r; });
  return r.status === 404 ? [] : (await r.json()).items;
}
const mentah = { y: [], m: [], p: [] }, gagal = new Set();
// merek yang hanya punya "kata" memakai pencarian baku: sampai habis, dengan batas halaman per kata
const BAKU = { yahoo: q => [q, { s1: "end", o1: "a" }, 5], mercari: q => [q, 4], paypay: q => [q, 3] };
const tugas = k => Object.values(merek).flatMap(m => m[k] || m.kata.map(BAKU[k]));
async function sumber(k, f) { try { await f(); } catch (e) { gagal.add(k); console.log(`::warning::${k} gagal: ${e.message}`); } }
const lama = await dataLama();
await Promise.all([
  sumber("y", async () => { for (const [q, opsi, n] of tugas("yahoo")) for (let k = 0; k < n; k++) { const j = await ulang(() => yahoo(q, { ...opsi, b: String(k * 100 + 1) })); mentah.y.push(...j.items); await W(600); if (j.items.length < 100) break; } }),
  sumber("m", async () => { for (const [q, n] of tugas("mercari")) { let tok = ""; for (let k = 0; k < n; k++) { const j = await ulang(() => mercari(q, { pageToken: tok })); mentah.m.push(...j.items); tok = j.meta.nextPageToken; await W(600); if (!tok) break; } } }),
  sumber("p", async () => { for (const [q, n] of tugas("paypay")) for (let k = 0; k < n; k++) { const j = await ulang(() => paypay(q, k * 100)); mentah.p.push(...j.items); await W(600); if (j.items.length < 100) break; } }),
]);
if (gagal.size === 3) { console.error("Semua sumber gagal, data lama dibiarkan."); process.exit(1); }
const now = Math.floor(Date.now() / 1000), baru = ringkas(mentah, merek, now), items = gabung(baru, lama, now, gagal);
const cek = {};
await Promise.all(["y", "m", "p"].filter(s => !gagal.has(s)).map(async s => {
  let salah = 0;
  for (const o of perluDicek(items, now, s, CEK)) { try { catat(o, await satu(o), now); cek[s] = (cek[s] || 0) + 1; } catch (e) { if (++salah === 3) { console.log(`::warning::cek ${s} berhenti: ${e.message}`); break; } } await W(600); }
}));
writeFileSync(di("../situs/data.json"), JSON.stringify({ at: now, merek: Object.fromEntries(Object.entries(merek).map(([k, m]) => [k, m.nama])), items }));
console.log(Object.entries(merek).map(([k, m]) => `${m.nama} ${items.filter(o => o.m.includes(k)).length}`).join(", "));
console.log(`baru ${baru.size}, lama ${lama.length}, total ${items.length}; dicek ${JSON.stringify(cek)}; sudah tutup ${items.filter(o => o.a && o.e < now).length}, terjual ${items.filter(o => o.j).length}`);

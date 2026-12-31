// The pure helpers of assets/sun-pizza.js: the cut, the saved loop, the links and the MP4 writer.
// Usage: node tools/tests/js/sun_pizza_check.mjs <repo root>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.argv[2] || ".";
const win = {};
const ctx = { window: win, console, setTimeout, clearTimeout };
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/sun-pizza.js"), "utf8"), ctx);
const P = win.SunPizza;
const same = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg || ""} ${a} != ${b}`);
const IDS = ["1700", "304", "1600", "131", "171", "193", "211", "335", "94"];
const J = { video_v: "v/joined/20261231T040251.mp4", through: "2026-12-31T04:02:51Z", slots: 288, fps: 18, cadence_s: 1200, ids: IDS, cols: 3, tile: 512 };

// The cut: n slices, repeated, once around; the turn moves every edge.
const c = P.cells(4, 2, 30);
assert.equal(c.length, 8);
same(c.map((q) => q.slice), [0, 1, 2, 3, 0, 1, 2, 3]);
near(c[0].from, Math.PI / 6); near(c[7].to - c[0].from, 2 * Math.PI);

// Drawing: each slice comes from its own tile, and its wedge lies where the position angle says.
function record(o) {
  const log = [], g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { log.push([k, ...a]); }), set: (t, k, v) => { t[k] = v; return true; } });
  P.draw(g, "film", J, { size: 1024, pick: ["304", "171"], cut: 1, turn: 0, line: 0, labels: "off", names: {}, stamp: null, ...o });
  return log;
}
let log = record({});
same(log.filter((x) => x[0] === "drawImage").map((x) => x.slice(2, 4)), [[512.5, .5], [512.5, 512.5]], "304 is tile 1, 171 is tile 4");
const arc = log.find((x) => x[0] === "arc");
near(arc[4], -Math.PI / 2, "the first slice starts at solar north (up)");
assert.ok(arc[5] < arc[4] && arc[6] === true, "and runs towards east (left)");
assert.equal(record({ pick: ["171"] }).filter((x) => x[0] === "arc").length, 1, "one slice is the whole circle");
same(record({ stamp: ["2026-12-29", "about 06:22 UTC"] }).filter((x) => x[0] === "fillText").map((x) => x[1]), ["2026-12-29", "about 06:22 UTC"]);
assert.equal(record({}).filter((x) => x[0] === "fillText").length, 0, "no stamp unless asked");
assert.equal(record({ labels: "every", cut: 3 }).filter((x) => x[0] === "fillText").length, 6);
assert.equal(record({ labels: "first", cut: 3 }).filter((x) => x[0] === "fillText").length, 2);

// A saved loop ends one step short of where it began, so it repeats without a repeated frame.
let p = P.plan({ moving: false, pick: ["304", "171"], cut: 2, spin: -18, turn: 5, slot: 7 });
assert.equal(p.fps, 30); assert.equal(p.frames.length, 300, "180 degrees at 18 a second");
near(p.frames[299].turn, 5 - 180 * 299 / 300); assert.ok(p.frames.every((f) => f.slot === 7), "the Sun stands still");
p = P.plan({ moving: true, pick: ["304", "171"], cut: 1, spin: 18, turn: 0, slots: 288, fps: 18 });
assert.equal(p.frames.length, 288); near(p.frames[287].turn, 360 * 287 / 288, "a whole number of turns over the four days");
assert.ok(P.plan({ moving: true, pick: ["304", "171"], cut: 1, spin: 0, turn: 9, slots: 3, fps: 18 }).frames.every((f) => f.turn === 9), "no spin, no turn");
p = P.plan({ moving: true, pick: ["304", "171"], cut: 1, spin: 2, turn: 0, slots: 288, fps: 18 });
near(p.frames[287].turn, 2 * 287 / 18, "a slow spin keeps its own speed over the four days");
near(P.plan({ moving: true, pick: ["304", "171"], cut: 1, spin: 20, turn: 0, slots: 288, fps: 18 }).frames[144].turn, 180, "the usual spin closes its loop");
p = P.plan({ moving: false, pick: ["171"], cut: 1, spin: 2, turn: 0, slot: 7 });
assert.equal(p.frames.length, 3600); near(p.frames[3599].turn, 360 * 3599 / 3600, "a capped loop still closes");

// Links
const link = { pick: ["304", "171"], slot: 200, spin: -20, cut: 2, turn: 359.8 };
assert.equal(P.makeLink(link), "#pizza=304-171@200&spin=-20&cut=2&turn=0");
same(P.parseLink(P.makeLink(link), IDS), { pick: ["304", "171"], slot: 200, spin: -20, cut: 2, turn: 0 });
same(P.parseLink("#pizza=171-nope-304", IDS), { pick: ["304", "171"] }, "grid order, unknown ids dropped");
same(P.parseLink("#pizza=171&cut=99&spin=9999&evil=1", IDS), { pick: ["171"], cut: 8, spin: 180 }, "clamped");
for (const bad of ["", "#171", "#stage=171@200", "#pizza=", "#pizza=nope", "#pizza=171@x", "#pizza=171&cut=<b>"]) assert.equal(P.parseLink(bad, IDS), null, bad);

// Times, and which manifests the page will draw from
assert.equal(new Date(P.slotMs(J, 287)).toISOString(), "2026-12-31T04:02:51.000Z");
assert.equal(new Date(P.slotMs(J, 0)).toISOString(), "2026-12-27T04:22:51.000Z");
same(P.stampLines(P.slotMs(J, 150)), ["2026-12-29", "about 06:22 UTC"]);
assert.equal(P.usable(J), J);
for (const bad of [null, {}, { ...J, slots: 0 }, { ...J, ids: [] }, { ...J, ids: ["171", "171"] }, { ...J, through: "soon" }, { ...J, tile: "512" }, { ...J, video_v: 3 }]) assert.equal(P.usable(bad), null);

// The MP4 writer: walk the boxes, and check that the sample offset lands on the first sample.
const samples = [{ data: Uint8Array.of(0, 0, 0, 1, 101), key: true }, { data: Uint8Array.of(0, 0, 0, 2, 65, 7), key: false }];
const file = Buffer.concat(P.mp4(samples, Uint8Array.of(1, 100, 0, 40), 1024, 1024, 30).map((x) => Buffer.from(x)));
const find = (names, from = 0, to = file.length) => {
  for (let at = from; at < to;) {
    const size = file.readUInt32BE(at), type = file.toString("latin1", at + 4, at + 8);
    assert.ok(size >= 8 && at + size <= to, "box " + type);
    if (type === names[0]) return names.length === 1 ? { at: at + 8, size } : find(names.slice(1), at + 8, at + size);
    at += size;
  }
  throw new Error("no box " + names.join("/"));
};
const stbl = ["moov", "trak", "mdia", "minf", "stbl"], mdat = find(["mdat"]);
assert.equal(file.readUInt32BE(find([...stbl, "stco"]).at + 8), mdat.at, "chunk offset");
assert.equal(file.readUInt32BE(find([...stbl, "stsz"]).at + 8), 2);
same([5, 6], [12, 16].map((o) => file.readUInt32BE(find([...stbl, "stsz"]).at + o)), "sample sizes");
same([1, 1], [4, 8].map((o) => file.readUInt32BE(find([...stbl, "stss"]).at + o)), "one key frame, the first");
assert.equal(mdat.size - 8, 11);
console.log("sun pizza: ok");

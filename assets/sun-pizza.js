/* gilly.space: sun-pizza.js, the Sun page's sun pizza: one Sun in slices, one AIA channel per slice (window.SunPizza).
   Plain script, no modules, no build. Loaded by sun.html after sun.js; it does nothing until init().

   Every slice is cut from one movie that holds the nine channels in a grid (manifest/joined.json, contracts/sun-bucket.md),
   so the slices cannot drift apart. The cut follows HelioFITS Studio's Pizza (display/Pizza.java): cell c belongs to
   slice c mod n, and angles are position angles from solar north towards east, which is counterclockwise. */
(function (root) {
  "use strict";
  const TAU = 2 * Math.PI, DEFAULT_PICK = ["304", "171", "193", "211"], MAX_CUT = 8, MAX_SPIN = 180;
  const wrap = (d) => ((d % 360) + 360) % 360;

  // ---- pure helpers (tools/tests/js/sun_pizza_check.mjs) ---------------------------------------------------------

  // Cells of n slices repeated `cut` times, turned by `turn` degrees: [{slice, from, to}] in radians of position angle.
  function cells(n, cut, turn) {
    const k = n * cut, w = TAU / k, t = turn * Math.PI / 180;
    return Array.from({ length: k }, (_, c) => ({ slice: c % n, from: t + c * w, to: t + (c + 1) * w }));
  }
  const toCanvas = (pa) => -Math.PI / 2 - pa;       // position angle to the canvas's own angle

  /* Draw one frame. src is anything drawImage takes (the joined movie); j is manifest/joined.json; o is
     {size, pick, cut, turn, line (px at 1024), labels ("off" | "first" | "every"), names, stamp (lines of text, or none)}. */
  function draw(g, src, j, o) {
    const S = o.size, c = S / 2, n = o.pick.length, all = cells(n, n > 1 ? o.cut : 1, o.turn);
    const lap = 0.75 / c;                           // each slice reaches under the next by under a pixel: no dark seam
    g.fillStyle = "#000"; g.fillRect(0, 0, S, S);
    o.pick.forEach((id, i) => {
      const at = j.ids.indexOf(id);
      if (at < 0) return;
      g.save();
      g.beginPath();
      if (n === 1) g.arc(c, c, c, 0, TAU);
      else all.filter((q) => q.slice === i).forEach((q) => {
        g.moveTo(c, c);
        g.arc(c, c, c, toCanvas(q.from), toCanvas(q.to + lap), true);
        g.closePath();
      });
      g.clip();
      // Half a source pixel in from the tile's edge, so the neighbouring tile never bleeds in.
      g.drawImage(src, (at % j.cols) * j.tile + .5, Math.floor(at / j.cols) * j.tile + .5, j.tile - 1, j.tile - 1, 0, 0, S, S);
      g.restore();
    });
    if (n > 1 && o.line > 0) {
      g.strokeStyle = "#000"; g.lineWidth = o.line * S / 1024;
      g.beginPath();
      all.forEach((q) => { const a = toCanvas(q.from); g.moveTo(c, c); g.lineTo(c + c * Math.cos(a), c + c * Math.sin(a)); });
      g.stroke();
    }
    if (o.labels !== "off") {
      const px = Math.round(S * .03);
      g.font = "600 " + px + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      g.strokeStyle = "rgba(0,0,0,.75)"; g.lineWidth = px * .28; g.fillStyle = "#fff";
      all.forEach((q, i) => {
        if (o.labels === "first" && i >= n) return;
        const a = toCanvas((q.from + q.to) / 2), t = o.names[o.pick[q.slice]] || o.pick[q.slice];
        const x = n === 1 ? c : c + c * .9 * Math.cos(a), y = n === 1 ? S - px : c + c * .9 * Math.sin(a);
        g.strokeText(t, x, y); g.fillText(t, x, y);
      });
    }
    if (o.stamp && o.stamp.length) {                // the corner outside the circle is black, so it covers no Sun
      const px = Math.round(S * .026);
      g.font = "600 " + px + "px system-ui, sans-serif"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff";
      o.stamp.forEach((t, i) => g.fillText(t, px * .6, S - px * (.6 + 1.25 * (o.stamp.length - 1 - i))));
    }
  }

  /* The frames of a saved movie, [{slot, turn}] at fps. The Sun standing still: one exact loop, the last frame one step
     short of the first, so the file repeats without a repeated frame. The Sun moving: every slot once and a whole number
     of loops, so the cut comes back to its start (a spin too slow for half a loop keeps its own speed); the Sun itself
     jumps from now to the oldest frame. */
  function plan(o) {
    const loop = 360 / (o.pick.length > 1 ? o.cut : 1), sign = o.spin < 0 ? -1 : 1, v = Math.abs(o.spin);
    if (o.moving) {
      const turns = v ? v * o.slots / o.fps / loop : 0, whole = Math.round(turns) || turns;
      return { fps: o.fps, frames: Array.from({ length: o.slots }, (_, i) => ({ slot: i, turn: o.turn + sign * whole * loop * i / o.slots })) };
    }
    const n = v ? Math.min(3600, Math.max(2, Math.round(loop / v * 30))) : 2;
    return { fps: 30, frames: Array.from({ length: n }, (_, i) => ({ slot: o.slot, turn: o.turn + (v ? sign * loop * i / n : 0) })) };
  }

  // "#pizza=304-171-193@200&spin=-20&cut=2&turn=90" to {pick, slot, spin, cut, turn}, or null. Unknown ids drop out.
  function parseLink(hash, ids) {
    const g = /^#?pizza=([A-Za-z0-9_-]+)(?:@(\d+))?((?:&[a-z]+=-?\d+)*)$/.exec(String(hash || ""));
    if (!g) return null;
    const want = g[1].split("-"), out = { pick: ids.filter((id) => want.includes(id)) };
    if (!out.pick.length) return null;
    if (g[2]) out.slot = +g[2];
    g[3].split("&").slice(1).forEach((x) => { const [k, v] = x.split("="); if (["spin", "cut", "turn"].includes(k)) out[k] = +v; });
    if ("spin" in out) out.spin = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, out.spin));
    if ("cut" in out) out.cut = Math.max(1, Math.min(MAX_CUT, out.cut));
    if ("turn" in out) out.turn = wrap(out.turn);
    return out;
  }
  function makeLink(o) {
    return "#pizza=" + o.pick.join("-") + "@" + o.slot + "&spin=" + Math.round(o.spin) + "&cut=" + o.cut + "&turn=" + Math.round(wrap(o.turn)) % 360;
  }

  // Slot k of a joined movie is (slots - 1 - k) steps before `through`, to within half a step.
  const slotMs = (j, slot) => Date.parse(j.through) - (j.slots - 1 - slot) * j.cadence_s * 1000;
  function stampLines(ms) { const t = new Date(ms).toISOString(); return [t.slice(0, 10), "about " + t.slice(11, 16) + " UTC"]; }

  // A manifest this page can draw from, or null.
  function usable(j) {
    const ok = j && typeof j.video_v === "string" && Array.isArray(j.ids) && j.ids.length > 0 && new Set(j.ids).size === j.ids.length && !isNaN(Date.parse(j.through)) &&
      ["slots", "fps", "cadence_s", "cols", "tile"].every((k) => Number.isInteger(j[k]) && j[k] > 0) && j.slots > 1;
    return ok ? j : null;
  }

  /* A plain H.264 MP4 (parts for a Blob) from whole samples, [{data: length-prefixed units, key}], and the encoder's avcC. */
  function mp4(samples, avcC, width, height, fps) {
    const enc = (s) => Uint8Array.from(s, (ch) => ch.charCodeAt(0));
    const ints = (bytes) => (...v) => { const b = new Uint8Array(v.length * bytes), d = new DataView(b.buffer); v.forEach((x, i) => (bytes === 4 ? d.setUint32(i * 4, x) : d.setUint16(i * 2, x))); return b; };
    const u32 = ints(4), u16 = ints(2);
    const cat = (parts) => { const b = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; parts.forEach((p) => { b.set(p, o); o += p.length; }); return b; };
    const box = (type, ...parts) => { const body = cat(parts); return cat([u32(body.length + 8), enc(type), body]); };
    const scale = fps * 1000, dur = samples.length * 1000, matrix = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
    const keys = samples.map((s, i) => (s.key ? i + 1 : 0)).filter(Boolean);
    const ftyp = box("ftyp", enc("isom"), u32(512), enc("isomiso2avc1mp41"));
    const moov = (offset) => box("moov",
      box("mvhd", u32(0, 0, 0, scale, dur, 0x10000), u16(0x100, 0), u32(0, 0), matrix, u32(0, 0, 0, 0, 0, 0, 2)),
      box("trak",
        box("tkhd", u32(3, 0, 0, 1, 0, dur, 0, 0), u16(0, 0, 0, 0), matrix, u32(width << 16, height << 16)),
        box("mdia",
          box("mdhd", u32(0, 0, 0, scale, dur), u16(0x55c4, 0)),
          box("hdlr", u32(0, 0), enc("vide"), u32(0, 0, 0), enc("video\0")),
          box("minf", box("vmhd", u32(1, 0, 0)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
            box("stbl",
              box("stsd", u32(0, 1), box("avc1", u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(width, height), u32(0x480000, 0x480000, 0), u16(1),
                new Uint8Array(32), u16(24, 0xffff), box("avcC", avcC))),
              box("stts", u32(0, 1, samples.length, 1000)),
              box("stss", u32(0, keys.length, ...keys)),
              box("stsc", u32(0, 1, 1, samples.length, 1)),
              box("stsz", u32(0, 0, samples.length, ...samples.map((s) => s.data.length))),
              box("stco", u32(0, 1, offset)))))));
    const head = ftyp.length + moov(0).length + 8, size = samples.reduce((a, s) => a + s.data.length, 0);
    return [ftyp, moov(head), u32(size + 8), enc("mdat"), ...samples.map((s) => s.data)];
  }

  // The joined movie's manifest, or null when there is none (it is switched on in sunback, separately), it is unusable
  // or it takes too long: the page waits for this before it opens either viewer.
  let loading = null;
  function load() {
    if (!loading) loading = Promise.race([
      fetch(SunData.u("manifest/joined.json"), { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(usable).catch(() => null),
      new Promise((ok) => setTimeout(ok, 10000, null)),
    ]);
    return loading;
  }

  // ---- the viewer ------------------------------------------------------------------------------------------------
  function createViewer() {
    const SIZE = 1024, still = () => !!(root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    const S = { pick: [], slot: 0, turn: 0, spin: 20, spinning: false, playing: false, cut: 1, line: 3, labels: "every", stamp: false };
    let j = null, names = {}, el = {}, g = null, film = null, ready = false, busy = null, raf = 0, last = 0, urlTimer = 0, blobUrl = "";

    const opts = (turn = S.turn, slot = S.slot) => ({ size: SIZE, pick: S.pick, cut: S.cut, turn, line: S.line, labels: S.labels, names, stamp: S.stamp ? stampLines(slotMs(j, slot)) : null });
    const link = () => makeLink({ ...S, spin: S.spinning ? S.spin : 0 });   // a stopped pizza is shared stopped
    const paint = () => { if (ready) draw(g, film, j, opts()); };
    const say = (t) => { el.status.textContent = t; };
    const state = () => ({ pick: S.pick.slice(), slot: S.slot, slots: j ? j.slots : 0, spin: S.spin, cut: S.cut, turn: S.turn, ms: j ? slotMs(j, S.slot) : NaN });

    function changed(user) {
      el.picks.querySelectorAll("button").forEach((b) => { const on = S.pick.includes(b.dataset.pizzaId); b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
      el.play.textContent = S.playing ? "Pause" : "Play 4 days"; el.play.setAttribute("aria-pressed", String(S.playing));
      el.spin.textContent = S.spinning ? "Stop spinning" : "Spin"; el.spin.setAttribute("aria-pressed", String(S.spinning));
      el.flip.textContent = S.spin > 0 ? "Turn clockwise" : "Turn counterclockwise";
      el.speed.value = Math.abs(S.spin); el["speed-out"].textContent = Math.abs(S.spin) + "\u00b0 a second";
      el.cut.value = S.cut; el["cut-out"].textContent = S.cut === 1 ? "once around" : S.cut + " times around";
      el.line.value = S.line; el["line-out"].textContent = S.line ? S.line + " px" : "none";
      el.canvas.setAttribute("aria-label", "The Sun in " + (S.pick.length === 1 ? "one channel: " : S.pick.length + " slices: ") + S.pick.map((id) => names[id]).join(", "));
      const one = S.pick.length === 1 ? S.pick[0] : "";
      el.info.textContent = one ? names[one] + ": " + SunData.tempText(one) : "";
      ticks();
      document.dispatchEvent(new CustomEvent("sun:pizza", { detail: state() }));
      if (!user) return;
      clearTimeout(urlTimer);
      urlTimer = setTimeout(() => { try { history.replaceState(null, "", link()); } catch (e) { /* history blocked: the link just does not update */ } }, 150);
    }
    function ticks() {
      const t = Math.round(wrap(S.turn)) % 360, ms = slotMs(j, S.slot);
      const when = "about " + new Date(ms).toLocaleString("en-US", { timeZone: "UTC", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " UTC";
      el["turn-out"].textContent = t + "\u00b0"; if (document.activeElement !== el.turn) el.turn.value = t;
      el.slot.value = S.slot; el.slot.setAttribute("aria-valuetext", when); el.time.textContent = when;
    }
    // The turn runs on the clock and the Sun on the movie, so either can stand still while the other moves.
    function frame(now) {
      raf = 0;
      if (busy) return;
      if (S.spinning) S.turn += S.spin * (last ? Math.min(.25, (now - last) / 1000) : 0);
      last = now;
      if (S.playing) S.slot = Math.min(j.slots - 1, Math.floor(film.currentTime * j.fps));
      paint(); ticks(); run();
    }
    function run() {
      if (busy || !ready) return;
      if (S.spinning || S.playing) { if (!raf) raf = requestAnimationFrame(frame); } else { last = 0; paint(); }
    }
    function heard(ev, ms = 20000) {
      return new Promise((ok, no) => {
        const end = (f, v) => { clearTimeout(t); film.removeEventListener(ev, yes); film.removeEventListener("error", bad); f(v); };
        const yes = () => end(ok), bad = () => end(no, new Error("the movie did not load"));
        const t = setTimeout(() => end(no, new Error("the movie stopped answering")), ms);
        film.addEventListener(ev, yes); film.addEventListener("error", bad);
      });
    }
    async function goTo(slot) { const p = heard("seeked"); film.currentTime = (slot + .5) / j.fps; await p; }   // mid-frame, never on a boundary

    function setPick(id) {
      if (S.pick.includes(id) && S.pick.length === 1) { say("One slice has to stay."); return; }
      S.pick = j.ids.filter((x) => (x === id ? !S.pick.includes(id) : S.pick.includes(x)));
      say(""); changed(true); paint();
    }
    function seek(slot, user) {
      S.slot = Math.max(0, Math.min(j.slots - 1, slot));
      if (ready && !busy) film.currentTime = (S.slot + .5) / j.fps;
      changed(user);
    }
    async function setPlaying(on) {
      S.playing = on && ready; last = 0;
      if (S.playing) { try { await film.play(); } catch (e) { S.playing = false; say("This browser would not start the movie."); } } else film.pause();
      changed(!on); run();
    }
    function apply(link) {                          // from #pizza= or an old #stage= link
      S.pick = link.pick.slice();
      if ("cut" in link) S.cut = link.cut;
      if ("turn" in link) S.turn = link.turn;
      if ("spin" in link && link.spin) S.spin = link.spin;
      if ("spin" in link) S.spinning = !!link.spin && !still();
      seek("slot" in link ? link.slot : j.slots - 1, false);
      last = 0; run();
    }
    function onKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || busy || /^(INPUT|SELECT)$/.test(e.target.tagName)) return;
      const step = e.shiftKey ? 12 : 1;             // 12 slots is four hours
      if (e.key === "ArrowLeft") seek(S.slot - step, true);
      else if (e.key === "ArrowRight") seek(S.slot + step, true);
      else return;
      e.preventDefault();
    }

    // ---- saving
    const fileName = (ext) => "sun-pizza-" + S.pick.join("-") + "-" + new Date(slotMs(j, S.slot)).toISOString().slice(0, 16).replace(/[-:]/g, "") + "Z." + ext;
    /* Offer the file. A computer downloads it at once. A phone gets a button: its share sheet (Save to Photos) opens only
       from a tap, and the tap that started a long encode has expired by the time the movie is ready. */
    function give(name, blob) {
      const file = new File([blob], name, { type: blob.type }), a = el.file;
      const sheet = !!(root.matchMedia && matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] }));
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      blobUrl = URL.createObjectURL(blob);
      a.href = blobUrl; a.download = name; a.hidden = false;
      a.textContent = "Save the " + (/^image/.test(blob.type) ? "picture" : "movie") + " (" + (blob.size / 1e6).toFixed(1) + " MB)";
      a.onclick = sheet ? (e) => { e.preventDefault(); navigator.share({ files: [file] }).catch((x) => { if (x && x.name !== "AbortError") say("Could not open the share sheet."); }); } : null;
      say(sheet ? "Ready. Tap the button to save it." : "Sent to your downloads.");
      if (!sheet) a.click();
    }
    async function encoderConfig(fps) {
      if (!root.VideoEncoder || !root.VideoFrame) return null;
      for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028"]) {
        const c = { codec, width: SIZE, height: SIZE, bitrate: 1e7, framerate: fps, latencyMode: "realtime", avc: { format: "avc" } };
        try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch (e) { /* try the next one */ }
      }
      return null;
    }
    async function byFrames(job, conf) {            // draws and encodes every frame, however long each one takes
      const samples = [];
      let avcC = null, broke = null, at = -1;
      const enc = new VideoEncoder({ error: (e) => { broke = e; }, output: (chunk, meta) => {
        const d = new Uint8Array(chunk.byteLength), x = meta && meta.decoderConfig && meta.decoderConfig.description;
        chunk.copyTo(d); samples.push({ data: d, key: chunk.type === "key" });
        if (x) avcC = ArrayBuffer.isView(x) ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength).slice() : new Uint8Array(x).slice();
      } });
      try {
        enc.configure(conf);
        for (let i = 0; i < job.frames.length; i++) {
          const f = job.frames[i];
          if (busy.stop) return null;
          if (broke) throw broke;
          if (f.slot !== at) { await goTo(f.slot); at = f.slot; }
          draw(g, film, j, opts(f.turn, f.slot));
          const v = new VideoFrame(el.canvas, { timestamp: Math.round(i * 1e6 / job.fps), duration: Math.round(1e6 / job.fps) });
          enc.encode(v, { keyFrame: i % 60 === 0 }); v.close();
          while (enc.encodeQueueSize > 4 && !broke) await new Promise((r) => setTimeout(r, 4));
          if (i % 6 === 0) { say("Making the movie: " + Math.round(100 * i / job.frames.length) + "%"); await new Promise((r) => setTimeout(r)); }
        }
        await enc.flush();
        if (broke) throw broke;
      } finally { if (enc.state !== "closed") enc.close(); }
      if (!avcC) throw new Error("this browser left out the movie's header");
      return new Blob(mp4(samples, avcC, SIZE, SIZE, job.fps), { type: "video/mp4" });
    }
    async function byRecording(job) {               // records the canvas as it plays, so it takes as long as the movie
      const type = ["video/mp4;codecs=avc1.640028", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
      if (!type) throw new Error("this browser cannot make a movie");
      const rec = new MediaRecorder(el.canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 1e7 }), parts = [];
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      const done = new Promise((ok) => { rec.onstop = ok; }), n = job.frames.length, first = job.frames[0], moving = job.frames[1].slot !== first.slot;
      await goTo(first.slot); draw(g, film, j, opts(first.turn, first.slot));
      rec.start(500);
      try {
        if (moving) await film.play();
        const t0 = performance.now();
        await new Promise((ok) => { const step = () => {
          const i = Math.floor((performance.now() - t0) / 1000 * job.fps);
          if (i >= n || busy.stop) { ok(); return; }
          draw(g, film, j, opts(job.frames[i].turn, moving ? Math.min(j.slots - 1, Math.floor(film.currentTime * j.fps)) : first.slot));
          say("Recording: " + Math.round(100 * i / n) + "%"); requestAnimationFrame(step); }; step(); });
      } finally { film.pause(); rec.stop(); }
      await done;
      return busy.stop ? null : new Blob(parts, { type: type.split(";")[0] });
    }
    function lock(on) {
      el.root.querySelectorAll("button, input, select").forEach((e) => { if (e !== el.stop) e.disabled = on; });
      el.stop.hidden = !on; el.root.setAttribute("aria-busy", String(on));
    }
    async function saveMovie(moving) {
      if (busy || !ready) return;
      busy = { stop: false }; cancelAnimationFrame(raf); raf = 0; film.pause(); lock(true); el.file.hidden = true;
      try {
        const job = plan({ moving, pick: S.pick, cut: S.cut, spin: moving && !S.spinning ? 0 : S.spin, turn: S.turn, slot: S.slot, slots: j.slots, fps: j.fps });
        const conf = await encoderConfig(job.fps);
        let blob = null;
        if (conf) { try { blob = await byFrames(job, conf); } catch (e) { say("Trying another way."); } }
        if (!blob && !busy.stop) {
          if (!root.MediaRecorder || !el.canvas.captureStream) throw new Error("this browser cannot make a movie");
          blob = await byRecording(job);
        }
        if (blob) give(fileName(/webm/.test(blob.type) ? "webm" : "mp4"), blob); else say("Stopped.");
      } catch (e) { say("The movie was not made: " + (e && e.message ? e.message : e) + "."); }
      // Back to where the viewer was, before the controls return: a second save would move the same movie. Closing the
      // viewer meanwhile cleared S.playing, so it stays paused.
      try { await goTo(S.slot); if (S.playing) await film.play(); } catch (e) { S.playing = false; }
      lock(false); busy = null; last = 0;
      changed(false); run();
    }

    // ids of the elements in sun.html, all "pizza-<name>"
    const PARTS = ["canvas", "film", "loading", "play", "slot", "time", "info", "picks", "spin", "flip", "speed", "speed-out", "turn", "turn-out",
      "cut", "cut-out", "line", "line-out", "labels", "stamp", "png", "loop", "days", "stop", "file", "status"];

    async function init(rootEl, manifest, labelMap, link) {
      j = manifest; names = {};
      j.ids.forEach((id) => { const c = SunData.CHANNELS[id]; names[id] = (c && c.wavelength) || labelMap[id] || id; });
      el = { root: rootEl };
      PARTS.forEach((p) => { el[p] = document.getElementById("pizza-" + p); });
      film = el.film; g = el.canvas.getContext("2d");
      el.slot.max = j.slots - 1;
      j.ids.forEach((id) => {                       // the grid runs from the cooler to the hotter channels
        const b = document.createElement("button");
        b.type = "button"; b.className = "stage-btn"; b.dataset.pizzaId = id; b.textContent = names[id];
        b.addEventListener("click", () => setPick(id));
        el.picks.appendChild(b);
      });
      el.play.addEventListener("click", () => setPlaying(!S.playing));
      el.slot.addEventListener("input", () => seek(+el.slot.value, true));
      el.spin.addEventListener("click", () => { S.spinning = !S.spinning; last = 0; changed(true); run(); });
      el.flip.addEventListener("click", () => { S.spin = -S.spin; changed(true); });
      el.speed.addEventListener("input", () => { S.spin = (S.spin < 0 ? -1 : 1) * el.speed.value; changed(true); });
      el.turn.addEventListener("input", () => { S.turn = +el.turn.value; changed(true); paint(); });
      el.cut.addEventListener("input", () => { S.cut = +el.cut.value; changed(true); paint(); });
      el.line.addEventListener("input", () => { S.line = +el.line.value; changed(true); paint(); });
      el.labels.addEventListener("change", () => { S.labels = el.labels.value; paint(); });
      el.stamp.addEventListener("change", () => { S.stamp = el.stamp.checked; paint(); });
      el.png.addEventListener("click", () => { paint(); el.canvas.toBlob((b) => { if (b) give(fileName("png"), b); else say("This browser could not make the picture."); }, "image/png"); });
      el.loop.addEventListener("click", () => saveMovie(false));
      el.days.addEventListener("click", () => saveMovie(true));
      el.stop.addEventListener("click", () => { if (busy) busy.stop = true; });
      film.addEventListener("seeked", () => { if (!busy) paint(); });
      film.addEventListener("error", () => { if (ready && !busy) { S.playing = false; changed(false); say("The movie stopped loading. Reload the page to go on."); } });
      rootEl.addEventListener("keydown", onKey);
      S.spinning = !still();
      apply(link || { pick: DEFAULT_PICK.filter((id) => j.ids.includes(id)).concat(j.ids).slice(0, Math.min(4, j.ids.length)) });
      try {
        const loaded = heard("loadeddata", 45000);
        film.crossOrigin = "anonymous";             // without it a picture of the Sun could be shown but not saved
        film.src = SunData.u(j.video_v);
        film.load();
        film.play().catch(() => {});                // a phone may load nothing until it is asked to play
        await loaded;
        film.pause();
        await goTo(S.slot);
        ready = true; el.loading.hidden = true; lock(false);
        changed(false); paint(); run();
      } catch (e) {
        film.removeAttribute("src"); film.load();
        throw e;
      }
    }
    function pause() { clearTimeout(urlTimer); S.playing = false; S.spinning = false; if (film) film.pause(); if (j) changed(false); }

    return { init, apply, pause, state, link };
  }

  root.SunPizza = { cells, draw, plan, parseLink, makeLink, slotMs, stampLines, usable, mp4, load, createViewer, DEFAULT_PICK };
})(typeof window === "undefined" ? globalThis : window);

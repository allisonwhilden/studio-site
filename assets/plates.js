/* Draws the picture above each app on the home page. Each app has its own small
   thing to play with: Heddle weaves a draft, Scrap Basket shakes out a quilt,
   Skein & Co. knits another piece, Origami Steps makes the next fold.
   A new app gets a new entry in PLATES below.
   Plain script, no libraries. Without it the page still reads fine. */
(function () {
  "use strict";

  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  // A small repeatable random source, so a picture looks the same each time it is drawn.
  function seeded(seed) {
    var s = (seed * 2654435761) % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  // Sets a canvas to a size in CSS pixels and returns a context scaled for sharp screens.
  function prepare(canvas, w, h) {
    var dpr = window.devicePixelRatio || 1;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return ctx;
  }

  // Calls frame(ms since start) each frame until it returns true. One run per picture at a time.
  function run(state, frame) {
    stop(state);
    var start = null;
    var tick = function (now) {
      if (start === null) start = now;
      state.timer = frame(now - start) ? null : requestAnimationFrame(tick);
    };
    state.timer = requestAnimationFrame(tick);
  }
  function stop(state) {
    if (state.timer) { cancelAnimationFrame(state.timer); state.timer = null; }
  }

  function inkColors() {
    var css = getComputedStyle(document.documentElement);
    return { ink: css.getPropertyValue("--ink").trim() || "#16191c", line: css.getPropertyValue("--line").trim() || "#cdccc2" };
  }

  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  /* ---------- Heddle: a weaving draft and the cloth it makes ---------- */

  // Thread colors, named for natural dyes.
  var THREADS = {
    natural: "#e9e2d0", indigo: "#27407e", madder: "#b23f35",
    weld: "#d1a02f", woad: "#0f6d80", walnut: "#4a362a"
  };
  var SHADOW = "#1f1c19"; // what shows between the threads

  // Tie-up for four shafts. Treadles 1 to 4 weave 2/2 twill. Treadles 5 and 6 weave plain cloth.
  var TIEUP = [[1, 2], [2, 3], [3, 4], [4, 1], [1, 3], [2, 4]];
  var SHAFTS = 4;

  var D = "walnut", L = "natural", T = "woad";
  var DRAFTS = [
    {
      name: "Bird’s eye twill",
      threading: [1, 2, 3, 4, 3, 2], treadling: [1, 2, 3, 4, 3, 2],
      warp: ["indigo"], weft: ["natural"]
    },
    {
      name: "Houndstooth",
      threading: [1, 2, 3, 4], treadling: [1, 2, 3, 4],
      warp: [D, D, D, D, L, L, L, L], weft: [D, D, D, D, L, L, L, L]
    },
    {
      name: "Rosepath",
      threading: [1, 2, 3, 4, 1, 4, 3, 2], treadling: [1, 2, 3, 4, 1, 4, 3, 2],
      warp: ["natural"], weft: ["madder"]
    },
    {
      name: "Log cabin",
      threading: [1, 2, 3, 4], treadling: [5, 6],
      warp: [T, L, T, L, T, L, T, L, L, T, L, T, L, T, L, T],
      weft: [T, L, T, L, T, L, T, L, L, T, L, T, L, T, L, T]
    },
    {
      name: "Herringbone",
      threading: [1, 2, 3, 4, 1, 2, 3, 4, 2, 1, 4, 3, 2, 1, 4, 3], treadling: [1, 2, 3, 4],
      warp: ["natural"], weft: ["walnut"]
    },
    {
      name: "2/2 twill",
      threading: [1, 2, 3, 4], treadling: [1, 2, 3, 4],
      warp: ["weld"], weft: ["walnut"]
    }
  ];

  function at(list, i) { return list[i % list.length]; }
  function warpIsUp(draft, x, y) {
    return TIEUP[at(draft.treadling, y) - 1].indexOf(at(draft.threading, x)) !== -1;
  }

  function grid(ctx, x0, y0, cols, rows, c, line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 0; i <= cols; i++) { ctx.moveTo(x0 + i * c + 0.5, y0); ctx.lineTo(x0 + i * c + 0.5, y0 + rows * c + 1); }
    for (var j = 0; j <= rows; j++) { ctx.moveTo(x0, y0 + j * c + 0.5); ctx.lineTo(x0 + cols * c + 1, y0 + j * c + 0.5); }
    ctx.stroke();
  }

  function mark(ctx, x, y, c, ink) {
    ctx.fillStyle = ink;
    ctx.fillRect(x + 2, y + 2, c - 3, c - 3);
  }

  function drawDraft(canvas, state, W, animate) {
    var draft = DRAFTS[state.turn % DRAFTS.length];
    var c = Math.max(9, Math.min(14, Math.floor(W / 34)));
    var treadles = TIEUP.length;
    var cols = Math.floor(W / c) - treadles - 1;
    var rows = W < 500 ? 26 : 24;
    var clothY = (SHAFTS + 1) * c + 0.5, sideX = (cols + 1) * c;
    var ctx = prepare(canvas, (cols + 1 + treadles) * c + 1, (SHAFTS + 1 + rows) * c + 1);
    var k = inkColors(), x, s, t;

    // No two handwoven threads are quite alike. Each gets its own small difference
    // in weight and shade, the same every time this draft is drawn.
    var rand = seeded(state.turn + 11);
    var warpTone = [], weftTone = [], weftGap = [];
    for (x = 0; x < cols; x++) warpTone.push((rand() - 0.5) * 0.14);
    for (var r = 0; r < rows; r++) { weftTone.push((rand() - 0.5) * 0.14); weftGap.push(0.06 + rand() * 0.09); }
    var tone = function (v) { return v > 0 ? "rgba(255,255,255," + v + ")" : "rgba(0,0,0," + (-v) + ")"; };

    // One crossing of one row: the warp thread or the weft thread on top.
    var cell = function (cx, y, dy) {
      var px = cx * c + 0.5, py = clothY + y * c + dy, gap, edge = Math.max(1, c * 0.14);
      if (warpIsUp(draft, cx, y)) {
        gap = Math.max(1, c * 0.1);
        ctx.fillStyle = THREADS[at(draft.warp, cx)];
        ctx.fillRect(px + gap, py, c - 2 * gap, c);
        ctx.fillStyle = tone(warpTone[cx]);
        ctx.fillRect(px + gap, py, c - 2 * gap, c);
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        ctx.fillRect(px + gap, py, edge, c);
        ctx.fillRect(px + c - gap - edge, py, edge, c);
      } else {
        gap = Math.max(1, c * weftGap[y]);
        ctx.fillStyle = THREADS[at(draft.weft, y)];
        ctx.fillRect(px, py + gap, c, c - 2 * gap);
        ctx.fillStyle = tone(weftTone[y]);
        ctx.fillRect(px, py + gap, c, c - 2 * gap);
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        ctx.fillRect(px, py + gap, c, edge);
        ctx.fillRect(px, py + c - gap - edge, c, edge);
      }
    };
    var row = function (y, dy) { for (var cx = 0; cx < cols; cx++) cell(cx, y, dy); };
    // Treadling, down the side: which treadle to press for this row. And the weft color.
    var treadle = function (y) {
      mark(ctx, sideX + (at(draft.treadling, y) - 1) * c, clothY - 0.5 + y * c, c, k.ink);
      ctx.fillStyle = THREADS[at(draft.weft, y)];
      ctx.fillRect(cols * c + c * 0.3, clothY + y * c + 0.5, c * 0.45, c - 1);
    };

    // Threading, along the top: which shaft each warp thread goes through. Shaft 1 is the bottom row.
    grid(ctx, 0, 0, cols, SHAFTS, c, k.line);
    for (x = 0; x < cols; x++) mark(ctx, x * c, (SHAFTS - at(draft.threading, x)) * c, c, k.ink);
    // Tie-up, in the corner: which shafts each treadle lifts.
    grid(ctx, sideX, 0, treadles, SHAFTS, c, k.line);
    for (t = 0; t < treadles; t++) for (s = 0; s < TIEUP[t].length; s++) mark(ctx, sideX + t * c, (SHAFTS - TIEUP[t][s]) * c, c, k.ink);
    // The color of each warp thread, in the gap above the cloth.
    for (x = 0; x < cols; x++) {
      ctx.fillStyle = THREADS[at(draft.warp, x)];
      ctx.fillRect(x * c + 1, SHAFTS * c + c * 0.3, c - 1, c * 0.45);
    }
    grid(ctx, sideX, clothY - 0.5, treadles, rows, c, k.line);
    ctx.fillStyle = SHADOW;
    ctx.fillRect(0, clothY - 0.5, cols * c + 1, rows * c + 1);

    var made = { name: draft.name, alt: "A weaving draft and the cloth it makes: " + draft.name + "." };
    if (!animate || still.matches) {
      stop(state);
      for (var y = 0; y < rows; y++) { row(y, 0); treadle(y); }
      return made;
    }

    // Weave it the way a person does: press the treadle, throw the shuttle across
    // (left to right, then back), beat the row into place, and now and then
    // stop to look at the cloth. No two rows take quite the same time.
    var pace = seeded(state.turn + 3), plan = [], clock = 0;
    for (var p = 0; p < rows; p++) {
      var throwMs = 55 + pace() * 60, beatMs = 28 + pace() * 30;
      var rest = pace() < 0.16 ? 150 + pace() * 130 : pace() * 26;
      plan.push({ start: clock, throwMs: throwMs, beatMs: beatMs });
      clock += throwMs + beatMs + rest;
    }
    var loose = Math.max(3, c * 0.45); // a thrown row lies a little open until it is beaten
    var done = 0, sent = 0, pressed = -1;
    run(state, function (ms) {
      while (done < rows) {
        var step = plan[done], since = ms - step.start;
        if (since < 0) break;
        if (pressed < done) { treadle(done); pressed = done; }
        var want = Math.min(cols, Math.ceil(easeInOut(Math.min(1, since / step.throwMs)) * cols));
        var leftToRight = done % 2 === 0;
        for (; sent < want; sent++) cell(leftToRight ? sent : cols - 1 - sent, done, loose);
        if (since < step.throwMs + step.beatMs) break;
        // The beat: clear the loose row and set it snug against the one before.
        ctx.fillStyle = SHADOW;
        ctx.fillRect(0, clothY + done * c, cols * c + 1, c + loose + 0.5);
        row(done, 0);
        done++;
        sent = 0;
      }
      return done >= rows;
    });
    return made;
  }

  /* ---------- Scrap Basket: scraps that fall out and fall back in ---------- */

  var SCRAPS = ["#b23f35", "#d9796a", "#f0c9b0", "#e9e2d0", "#7f2a26", "#0f6d80", "#d1a02f", "#e9e2d0"];
  var BATTING = "#ddd5c3";

  // The triangles of one layout. Each block is mirrored so every scrap repeats across the cloth.
  function quiltPieces(turn, cols, rows, s) {
    var rand = seeded(7 + turn * 101), block = [], pieces = [];
    for (var i = 0; i < 16; i++) {
      var a = Math.floor(rand() * SCRAPS.length), b = Math.floor(rand() * SCRAPS.length);
      if (SCRAPS[a] === SCRAPS[b]) b = (b + 3) % SCRAPS.length;
      block.push([SCRAPS[a], SCRAPS[b], rand() < 0.5]);
    }
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var bx = x % 8, by = y % 8, flipX = bx > 3, flipY = by > 3;
        if (flipX) bx = 7 - bx;
        if (flipY) by = 7 - by;
        var cell = block[by * 4 + bx], slash = cell[2] !== (flipX !== flipY);
        var px = x * s, py = y * s;
        // Two triangles to a square, cut corner to corner one way or the other.
        var first = slash ? [[px, py], [px + s, py], [px, py + s]] : [[px, py], [px + s, py], [px + s, py + s]];
        var second = slash ? [[px + s, py], [px + s, py + s], [px, py + s]] : [[px, py], [px + s, py + s], [px, py + s]];
        pieces.push(piece(first, cell[1], x, y, rand));
        pieces.push(piece(second, cell[0], x, y, rand));
      }
    }
    return pieces;
  }
  function piece(points, color, col, row, rand) {
    var cx = (points[0][0] + points[1][0] + points[2][0]) / 3, cy = (points[0][1] + points[1][1] + points[2][1]) / 3;
    return {
      color: color, col: col, row: row, cx: cx, cy: cy,
      shape: points.map(function (p) { return [p[0] - cx, p[1] - cy]; }),
      a: rand(), b: rand(), c: rand() // this piece's own luck: when it goes, how it spins, where it drifts
    };
  }
  function drawPiece(ctx, p, x, y, turn) {
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    ctx.beginPath();
    ctx.moveTo(p.shape[0][0], p.shape[0][1]);
    ctx.lineTo(p.shape[1][0], p.shape[1][1]);
    ctx.lineTo(p.shape[2][0], p.shape[2][1]);
    ctx.closePath();
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawQuilt(canvas, state, W, animate) {
    var cols = Math.max(8, Math.round(W / 26)), s = W / cols, rows = Math.round(cols * 0.62), H = rows * s;
    var ctx = prepare(canvas, W, H);
    var now = quiltPieces(state.turn, cols, rows, s);
    var made = { name: "Layout " + (state.turn + 1), alt: "A patchwork of triangles in reds, pinks, teal and gold." };
    var settle = function () {
      ctx.fillStyle = BATTING;
      ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < now.length; i++) drawPiece(ctx, now[i], now[i].cx, now[i].cy, 0);
    };
    if (!animate || still.matches || state.turn === 0) { stop(state); settle(); return made; }

    var before = quiltPieces(state.turn - 1, cols, rows, s);
    var G = 2600; // how hard things fall, in pixels per second per second
    var arriveFrom = 380, last = 0, i, p;
    // The old scraps let go from the bottom row up. The new ones drop in and stack from the bottom row up.
    for (i = 0; i < before.length; i++) {
      p = before[i];
      p.leave = (rows - 1 - p.row) * 16 + p.a * 240;
    }
    for (i = 0; i < now.length; i++) {
      p = now[i];
      p.drop = p.cy + s * (2 + p.b * 3);                 // how far it falls
      p.fall = Math.sqrt(2 * p.drop / G) * 1000;         // how long that takes
      p.arrive = arriveFrom + (rows - 1 - p.row) * 46 + p.a * 150;
      last = Math.max(last, p.arrive + p.fall + 320);
    }
    run(state, function (ms) {
      ctx.fillStyle = BATTING;
      ctx.fillRect(0, 0, W, H);
      var t, y;
      for (i = 0; i < before.length; i++) {
        p = before[i];
        t = (ms - p.leave) / 1000;
        if (t <= 0) { drawPiece(ctx, p, p.cx, p.cy, 0); continue; }
        y = p.cy + 0.5 * G * t * t;
        if (y - s > H) continue;
        drawPiece(ctx, p, p.cx + (p.c - 0.5) * 90 * t, y, (p.b - 0.5) * 9 * t);
      }
      for (i = 0; i < now.length; i++) {
        p = now[i];
        t = ms - p.arrive;
        if (t <= 0) continue;
        if (t < p.fall) {
          var sec = t / 1000, left = 1 - t / p.fall;
          drawPiece(ctx, p, p.cx + (p.c - 0.5) * 26 * left, p.cy - p.drop + 0.5 * G * sec * sec, (p.b - 0.5) * 1.6 * left);
        } else {
          // Landed: one small bounce, then still.
          var after = (t - p.fall) / 1000;
          var hop = after < 0.3 ? Math.abs(Math.sin(after * 21)) * 5 * Math.exp(-after * 13) : 0;
          drawPiece(ctx, p, p.cx, p.cy - hop, 0);
        }
      }
      if (ms < last) return false;
      settle();
      return true;
    });
    return made;
  }

  /* ---------- Skein & Co.: knit another piece ---------- */

  // The app's own pictures and dye colors. Each knitted thing is drawn in light gray
  // and tinted with the yarn, the same way the app does it.
  var DYES = [
    ["Madder", "#b23a30"], ["Indigo", "#2c4878"], ["Marigold", "#e8a828"], ["Moss", "#6e803e"],
    ["Rosehip", "#e26078"], ["Sea glass", "#a0d6c8"], ["Plum", "#70346e"], ["Sky", "#4696e6"],
    ["Walnut", "#684830"], ["Saffron", "#fa781e"], ["Oat", "#ece2cc"]
  ];
  var KNITS = [
    { file: "hat", name: "Hat" }, { file: "mittens", name: "Mittens" }, { file: "scarf", name: "Scarf" },
    { file: "socks", name: "Socks" }, { file: "sweater", name: "Sweater" }, { file: "toy", name: "Bunny" }
  ];
  var SHOP_PAPER = "#fff6e6", SHOP_INK = "#5a3d2b";
  var pictures = {};

  function picture(base, file, ready) {
    var key = base + file, entry = pictures[key];
    if (!entry) {
      entry = pictures[key] = { img: new Image(), loaded: false, waiting: [] };
      entry.img.onload = function () {
        entry.loaded = true;
        var waiting = entry.waiting;
        entry.waiting = [];
        for (var i = 0; i < waiting.length; i++) waiting[i]();
      };
      entry.img.src = key + ".webp";
    }
    if (ready && !entry.loaded) entry.waiting.push(ready);
    return entry.loaded ? entry.img : null;
  }

  function tinted(img, color) {
    var c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    var x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = "multiply";
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = "destination-in";
    x.drawImage(img, 0, 0);
    return c;
  }

  // What is knitted on a given turn: which thing, in which yarn, and whether it has a second color.
  function knitFor(turn) {
    var rand = seeded(turn * 13 + 5);
    var first = (turn * 4 + (turn > 0 ? Math.floor(rand() * 2) : 0)) % DYES.length;
    var second = (first + 2 + Math.floor(rand() * (DYES.length - 4))) % DYES.length;
    return { knit: KNITS[turn % KNITS.length], first: DYES[first], second: turn % 2 === 1 ? DYES[second] : null };
  }
  function knitFiles(k) { return k.second ? [k.knit.file + "-two", k.knit.file + "-two-second"] : [k.knit.file]; }

  // The finished piece as one picture, 240 by 240, or null while its files are still loading.
  function knitPicture(base, k, ready) {
    var files = knitFiles(k), imgs = [], i;
    for (i = 0; i < files.length; i++) imgs.push(picture(base, files[i], ready));
    for (i = 0; i < imgs.length; i++) if (!imgs[i]) return null;
    var c = document.createElement("canvas");
    c.width = c.height = 240;
    var x = c.getContext("2d");
    x.drawImage(tinted(imgs[0], k.first[1]), 0, 0);
    if (k.second) x.drawImage(tinted(imgs[1], k.second[1]), 0, 0);
    return c;
  }

  function drawShop(canvas, state, W, animate, plate) {
    var base = plate.el.getAttribute("data-art") || "";
    var H = Math.round(W * 0.62);
    var ctx = prepare(canvas, W, H);
    ctx.imageSmoothingQuality = "high";
    var k = knitFor(state.turn), prev = state.turn > 0 ? knitFor(state.turn - 1) : null;
    var again = function () { plate.render(animate); };
    var skeinImg = picture(base, "skein", again);
    var piece = knitPicture(base, k, again);
    var old = prev && animate ? knitPicture(base, prev, again) : null;
    var made = {
      name: k.knit.name + " in " + k.first[0] + (k.second ? " and " + k.second[0] : ""),
      alt: "A knitted " + k.knit.name.toLowerCase() + " beside a skein of yarn."
    };
    // Fetch the next piece now, so the next tap does not wait.
    var next = knitFor(state.turn + 1), nextFiles = knitFiles(next);
    for (var n = 0; n < nextFiles.length; n++) picture(base, nextFiles[n]);

    var size = Math.min(H * 0.9, 300), pieceX = W * 0.46 - size / 2, pieceY = H * 0.5 - size / 2;
    var skeinSize = size * 0.38, skeinX = W - skeinSize - W * 0.02, skeinY = H - skeinSize - H * 0.04;
    var skein = skeinImg ? tinted(skeinImg, k.first[1]) : null;

    // A needle from its knob to its point.
    var needle = function (x1, y1, x2, y2) {
      ctx.lineCap = "round";
      ctx.strokeStyle = "#8a5a2e";
      ctx.lineWidth = Math.max(4, size * 0.022);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = "#d9a866";
      ctx.lineWidth = Math.max(2, size * 0.011);
      ctx.beginPath(); ctx.moveTo(x1, y1 - 0.5); ctx.lineTo(x2, y2 - 0.5); ctx.stroke();
      ctx.fillStyle = "#8a5a2e";
      ctx.beginPath(); ctx.arc(x1, y1, Math.max(4, size * 0.026), 0, Math.PI * 2); ctx.fill();
    };

    // rowsShown: how much of the piece is knitted, from 0 to 1, bottom up.
    var scene = function (shown, rowsShown, working) {
      ctx.fillStyle = SHOP_PAPER;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(90,61,43,0.10)";
      ctx.beginPath();
      ctx.ellipse(pieceX + size / 2, pieceY + size * 0.9, size * 0.36, size * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      if (skein) ctx.drawImage(skein, skeinX, skeinY, skeinSize, skeinSize);
      if (shown && rowsShown > 0) {
        var cut = Math.round(240 * (1 - rowsShown));
        ctx.drawImage(shown, 0, cut, 240, 240 - cut, pieceX, pieceY + size * cut / 240, size, size * (240 - cut) / 240);
        if (working && skein) {
          // Two wooden needles. One holds the row. The other works across it and
          // dips with each stitch row.
          var edge = pieceY + size * cut / 240, odd = Math.round(rowsShown * 24) % 2;
          var tip = (odd ? 1 : -1) * size * 0.01, dip = odd ? size * 0.02 : 0;
          needle(pieceX + size * 0.04, edge + tip, pieceX + size * 0.84, edge - tip);
          needle(pieceX + size * 1.12, edge - size * 0.2 + dip, pieceX + size * 0.6, edge + size * 0.05 + dip);
          // The working yarn, from the skein to the row being knitted.
          ctx.strokeStyle = k.first[1];
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(skeinX + skeinSize * 0.3, skeinY + skeinSize * 0.35);
          ctx.quadraticCurveTo(skeinX - size * 0.02, pieceY + size * (cut / 240 + 0.22), pieceX + size * 0.68, pieceY + size * (cut / 240 + 0.02));
          ctx.stroke();
        }
      }
    };

    if (!animate || still.matches || !piece || !skein || (prev && !old)) {
      stop(state);
      scene(piece, 1, false);
      return made;
    }

    // Rip out the old piece, then knit the new one row by row at a knitter's uneven pace.
    var pace = seeded(state.turn + 29), rowTimes = [], clock = old ? 380 : 0, ROWS = 24;
    for (var r = 0; r < ROWS; r++) {
      clock += 34 + pace() * 40 + (pace() < 0.14 ? 110 + pace() * 90 : 0);
      rowTimes.push(clock);
    }
    // The needles hold the last row for a moment before they come out.
    var end = clock + 260;
    run(state, function (ms) {
      if (old && ms < 320) {
        scene(old, 1 - ms / 320, false);
      } else {
        var rowsDone = 0;
        while (rowsDone < ROWS && rowTimes[rowsDone] <= ms) rowsDone++;
        scene(piece, Math.max(rowsDone, 1) / ROWS, ms < end && ms >= (old ? 320 : 0));
      }
      if (ms < end) return false;
      scene(piece, 1, false);
      return true;
    });
    return made;
  }

  /* ---------- Origami Steps: one fold at a time, drawn the way origami diagrams are ---------- */

  var DESK = "#dde5e1", SHEET = "#fbfaf6", FOLD_INK = "#2a2a2c", FOLD_ARROW = "#c8402a";

  // Each model is a flat sheet and its folds, in order. A fold has a line, a corner on the
  // side that moves, and the words for the step. Every fold takes all the layers on that side.
  // "crease" folds over and comes back. Points are in a square that runs from 0 to 1.
  var MODELS = [
    { name: "Fox", color: "#e0703a", sheet: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], folds: [
      { line: [[0, 0.5], [1, 0.5]], move: [0.5, 0], text: "top corner down" },
      { line: [[0.5, 1], [0.8, 0.5]], move: [1, 0.5], text: "right corner up" },
      { line: [[0.5, 1], [0.2, 0.5]], move: [0, 0.5], text: "left corner up" },
      { line: [[0.3, 0.87], [0.7, 0.87]], move: [0.5, 1], text: "tip up for the nose" }
    ] },
    { name: "Tulip", color: "#e26078", sheet: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], folds: [
      { line: [[0, 0.5], [1, 0.5]], move: [0.5, 1], text: "bottom corner up" },
      { line: [[0.5, 0.5], [0.8, 0.3]], move: [1, 0.5], text: "right corner up" },
      { line: [[0.5, 0.5], [0.2, 0.3]], move: [0, 0.5], text: "left corner up" }
    ] },
    { name: "Plane", color: "#b9d2ea", sheet: [[0.15, 0], [0.85, 0], [0.85, 1], [0.15, 1]], folds: [
      { line: [[0.5, 0], [0.5, 1]], move: [0.15, 0.5], text: "in half and unfold", crease: true },
      { line: [[0.15, 0.35], [0.5, 0]], move: [0.15, 0], text: "left corner to the middle" },
      { line: [[0.85, 0.35], [0.5, 0]], move: [0.85, 0], text: "right corner to the middle" },
      { line: [[0.5, 0], [0.15, 0.845]], move: [0.15, 0.35], text: "left edge to the middle" },
      { line: [[0.5, 0], [0.85, 0.845]], move: [0.85, 0.35], text: "right edge to the middle" }
    ] }
  ];
  var FOLD_START = 2; // the page opens part way through the fox, which is a better picture than a blank sheet

  function mirror(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    var t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
    return [2 * (a[0] + t * dx) - p[0], 2 * (a[1] + t * dy) - p[1]];
  }
  function sideOf(p, a, b) { return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); }

  // The part of a shape on one side of a line, or null when there is none. Shapes have no dents.
  function sidePart(pts, a, b, sign) {
    var out = [], tiny = 1e-9;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length], sp = sideOf(p, a, b) * sign, sq = sideOf(q, a, b) * sign;
      if (sp >= -tiny) out.push(p);
      if ((sp > tiny && sq < -tiny) || (sp < -tiny && sq > tiny)) {
        var t = sp / (sp - sq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
    var area = 0;
    for (var j = 0; j < out.length; j++) {
      var u = out[j], v = out[(j + 1) % out.length];
      area += u[0] * v[1] - v[0] * u[1];
    }
    return Math.abs(area) > 1e-6 ? out : null;
  }

  // Splits the layers at a fold: the ones that stay, and the ones that move, bottom layer first.
  function splitAt(layers, fold) {
    var a = fold.line[0], b = fold.line[1], sign = sideOf(fold.move, a, b) > 0 ? 1 : -1, stays = [], movers = [];
    for (var i = 0; i < layers.length; i++) {
      var stay = sidePart(layers[i].pts, a, b, -sign), move = sidePart(layers[i].pts, a, b, sign);
      if (stay) stays.push({ pts: stay, up: layers[i].up });
      if (move) movers.push({ pts: move, up: layers[i].up });
    }
    return { stays: stays, movers: movers };
  }

  // The moving layers part way over. turn runs from 1 (not started) through 0 (on edge) to -1 (landed).
  // Past the half way point they show their other side, and the pile is in the opposite order.
  function turned(movers, fold, turn) {
    var out = [];
    for (var i = 0; i < movers.length; i++) {
      var pts = [];
      for (var k = 0; k < movers[i].pts.length; k++) {
        var p = movers[i].pts[k], m = mirror(p, fold.line[0], fold.line[1]);
        var mx = (p[0] + m[0]) / 2, my = (p[1] + m[1]) / 2;
        pts.push([mx + (p[0] - mx) * turn, my + (p[1] - my) * turn]);
      }
      out.push({ pts: pts, up: turn < 0 ? !movers[i].up : movers[i].up });
    }
    if (turn < 0) out.reverse();
    return out;
  }

  // The sheet after its first few folds: its layers from the bottom up, and its crease lines.
  function foldedTo(model, steps) {
    var layers = [{ pts: model.sheet, up: false }], creases = [];
    for (var i = 0; i < steps; i++) {
      var fold = model.folds[i];
      if (fold.crease) { creases.push(fold.line); continue; }
      var parts = splitAt(layers, fold);
      layers = parts.stays.concat(turned(parts.movers, fold, -1));
    }
    return { layers: layers, creases: creases };
  }

  // Where a line runs across the layers, as two end points, or null.
  function across(layers, line) {
    var a = line[0], b = line[1], lo = Infinity, hi = -Infinity;
    for (var i = 0; i < layers.length; i++) {
      var pts = layers[i].pts;
      for (var k = 0; k < pts.length; k++) {
        var p = pts[k], q = pts[(k + 1) % pts.length], sp = sideOf(p, a, b), sq = sideOf(q, a, b);
        if ((sp > 0) === (sq > 0) && Math.abs(sp) > 1e-9 && Math.abs(sq) > 1e-9) continue;
        var t = Math.abs(sp - sq) < 1e-12 ? 0 : sp / (sp - sq);
        var x = p[0] + t * (q[0] - p[0]), y = p[1] + t * (q[1] - p[1]);
        var along = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2));
        lo = Math.min(lo, along); hi = Math.max(hi, along);
      }
    }
    if (hi - lo < 1e-6) return null;
    return [[a[0] + lo * (b[0] - a[0]), a[1] + lo * (b[1] - a[1])], [a[0] + hi * (b[0] - a[0]), a[1] + hi * (b[1] - a[1])]];
  }

  // Which model and which step a turn lands on. Each model has one more stop than it has folds: the finished piece.
  function foldStop(turn) {
    var n = turn + FOLD_START, total = 0;
    for (var i = 0; i < MODELS.length; i++) total += MODELS[i].folds.length + 1;
    n = ((n % total) + total) % total;
    for (var m = 0; m < MODELS.length; m++) {
      if (n <= MODELS[m].folds.length) return { model: MODELS[m], step: n };
      n -= MODELS[m].folds.length + 1;
    }
  }

  function drawFold(canvas, state, W, animate) {
    var H = Math.round(W * 0.62);
    var ctx = prepare(canvas, W, H);
    var now = foldStop(state.turn), was = foldStop(state.turn - 1);
    var model = now.model, count = model.folds.length;
    var made = now.step < count
      ? { name: model.name + " " + (now.step + 1) + " of " + count + ": " + model.folds[now.step].text,
          alt: "An origami diagram of a " + model.name.toLowerCase() + ", step " + (now.step + 1) + " of " + count + ". A dashed line and an arrow show the next fold: " + model.folds[now.step].text + "." }
      : { name: model.name + ", folded", alt: "A folded paper " + model.name.toLowerCase() + "." };

    // A view fits the sheet, and the arrow for its next fold, into the picture.
    var viewOf = function (at) {
      var sheet = foldedTo(at.model, at.step), x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      var take = function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); };
      for (var i = 0; i < sheet.layers.length; i++) for (var k = 0; k < sheet.layers[i].pts.length; k++) take(sheet.layers[i].pts[k]);
      var next = at.model.folds[at.step];
      if (next) take(mirror(next.move, next.line[0], next.line[1]));
      var scale = Math.min((W - 56) / (x1 - x0), (H - 52) / (y1 - y0), H * 1.25);
      return { scale: scale, x: W / 2 - scale * (x0 + x1) / 2, y: H / 2 + 5 - scale * (y0 + y1) / 2 };
    };
    var blend = function (a, b, t) { return { scale: a.scale + (b.scale - a.scale) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };

    var trace = function (view, pts, dx, dy) {
      ctx.beginPath();
      for (var k = 0; k < pts.length; k++) {
        var x = view.x + pts[k][0] * view.scale + (dx || 0), y = view.y + pts[k][1] * view.scale + (dy || 0);
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath();
    };
    var paper = function (view, layers, color) {
      ctx.fillStyle = "rgba(38,52,46,0.13)";
      for (var s = 0; s < layers.length; s++) { trace(view, layers[s].pts, 0, 3); ctx.fill(); }
      ctx.lineJoin = "round";
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = FOLD_INK;
      for (var i = 0; i < layers.length; i++) {
        trace(view, layers[i].pts);
        ctx.fillStyle = layers[i].up ? color : SHEET;
        ctx.fill();
        ctx.stroke();
      }
    };
    var rule = function (view, line, dash, width, alpha) {
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.setLineDash(dash);
      ctx.lineWidth = width;
      ctx.lineCap = "butt";
      ctx.strokeStyle = FOLD_INK;
      ctx.beginPath();
      ctx.moveTo(view.x + line[0][0] * view.scale, view.y + line[0][1] * view.scale);
      ctx.lineTo(view.x + line[1][0] * view.scale, view.y + line[1][1] * view.scale);
      ctx.stroke();
      ctx.restore();
    };
    var head = function (x, y, angle, hollow) {
      var size = 8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - size * Math.cos(angle - 0.42), y - size * Math.sin(angle - 0.42));
      ctx.lineTo(x - size * Math.cos(angle + 0.42), y - size * Math.sin(angle + 0.42));
      ctx.closePath();
      ctx.fillStyle = hollow ? DESK : FOLD_ARROW;
      ctx.fill();
      ctx.stroke();
    };
    // Standard notation for the next fold: a dashed valley line and a curved arrow from the
    // corner to where it lands. A crease gets an arrow that goes and comes back.
    var notation = function (view, sheet, fold) {
      var span = across(sheet.layers, fold.line);
      if (span) {
        var dx = span[1][0] - span[0][0], dy = span[1][1] - span[0][1], reach = 0.035 / Math.sqrt(dx * dx + dy * dy);
        rule(view, [[span[0][0] - dx * reach, span[0][1] - dy * reach], [span[1][0] + dx * reach, span[1][1] + dy * reach]], [6, 4], 1.2, 1);
      }
      var from = fold.move, to = mirror(from, fold.line[0], fold.line[1]);
      var ax = view.x + from[0] * view.scale, ay = view.y + from[1] * view.scale, bx = view.x + to[0] * view.scale, by = view.y + to[1] * view.scale;
      var vx = bx - ax, vy = by - ay, length = Math.sqrt(vx * vx + vy * vy), bend = Math.min(26, length * 0.28);
      var cx = (ax + bx) / 2 - vy / length * bend, cy = (ay + by) / 2 + vx / length * bend;
      // Stop the arrow a little short of each end, so its head sits clear of the corner.
      var near = function (px, py, k) { return [px + (cx - px) * k, py + (cy - py) * k]; };
      var start = near(ax, ay, 0.1), end = near(bx, by, 0.1);
      ctx.strokeStyle = FOLD_ARROW;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(start[0], start[1]);
      ctx.quadraticCurveTo(cx, cy, end[0], end[1]);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      head(end[0], end[1], Math.atan2(end[1] - cy, end[0] - cx), false);
      if (fold.crease) head(start[0], start[1], Math.atan2(start[1] - cy, start[0] - cx), true);
    };
    // The whole picture: the desk, a bar that fills as the steps go by, the sheet and its marks.
    var scene = function (view, sheet, layers, done, fold, fade) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = DESK;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(42,42,44,0.14)";
      ctx.fillRect(14, 12, W - 28, 3);
      ctx.fillStyle = FOLD_ARROW;
      ctx.fillRect(14, 12, (W - 28) * done, 3);
      ctx.globalAlpha = fade;
      paper(view, layers, sheet.color);
      for (var i = 0; i < sheet.creases.length; i++) {
        var span = across(layers, sheet.creases[i]);
        if (span) rule(view, span, [], 0.7, 0.5);
      }
      if (fold) notation(view, { layers: layers }, fold);
      ctx.globalAlpha = 1;
    };
    var rest = function (at, done, fade, drop) {
      var sheet = foldedTo(at.model, at.step), view = viewOf(at);
      sheet.color = at.model.color;
      if (drop) view = { scale: view.scale, x: view.x, y: view.y + drop };
      scene(view, sheet, sheet.layers, done, at.model.folds[at.step] || null, fade);
    };

    if (!animate || still.matches) {
      stop(state);
      rest(now, now.step / count, 1, 0);
      return made;
    }

    if (now.step === 0) {
      // A fresh sheet: the finished piece slips away and the new sheet settles in its place.
      var oldCount = was.model.folds.length;
      run(state, function (ms) {
        var t = Math.min(1, ms / 520);
        if (t < 0.45) rest(was, 1 - t / 0.45, 1 - t / 0.45, t / 0.45 * 14);
        else rest(now, 0, (t - 0.45) / 0.55, (1 - easeOut((t - 0.45) / 0.55)) * -16);
        if (t < 1) return false;
        rest(now, 0, 1, 0);
        return true;
      });
      return made;
    }

    // One fold: the moving layers swing over the fold line and land. A crease swings back again.
    var fold = model.folds[now.step - 1], before = foldedTo(model, now.step - 1), parts = splitAt(before.layers, fold);
    var fromView = viewOf(was), toView = viewOf(now), length = fold.crease ? 900 : 620;
    before.color = model.color;
    run(state, function (ms) {
      var t = Math.min(1, ms / length), turn, view;
      if (fold.crease) {
        turn = Math.cos(Math.PI * easeInOut(t < 0.5 ? t * 2 : 2 - t * 2));
        view = fromView;
      } else {
        turn = Math.cos(Math.PI * easeInOut(t));
        view = blend(fromView, toView, easeInOut(t));
      }
      var creases = fold.crease && t > 0.5 ? before.creases.concat([fold.line]) : before.creases;
      scene(view, { color: model.color, creases: creases }, parts.stays.concat(turned(parts.movers, fold, turn)), (now.step - 1 + t) / count, null, 1);
      if (t < 1) return false;
      rest(now, now.step / count, 1, 0);
      return true;
    });
    return made;
  }

  /* ---------- Every picture on the page ---------- */

  var PLATES = { draft: drawDraft, quilt: drawQuilt, shop: drawShop, fold: drawFold };

  var plates = [];
  var nodes = document.querySelectorAll("[data-plate]");
  for (var i = 0; i < nodes.length; i++) {
    (function (el) {
      var paint = PLATES[el.getAttribute("data-plate")];
      if (!paint) return;
      var canvas = el.querySelector("canvas"), label = el.querySelector(".plate-name"), button = el.querySelector(".plate-next");
      var plate = { el: el, state: { turn: 0, timer: null }, width: 0 };
      plate.render = function (animate) {
        plate.width = el.clientWidth;
        var made = paint(canvas, plate.state, plate.width, animate, plate);
        canvas.setAttribute("aria-label", made.alt);
        if (label) label.textContent = made.name;
      };
      var next = function () { plate.state.turn++; plate.render(true); };
      if (button) { button.hidden = false; button.addEventListener("click", next); }
      canvas.addEventListener("click", next);
      el.classList.add("is-live");
      plate.render(false);
      plates.push(plate);
    })(nodes[i]);
  }

  if (plates.length) {
    var redraw = function (onlyIfResized) {
      for (var j = 0; j < plates.length; j++) {
        if (!onlyIfResized || plates[j].el.clientWidth !== plates[j].width) plates[j].render(false);
      }
    };
    var resizeTimer = null;
    window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { redraw(true); }, 150); });
    // The draft's grid is drawn in the page's ink, so redraw when light and dark swap.
    var dark = window.matchMedia("(prefers-color-scheme: dark)");
    if (dark.addEventListener) dark.addEventListener("change", function () { redraw(false); });
    if (window.MutationObserver) new MutationObserver(function () { redraw(false); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
})();

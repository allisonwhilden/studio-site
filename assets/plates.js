/* Draws the picture above each app on the home page. Each app has its own small
   thing to play with: Heddle weaves a draft, Scrap Basket shakes out a quilt,
   Skein & Co. knits another piece while the shop cat looks on.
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

  /* ---------- Skein & Co.: knit another piece, while the shop cat looks on ---------- */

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
    var sit = picture(base, "cat-sit", again), bat = picture(base, "cat-bat", again), skeinImg = picture(base, "skein", again);
    var piece = knitPicture(base, k, again);
    var old = prev && animate ? knitPicture(base, prev, again) : null;
    var made = {
      name: k.knit.name + " in " + k.first[0] + (k.second ? " and " + k.second[0] : ""),
      alt: "A knitted " + k.knit.name.toLowerCase() + " beside a skein of yarn. An orange cat peeks up from below."
    };
    // Fetch the next piece now, so the next tap does not wait.
    var next = knitFor(state.turn + 1), nextFiles = knitFiles(next);
    for (var n = 0; n < nextFiles.length; n++) picture(base, nextFiles[n]);

    var size = Math.min(H * 0.9, 300), pieceX = W * 0.56 - size / 2, pieceY = H * 0.5 - size / 2;
    var skeinSize = size * 0.38, skeinX = W - skeinSize - W * 0.02, skeinY = H - skeinSize - H * 0.04;
    var catW = Math.max(92, Math.min(150, W * 0.29)), catH = catW * 132 / 168, catX = W * 0.04;
    var skein = skeinImg ? tinted(skeinImg, k.first[1]) : null;

    // rowsShown: how much of the piece is knitted, from 0 to 1, bottom up.
    // peek: how far the cat has come up, from 0 (just the ears and eyes) to 1.
    var scene = function (shown, rowsShown, peek, batting, working) {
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
          // A wooden needle holds the row being knitted. It tips a little with each row.
          var edge = pieceY + size * cut / 240, tip = (Math.round(rowsShown * 24) % 2 ? 1 : -1) * size * 0.012;
          ctx.lineCap = "round";
          ctx.strokeStyle = "#8a5a2e";
          ctx.lineWidth = Math.max(4, size * 0.022);
          ctx.beginPath();
          ctx.moveTo(pieceX + size * 0.06, edge + tip);
          ctx.lineTo(pieceX + size * 0.97, edge - tip);
          ctx.stroke();
          ctx.strokeStyle = "#d9a866";
          ctx.lineWidth = Math.max(2, size * 0.011);
          ctx.beginPath();
          ctx.moveTo(pieceX + size * 0.07, edge + tip - 0.5);
          ctx.lineTo(pieceX + size * 0.96, edge - tip - 0.5);
          ctx.stroke();
          ctx.fillStyle = "#8a5a2e";
          ctx.beginPath();
          ctx.arc(pieceX + size * 0.06, edge + tip, Math.max(4, size * 0.024), 0, Math.PI * 2);
          ctx.fill();
          // The working yarn, from the skein to the row being knitted.
          ctx.strokeStyle = k.first[1];
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(skeinX + skeinSize * 0.3, skeinY + skeinSize * 0.35);
          ctx.quadraticCurveTo(skeinX - size * 0.05, pieceY - size * 0.02 + size * cut / 240, pieceX + size * 0.62, pieceY + size * (cut / 240 + 0.06));
          ctx.stroke();
        }
      }
      var cat = batting && bat ? bat : sit;
      if (cat) ctx.drawImage(cat, catX, H - catH * (0.46 + 0.4 * peek), catW, catH);
    };

    if (!animate || still.matches || !piece || !sit || !skein || (prev && !old)) {
      stop(state);
      scene(piece, 1, 0, false, false);
      return made;
    }

    // Rip out the old piece, then knit the new one row by row at a knitter's uneven pace.
    // The cat comes up to watch, and every third time it has a bat at the yarn.
    var pace = seeded(state.turn + 29), rowTimes = [], clock = old ? 380 : 0, ROWS = 24;
    for (var r = 0; r < ROWS; r++) {
      clock += 34 + pace() * 40 + (pace() < 0.14 ? 110 + pace() * 90 : 0);
      rowTimes.push(clock);
    }
    var knitEnd = clock, stay = knitEnd + 900, end = stay + 700;
    var batting = state.turn % 3 === 2;
    run(state, function (ms) {
      var peek = ms < 260 ? easeOut(ms / 260) : ms < stay ? 1 : Math.max(0, 1 - easeInOut((ms - stay) / 700));
      if (old && ms < 320) {
        scene(old, 1 - ms / 320, peek, false, false);
      } else {
        var rowsDone = 0;
        while (rowsDone < ROWS && rowTimes[rowsDone] <= ms) rowsDone++;
        scene(piece, rowsDone / ROWS, peek, batting && ms < stay, rowsDone < ROWS);
      }
      if (ms < end) return false;
      scene(piece, 1, 0, false, false);
      return true;
    });
    return made;
  }

  /* ---------- Every picture on the page ---------- */

  var PLATES = { draft: drawDraft, quilt: drawQuilt, shop: drawShop };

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

/* Draws the weaving draft on the home page and the cloth swatch above each app.
   Plain script, no libraries. Without it the page still reads fine. */
(function () {
  "use strict";

  // Thread colors, named for natural dyes. "ui" and "uiDark" tint links and the mark.
  var THREADS = {
    natural: { thread: "#e9e2d0" },
    indigo: { thread: "#27407e", ui: "#27407e", uiDark: "#8ea6e6" },
    madder: { thread: "#b23f35", ui: "#b23f35", uiDark: "#e58275" },
    weld: { thread: "#d1a02f", ui: "#8f6a10", uiDark: "#e0b250" },
    woad: { thread: "#0f6d80", ui: "#0f6d80", uiDark: "#6cc7d8" },
    walnut: { thread: "#4a362a", ui: "#4a362a", uiDark: "#cfab93" }
  };
  var SHADOW = "#1f1c19"; // what shows between the threads

  // Tie-up for four shafts. Treadles 1 to 4 weave 2/2 twill. Treadles 5 and 6 weave plain cloth.
  var TIEUP = [[1, 2], [2, 3], [3, 4], [4, 1], [1, 3], [2, 4]];
  var SHAFTS = 4;

  var D = "walnut", L = "natural", T = "woad";
  var DRAFTS = [
    {
      name: "Bird’s eye twill",
      note: "Threaded 1 2 3 4 3 2 and treadled the same.",
      threading: [1, 2, 3, 4, 3, 2], treadling: [1, 2, 3, 4, 3, 2],
      warp: ["indigo"], weft: ["natural"], accent: "indigo"
    },
    {
      name: "Houndstooth",
      note: "A 2/2 twill. Four dark, four light, both ways.",
      threading: [1, 2, 3, 4], treadling: [1, 2, 3, 4],
      warp: [D, D, D, D, L, L, L, L], weft: [D, D, D, D, L, L, L, L], accent: "walnut"
    },
    {
      name: "Rosepath",
      note: "Threaded 1 2 3 4 1 4 3 2 and treadled the same.",
      threading: [1, 2, 3, 4, 1, 4, 3, 2], treadling: [1, 2, 3, 4, 1, 4, 3, 2],
      warp: ["natural"], weft: ["madder"], accent: "madder"
    },
    {
      name: "Log cabin",
      note: "Plain weave. Dark and light threads take turns.",
      threading: [1, 2, 3, 4], treadling: [5, 6],
      warp: [T, L, T, L, T, L, T, L, L, T, L, T, L, T, L, T],
      weft: [T, L, T, L, T, L, T, L, L, T, L, T, L, T, L, T], accent: "woad"
    },
    {
      name: "2/2 twill",
      note: "Threaded 1 2 3 4. Each thread goes over two, under two.",
      threading: [1, 2, 3, 4], treadling: [1, 2, 3, 4],
      warp: ["weld"], weft: ["walnut"], accent: "weld"
    }
  ];
  var HERRINGBONE = {
    threading: [1, 2, 3, 4, 1, 2, 3, 4, 2, 1, 4, 3, 2, 1, 4, 3], treadling: [1, 2, 3, 4],
    warp: ["woad"], weft: ["natural"]
  };

  function at(list, i) { return list[i % list.length]; }
  function color(name) { return THREADS[name].thread; }
  function warpIsUp(draft, x, y) {
    return TIEUP[at(draft.treadling, y) - 1].indexOf(at(draft.threading, x)) !== -1;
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

  // One row of cloth: each crossing shows the warp thread or the weft thread on top.
  function drawPick(ctx, draft, x0, y0, cols, y, c) {
    var gap = Math.max(1, c * 0.1), edge = Math.max(1, c * 0.14);
    for (var x = 0; x < cols; x++) {
      var px = x0 + x * c, py = y0 + y * c;
      if (warpIsUp(draft, x, y)) {
        ctx.fillStyle = color(at(draft.warp, x));
        ctx.fillRect(px + gap, py, c - 2 * gap, c);
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        ctx.fillRect(px + gap, py, edge, c);
        ctx.fillRect(px + c - gap - edge, py, edge, c);
      } else {
        ctx.fillStyle = color(at(draft.weft, y));
        ctx.fillRect(px, py + gap, c, c - 2 * gap);
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        ctx.fillRect(px, py + gap, c, edge);
        ctx.fillRect(px, py + c - gap - edge, c, edge);
      }
    }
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

  /* The draft on the home page */

  var figure = document.getElementById("draft");
  if (figure) {
    var canvas = figure.querySelector("canvas");
    var nameEl = document.getElementById("draft-name");
    var countEl = document.getElementById("draft-count");
    var noteEl = document.getElementById("draft-note");
    var button = document.getElementById("draft-next");
    var current = 0, timer = null, lastWidth = 0;
    var still = window.matchMedia("(prefers-reduced-motion: reduce)");

    var render = function (animate) {
      var draft = DRAFTS[current];
      var W = figure.clientWidth;
      lastWidth = W;
      var c = Math.max(9, Math.min(14, Math.floor(W / 34)));
      var treadles = TIEUP.length;
      var cols = Math.floor(W / c) - treadles - 1;
      var rows = W < 600 ? 28 : 24;
      var clothY = (SHAFTS + 1) * c, sideX = (cols + 1) * c;
      var ctx = prepare(canvas, (cols + 1 + treadles) * c + 1, clothY + rows * c + 1);
      var css = getComputedStyle(document.documentElement);
      var ink = css.getPropertyValue("--ink").trim() || "#16191c";
      var line = css.getPropertyValue("--line").trim() || "#cfcfc6";
      var x, s, t;

      // Threading, along the top: which shaft each warp thread goes through. Shaft 1 is the bottom row.
      grid(ctx, 0, 0, cols, SHAFTS, c, line);
      for (x = 0; x < cols; x++) mark(ctx, x * c, (SHAFTS - at(draft.threading, x)) * c, c, ink);

      // Tie-up, in the corner: which shafts each treadle lifts.
      grid(ctx, sideX, 0, treadles, SHAFTS, c, line);
      for (t = 0; t < treadles; t++) for (s = 0; s < TIEUP[t].length; s++) mark(ctx, sideX + t * c, (SHAFTS - TIEUP[t][s]) * c, c, ink);

      // The color of each warp thread, in the gap above the cloth.
      for (x = 0; x < cols; x++) {
        ctx.fillStyle = color(at(draft.warp, x));
        ctx.fillRect(x * c + 1, SHAFTS * c + c * 0.3, c - 1, c * 0.45);
      }

      grid(ctx, sideX, clothY, treadles, rows, c, line);
      ctx.fillStyle = SHADOW;
      ctx.fillRect(0, clothY, cols * c + 1, rows * c + 1);

      var pick = function (y) {
        drawPick(ctx, draft, 0.5, clothY + 0.5, cols, y, c);
        // Treadling, down the side: which treadle to press for this row. And the weft color.
        mark(ctx, sideX + (at(draft.treadling, y) - 1) * c, clothY + y * c, c, ink);
        ctx.fillStyle = color(at(draft.weft, y));
        ctx.fillRect(cols * c + c * 0.3, clothY + y * c + 1, c * 0.45, c - 1);
      };

      if (timer) { cancelAnimationFrame(timer); timer = null; }
      if (animate && !still.matches) {
        var done = 0, start = null;
        var step = function (now) {
          if (start === null) start = now;
          var want = Math.min(rows, Math.floor((now - start) / 30) + 1);
          while (done < want) pick(done++);
          timer = done < rows ? requestAnimationFrame(step) : null;
        };
        timer = requestAnimationFrame(step);
      } else {
        for (var y = 0; y < rows; y++) pick(y);
      }

      canvas.setAttribute("aria-label", "A weaving draft and the cloth it makes: " + draft.name + ".");
      countEl.textContent = "Draft " + (current + 1) + " of " + DRAFTS.length;
      nameEl.textContent = draft.name;
      noteEl.textContent = draft.note;
      var root = document.documentElement.style;
      root.setProperty("--thread", THREADS[draft.accent].ui);
      root.setProperty("--thread-dark", THREADS[draft.accent].uiDark);
    };

    figure.classList.add("is-live");
    button.hidden = false;
    button.addEventListener("click", function () {
      current = (current + 1) % DRAFTS.length;
      render(true);
    });
    render(false);

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (figure.clientWidth !== lastWidth) render(false); }, 150);
    });
    var dark = window.matchMedia("(prefers-color-scheme: dark)");
    var redraw = function () { render(false); };
    if (dark.addEventListener) dark.addEventListener("change", redraw);
    if (window.MutationObserver) new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  /* The swatch above each app: a scrap of cloth cut with pinking shears */

  function pinked(ctx, w, h, tooth) {
    var nx = Math.max(2, Math.round(w / (tooth * 2))), ny = Math.max(2, Math.round(h / (tooth * 2)));
    var sx = w / nx, i;
    ctx.beginPath();
    ctx.moveTo(0, tooth);
    for (i = 0; i < nx; i++) { ctx.lineTo((i + 0.5) * sx, 0); ctx.lineTo((i + 1) * sx, tooth); }
    for (i = 0; i < ny; i++) { ctx.lineTo(w, tooth + (i + 0.5) * (h - 2 * tooth) / ny); ctx.lineTo(w - tooth, tooth + (i + 1) * (h - 2 * tooth) / ny); }
    for (i = nx; i > 0; i--) { ctx.lineTo((i - 0.5) * sx, h); ctx.lineTo((i - 1) * sx, h - tooth); }
    for (i = ny; i > 0; i--) { ctx.lineTo(0, tooth + (i - 0.5) * (h - 2 * tooth) / ny); ctx.lineTo(tooth, tooth + (i - 1) * (h - 2 * tooth) / ny); }
    ctx.closePath();
  }

  var SWATCHES = {
    // Woven: a herringbone twill.
    herringbone: function (ctx, w, h) {
      var c = 6;
      ctx.fillStyle = SHADOW;
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y * c < h; y++) drawPick(ctx, HERRINGBONE, 0, 0, Math.ceil(w / c), y, c);
    },
    // Pieced: half-square triangles from a scrap basket, each block mirrored into a pinwheel of four.
    quilt: function (ctx, w, h) {
      var scraps = ["#b23f35", "#d9796a", "#f0c9b0", "#e9e2d0", "#7f2a26", "#0f6d80", "#d1a02f", "#e9e2d0"];
      var s = 22, seed = 7;
      var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      var block = [];
      for (var i = 0; i < 16; i++) {
        var a = Math.floor(rand() * scraps.length), b = Math.floor(rand() * scraps.length);
        if (a === b) b = (b + 3) % scraps.length;
        block.push([scraps[a], scraps[b], rand() < 0.5]);
      }
      for (var y = 0; y * s < h; y++) {
        for (var x = 0; x * s < w; x++) {
          // Mirror every other column and row, so each scrap repeats across the cloth.
          var bx = x % 8, by = y % 8, flipX = bx > 3, flipY = by > 3;
          if (flipX) bx = 7 - bx;
          if (flipY) by = 7 - by;
          var cell = block[by * 4 + bx], slash = cell[2] !== (flipX !== flipY);
          var px = x * s, py = y * s;
          ctx.fillStyle = cell[0];
          ctx.fillRect(px, py, s, s);
          ctx.fillStyle = cell[1];
          ctx.beginPath();
          if (slash) { ctx.moveTo(px, py); ctx.lineTo(px + s, py); ctx.lineTo(px, py + s); }
          else { ctx.moveTo(px, py); ctx.lineTo(px + s, py); ctx.lineTo(px + s, py + s); }
          ctx.fill();
        }
      }
      ctx.strokeStyle = "rgba(0,0,0,0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx = 0; gx <= w; gx += s) { ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); }
      for (var gy = 0; gy <= h; gy += s) { ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); }
      ctx.stroke();
    },
    // Knitted: stockinette stitch, with a stripe. Each stitch is two leaning loops.
    knit: function (ctx, w, h) {
      var sw = 16, sh = 13;
      ctx.fillStyle = "#6f5212";
      ctx.fillRect(0, 0, w, h);
      for (var r = -1; r * sh < h; r++) {
        var stripe = r % 9 === 4 || r % 9 === 5;
        for (var k = 0; k * sw < w; k++) {
          for (var side = -1; side <= 1; side += 2) {
            ctx.beginPath();
            ctx.ellipse(k * sw + sw * (0.5 + side * 0.24), r * sh + sh * 0.6, sw * 0.2, sh * 0.72, side * -0.42, 0, Math.PI * 2);
            ctx.fillStyle = stripe ? "#e9e2d0" : "#d1a02f";
            ctx.fill();
            ctx.strokeStyle = "rgba(0,0,0,0.22)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
    }
  };

  var swatches = document.querySelectorAll("canvas[data-swatch]");
  var drawSwatches = function () {
    for (var i = 0; i < swatches.length; i++) {
      var el = swatches[i], paint = SWATCHES[el.getAttribute("data-swatch")];
      if (!paint) continue;
      var w = el.parentNode.clientWidth, h = 128;
      var ctx = prepare(el, w, h);
      ctx.save();
      pinked(ctx, w, h, 5);
      ctx.clip();
      paint(ctx, w, h);
      ctx.restore();
      el.classList.add("is-live");
    }
  };
  if (swatches.length) {
    drawSwatches();
    var swatchTimer = null;
    window.addEventListener("resize", function () { clearTimeout(swatchTimer); swatchTimer = setTimeout(drawSwatches, 150); });
  }
})();

/* Draws the picture above each app on the home page. Each app has its own small
   thing to play with: Heddle weaves a draft, Scrap Basket lays out a quilt,
   Skein & Co. knits a swatch. A new app gets a new entry in PLATES below.
   Plain script, no libraries. Without it the page still reads fine. */
(function () {
  "use strict";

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
  function color(name) { return THREADS[name]; }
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

  // Shows rows 0 to total-1 by calling paint(row), all at once or a few per frame.
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reveal(state, total, msPerRow, animate, paint) {
    if (state.timer) { cancelAnimationFrame(state.timer); state.timer = null; }
    var done = 0;
    if (!animate || still.matches) { while (done < total) paint(done++); return; }
    var start = null;
    var step = function (now) {
      if (start === null) start = now;
      var want = Math.min(total, Math.floor((now - start) / msPerRow) + 1);
      while (done < want) paint(done++);
      state.timer = done < total ? requestAnimationFrame(step) : null;
    };
    state.timer = requestAnimationFrame(step);
  }

  function inkColors() {
    var css = getComputedStyle(document.documentElement);
    return { ink: css.getPropertyValue("--ink").trim() || "#16191c", line: css.getPropertyValue("--line").trim() || "#cdccc2" };
  }

  var PLATES = {
    /* Heddle: a weaving draft and the cloth it makes. */
    draft: function (canvas, state, W, animate) {
      var draft = DRAFTS[state.turn % DRAFTS.length];
      var c = Math.max(9, Math.min(14, Math.floor(W / 34)));
      var treadles = TIEUP.length;
      var cols = Math.floor(W / c) - treadles - 1;
      var rows = W < 500 ? 26 : 24;
      var clothY = (SHAFTS + 1) * c, sideX = (cols + 1) * c;
      var ctx = prepare(canvas, (cols + 1 + treadles) * c + 1, clothY + rows * c + 1);
      var k = inkColors(), x, s, t;

      // Threading, along the top: which shaft each warp thread goes through. Shaft 1 is the bottom row.
      grid(ctx, 0, 0, cols, SHAFTS, c, k.line);
      for (x = 0; x < cols; x++) mark(ctx, x * c, (SHAFTS - at(draft.threading, x)) * c, c, k.ink);
      // Tie-up, in the corner: which shafts each treadle lifts.
      grid(ctx, sideX, 0, treadles, SHAFTS, c, k.line);
      for (t = 0; t < treadles; t++) for (s = 0; s < TIEUP[t].length; s++) mark(ctx, sideX + t * c, (SHAFTS - TIEUP[t][s]) * c, c, k.ink);
      // The color of each warp thread, in the gap above the cloth.
      for (x = 0; x < cols; x++) {
        ctx.fillStyle = color(at(draft.warp, x));
        ctx.fillRect(x * c + 1, SHAFTS * c + c * 0.3, c - 1, c * 0.45);
      }
      grid(ctx, sideX, clothY, treadles, rows, c, k.line);
      ctx.fillStyle = SHADOW;
      ctx.fillRect(0, clothY, cols * c + 1, rows * c + 1);

      reveal(state, rows, 30, animate, function (y) {
        drawPick(ctx, draft, 0.5, clothY + 0.5, cols, y, c);
        // Treadling, down the side: which treadle to press for this row. And the weft color.
        mark(ctx, sideX + (at(draft.treadling, y) - 1) * c, clothY + y * c, c, k.ink);
        ctx.fillStyle = color(at(draft.weft, y));
        ctx.fillRect(cols * c + c * 0.3, clothY + y * c + 1, c * 0.45, c - 1);
      });
      return { name: draft.name, alt: "A weaving draft and the cloth it makes: " + draft.name + "." };
    },

    /* Scrap Basket: half-square triangles, each block mirrored so every scrap repeats across the cloth. */
    quilt: function (canvas, state, W, animate) {
      var scraps = ["#b23f35", "#d9796a", "#f0c9b0", "#e9e2d0", "#7f2a26", "#0f6d80", "#d1a02f", "#e9e2d0"];
      var cols = Math.max(8, Math.round(W / 26)), s = W / cols, rows = Math.round(cols * 0.62);
      var ctx = prepare(canvas, W, rows * s);
      var seed = 7 + state.turn * 101;
      var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      var block = [];
      for (var i = 0; i < 16; i++) {
        var a = Math.floor(rand() * scraps.length), b = Math.floor(rand() * scraps.length);
        if (scraps[a] === scraps[b]) b = (b + 3) % scraps.length;
        block.push([scraps[a], scraps[b], rand() < 0.5]);
      }
      var piece = function (x, y) {
        var bx = x % 8, by = y % 8, flipX = bx > 3, flipY = by > 3;
        if (flipX) bx = 7 - bx;
        if (flipY) by = 7 - by;
        var cell = block[by * 4 + bx], slash = cell[2] !== (flipX !== flipY);
        var px = x * s, py = y * s;
        ctx.fillStyle = cell[0];
        ctx.fillRect(px, py, s + 0.5, s + 0.5);
        ctx.fillStyle = cell[1];
        ctx.beginPath();
        if (slash) { ctx.moveTo(px, py); ctx.lineTo(px + s, py); ctx.lineTo(px, py + s); }
        else { ctx.moveTo(px, py); ctx.lineTo(px + s, py); ctx.lineTo(px + s, py + s); }
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.16)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, s, s);
      };
      ctx.fillStyle = "#e9e2d0";
      ctx.fillRect(0, 0, W, rows * s);
      // Lay the pieces down along diagonals, corner to corner.
      reveal(state, cols + rows - 1, 22, animate, function (d) {
        for (var y = 0; y < rows; y++) { var x = d - y; if (x >= 0 && x < cols) piece(x, y); }
      });
      return { name: "Layout " + (state.turn + 1), alt: "A patchwork of triangles in reds, pinks, teal and gold." };
    },

    /* Skein & Co.: stockinette stitch with a stripe. Each stitch is two leaning loops. */
    knit: function (canvas, state, W, animate) {
      var yarns = [
        { name: "Weld", main: "#d1a02f", stripe: "#e9e2d0", shade: "#6f5212" },
        { name: "Madder", main: "#b23f35", stripe: "#f0c9b0", shade: "#5a1d19" },
        { name: "Woad", main: "#0f6d80", stripe: "#e9e2d0", shade: "#073640" },
        { name: "Indigo", main: "#27407e", stripe: "#d1a02f", shade: "#121d3d" }
      ];
      var yarn = yarns[state.turn % yarns.length];
      var cols = Math.max(12, Math.round(W / 17)), sw = W / cols, sh = sw * 0.8, rows = Math.round(cols * 0.62 / 0.8);
      var H = rows * sh;
      var ctx = prepare(canvas, W, H);
      ctx.fillStyle = yarn.shade;
      ctx.fillRect(0, 0, W, H);
      // Knitting grows from the bottom up, one row at a time.
      reveal(state, rows + 1, 28, animate, function (n) {
        var r = rows - 1 - n;
        var fromTop = r + 1, striped = fromTop % 9 === 4 || fromTop % 9 === 5;
        for (var k = 0; k < cols; k++) {
          for (var side = -1; side <= 1; side += 2) {
            ctx.beginPath();
            ctx.ellipse(k * sw + sw * (0.5 + side * 0.24), r * sh + sh * 0.6, sw * 0.2, sh * 0.72, side * -0.42, 0, Math.PI * 2);
            ctx.fillStyle = striped ? yarn.stripe : yarn.main;
            ctx.fill();
            ctx.strokeStyle = "rgba(0,0,0,0.22)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      });
      return { name: yarn.name, alt: "A knitted swatch in " + yarn.name.toLowerCase() + " with a stripe." };
    }
  };

  var plates = [];
  var nodes = document.querySelectorAll("[data-plate]");
  for (var i = 0; i < nodes.length; i++) {
    (function (el) {
      var paint = PLATES[el.getAttribute("data-plate")];
      if (!paint) return;
      var canvas = el.querySelector("canvas"), label = el.querySelector(".plate-name"), button = el.querySelector(".plate-next");
      var plate = { state: { turn: 0, timer: null }, width: 0 };
      plate.render = function (animate) {
        plate.width = el.clientWidth;
        var made = paint(canvas, plate.state, plate.width, animate);
        canvas.setAttribute("aria-label", made.alt);
        if (label) label.textContent = made.name;
      };
      plate.el = el;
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

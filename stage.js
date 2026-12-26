// The table: a pen drawing of the battlefield that you can turn in 3D (three.js).
// Everything is line on bare paper. The ground carries drawn contour lines and hatching, the armies
// are fine strokes standing on it, and a last pass traces an ink outline around every solid shape.
// Stage.create(host) returns { load(chapter), apply(state, animate), resetView(), setInset(bottom, top), onTouch(fn), still,
// spin(on): turn the table slowly by itself; setTarget(id): ring the unit the reader is asked to touch; onPick(fn): they touched it }.
window.Stage = (function () {
  "use strict";
  const T = window.THREE;
  const INK = "#3a2a1e", PAPER = "#f3eee3", WATER = "#3d566e";
  // Han flew red flags. Chu is drawn in indigo, everyone else in plain ink (dark) or in pencil (pale).
  const SIDE = { han: "#9c3b2b", chu: "#27405a", dark: INK, pale: "#736252" };
  // a name tag that carries one of the three leads' names is lettered in his colour (the same as in index.html)
  const TONE = { han: SIDE.han, chu: SIDE.chu, xin: "#2e6b52" };
  const CAST = (window.CAMPAIGN && window.CAMPAIGN.cast) || [];
  const tagColor = (label, fallback) => { const c = CAST.find((who) => String(label).indexOf(who.name) >= 0); return (c && TONE[c.tone]) || fallback; };
  const CLOTH = { han: "#e9c6ba", chu: "#cbd6df", dark: "#d8cfc1", pale: "#ebe5d8" };
  const FONT = '"EB Garamond", Garamond, "Palatino Linotype", Georgia, serif';
  const RAD = Math.PI / 180;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // ---------- pen on paper (2D) ----------
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const PAPER_RGB = parts(PAPER);
  // ink at a given pressure, already mixed with the paper so strokes that overlap do not blot
  function wash(hex, a) { const c = parts(hex); return `rgb(${c.map((v, i) => Math.round(PAPER_RGB[i] + (v - PAPER_RGB[i]) * a)).join(",")})`; }
  // one stroke through the points: thin where the pen lands and lifts, fuller in between
  function pen(g, pts, w, color) {
    const n = pts.length - 1;
    if (n < 1) return;
    const hop = Math.max(1, Math.round(n / 20));
    g.strokeStyle = color;
    for (let i = 0; i < n; i += hop) {
      const end = Math.min(n, i + hop), s = (i + end) / 2 / n;
      g.lineWidth = w * (0.38 + 0.62 * Math.pow(Math.sin(Math.PI * s), 0.55));
      g.beginPath(); g.moveTo(pts[i][0], pts[i][1]);
      for (let j = i + 1; j <= end; j++) g.lineTo(pts[j][0], pts[j][1]);
      g.stroke();
    }
  }
  // lettering as on an engraved map: italic, set wide
  function letter(g, text, x, y, size, color, tilt, track) {
    g.save(); g.translate(x, y); g.rotate(tilt || 0);
    g.font = `italic 500 ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = "left"; g.textBaseline = "alphabetic";
    const chars = [...text], widths = chars.map((c) => g.measureText(c).width + (track || 0));
    let cx = -(widths.reduce((a, b) => a + b, 0) - (track || 0)) / 2;
    g.strokeStyle = PAPER; g.lineWidth = size * 0.3; g.lineJoin = "round";
    const x0 = cx;
    chars.forEach((c, i) => { g.strokeText(c, cx, 0); cx += widths[i]; });
    cx = x0;
    chars.forEach((c, i) => { g.fillText(c, cx, 0); cx += widths[i]; });
    g.restore();
  }

  // ---------- drawing the ground sheet ----------
  // What a battlefield in lands.js gets to draw its own rivers, roads and names with. All in table units.
  function tools(g, px, pz, u, rnd, W, D) {
    const P = { rnd, W, D };
    const map = (pts) => pts.map(([x, z]) => [px(x), pz(z)]);
    P.line = (pts, w, a, hex) => pen(g, map(pts), (w || 2.4) * u, wash(hex || INK, a == null ? 0.85 : a));
    // points along z = f(x), or along x = f(z) when the river or road runs north to south
    P.along = (f, a, b, ns, off) => {
      const pts = [];
      for (let s = a; s <= b + 0.01; s += 0.6) {
        const d = (f(s + 0.3) - f(s - 0.3)) / 0.6, n = Math.hypot(1, d), o = off || 0;
        pts.push(ns ? [f(s) + o / n, s - (o * d) / n] : [s - (o * d) / n, f(s) + o / n]);
      }
      return pts;
    };
    // a river w wide: two banks in a sure line, and the current in a few broken ones
    P.river = (f, a, b, w, ns) => {
      [-0.5, 0.5].forEach((k) => P.line(P.along(f, a, b, ns, k * w), 3.3, 0.92));
      [-0.26, 0, 0.27].forEach((k, i) => {
        let s = a + rnd() * 3;
        while (s < b - 2) {
          const e = Math.min(b, s + 4 + rnd() * 11);
          P.line(P.along(f, s, e, ns, k * w + (rnd() - 0.5) * 0.15), 2.3, 0.78 - i * 0.06, WATER);
          s = e + 1 + rnd() * 3.5;
        }
      });
    };
    // a road: a fine broken line through the points
    P.road = (pts, dots) => {
      g.save(); g.setLineDash(dots ? [2.5 * u, 7 * u] : [11 * u, 7 * u]); g.lineWidth = (dots ? 2.8 : 2.2) * u; g.strokeStyle = wash(INK, 0.8);
      g.beginPath(); map(pts).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore();
    };
    // a name, lettered as on an engraved map, with the paper cleared behind it
    P.name = (text, x, z, size, opt) => {
      const o = opt || {};
      letter(g, text, px(x), pz(z), (size || 1.5) * 1.6 * u * 21, wash(o.water ? WATER : INK, o.a || 0.86), o.tilt || 0, (o.track == null ? 0.12 : o.track) * u * 21);
    };
    // little marks where the ground is flat: grass, or reeds in a marsh
    P.tufts = (n, ok, reeds) => {
      for (let i = 0; i < n; i++) {
        const x = (rnd() - 0.5) * (W - 3), z = (rnd() - 0.5) * (D - 3);
        if (!ok(x, z)) continue;
        const h = reeds ? 0.9 : 0.42;
        [-0.22, 0, 0.22].forEach((d, k) => P.line([[x + d, z], [x + d * (reeds ? 1.2 : 2.2), z - h * (k === 1 ? 1 : 0.72)]], 1.5, 0.5 + rnd() * 0.25));
        if (reeds) P.line([[x - 0.7, z + 0.16], [x + 0.8, z + 0.16]], 1.5, 0.6, WATER);
      }
    };
    P.cross = (x, z, r) => { P.line([[x - r, z - r], [x + r, z + r]], 2.2, 0.85); P.line([[x - r, z + r], [x + r, z - r]], 2.2, 0.85); };
    return P;
  }

  function paintTerrain(t, cw) {
    const [W, D] = t.size, ch = Math.round((cw * D) / W), u = cw / W / 21;
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
    const g = cv.getContext("2d"), rnd = seeded(11);
    const px = (x) => ((x + W / 2) / W) * cw, pz = (z) => ((z + D / 2) / D) * ch;
    const inside = (x, z) => Math.abs(x) < W / 2 - 0.3 && Math.abs(z) < D / 2 - 0.3;
    const slope = (x, z) => [t.height(x + 0.5, z) - t.height(x - 0.5, z), t.height(x, z + 0.5) - t.height(x, z - 0.5)];
    const spot = () => [-W / 2 + rnd() * W, -D / 2 + rnd() * D];
    g.fillStyle = PAPER; g.fillRect(0, 0, cw, ch);
    g.lineCap = "round"; g.lineJoin = "round";

    // form lines: long strokes that walk along the hillsides, kept apart so they never tangle
    const cell = 1.3, gw = Math.ceil(W / cell), taken = new Int16Array(gw * Math.ceil(D / cell));
    const at = (x, z) => Math.floor((x + W / 2) / cell) + gw * Math.floor((z + D / 2) / cell);
    for (let n = 0, id = 0, tries = Math.round(0.38 * W * D); n < tries; n++) {
      const [x0, z0] = spot();
      if (!inside(x0, z0) || t.height(x0, z0) < 0.8 || taken[at(x0, z0)]) continue;
      id++;
      const walk = (dir) => {
        const pts = []; let x = x0, z = z0;
        for (let s = 0; s < 230; s++) {
          const [gx, gz] = slope(x, z), m = Math.hypot(gx, gz);
          if (m < 0.04) break;
          // along the slope, drifting a touch downhill so the line flows instead of closing into a ring
          x += (dir * -gz * 0.4 - gx * 0.025) / m; z += (dir * gx * 0.4 - gz * 0.025) / m;
          if (!inside(x, z) || t.height(x, z) < 0.6) break;
          const c = taken[at(x, z)]; if (c && c !== id) break;
          pts.push([x, z]);
        }
        return pts;
      };
      const line = walk(-1).reverse().concat([[x0, z0]], walk(1));
      if (line.length < 16) continue;
      line.forEach(([x, z]) => { taken[at(x, z)] = id; });
      for (let i = 0; i < line.length - 6;) { // the pen lifts now and then
        const len = 18 + Math.floor(rnd() * 90), piece = line.slice(i, i + len).map(([x, z]) => [px(x), pz(z)]);
        if (piece.length > 5) pen(g, piece, (2.3 + rnd() * 1.2) * u, wash(INK, 0.4 + rnd() * 0.34));
        i += len + 2 + Math.floor(rnd() * 8);
      }
    }

    // hatching on the slopes that face away from the light: short parallel strokes running downhill
    const sun = [0.86, 0.5];
    for (let n = 0, tries = Math.round(0.2 * W * D); n < tries; n++) {
      const [x, z] = spot();
      if (!inside(x, z) || t.height(x, z) < 0.9) continue;
      const [gx, gz] = slope(x, z), m = Math.hypot(gx, gz);
      if (m < 0.22 || (-gx * sun[0] - gz * sun[1]) / m > -0.1 - rnd() * 0.5) continue;
      const dx = -gx / m, dz = -gz / m, len = 1.1 + Math.min(2, m * 2.2) * (0.6 + rnd() * 0.6);
      for (let k = 0, count = 3 + Math.floor(rnd() * 4); k < count; k++) {
        const ox = x - dz * k * 0.34 + (rnd() - 0.5) * 0.1, oz = z + dx * k * 0.34 + (rnd() - 0.5) * 0.1;
        const l = len * (0.7 + rnd() * 0.5), bend = (rnd() - 0.5) * 0.25;
        pen(g, [0, 0.33, 0.66, 1].map((s) => {
          const b = bend * Math.sin(Math.PI * s);
          return [px(ox + dx * l * s - dz * b), pz(oz + dz * l * s + dx * b)];
        }), (1.8 + rnd() * 0.7) * u, wash(INK, 0.42 + rnd() * 0.3));
      }
    }

    // trees: a loose scalloped crown, left open underneath, and a tick for the trunk
    for (let n = 0, tries = Math.round(0.12 * W * D); n < tries; n++) {
      const [x, z] = spot();
      if (!inside(x, z) || t.height(x, z) < 3) continue;
      if (Math.sin(x * 0.31 + 1.7) * Math.cos(z * 0.37 - 0.6) + Math.sin(x * 0.13 - z * 0.21) < 0.35) continue; // they keep to clumps
      const cx = px(x), cy = pz(z), R = (7 + rnd() * 4.5) * u, bumps = 4 + Math.floor(rnd() * 2);
      const a0 = Math.PI * 0.86 + rnd() * 0.2, span = Math.PI * 1.3;
      const edge = (a, k) => [cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * 0.86 * k];
      g.beginPath();
      for (let i = 0; i < bumps; i++) {
        const a1 = a0 + (span * i) / bumps, a2 = a0 + (span * (i + 1)) / bumps, p1 = edge(a1, 1), p2 = edge(a2, 1), b = edge((a1 + a2) / 2, 1.5);
        if (!i) g.moveTo(p1[0], p1[1]);
        g.quadraticCurveTo(b[0], b[1], p2[0], p2[1]);
      }
      g.fillStyle = PAPER; g.fill();
      g.strokeStyle = wash(INK, 0.8); g.lineWidth = 1.9 * u; g.stroke();
      g.beginPath(); g.moveTo(cx, cy + R * 0.5); g.lineTo(cx + R * 0.1, cy + R * 1.35); g.lineWidth = 1.6 * u; g.stroke();
    }

    t.paint(tools(g, px, pz, u, rnd, W, D));
    return cv;
  }

  // the cut sides of the table, from the ground down to a flat base
  function wallGeometry(t, base) {
    const [W, D] = t.size, p = [];
    const quad = (x0, z0, x1, z1) => {
      const h0 = t.height(x0, z0), h1 = t.height(x1, z1);
      p.push(x0, h0, z0, x0, base, z0, x1, base, z1, x0, h0, z0, x1, base, z1, x1, h1, z1);
    };
    for (let i = 0, n = 160; i < n; i++) {
      const a = -W / 2 + (W * i) / n, b = -W / 2 + (W * (i + 1)) / n;
      quad(a, -D / 2, b, -D / 2); quad(a, D / 2, b, D / 2);
    }
    for (let i = 0, n = 94; i < n; i++) {
      const a = -D / 2 + (D * i) / n, b = -D / 2 + (D * (i + 1)) / n;
      quad(-W / 2, a, -W / 2, b); quad(W / 2, a, W / 2, b);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    return geo;
  }

  // ---------- pen strokes in space ----------
  // Thin three-sided rods for lines, and small beads for heads. One mesh per bundle of strokes.
  function Strokes() { this.p = []; }
  Strokes.prototype.rod = function (ax, ay, az, bx, by, bz, r) {
    let dx = bx - ax, dy = by - ay, dz = bz - az;
    const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    let ux, uy, uz;
    if (Math.abs(dy) < 0.9) { ux = -dz; uy = 0; uz = dx; } else { ux = 0; uy = dz; uz = -dy; }
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    const ring = (cx, cy, cz) => [0, 1, 2].map((i) => {
      const a = (i * 2 * Math.PI) / 3, c = Math.cos(a) * r, s = Math.sin(a) * r;
      return [cx + ux * c + vx * s, cy + uy * c + vy * s, cz + uz * c + vz * s];
    });
    const A = ring(ax, ay, az), B = ring(bx, by, bz);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; this.p.push(...A[i], ...B[i], ...B[j], ...A[i], ...B[j], ...A[j]); }
  };
  Strokes.prototype.path = function (pts, r) {
    for (let i = 0; i < pts.length - 1; i++) this.rod(pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], r);
  };
  Strokes.prototype.bead = function (x, y, z, r) {
    const v = [[x + r, y, z], [x - r, y, z], [x, y + r, z], [x, y - r, z], [x, y, z + r], [x, y, z - r]];
    [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]].forEach((f) => f.forEach((i) => this.p.push(...v[i])));
  };
  Strokes.prototype.mesh = function (color) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    return new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: T.DoubleSide }));
  };

  // ---------- the armies ----------
  let MIPS = false;
  // a texture from a canvas, with the paper colour carried into its clear parts so soft edges do not darken
  function cutout(cv) {
    const w = cv.width, h = cv.height, src = cv.getContext("2d").getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, a = src[i + 3], k = Math.min(1, a / 60);
      for (let c = 0; c < 3; c++) out[o + c] = PAPER_RGB[c] + (src[i + c] - PAPER_RGB[c]) * k;
      out[o + 3] = a;
    }
    const tex = new T.DataTexture(out, w, h, T.RGBAFormat);
    tex.magFilter = T.LinearFilter; tex.minFilter = MIPS ? T.LinearMipmapLinearFilter : T.LinearFilter; tex.generateMipmaps = MIPS;
    tex.needsUpdate = true;
    return tex;
  }

  const FOOT = { infantry: [7.2, 3.2], cavalry: [6.6, 3], rider: [4.4, 2], light: [6.6, 3.4], camp: [6.4, 4.6], boats: [7.6, 4.4], city: [9.6, 9.6] };

  function man(S, x, z) { S.rod(x, 0, z, x, 1.45, z, 0.085); S.bead(x, 1.7, z, 0.2); }

  function horse(S, x, z, rnd) { // facing +x
    const k = 1.4, at = (a, y, b) => [x + a * k, y * k, z + (b || 0) * k];
    S.path([at(-0.5, 0.78), at(0.45, 0.82)], 0.13);                                   // back
    S.path([at(0.45, 0.82), at(0.72, 1.26), at(0.96, 1.12)], 0.085);                  // neck and head
    [[-0.42, -0.5], [-0.3, -0.2], [0.3, 0.22], [0.42, 0.54]].forEach(([a, b]) => S.path([at(a, 0.76), at(b, 0)], 0.045));
    S.path([at(-0.5, 0.78), at(-0.74, 0.38)], 0.036);                                 // tail
    S.path([at(-0.02, 0.86), at(-0.05, 1.5)], 0.08); S.bead(...at(-0.05, 1.66), 0.19); // rider
    S.path([at(0.12, 0.9, 0.08), at(0.34 + (rnd() - 0.5) * 0.2, 2.75, 0.08)], 0.032); // lance
  }

  // a banner on a pole, k times life size. Han hangs a tall strip of red cloth; the others fly a long pennon.
  function banner(side, up, x, z, k) {
    const H = 5.3 * k, p = [], n = 7;
    up.rod(x, 0, z, x, H, z, 0.05); up.bead(x, H + 0.16 * k, z, 0.13 * k);
    let at;
    if (side === "han") {
      up.rod(x, H - 0.12 * k, z, x + 1.05 * k, H - 0.12 * k, z, 0.04);
      at = (s, far) => [x + (far ? 1.02 * k : 0.06), H - (0.14 + 2.9 * s) * k, z + 0.13 * k * Math.sin(s * 6 + (far ? 0.8 : 0)) * s];
    } else {
      const len = (side === "chu" ? 2.7 : 1.9) * k;
      at = (s, top) => [x + 0.05 + len * s, H - (top ? 0.06 + 0.42 * s : 0.9 - 0.36 * s) * k, z + 0.24 * k * Math.sin(s * 5.2) * s];
    }
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      p.push(...at(a, true), ...at(a, false), ...at(b, false), ...at(a, true), ...at(b, false), ...at(b, true));
    }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    return new T.Mesh(geo, new T.MeshBasicMaterial({ color: CLOTH[side] || CLOTH.dark, side: T.DoubleSide, transparent: true }));
  }

  // a river boat seen from above its gunwale: a pointed hull, one thwart and a pole
  function boat(S, cx, cz, a) {
    const c = Math.cos(a), s = Math.sin(a), pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * 6.2832, lx = Math.cos(t) * 1.2, lz = Math.sin(t) * 0.4 * (1 - 0.35 * Math.cos(t) * Math.cos(t));
      pts.push([cx + lx * c - lz * s, 0.24 + 0.22 * Math.cos(t) * Math.cos(t), cz + lx * s + lz * c]);
    }
    S.path(pts, 0.055);
    S.rod(cx + 0.36 * s, 0.26, cz - 0.36 * c, cx - 0.36 * s, 0.26, cz + 0.36 * c, 0.04);
    S.rod(cx - 0.5 * c, 0.26, cz - 0.5 * s, cx - 0.9 * c, 1.7, cz - 0.9 * s, 0.03);
  }

  function labelSprite(text, color) {
    const cv = document.createElement("canvas"), g = cv.getContext("2d"), font = `italic 600 60px ${FONT}`;
    g.font = font;
    cv.width = Math.ceil(g.measureText(text).width) + 40; cv.height = 84;
    g.font = font; g.textBaseline = "alphabetic"; g.lineJoin = "round";
    g.strokeStyle = PAPER; g.lineWidth = 12; g.strokeText(text, 20, 60);
    g.fillStyle = color; g.fillText(text, 20, 60);
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: cutout(cv), transparent: true, depthTest: false, depthWrite: false }));
    sprite.center.set(0.5, 0);
    sprite.userData.ratio = cv.width / cv.height;
    sprite.renderOrder = 3;
    return sprite;
  }

  function makeUnit(def, index) {
    const rnd = seeded(index * 97 + 13), color = def.kind === "flood" ? WATER : SIDE[def.side] || INK;
    const body = new T.Group(), up = new Strokes(), down = new Strokes(), solids = [];
    const [w, d] = FOOT[def.kind] || [8, 8];
    const solid = (m) => { body.add(m); solids.push(m); return m; };
    let tall = 5.8, flag = 0; // flag: how big a banner the unit carries, 0 for none
    // a fallen man: a stroke on the ground, wherever he dropped
    const lie = (x, z) => {
      const a = rnd() * 6.28, x1 = x + Math.cos(a) * 1.4, z1 = z + Math.sin(a) * 1.4;
      down.rod(x, 0.09, z, x1, 0.09, z1, 0.085); down.bead(x1, 0.14, z1, 0.19);
    };
    const drop = (x, z, len) => { const a = rnd() * 6.28; down.rod(x, 0.06, z, x + Math.cos(a) * len, 0.06, z + Math.sin(a) * len, 0.036); };

    if (def.kind === "infantry") {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
        const x = (i - 3.5) * 0.9 + (rnd() - 0.5) * 0.2, z = (j - 1.5) * 0.8 + (rnd() - 0.5) * 0.2;
        man(up, x, z);
        if ((i + j) % 2 === 0) {
          const tx = x + 0.2 + (rnd() - 0.5) * 0.4, ty = 3.1 + rnd() * 0.7, tz = z + (rnd() - 0.5) * 0.3;
          up.rod(x + 0.2, 0.4, z, tx, ty, tz, 0.036);                          // his halberd
          up.rod(tx - 0.03, ty - 0.36, tz, tx + 0.3, ty - 0.22, tz, 0.034);    // and its blade
          drop(x, z, 2.8);
        }
        lie(x + (rnd() - 0.5) * 1.3, z + (rnd() - 0.5) * 1.8);
      }
      flag = 1;
    } else if (def.kind === "light") {
      flag = 1;
      for (let n = 0; n < 14; n++) {
        const x = (rnd() - 0.5) * w, z = (rnd() - 0.5) * d;
        man(up, x, z);
        up.rod(x, 1.2, z, x + 0.42, 1.85 + rnd() * 0.25, z + (rnd() - 0.5) * 0.4, 0.04); // the sling arm
        lie(x, z);
      }
    } else if (def.kind === "cavalry" || def.kind === "rider") {
      const spots = def.kind === "rider" ? [[-1.1, -0.2], [1.1, 0.3]]
        : [0, 1, 2, 3, 4, 5].map((n) => [((n % 3) - 1) * 2.2, (Math.floor(n / 3) - 0.5) * 1.5]);
      spots.forEach(([a, b]) => {
        const x = a + (rnd() - 0.5) * 0.3, z = b + (rnd() - 0.5) * 0.2;
        horse(up, x, z, rnd);
        lie(x, z); drop(x, z, 1.8); drop(x, z, 3);
      });
      flag = def.kind === "rider" ? 0.8 : 1;
    } else if (def.kind === "city") { // rammed-earth walls, a tower at each corner, the gate facing south
      const R = 4.2, hW = 1.5, th = 0.8;
      const box = (bw, bh, bd, x, z) => {
        const m = solid(new T.Mesh(new T.BoxGeometry(bw, bh, bd), new T.MeshBasicMaterial({ color: PAPER, transparent: true })));
        m.position.set(x, bh / 2, z);
      };
      box(2 * R + th, hW, th, 0, -R); box(2 * R + th, hW, th, 0, R);
      box(th, hW, 2 * R - th, -R, 0); box(th, hW, 2 * R - th, R, 0);
      [[-R, -R], [R, -R], [-R, R], [R, R]].forEach(([x, z]) => box(1.3, hW + 0.7, 1.3, x, z));
      box(2.1, hW + 1.1, 1.3, 0, R);
      up.path([[-1.6, hW + 1.1, R], [0, hW + 1.95, R], [1.6, hW + 1.1, R]], 0.05);                       // the gate tower's roof
      up.path([[-0.42, 0, R + 0.68], [-0.42, 1, R + 0.68], [0.42, 1, R + 0.68], [0.42, 0, R + 0.68]], 0.04); // the gate
      for (let i = -5; i <= 5; i++) {                                                                      // battlements
        if (Math.abs(i) > 1) up.rod(i * 0.68, hW, R + 0.42, i * 0.68, hW + 0.3, R + 0.42, 0.04);
        up.rod(R + 0.42, hW, i * 0.68, R + 0.42, hW + 0.3, i * 0.68, 0.04);
      }
      for (let i = 0; i < 8; i++) {                                                                        // roofs inside
        const x = (rnd() - 0.5) * 5.8, z = (rnd() - 0.5) * 5.8, s = 0.5 + rnd() * 0.4;
        up.path([[x - s, 0, z], [x - s, 0.55, z], [x, 0.55 + s * 0.8, z], [x + s, 0.55, z], [x + s, 0, z]], 0.04);
      }
      tall = 3.8;
    } else if (def.kind === "boats") {
      [[-2.7, -0.5], [-0.9, 0.7], [0.9, -0.6], [2.7, 0.5], [0.1, 1.9]].forEach(([x, z]) => {
        const a = (rnd() - 0.5) * 0.7;
        boat(up, x, z, a);
        // sunk: its stern in the air and a ring or two on the water
        down.rod(x, 0.05, z, x + 0.55 * Math.cos(a), 0.8, z + 0.55 * Math.sin(a), 0.06);
        [0.7, 1.15].forEach((r) => {
          const pts = [];
          for (let i = 0; i <= 8; i++) { const t = 0.4 + (i / 8) * 4.2; pts.push([x + Math.cos(t) * r, 0.05, z + Math.sin(t) * r * 0.6]); }
          down.path(pts, 0.035);
        });
      });
      tall = 2;
    } else if (def.kind === "dam") { // sacks of sand, piled across the river
      for (let r = 0; r < 3; r++) for (let i = 0; i < 13 - r; i++) {
        const x = (i - (12 - r) / 2) * 0.62 + (rnd() - 0.5) * 0.08, z = (rnd() - 0.5) * (0.9 - r * 0.3);
        up.bead(x, 0.26 + r * 0.42, z, 0.31);
        if (rnd() < 0.3) down.bead(x + (rnd() - 0.5) * 2, 0.14, z - 1 - rnd() * 5, 0.25); // washed downstream
      }
      [-4.1, 4.1].forEach((x) => up.rod(x, 0, 0, x, 1.6, 0, 0.05));
      tall = 2.2;
    } else if (def.kind === "flood") { // the head of a river in spate, running north
      for (let j = 0; j < 8; j++) {
        const z = -4.5 + j * 1.25, half = 2.6 - 0.3 * Math.abs(Math.sin(j * 1.9)), ph = rnd() * 6, pts = [];
        for (let i = 0; i <= 10; i++) pts.push([-half + (2 * half * i) / 10, 0.36 + 0.17 * Math.sin(i * 1.7 + ph), z + 0.32 * Math.sin(i * 1.1 + ph)]);
        up.path(pts, j < 3 ? 0.085 : 0.055);
      }
      for (let i = 0; i < 10; i++) { const x = (rnd() - 0.5) * 5; up.rod(x, 0.4, -4.8, x + (rnd() - 0.5) * 0.5, 0.9 + rnd() * 0.6, -5.5 - rnd() * 0.5, 0.032); }
      tall = 2;
    } else { // a camp: a few tents under their flags
      [[-2.1, 0.6, 1], [0.4, -1.1, 1.15], [2.3, 1, 0.95], [-0.2, 1.9, 0.85]].forEach(([x, z, k]) => {
        const r = 1.5 * k, h = 2.2 * k;
        const tent = new T.Mesh(new T.ConeGeometry(r * 0.97, h, 4, 1, true), new T.MeshBasicMaterial({ color: PAPER, side: T.DoubleSide, transparent: true }));
        tent.position.set(x, h / 2, z); tent.rotation.y = Math.PI / 4;
        solid(tent);
        const corners = [[r, 0], [0, r], [-r, 0], [0, -r]].map(([a, b]) => [x + a, 0.02, z + b]);
        corners.forEach((c, i) => { up.rod(x, h, z, c[0], c[1], c[2], 0.045); const n = corners[(i + 1) % 4]; up.rod(c[0], c[1], c[2], n[0], n[1], n[2], 0.04); });
        up.rod(x + r * 0.5, 0.02, z + r * 0.5, x + r * 0.22, h * 0.56, z + r * 0.22, 0.034); // the door flap
      });
      [[-3.3, -0.9], [1.9, -2.3], [3.6, 2.2]].forEach(([x, z]) => solid(banner(def.side, up, x, z, 0.66)));
      tall = 3.9;
    }
    if (flag) solid(banner(def.side, up, 0, 0, flag));

    const upMesh = up.mesh(color), downMesh = down.mesh(color);
    body.add(upMesh, downMesh);
    body.matrixAutoUpdate = false;
    const group = new T.Group(); group.add(body); group.visible = false;
    const tag = tagColor(def.label, color);
    const label = labelSprite(def.label, tag);
    const lead = new T.Line(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 0, 1, 0], 3)),
      new T.LineBasicMaterial({ color: tag, transparent: true, depthTest: false }));
    lead.renderOrder = 2; lead.frustumCulled = false;
    // soldiers, tents and boats are drawn larger than life so they read on a small screen; walls and water are not
    const big = /city|dam|flood/.test(def.kind) ? 1 : 1.25;
    return { id: def.id, named: !!def.label, group, body, upMesh, downMesh, solids, label, lead, tall: tall * big, big, index,
      reach: (Math.hypot(w, d) / 2) * 1.05 * big, // how far out a ring must lie to go round it
      cur: { x: 0, z: 0, rot: 0, op: 0, down: 0 }, from: null, to: null };
  }

  function mistTexture(seed) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 256;
    const g = cv.getContext("2d"), grad = g.createRadialGradient(128, 128, 8, 128, 128, 124), c = PAPER_RGB.join(","), rnd = seeded(seed);
    grad.addColorStop(0, `rgba(${c},.97)`); grad.addColorStop(0.55, `rgba(${c},.62)`); grad.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    // a line or two, the way a pen suggests cloud
    g.strokeStyle = "rgba(61,86,110,.4)"; g.lineWidth = 1.6; g.lineCap = "round";
    for (let i = 0; i < 2; i++) {
      const x = 46 + rnd() * 60, y = 96 + rnd() * 64, w = 60 + rnd() * 60;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y - 14, x + w * 0.65, y + 12, x + w, y - 5); g.stroke();
    }
    return cutout(cv);
  }

  // ---------- the inking pass ----------
  // The scene is drawn off screen first. This pass copies it to the page and adds a pen line wherever
  // the surface breaks in depth: the outline of the table, each ridge that hides what is behind it,
  // every tent and standard. The line wavers slightly and is redrawn a few times a second.
  const INKER = {
    vertex: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragment: `
      precision highp float;
      uniform sampler2D tColor; uniform sampler2D tDepth;
      uniform vec2 texel; uniform vec2 res;
      uniform float near; uniform float far; uniform float seed;
      uniform vec3 ink;
      varying vec2 vUv;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float raw(vec2 uv) { return texture2D(tDepth, uv).x; }
      // how sharply the surface breaks here. Stored depth is flat across any plane, however steeply it is seen,
      // so its second difference is zero on smooth ground and large at an edge.
      float edge(vec2 uv) {
        vec2 o = texel;
        float c = raw(uv);
        float k = abs(raw(uv - vec2(o.x, 0.0)) + raw(uv + vec2(o.x, 0.0)) - 2.0 * c) + abs(raw(uv - vec2(0.0, o.y)) + raw(uv + vec2(0.0, o.y)) - 2.0 * c);
        float z = near * far / (far - c * (far - near));
        return smoothstep(0.004, 0.012, k * z * (far - near) / (near * far));
      }
      void main() {
        vec2 p = vUv * res;
        vec2 shake = vec2(vnoise(p / 40.0 + seed * 7.3), vnoise(p / 40.0 + 31.7 - seed * 5.1)) - 0.5;
        vec2 uv = vUv + shake * 2.2 / res;
        float e = 0.0;
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          e += edge(uv + (vec2(mod(fi, 2.0), floor(fi / 2.0)) - 0.5) * texel);
        }
        e *= 0.25;
        float press = vnoise(p / 26.0 + seed * 3.1 + 11.0);            // the pen presses and lifts
        e *= 0.2 + 0.8 * smoothstep(0.2, 0.55, press);
        float tooth = hash(floor(p * 1.5));                              // the grain of the paper
        vec3 col = texture2D(tColor, uv).rgb * (1.0 - 0.022 * tooth);
        gl_FragColor = vec4(mix(col, ink, e * (0.7 + 0.2 * tooth)), 1.0);
      }`,
  };

  // ---------- the stage ----------
  function create(host) {
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: false, alpha: false }); } catch (err) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(new T.Color(PAPER), 1);
    host.append(renderer.domElement);
    MIPS = renderer.capabilities.isWebGL2;

    const scene = new T.Scene(), over = new T.Scene(); // over: names and mist, laid on after the inking
    const camera = new T.PerspectiveCamera(38, 1, 4, 1800);
    const controls = new T.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.09;
    controls.maxPolarAngle = Math.PI * 0.47; controls.minDistance = 28; controls.maxDistance = 560;

    let post = null;
    if (renderer.capabilities.isWebGL2 || renderer.extensions.get("WEBGL_depth_texture")) {
      const rt = new T.WebGLRenderTarget(2, 2, { minFilter: T.LinearFilter, magFilter: T.LinearFilter });
      rt.depthTexture = new T.DepthTexture(2, 2, T.UnsignedIntType);
      const mat = new T.ShaderMaterial({
        uniforms: {
          tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture },
          texel: { value: new T.Vector2(1, 1) }, res: { value: new T.Vector2(1, 1) },
          near: { value: camera.near }, far: { value: camera.far }, seed: { value: 0 }, ink: { value: new T.Color(INK) },
        },
        vertexShader: INKER.vertex, fragmentShader: INKER.fragment, depthTest: false, depthWrite: false,
      });
      const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
      const ps = new T.Scene(); ps.add(quad);
      post = { rt, mat, scene: ps, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
    }

    const board = new T.Group(); scene.add(board);
    let terrain = null, units = [], mist = null, homeCam = null;
    let trans = null, camFly = null, dirty = true, reink = false, inset = 0, insetTo = 0, width = 1, height = 1, autoCam = null;
    let edge = { bottom: 0, top: 0 };
    // the share of the page left for the drawing, between the title and the caption
    const room = () => Math.max(0.3, 1 - (edge.bottom + edge.top) / Math.max(1, height));

    function size() {
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      width = r.width; height = r.height;
      renderer.setSize(width, height, false);
      if (post) {
        // drawn at twice the page size so thin strokes stay smooth, within reason on very large screens
        const k = 2 * Math.min(1, Math.sqrt(7.5e6 / (width * height * 4)));
        const w = Math.round(width * k), h = Math.round(height * k);
        post.rt.setSize(w, h);
        post.mat.uniforms.texel.value.set(1 / w, 1 / h);
        post.mat.uniforms.res.value.set(width, height);
      }
      camera.aspect = width / height;
      // slide the picture so the table sits between the title and the caption
      camera.setViewOffset(width, height, 0, Math.round(inset), width, height);
      camera.updateProjectionMatrix();
      if (autoCam) flyCam(autoCam, 0);
      dirty = true;
    }
    new ResizeObserver(size).observe(host);

    function pose(cue) {
      // cues are written for a wide, empty window: back off when it is tall, or when the caption takes much of it
      const d = cue.dist * Math.max(1, 1.6 / camera.aspect, 0.7 / room()), el = cue.el * RAD, az = cue.az * RAD;
      const target = new T.Vector3(cue.look[0], 0, cue.look[1]);
      return { target, position: new T.Vector3(target.x + d * Math.sin(az) * Math.cos(el), d * Math.sin(el), target.z + d * Math.cos(az) * Math.cos(el)) };
    }
    function flyCam(cue, ms) {
      const to = pose(cue);
      autoCam = cue;
      if (!ms) { camera.position.copy(to.position); controls.target.copy(to.target); camFly = null; dirty = true; return; }
      camFly = { t0: performance.now(), ms, p0: camera.position.clone(), q0: controls.target.clone(), to };
    }
    const touchers = [];
    controls.addEventListener("start", () => { camFly = null; autoCam = null; touchers.forEach((fn) => fn()); });

    const turn = new T.Matrix4(), lean = new T.Matrix4(), grow = new T.Matrix4();
    function place(u) {
      const c = u.cur, h = (x, z) => Math.max(0, terrain.height(x, z));
      u.group.visible = c.op > 0.01;
      u.group.position.set(c.x, h(c.x, c.z), c.z);
      // stand the unit on the slope: the ground under it tilts, the men stay upright
      const sx = Math.max(-0.8, Math.min(0.8, (h(c.x + 1.4, c.z) - h(c.x - 1.4, c.z)) / 2.8));
      const sz = Math.max(-0.8, Math.min(0.8, (h(c.x, c.z + 1.4) - h(c.x, c.z - 1.4)) / 2.8));
      turn.makeRotationY(c.rot); lean.set(1, 0, 0, 0, sx, 1, sz, 0, 0, 0, 1, 0, 0, 0, 0, 1);
      u.body.matrix.multiplyMatrices(lean, turn).multiply(grow.makeScale(u.big, u.big, u.big)); u.body.matrixWorldNeedsUpdate = true;
      const standing = c.op * (1 - c.down), fallen = c.op * c.down;
      u.upMesh.material.opacity = standing; u.upMesh.visible = standing > 0.01;
      u.downMesh.material.opacity = fallen; u.downMesh.visible = fallen > 0.01;
      u.solids.forEach((m) => { m.material.opacity = standing; m.visible = standing > 0.01; m.material.depthWrite = standing > 0.85; });
      u.label.material.opacity = Math.min(1, c.op * 1.15); u.lead.material.opacity = c.op * 0.6;
      u.label.visible = u.lead.visible = u.group.visible && !!u.named;
    }
    function step(k) {
      for (const u of units) {
        if (!u.to) continue;
        for (const key of ["x", "z", "rot", "op", "down"]) u.cur[key] = lerp(u.from[key], u.to[key], k);
        place(u);
      }
      if (mist) { mist.cur = lerp(mist.from, mist.to, k); mist.sprites.forEach((s) => { s.material.opacity = mist.cur * s.userData.max; s.visible = mist.cur > 0.01; }); }
    }

    // names stay the same size on the page however far the table is, each tied to its unit by a hairline.
    // Where two would collide, the later one climbs a step.
    const tanHalf = Math.tan((38 * RAD) / 2), v = new T.Vector3(), placed = [];
    function sizeLabels() {
      const px = width < 640 ? 21 : 25;
      camera.getWorldDirection(v);
      const rise = Math.max(0.35, Math.hypot(v.x, v.z)); // how much of a vertical step shows on the page from this angle
      placed.length = 0;
      for (const u of units) {
        if (!u.group.visible || !u.named) continue;
        const g = u.group.position, h = (px * 2 * camera.position.distanceTo(g) * tanHalf) / height;
        const top = g.y + (u.cur.down > 0.5 ? 0.5 : u.tall), half = (px * u.label.userData.ratio) / 2 - 5;
        v.set(g.x, top, g.z).project(camera);
        const sx = (v.x * 0.5 + 0.5) * width, sy = (0.5 - v.y * 0.5) * height;
        let level = 0, y = sy;
        for (; level < 6; level++) {
          y = sy - px * (0.3 + level * 0.85);
          if (!placed.some((p) => Math.abs(p.x - sx) < p.half + half && Math.abs(p.y - y) < px * 0.72)) break;
        }
        placed.push({ x: sx, y, half });
        const lift = (h * (0.3 + level * 0.85)) / rise;
        u.label.scale.set(h * u.label.userData.ratio, h, 1);
        u.label.position.set(g.x, top + lift, g.z);
        const p = u.lead.geometry.attributes.position;
        p.setXYZ(0, g.x, top + 0.1, g.z); p.setXYZ(1, g.x, top + lift + h * 0.14, g.z); p.needsUpdate = true;
      }
    }

    // ---------- something to touch ----------
    // When the story asks the reader to make a move, two fine rings widen and fade on the ground under that unit.
    // A touch on the unit, its name or the line between them counts; a drag still turns the table.
    // Each ring is drawn on a flat square by its own small shader, so the line keeps a pen's width however far the table is.
    const rings = [0, 1].map(() => {
      const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
        uniforms: { r: { value: 0.5 }, w: { value: 0.02 }, a: { value: 0 }, ink: { value: new T.Color(INK) } },
        vertexShader: "varying vec2 p; void main() { p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "precision highp float; varying vec2 p; uniform float r; uniform float w; uniform float a; uniform vec3 ink;" +
          " void main() { float k = 1.0 - smoothstep(w * 0.45, w, abs(length(p) - r)); if (k < 0.01) discard; gl_FragColor = vec4(ink, k * a); }",
        transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
      }));
      m.rotation.x = -Math.PI / 2; m.renderOrder = 1; m.visible = false; m.frustumCulled = false;
      return m;
    });
    const pickers = [];
    let wanted = null, target = null, press = null;
    function aim() {
      target = (wanted && units.find((u) => u.id === wanted)) || null;
      rings.forEach((m) => { m.visible = false; });
      dirty = true;
    }
    function ring(now) {
      const g = target.group.position, S = target.reach * 1.5; // the square the rings are drawn on reaches this far out
      const perPx = (2 * camera.position.distanceTo(g) * tanHalf) / height; // table units to one page px, at the unit
      rings.forEach((m, i) => {
        const k = reduce.matches ? 0.45 : (now / 1600 + i * 0.5) % 1, u = m.material.uniforms;
        m.position.set(g.x, g.y + 0.25, g.z); m.scale.set(S, S, 1);
        u.r.value = 0.42 + 0.5 * k;
        u.w.value = (1.15 * perPx) / S;
        u.a.value = Math.min(1, k * 7) * Math.min(1, (1 - k) * 2.2);
        m.visible = target.group.visible;
      });
    }
    const page = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * width, (0.5 - v.y * 0.5) * height]; };
    function onTarget(x, y) {
      const g = target.group.position, l = target.label.position;
      const perUnit = height / (2 * camera.position.distanceTo(g) * tanHalf); // page px to one table unit, at the unit
      const a = page(g.x, g.y, g.z), b = page(l.x, l.y, l.z);
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const s = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - a[0] - dx * s, y - a[1] - dy * s) < Math.max(46, target.reach * perUnit);
    }
    renderer.domElement.addEventListener("pointerdown", (e) => { press = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
    window.addEventListener("pointerup", (e) => {
      const p = press;
      if (!p || e.pointerId !== p.id) return;
      press = null;
      if (!target || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12 || performance.now() - p.t > 700) return;
      const r = renderer.domElement.getBoundingClientRect();
      if (onTarget(e.clientX - r.left, e.clientY - r.top)) { const id = target.id; pickers.slice().forEach((fn) => fn(id)); }
    });

    function present() {
      renderer.setRenderTarget(null);
      renderer.render(post ? post.scene : scene, post ? post.cam : camera);
      renderer.autoClear = false; renderer.clearDepth();
      renderer.render(over, camera);
      renderer.autoClear = true;
    }
    function draw() {
      sizeLabels();
      if (post) { renderer.setRenderTarget(post.rt); renderer.render(scene, camera); }
      present();
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (camFly) {
        const k = Math.min(1, (now - camFly.t0) / camFly.ms), e = ease(k);
        camera.position.lerpVectors(camFly.p0, camFly.to.position, e);
        controls.target.lerpVectors(camFly.q0, camFly.to.target, e);
        if (k >= 1) camFly = null;
        dirty = true;
      }
      if (trans) {
        const k = trans.ms ? Math.min(1, (now - trans.t0) / trans.ms) : 1;
        step(ease(k));
        if (k >= 1) trans = null;
        dirty = true;
      }
      if (Math.abs(insetTo - inset) > 0.5) {
        inset = lerp(inset, insetTo, 0.16);
        camera.setViewOffset(width, height, 0, Math.round(inset), width, height);
        camera.updateProjectionMatrix();
        dirty = true;
      }
      if (controls.update()) dirty = true;
      if (target) { ring(now); if (!reduce.matches) dirty = true; }
      if (dirty) { draw(); dirty = false; reink = false; }
      else if (reink) { present(); reink = false; }
    }
    requestAnimationFrame(frame);

    // the line "boils": the same drawing, inked again by a hand that is never quite steady
    setInterval(() => {
      if (!post || !terrain || api.still || document.hidden || reduce.matches) return;
      post.mat.uniforms.seed.value = (post.mat.uniforms.seed.value + 1) % 5;
      reink = true;
    }, 260);

    const OPACITY = { shown: 1, ghost: 0.34, broken: 0.8, hidden: 0 };
    const api = {
      still: false,
      async load(chapter) {
        try {
          await Promise.race([
            Promise.all([document.fonts.load(`italic 500 40px ${FONT}`), document.fonts.load(`italic 600 40px ${FONT}`)]),
            new Promise((r) => setTimeout(r, 1800)),
          ]);
        } catch (err) { /* draw with the fallback serif */ }
        while (board.children.length) board.remove(board.children[0]);
        while (over.children.length) over.remove(over.children[0]);
        terrain = window.LANDS[chapter.terrain];
        const [W, D] = terrain.size;

        const geo = new T.PlaneGeometry(W, D, 160, 94);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) pos.setY(i, terrain.height(pos.getX(i), pos.getZ(i)));
        const sheet = new T.CanvasTexture(paintTerrain(terrain, Math.min(renderer.capabilities.maxTextureSize, 3072)));
        sheet.anisotropy = renderer.capabilities.getMaxAnisotropy();
        board.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map: sheet })));
        board.add(new T.Mesh(wallGeometry(terrain, -1.5), new T.MeshBasicMaterial({ color: PAPER, side: T.DoubleSide })));

        units = chapter.units.map(makeUnit);
        units.forEach((u) => { board.add(u.group); over.add(u.lead, u.label); });

        const fogs = [3, 8, 21].map(mistTexture), rnd = seeded(5), sprites = [];
        (terrain.mist || []).forEach(([x, z], i) => {
          const s = new T.Sprite(new T.SpriteMaterial({ map: fogs[i % 3], transparent: true, depthTest: false, depthWrite: false, opacity: 0 }));
          s.position.set(x + rnd() * 2, 2.2 + rnd() * 1.4, z + (rnd() - 0.5) * 2);
          s.scale.set(17 + rnd() * 7, 8 + rnd() * 4, 1);
          s.userData.max = 0.7 + rnd() * 0.25; s.visible = false; s.renderOrder = 1;
          sprites.push(s); over.add(s);
        });
        mist = { sprites, cur: 0, from: 0, to: 0 };
        rings.forEach((m) => over.add(m));
        aim();
        size();
      },

      // state: { units: { id: { at, rot, vis } }, mist, cam }
      apply(state, animate) {
        if (!terrain) return;
        const ms = animate && !reduce.matches ? 1500 : 0;
        for (const u of units) {
          const s = state.units[u.id] || { vis: "hidden" };
          const at = s.at || [u.cur.x, u.cur.z];
          const to = {
            x: at[0], z: at[1],
            rot: (s.rot || 0) * RAD, op: OPACITY[s.vis || "shown"], down: s.vis === "broken" ? 1 : 0,
          };
          // a unit that was off the table appears where it stands, unless the script says where it comes in from
          u.from = u.cur.op >= 0.01 ? { ...u.cur } : { ...to, op: 0, ...(s.from && ms ? { x: s.from[0], z: s.from[1] } : {}) };
          u.to = to;
        }
        mist.from = mist.cur; mist.to = state.mist || 0;
        trans = { t0: performance.now(), ms };
        if (!ms) { step(1); trans = null; }
        if (state.cam) { if (!homeCam) homeCam = state.cam; api.lastCam = state.cam; flyCam(state.cam, ms ? 1700 : 0); }
        dirty = true;
      },
      resetView() { if (homeCam) flyCam(api.lastCam || homeCam, reduce.matches ? 0 : 900); },
      // px covered by the caption (bottom) and the title (top)
      setInset(bottom, top) {
        const before = room();
        edge = { bottom: bottom || 0, top: top || 0 };
        insetTo = (edge.bottom - edge.top) / 2;
        if (reduce.matches || !terrain) { inset = insetTo; size(); }
        else if (autoCam && Math.abs(room() - before) > 0.03) flyCam(autoCam, 600);
      },
      onTouch(fn) { touchers.push(fn); },
      // the table turns by itself, slowly, until the reader takes hold of it
      spin(on) { controls.autoRotate = !!on && !reduce.matches; controls.autoRotateSpeed = 0.8; if (controls.autoRotate) camFly = null; dirty = true; },
      setTarget(id) { wanted = id || null; aim(); },
      onPick(fn) { pickers.push(fn); },
      lastCam: null,
    };
    return api;
  }

  return { create };
})();

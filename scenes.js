// Cutscenes: pen drawings of people in a room, for the parts of the story that do not happen on a map.
// A scene is a backdrop and a cast. Everyone is drawn in profile on one floor line, the way a Han tomb
// relief shows a banquet: one party on the left facing right, the other on the right facing left. Robes
// are washed in the colour of their side and every figure carries its name, so who is whose man never
// has to be remembered.
//
// A chapter's beats drive a scene the way they drive the map:
//   scene: "feast" opens it (and scene: null goes back to the map)
//   act:   { id: { at: x, pose, face: 1 | -1, vis: shown | hidden, from: x, lean, do: sway | lift | strike | null } }
//          laid over the beats before it, like "set"
//   view:  [centre x, centre y, width] in scene units: where the eye is, and how close
//   focus: [ids] for this beat only: everyone else is drawn faint
//   tap:   { actor: id, prompt, button }: the reader touches that figure to make the move
// A cast member with no label is a thing, not a person (the jade cup): no head, no name, not touchable.
// Cut.create(host) returns { apply(state, animate), setTarget(id), onPick(fn) }.
window.Cut = (function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#3a2a1e", PAPER = "#f3eee3";
  const TONE = { han: "#9c3b2b", chu: "#27405a", xin: "#2e6b52", dark: INK, pale: "#736252" };
  const WASH = { han: "#efd9cf", chu: "#d8e0e7", dark: "#e4dccf", pale: "#ebe5d8" };
  const DEEP = { han: "#e2b3a3", chu: "#b4c5d3", xin: "#b9d3c5" }; // the leads, a shade deeper than their own party
  const CAST = (window.CAMPAIGN && window.CAMPAIGN.cast) || [];
  const W = 470, H = 330, FLOOR = 262;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  function S(tag, attrs, html) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (html) n.innerHTML = html;
    return n;
  }

  // ---------- drawing people ----------
  // Classes: o = outlined and washed with the robe colour, p = outlined on bare paper, l = a pen line,
  // t = a finer line, h = a wash of hair, k = the topknot. All figures face right; the stage mirrors them.

  // a head in profile, about its own centre. kind: plain | old (white hair, long beard) | wild (hair on end)
  function head(kind) {
    let s = '<path class="p" d="M-3.2 6.2C-6.6 3.6 -7.4 -1.6 -5.2 -5C-3 -8.2 2.6 -8.6 5 -5.6C6 -4.2 6.2 -2.6 6 -1.2L7.6 1.4L6.2 2L6.3 3.4L5.6 4L5.8 5.2C5 6.6 3.4 7 1.8 6.6L2.4 10.4L-3.4 10.4Z"/>';
    if (kind !== "old") s += '<path class="h" d="M4.4 -6.2C2.4 -8.4 -3 -8.2 -5.2 -5C-7.4 -1.6 -6.6 3.6 -3.2 6.2C-3 4.6 -2 3.4 -0.6 2.6C-0.2 0 1.4 -3.8 4.4 -6.2Z"/>';
    s += '<path class="t" d="M4.4 -6.2C1.4 -3.8 -0.2 0 -0.6 2.6C-2 3.4 -3 4.6 -3.2 6.2"/>';
    s += '<path class="t" d="M3.5 -1.2L5 -1.5M2.9 -3.1L5.5 -3.5"/>';
    if (kind === "wild") {
      s += '<path class="l" d="M-4.8 -5.8L-8 -9.8M-2.6 -7.8L-4.2 -12.6M0.2 -8.5L-0.2 -13.6M3 -7.9L4.2 -12.4M-6.2 -2.8L-10 -5M-6.7 0.6L-10.4 0.2"/>';
      s += '<path class="t" d="M5.6 5.4C5.4 7.6 4 8.8 2.2 8.6M4.4 5.6C4.2 7 3.4 7.8 2.4 7.8"/>';
    } else {
      s += `<ellipse class="${kind === "old" ? "p" : "k"}" cx="-1.4" cy="-9.7" rx="2.7" ry="2.2"/><path class="l" d="M-5.6 -10.5L3.2 -9.1"/>`;
    }
    if (kind === "old") s += '<path class="l" d="M5.6 5C6.8 9 5.8 13.6 3.6 17"/><path class="t" d="M4.4 6C5 9.6 4.2 12.8 2.8 15M6.3 3.5C5.6 4.8 4.8 5.5 3.9 5.8"/>';
    return s;
  }

  const ROBE_SEATED = '<path class="o" d="M-1.6 -35.6C-6.4 -33.4 -10 -26.4 -11.4 -18.4C-12.6 -11.4 -17.4 -5 -25 -1.4L-25.4 0L17.4 0C19 -2.6 18.4 -6.6 15.6 -8.8C12.6 -11 9.8 -13.6 8.4 -16.2C8.8 -22.4 7.8 -28.6 4.8 -34.8Z"/>' +
    '<path class="l" d="M4.6 -34.6C3.4 -30.2 4.6 -25.8 7.8 -21.8"/><path class="t" d="M0.4 -35.8C1.4 -31.4 3.6 -27.6 6.6 -24.6"/>' +
    '<path class="t" d="M-7.2 -12.4C-9.4 -8.2 -13.4 -4.2 -18.4 -1.2M9.4 -9.2C11.2 -6.4 12.2 -3.4 12.6 -0.6M-1 -8.6C-2.4 -5.6 -4.6 -2.8 -7 -0.8"/>';
  const SLEEVE_LAP = '<path class="o" d="M-4.2 -31.4C-0.2 -27.4 5 -22.4 10.6 -17.8L13.6 -15.2C12.2 -12.4 9.8 -9.2 5.8 -6.6C1.4 -8 -3.4 -12.6 -6.2 -18.8C-6.8 -23.2 -6 -27.8 -4.2 -31.4Z"/><path class="l" d="M12.8 -15.9C14 -15.7 15 -15 15.6 -14.2"/>';
  const ROBE_STANDING = '<path class="o" d="M-2.4 -65.6C-6.8 -62.4 -8.8 -54.4 -8.6 -45.4C-8.4 -32.4 -9.8 -16.4 -12.8 -1.8C-6 0.6 3 -2.4 10.8 -1.4C9.6 -16 8.6 -30 8.2 -44C8 -52 6.8 -59.8 4 -64.8Z"/>' +
    '<path class="l" d="M2.6 -0.9L9.6 0.5L13 0.2"/>' +
    '<path class="l" d="M3.6 -64.6C2.8 -59.2 4.2 -54.2 7.8 -49.6"/><path class="t" d="M-0.4 -65.8C0.4 -60.6 2.6 -56 5.8 -52.4"/>' +
    '<path class="l" d="M-8.5 -43.2C-3 -41.6 3 -41.2 8.2 -41.8"/><path class="t" d="M5.6 -41.4C6.4 -34.4 5.8 -28.4 4.6 -22.4M3.4 -41.3C3.6 -35 3 -30 2 -25"/>' +
    '<path class="t" d="M-3.2 -21C-4.2 -14 -5.8 -7 -7.8 -1.6M3.6 -20C4.2 -13 5 -7 5.8 -1.6"/>';
  const SWORD = '<path class="p" d="M21 -66.3L47.6 -80.8L22.3 -68.7Z"/><path class="l" d="M19.9 -69.9L23.7 -64.6M19.6 -66L17.2 -64.8"/>';

  // Each pose: where the head sits [x, y, tilt, mirrored], how high the figure stands (for its name),
  // and the drawing. An "arm" is drawn apart so it can be raised and lowered about its shoulder.
  const POSES = {
    sit: { head: [2.4, -43, 0], top: -57, draw: () => ROBE_SEATED + SLEEVE_LAP },
    // seated, face turned the other way
    away: { head: [1.2, -43, 0, true], top: -57, draw: () => ROBE_SEATED + SLEEVE_LAP },
    // seated, one hand raised with the jade ring that hangs from the belt
    ring: {
      head: [2.4, -43, 0], top: -57, arm: { pivot: [-3.6, -31], rest: 30 },
      draw: () => ROBE_SEATED + '<path class="l" d="M10 -16.4C11.4 -16 12.4 -15.2 13 -14.2"/>' +
        '<g class="arm"><path class="o" d="M-4.2 -31.4C0.6 -32.2 8 -34.4 13.8 -37.6L16 -38.4C16.4 -37 16.4 -35.6 15.8 -34.4C12.4 -29.4 7.4 -24.4 1.2 -21.8C-3 -24 -5.2 -27.6 -4.2 -31.4Z"/>' +
        '<path class="l" d="M15.4 -38.6C16.6 -39.4 17.8 -39.6 18.8 -39.2"/><path class="l ring" d="M23.6 -45.6A4 4 0 1 0 24.8 -41.4"/><path class="t" d="M19 -39.6L19.6 -41.2"/></g>',
    },
    // seated, holding out a cup of wine
    cup: {
      head: [2.4, -43, 0], top: -57,
      draw: () => ROBE_SEATED + '<path class="l" d="M10 -16.4C11.4 -16 12.4 -15.2 13 -14.2"/>' +
        '<path class="o" d="M-4.2 -31.4C0.6 -32.2 8 -33.4 14 -35.4L16.2 -36C16.6 -34.6 16.6 -33.2 16 -32C12.4 -27.4 7.4 -23.4 1.2 -21.8C-3 -24 -5.2 -27.6 -4.2 -31.4Z"/>' +
        '<path class="l" d="M15.6 -36.2C16.8 -36.8 18 -36.8 19 -36.2"/><path class="p" d="M18.4 -41.6L19.4 -36.6L23.4 -36.6L24.4 -41.6Z"/>',
    },
    stand: {
      head: [1.2, -73.4, 0], top: -88,
      draw: () => ROBE_STANDING + '<path class="o" d="M-4.8 -61.2C-1 -55.2 3 -49.2 7.6 -44.8L10.6 -42.8C9.8 -36 7.2 -29 2.8 -23.4C-1.6 -27 -5.8 -36 -7 -46C-7.4 -52 -6.6 -57.2 -4.8 -61.2Z"/><path class="l" d="M10 -43.4C11.2 -43.2 12.2 -42.4 12.6 -41.4"/>',
    },
    // bent at the waist, hands raised together
    bow: {
      head: [16.6, -63.4, 30], top: -77,
      draw: () => '<path class="o" d="M-9.2 -41C-9.4 -27 -10.2 -13.6 -12.8 -1.8C-6 0.6 3 -2.4 10.8 -1.4C9.8 -14 8.8 -27 7.4 -39Z"/><path class="l" d="M2.6 -0.9L9.6 0.5L13 0.2"/>' +
        '<path class="o" d="M-9.2 -41C-8.6 -50.6 -2 -59 8.2 -62.4C10.6 -61.6 12.8 -59.6 14.2 -57C11.4 -52 8.8 -45.4 7.4 -39Z"/><path class="l" d="M-9.2 -41C-3.6 -39.6 2 -39 7.4 -39"/>' +
        '<path class="t" d="M-3.2 -21C-4.2 -14 -5.8 -7 -7.8 -1.6M3.6 -20C4.2 -13 5 -7 5.8 -1.6"/>' +
        '<path class="o" d="M4.6 -59.4C10.6 -57 17.6 -52.4 23 -49.4L25.6 -47.6C24.4 -41 20.6 -34.4 15.4 -29.8C10.8 -34.4 6.8 -42.4 4.2 -50.8C3.6 -54 3.8 -57 4.6 -59.4Z"/><path class="l" d="M24.6 -49C26 -49 27.2 -48.2 27.8 -47"/>',
    },
    // on his feet with a sword held out, the other sleeve flying behind
    dance: {
      head: [1.2, -73.4, -4], top: -88, arm: { pivot: [-3.6, -60.6], rest: 0 },
      draw: () => '<path class="o" d="M-5.4 -60C-11.4 -56.6 -17 -48.6 -19.4 -39.6C-14.4 -41.6 -10 -46 -7.4 -51.6Z"/>' + ROBE_STANDING +
        '<g class="arm">' + SWORD + '<path class="o" d="M-4.8 -61.2C2 -65 10 -67.2 17.2 -67.2L19.8 -66.4C17.4 -60.6 12.8 -54.4 6.2 -50.4C1.2 -52.4 -3.6 -56.4 -4.8 -61.2Z"/><path class="l" d="M19 -67.4C20.4 -67.8 21.6 -67.6 22.4 -66.8"/></g>',
    },
    // not a person: a jade cup lying on the floor, for someone to break
    jade: {
      head: null, top: -12,
      draw: () => '<path class="p" d="M-4.6 -7.4L-3.4 -1.6C-2 0.2 2 0.2 3.4 -1.6L4.6 -7.4Z"/><path class="t" d="M-4.6 -7.4C-2 -8.4 2 -8.4 4.6 -7.4M-2.4 -0.4L-3 0.4L3 0.4L2.4 -0.4"/>' +
        '<path class="t" d="M-9 0.2L-7 -1.8L-5.6 0.2M7 0.2L8.6 -1.4L10 0.2M-13 0.2L-12 -0.8"/>',
    },
    // a soldier: broad, a shield held before him and a sword in the other hand
    guard: {
      head: [1.6, -74, 0], top: -89,
      draw: () => '<path class="p" d="M-10.4 -41.6L-24.6 -15.4L-11.6 -39.4Z"/><path class="l" d="M-8.6 -43.6L-12.8 -38.6"/>' +
        '<g transform="scale(1.2 1.01)">' + ROBE_STANDING + '</g>' +
        '<path class="t" d="M-6.4 -57L5.6 -56M-7.4 -52L6.8 -51M-7.8 -47L7.4 -46.2"/>' +
        '<path class="l" d="M-4 -61C1 -56 6.6 -50 11.6 -45.6"/>' +
        '<rect class="p" x="6.4" y="-62" width="14.4" height="36" rx="7" transform="rotate(-7 13.6 -44)"/><circle class="l" cx="13.6" cy="-44" r="2.3"/><path class="t" d="M11.2 -59.6C12.8 -50 14.4 -40 16 -28.6"/>',
    },
  };

  // ---------- the rooms ----------
  // a low table with two cups and a wine jar, standing at x
  const table = (x) => `<g transform="translate(${x} ${FLOOR})"><path class="p" d="M-16 -9.4L16 -9.4L16 -7.2L-16 -7.2Z"/><path class="l" d="M-13 -7.2L-13.8 0M13 -7.2L13.8 0"/>` +
    '<path class="l" d="M-9.6 -14.2L-8.8 -9.6L-5.2 -9.6L-4.4 -14.2M-1.6 -13.4L-1 -9.6L1.8 -9.6L2.4 -13.4"/>' +
    '<path class="p" d="M6.6 -9.6C4.2 -11.6 4.4 -15.2 6.8 -16.8L6.6 -19.6L10.6 -19.6L10.4 -16.8C12.8 -15.2 13 -11.6 10.6 -9.6Z"/></g>';
  // the mat under a seat at x, for someone facing right (1) or left (-1)
  const mat = (x, f) => `<path class="t" d="M${x - 28 * f} ${FLOOR}L${x - 28 * f} ${FLOOR + 3.4}L${x + 21 * f} ${FLOOR + 3.4}L${x + 21 * f} ${FLOOR}"/>`;
  // a lamp on a tall stand
  const lamp = (x) => `<g transform="translate(${x} ${FLOOR})" opacity=".62"><path class="t" d="M0 0L0 -78M-6 0L6 0M-4.4 -78L4.4 -78L3 -74.6L-3 -74.6Z"/><path class="t" d="M0 -79C-2.6 -83 0.4 -85.6 0 -90C2.8 -86.6 3 -82.4 0 -79Z"/></g>`;

  // the cloth of a tent: a rail, and swags caught up with tassels
  function valance() {
    const n = 8, step = (W - 16) / n;
    let s = `<path class="l" d="M4 22L${W - 4} 22"/>`;
    for (let i = 0; i < n; i++) {
      const x = 8 + i * step, m = x + step / 2, e = x + step;
      s += `<path class="l" d="M${x} 24Q${m} 47 ${e} 24"/><path class="t" d="M${x + 5} 24Q${m} 39 ${e - 5} 24"/>`;
      s += `<path class="t" d="M${x} 24L${x} 35M${x - 1.6} 35L${x + 1.6} 35L${x} 40.4Z"/>`;
    }
    return s;
  }
  // a doorway at x: the cloth drawn back to one side (dir 1: the opening is to the right of the post) and tied
  function door(x, dir) {
    const d = (v) => x - dir * v;
    return `<path class="l" d="M${x} 22L${x} ${FLOOR}"/><path class="l" d="M${d(5)} 24C${d(11)} 70 ${d(3)} 118 ${d(8.4)} 150C${d(3)} 186 ${d(9)} 226 ${d(5.4)} ${FLOOR}"/>` +
      `<path class="t" d="M${d(13)} 24C${d(19)} 72 ${d(10)} 120 ${d(14)} 150C${d(10)} 190 ${d(15)} 228 ${d(12.4)} ${FLOOR}M${d(20.4)} 24C${d(25)} 70 ${d(17)} 118 ${d(19)} 150"/><path class="l" d="M${d(20)} 150L${d(4)} 150"/>`;
  }
  const floor = (...gaps) => { // the floor line, broken where a table stands on it
    let s = "", at = 4;
    for (const g of gaps.concat([W + 12])) { s += `M${at} ${FLOOR}L${g - 16} ${FLOOR}`; at = g + 16; }
    return `<path class="l" d="${s}"/>`;
  };

  const SCENES = {
    // Xiang Yu's tent at Hong Gate. His people sit on the left: his uncle at 30, his adviser at 76, himself
    // at 124. The guests sit on the right, at 326 and 374, nearest the door at 440.
    feast: {
      place: "Xiang Yu’s tent, at Hong Gate",
      backdrop() {
        let s = valance();
        s += '<path class="t" opacity=".4" d="M62 48C60 76 63 100 61 124M168 48C170 70 167 92 169 112M232 48C230 72 233 96 231 118M306 48C308 70 305 90 307 110M372 48C370 72 373 92 371 108"/>'; // the cloth wall behind
        s += `<path class="l" d="M12 22L12 ${FLOOR}M16.6 22L16.6 ${FLOOR}"/>`; // the tent pole
        // Xiang Yu's standard behind his seat: the long pennon of Chu
        s += `<path class="l" d="M103 ${FLOOR}L103 58"/><circle class="l" cx="103" cy="55.6" r="2"/>` +
          '<path d="M103.6 62C120 58 136 68 156 64C140 71 122 76 103.6 82Z" fill="#cbd6df" stroke="#3a2a1e" stroke-width="1" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
        s += lamp(53) + lamp(400);
        s += door(440, 1);
        s += `<path class="t" opacity=".7" d="M464 ${FLOOR}L462 150M458.6 158L465.6 154L462.4 146Z"/>`; // a sentry's halberd outside
        s += floor(162, 288);
        s += mat(30, 1) + mat(76, 1) + mat(124, 1) + mat(326, -1) + mat(374, -1);
        return s + table(162) + table(288);
      },
    },
    // Liu Bang's own tent, at night. The door is on the left; Liu Bang's seat is at 400.
    camp: {
      place: "Liu Bang’s tent, at night",
      backdrop() {
        let s = valance();
        s += '<path class="t" opacity=".4" d="M120 48C118 76 121 100 119 124M206 48C208 70 205 92 207 112M290 48C288 72 291 96 289 118M384 48C386 70 383 90 385 110"/>';
        s += door(56, -1);
        // night outside the door: a thin moon and three stars
        s += '<path class="l" d="M30 78A12 12 0 1 0 41 96A9.6 9.6 0 1 1 30 78Z"/><path class="t" d="M14 118L18 118M16 116L16 120M38 132L42 132M40 130L40 134M20 150L23 150M21.5 148.5L21.5 151.5"/>';
        s += `<path class="l" d="M458 22L458 ${FLOOR}M462.6 22L462.6 ${FLOOR}"/>`;
        s += lamp(226) + lamp(350);
        s += floor(350);
        s += mat(300, 1) + mat(400, -1);
        return s + table(350);
      },
    },
  };

  // ---------- the stage ----------
  function create(host) {
    const svg = S("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "A pen drawing of the scene the narrator is describing." });
    // the same unsteady hand as on the map: every line wavers a little, and is redrawn a few times a second
    const rough = S("filter", { id: "cut-rough", filterUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H });
    const noise = S("feTurbulence", { type: "fractalNoise", baseFrequency: "0.05", numOctaves: "2", seed: "1", result: "n" });
    rough.append(noise, S("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: "1.3", xChannelSelector: "R", yChannelSelector: "G" }));
    const defs = S("defs"); defs.append(rough);
    const world = S("g", { filter: "url(#cut-rough)" }), back = S("g"), rings = S("g"), people = S("g"), tags = S("g");
    const place = S("text", { class: "place" });
    world.append(back, rings, people); svg.append(defs, world, place, tags); host.append(svg);
    const ring = [0, 1].map(() => { const e = S("ellipse", { class: "l", opacity: 0 }); rings.append(e); return e; });

    let scene = null, cast = [], actors = [], on = false, running = false, tween = null, wanted = null, panel = [343, 257];
    let view = { cur: [W / 2, H / 2, W], from: null, to: null };
    const pickers = [];
    new ResizeObserver(() => { const r = host.getBoundingClientRect(); if (r.width && r.height) { panel = [r.width, r.height]; mark(); } }).observe(host);

    // attributes are only written when they change, so a still scene costs nothing to keep on screen
    function put(node, name, value) { const c = node.__a || (node.__a = {}); if (c[name] !== value) { c[name] = value; node.setAttribute(name, value); } }
    let stale = true;
    function mark() { stale = true; wake(); }

    function build(id) {
      scene = id;
      const def = SCENES[id];
      back.innerHTML = def.backdrop();
      place.textContent = def.place || "";
      people.replaceChildren(); tags.replaceChildren();
      actors = cast.map((c, index) => {
        const lead = CAST.find((who) => who.name === (c.lead || c.label)); // "You" wears Liu Bang's colour
        const g = S("g", { "data-actor": c.id, style: `--wash:${(lead && DEEP[lead.tone]) || WASH[c.side] || WASH.dark}` });
        const poses = {};
        for (const name of c.poses) {
          const p = POSES[name], [hx, hy, tilt, mirrored] = p.head || [0, 0, 0];
          const pg = S("g", { opacity: 0 }, (p.head ? `<g transform="translate(${hx} ${hy}) rotate(${tilt})${mirrored ? " scale(-1 1)" : ""}">${head(c.head || "plain")}</g>` : "") + p.draw());
          poses[name] = { g: pg, arm: pg.querySelector(".arm"), def: p };
          g.append(pg);
        }
        if (c.label) g.append(S("rect", { class: "hit", x: -34, y: -96, width: 68, height: 104 }));
        people.append(g);
        const color = (lead && TONE[lead.tone]) || TONE[c.side] || INK;
        const tag = S("text", { class: "nm", "text-anchor": "middle", fill: color, "data-actor": c.id, "font-size": 13.5 });
        tag.textContent = c.label;
        const line = S("path", { class: "t" });
        line.style.stroke = color;
        tags.append(line, tag);
        const mix = {}; c.poses.forEach((n) => { mix[n] = 0; });
        return { id: c.id, def: c, g, poses, tag, line, index, width: 0,
          cur: { x: 0, op: 0, lean: 0, sx: 1, mix }, from: null, to: null, pose: c.poses[0], act: null };
      });
      sizeTags();
    }
    // how wide each name is, in page px, so that two names are never drawn through each other
    function sizeTags() {
      for (const a of actors) {
        put(a.tag, "font-size", "13.5");
        try { a.width = a.tag.getComputedTextLength() || a.def.label.length * 6.4; } catch (err) { a.width = a.def.label.length * 6.4; }
      }
      mark();
    }
    // the names are set in a cut of the face that is only fetched once they are on the page: measure again when it lands
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", sizeTags);
    function step(k) {
      for (const a of actors) {
        if (!a.to) continue;
        for (const key of ["x", "op", "lean", "sx"]) a.cur[key] = lerp(a.from[key], a.to[key], k);
        for (const n in a.cur.mix) a.cur.mix[n] = lerp(a.from.mix[n], a.to.mix[n], k);
      }
      if (view.to) view.cur = view.from.map((v, i) => lerp(v, view.to[i], k));
    }

    // three lifts of the hand, a pause, and again
    function lifts(t) {
      const u = t % 5.2;
      let f = 0;
      for (let i = 0; i < 3; i++) { const d = (u - 0.3 - i * 1.15) / 0.95; if (d > 0 && d < 1) f = Math.max(f, Math.sin(Math.PI * d)); }
      return f;
    }

    function draw(now) {
      const t = now / 1000, [pw, ph] = panel;
      // the view: a window on the scene with the panel's own shape
      const w = Math.min(W, view.cur[2]), h = Math.min(H, (w * ph) / pw);
      const x = Math.max(0, Math.min(W - w, view.cur[0] - w / 2)), y = Math.max(0, Math.min(H - h, view.cur[1] - h / 2));
      put(svg, "viewBox", `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
      put(rough, "x", (x - 4).toFixed(1)); put(rough, "y", (y - 4).toFixed(1)); put(rough, "width", (w + 8).toFixed(1)); put(rough, "height", (h + 8).toFixed(1));
      const unit = w / pw; // scene units to one page px
      put(place, "x", (x + 11 * unit).toFixed(2)); put(place, "y", (y + h - 10 * unit).toFixed(2)); put(place, "font-size", (13 * unit).toFixed(3));
      put(place, "visibility", pw < 236 ? "hidden" : "visible"); // no room for it on a very small panel
      let moving = false;
      const placed = [];
      const target = wanted && actors.find((a) => a.id === wanted && a.cur.op > 0.05);
      for (const a of actors) {
        const c = a.cur, doing = !reduce.matches && c.op > 0.05 ? a.act : null;
        let ax = c.x, lean = c.lean, arm = null;
        if (doing === "sway") { // the sword dance: a step forward and back, the blade rising and falling
          const ph2 = t * 2.3 + a.index * 2.1;
          ax += 6 * Math.sin(ph2); lean += 4.5 * Math.sin(ph2 + 0.9); arm = 15 * Math.sin(ph2 * 2 + 0.4) - 6; moving = true;
        } else if (doing === "lift") { arm = 30 - 40 * lifts(t); moving = true; }
        else if (doing === "strike") { // the sword lifted slowly and brought down hard on something at his feet
          const u = (t % 1.5) / 1.5;
          arm = u < 0.62 ? lerp(76, -24, ease(u / 0.62)) : lerp(-24, 76, Math.pow((u - 0.62) / 0.38, 3));
          lean += u < 0.62 ? 0 : 7 * ((u - 0.62) / 0.38); moving = true;
        }
        // someone crossing the floor rises and falls a little with each step
        const walked = tween && a.to && a.from ? Math.abs(c.x - a.from.x) : 0;
        const bob = walked && a.from.x !== a.to.x ? -Math.abs(Math.sin(walked * 0.21)) * 1.7 : 0;
        put(a.g, "transform", `translate(${ax.toFixed(2)} ${(FLOOR + bob).toFixed(2)}) rotate(${(lean * c.sx).toFixed(2)}) scale(${c.sx.toFixed(3)} 1)`);
        put(a.g, "opacity", c.op.toFixed(3));
        put(a.g, "visibility", c.op > 0.01 ? "visible" : "hidden");
        let top = 0, hx = 0;
        for (const n in a.poses) {
          const p = a.poses[n], m = c.mix[n];
          put(p.g, "opacity", m.toFixed(3)); put(p.g, "visibility", m > 0.01 ? "visible" : "hidden");
          top += m * p.def.top; hx += m * (p.def.head ? p.def.head[0] : 0);
          if (p.arm) { const [px, py] = p.def.arm.pivot; put(p.arm, "transform", `rotate(${(arm == null ? p.def.arm.rest : arm).toFixed(2)} ${px} ${py})`); }
        }
        // its name: above the head, a step higher wherever two names would run into each other
        const half = (a.width / 2 + 5) * unit, at = ax + hx * c.sx;
        const show = !!a.def.label && c.op > 0.01 && at > x + 4 * unit && at < x + w - 4 * unit;
        const tx = Math.max(x + half - 2 * unit, Math.min(x + w - half + 2 * unit, at));
        put(a.tag, "visibility", show ? "visible" : "hidden"); put(a.line, "visibility", show ? "visible" : "hidden");
        if (!show) continue;
        const base = FLOOR + top - 5 * unit;
        let level = 0, ty = base;
        for (; level < 5; level++) {
          ty = base - level * 16.5 * unit;
          if (!placed.some((q) => Math.abs(q.x - tx) < q.half + half && Math.abs(q.y - ty) < 12 * unit)) break;
        }
        placed.push({ x: tx, y: ty, half });
        put(a.tag, "x", tx.toFixed(2)); put(a.tag, "y", ty.toFixed(2));
        put(a.tag, "font-size", (13.5 * unit).toFixed(3)); put(a.tag, "stroke-width", (3.2 * unit).toFixed(3));
        put(a.tag, "opacity", Math.min(1, c.op * 1.1).toFixed(3));
        put(a.line, "d", `M${at.toFixed(2)} ${(ty + 3.4 * unit).toFixed(2)}L${at.toFixed(2)} ${(FLOOR + top + 1).toFixed(2)}`);
        put(a.line, "opacity", (level ? c.op * 0.6 : 0).toFixed(3));
      }
      // two rings on the floor under the figure the reader is asked to touch
      ring.forEach((e, i) => {
        if (!target) return put(e, "opacity", "0");
        const k = reduce.matches ? 0.45 : (t / 1.6 + i * 0.5) % 1, r = 17 + 19 * k;
        put(e, "cx", target.cur.x.toFixed(2)); put(e, "cy", String(FLOOR + 1)); put(e, "rx", r.toFixed(2)); put(e, "ry", (r * 0.27).toFixed(2));
        put(e, "opacity", (Math.min(1, k * 7) * Math.min(1, (1 - k) * 2.2)).toFixed(3));
        moving = true;
      });
      return moving;
    }

    function frame(now) {
      if (!on) { running = false; return; }
      let busy = stale;
      stale = false;
      if (tween) {
        const k = tween.ms ? Math.min(1, (now - tween.t0) / tween.ms) : 1;
        step(ease(k));
        if (k >= 1) tween = null;
        busy = true;
      }
      if (draw(now) || busy || tween) return requestAnimationFrame(frame);
      running = false; // nothing is moving: rest until something changes
    }
    function wake() { if (on && !running) { running = true; requestAnimationFrame(frame); } }

    // the line "boils", as on the map
    setInterval(() => { if (on && !document.hidden && !reduce.matches) noise.setAttribute("seed", String(1 + (Number(noise.getAttribute("seed")) % 5))); }, 280);

    svg.addEventListener("click", (e) => {
      const hit = e.target.closest && e.target.closest("[data-actor]");
      if (hit && wanted && hit.getAttribute("data-actor") === wanted) pickers.slice().forEach((fn) => fn(wanted));
    });

    return {
      // state: { scene, cast, act: { id: { at, pose, face, vis, from, lean, do } }, view, focus }, or null to put the drawing away
      apply(state, animate) {
        if (!state || !state.scene || !SCENES[state.scene]) { on = false; host.classList.remove("on"); return; }
        const fresh = !on || scene !== state.scene || cast !== state.cast;
        if (scene !== state.scene || cast !== state.cast) { cast = state.cast || []; build(state.scene); }
        const ms = animate && !reduce.matches ? 1100 : 0;
        for (const a of actors) {
          const s = (state.act || {})[a.id] || { vis: "hidden" };
          const hidden = s.vis === "hidden", faint = state.focus && state.focus.indexOf(a.id) < 0;
          const pose = s.pose && a.poses[s.pose] ? s.pose : a.def.poses[0];
          const mix = {}; for (const n in a.poses) mix[n] = n === pose ? 1 : 0;
          const to = { x: s.at == null ? a.cur.x : s.at, op: hidden ? 0 : faint ? 0.3 : 1, lean: s.lean || 0, sx: s.face || (a.def.side === "han" ? -1 : 1), mix };
          // someone who was not in the room appears where he stands, unless the script says where he comes in from.
          // When the drawing itself has only just been laid down, everyone is already in place.
          const walksIn = s.from != null && ms && !hidden;
          if (a.cur.op > 0.01 && !fresh) a.from = { ...a.cur, mix: { ...a.cur.mix } };
          else a.from = { ...to, op: walksIn ? 0.2 : fresh ? to.op : 0, x: walksIn ? s.from : to.x, mix: { ...mix } };
          a.to = to; a.act = hidden ? null : s.do || null;
        }
        view.to = (state.view || [W / 2, H / 2, W]).slice(); view.from = fresh ? view.to.slice() : view.cur.slice();
        tween = { t0: performance.now(), ms };
        if (!ms) { step(1); tween = null; }
        on = true; host.classList.add("on");
        mark();
      },
      setTarget(id) { wanted = id || null; mark(); },
      onPick(fn) { pickers.push(fn); },
    };
  }

  return { create };
})();

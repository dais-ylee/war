// The seven battlefields, and one map of the whole country for the opening. Each gives the shape of its ground (height) and draws its own rivers, roads
// and names; stage.js works out the hillside lines and the trees from the shape.
// North is toward -z (the top of the table as it first appears) and east is +x. Sizes are in table units.
// These are sketches for telling the story, not surveys: distances are squeezed to fit the table.
window.LANDS = (function () {
  "use strict";
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const sq = (v) => v * v;
  const bump = (x, z, cx, cz, rx, rz) => Math.exp(-(sq((x - cx) / rx) + sq((z - cz) / rz)));
  // a little unevenness, so no hillside is perfectly smooth
  const rough = (x, z) => 1 + 0.25 * Math.sin(x / 6.3 + 1.3) * Math.cos(z / 5.1) + 0.14 * Math.sin(x / 2.9 + z / 3.7);
  // 1 in the channel of a river w wide whose middle is d away, 0 on dry land
  const bed = (d, w) => 1 - smooth(w / 2 - 0.3, w / 2 + 1.4, Math.abs(d));
  // hills flatten toward the water, and the channel sits a little below the plain
  const ground = (hills, wet) => hills * (1 - wet) - 0.5 * wet;
  const level = (height) => (x, z) => { const h = height(x, z); return h > -0.01 && h < 0.4; };

  // I. Julu: a plain north of the Zhang River, the Taihang foothills to the west
  const julu = (function () {
    const zhang = (x) => 17 + 2.5 * Math.sin(x / 11) + 1.2 * Math.sin(x / 4.3 + 1);
    const height = (x, z) => ground(
      7.5 * smooth(-25, -40, x + 3 * Math.sin(z / 9)) * rough(x, z) + 3 * bump(x, z, 34, -31, 9, 5),
      bed(z - zhang(x), 4.6));
    return {
      size: [80, 70], height,
      paint(P) {
        P.river(zhang, -40, 40, 4.6);
        P.tufts(240, level(height));
        // the walled road that feeds the siege
        [-0.45, 0.45].forEach((k) => P.line([[-17, -3 + k], [-8, -7 + k], [2, -10.5 + k]], 2, 0.8));
        P.name("Zhang River", 23, 24.8, 2.2, { water: true, track: 0.45, tilt: 0.06 });
        P.name("the walled road", -10.5, -3.4, 1.25, { tilt: -0.38 });
        P.name("to Chu", 1, 33.2, 1.4);
      },
    };
  })();

  // II. Hong Gate: two camps a morning's ride apart, Mount Li between them
  const hongmen = (function () {
    const wei = (x) => -27 + 2 * Math.sin(x / 13);
    const ba = (z) => -12 + 2 * Math.sin(z / 9); // runs north into the Wei
    const height = (x, z) => ground(
      10.5 * bump(x, z, 15, 19, 21, 10) * rough(x, z) + 2.2 * smooth(-18, -26, x) * smooth(-8, 0, z),
      Math.max(bed(z - wei(x), 5), z > wei(x) ? bed(x - ba(z), 3.2) : 0));
    return {
      size: [80, 70], height,
      paint(P) {
        P.river(wei, -40, 40, 5);
        P.river(ba, -23.6, 35, 3.2, true);
        P.tufts(200, level(height));
        P.road([[-22, 1], [-14, -6], [0, -13], [14, -12], [22, -8]]);
        P.road([[-21, 6.5], [-10, 7.4], [0, 6], [12, 1.6], [21, -3]], true);
        P.name("Wei River", 14, -31.8, 2.2, { water: true, track: 0.45 });
        P.name("Ba River", -15.4, 23, 1.4, { water: true, tilt: -1.5 });
        P.name("Mount Li", 16, 27.5, 2.2, { track: 0.4 });
        P.name("forty li by the road", 3, -15.4, 1.25, { tilt: -0.03 });
        P.name("twenty by the hill path", 1, 10, 1.25, { tilt: -0.2 });
        P.name("to Xianyang", -32, -20.6, 1.3);
      },
    };
  })();

  // III. Chencang: the Qinling range between Hanzhong and the old heartland of Qin
  const chencang = (function () {
    const wei = (x) => -27 + 1.5 * Math.sin(x / 10);
    const plank = (z) => 14 + 2 * Math.sin(z / 6);  // the gorge the plank road hung in
    const old = (z) => -27 + 4 * Math.sin(z / 7);   // the old road's valley, far to the west
    const height = (x, z) => {
      const range = 12.5 * smooth(17, 5, Math.abs(z - 2 - 3 * Math.sin(x / 15))) * rough(x, z);
      const cut = (1 - 0.88 * Math.exp(-sq((x - plank(z)) / 2.3))) * (1 - 0.8 * Math.exp(-sq((x - old(z)) / 3.2)));
      return ground(range * cut, bed(z - wei(x), 4.6));
    };
    return {
      size: [80, 70], height,
      paint(P) {
        P.river(wei, -40, 40, 4.6);
        P.tufts(160, level(height));
        P.road(P.along(plank, -15, 19, true).concat([[10, 24], [6, 27]]));
        [-7, 1, 9].forEach((z) => P.cross(plank(z), z, 0.8));
        P.road(P.along(old, -17, 19, true).concat([[-18, 24], [-6, 27.4], [3, 27.4]]), true);
        P.name("Wei River", 18, -31.6, 2.1, { water: true, track: 0.45 });
        P.name("the land within the passes", 0, -22.2, 1.3);
        P.name("Qinling mountains", -6, 3, 1.9, { track: 0.4, tilt: 0.04 });
        P.name("the plank road, burned", 19.4, 2, 1.25, { tilt: -1.5 });
        P.name("the old road", -21, 5, 1.25, { tilt: -1.5 });
        P.name("Hanzhong", -16, 31, 2.1, { track: 0.5 });
      },
    };
  })();

  // IV. Pengcheng: Xiang Yu's capital, in the corner between two rivers, a third to the south
  const pengcheng = (function () {
    const si = (z) => 21 + 2 * Math.sin(z / 8);
    const gu = (x) => -17 + 1.6 * Math.sin(x / 9);
    const sui = (x) => 24 + 2 * Math.sin(x / 12);
    const height = (x, z) => ground(
      (5 * bump(x, z, -31, -27, 8, 6) + 4.5 * bump(x, z, -10, 13, 7, 5) + 5 * bump(x, z, 34, 8, 6, 8) + 4 * bump(x, z, -33, 13, 6, 7)) * rough(x, z),
      Math.max(z < sui(x) ? bed(x - si(z), 4.2) : 0, x < si(z) ? bed(z - gu(x), 3.4) : 0, bed(z - sui(x), 4.6)));
    return {
      size: [80, 70], height,
      mist: [[2, -4], [12, -10], [10, 4], [-4, 6], [18, -2], [-8, -8], [4, 12]],
      paint(P) {
        P.river(sui, -40, 40, 4.6);
        P.river(si, -35, 23.6, 4.2, true);
        P.river(gu, -40, 19, 3.4);
        P.tufts(240, level(height));
        P.road([[-30, -2], [-16, -4], [0, -5], [5, -6]]);
        P.line([[-34, -3.4], [-31, -3.4], [-31, -0.6], [-34, -0.6], [-34, -3.4]], 2.2, 0.85); // the town of Xiao
        P.name("Xiao", -32.4, 2, 1.5);
        P.name("Gu River", -12, -21, 1.5, { water: true });
        P.name("Si River", 26.4, 8, 1.5, { water: true, tilt: -1.5 });
        P.name("Sui River", -14, 30, 2.1, { water: true, track: 0.45 });
        P.name("to Qi", -20, -32.4, 1.4);
      },
    };
  })();

  // V. Jingxing: the pass out of the Taihang, and the river just beyond its mouth
  const jingxing = (function () {
    const river = (z) => -1 + 2.2 * Math.sin(z / 9);
    const pass = (x) => 1 + 2 * Math.sin(x / 7);
    const height = (x, z) => ground(
      11.5 * smooth(-7, -22, x + 2.5 * Math.sin(z / 8)) * rough(x, z) * (1 - 0.9 * Math.exp(-sq((z - pass(x)) / 2.5)))
        + 6 * bump(x, z, 25, -25, 9, 6) * rough(x, z) + 3 * bump(x, z, 30, 28, 10, 6),
      bed(x - river(z), 4));
    return {
      size: [80, 70], height,
      paint(P) {
        P.river(river, -35, 35, 4, true);
        P.tufts(220, level(height));
        P.road(P.along(pass, -40, -5).concat([[2, 0.5], [14, 0], [25, 0]]));
        P.name("Jingxing pass", -27, 7.4, 1.5);
        P.name("Taihang mountains", -25, -20, 1.9, { track: 0.4 });
        P.name("Mianman River", 9.4, 31, 1.4, { water: true });
        P.name("the plain of Zhao", 21, 15.4, 1.5);
      },
    };
  })();

  // VI. The Wei River in Qi, running north to the sea
  const weishui = (function () {
    const river = (z) => 2.5 * Math.sin(z / 10 + 0.5);
    const height = (x, z) => ground(
      (5.5 * bump(x, z, -31, 18, 8, 9) + 3.4 * bump(x, z, 33, -28, 9, 6) + 4.5 * bump(x, z, 31, 25, 8, 6) + 3.6 * bump(x, z, -31, -25, 9, 6)) * rough(x, z),
      bed(x - river(z), 5.6));
    return {
      size: [80, 70], height,
      paint(P) {
        P.river(river, -35, 35, 5.6, true);
        P.tufts(240, level(height));
        [14, -16].forEach((z) => P.line([[river(z) - 0.7, z + 0.7], [river(z), z - 0.7], [river(z) + 0.7, z + 0.7]], 2.4, 0.85, "#3d566e"));
        P.name("Wei River", 7.2, 14, 1.9, { water: true, tilt: -1.5, track: 0.35 });
        P.name("upstream", 7.6, 32, 1.3);
        P.name("to the sea", -9, -32, 1.3);
        P.name("the kingdom of Qi", 23, 17.6, 1.5);
      },
    };
  })();

  // VII. Gaixia, and the long road south from it to the Great River
  const gaixia = (function () {
    const huai = (x) => 6 + 2 * Math.sin(x / 10 + 1);
    const shore = (x) => 36.5 - 1.2 * Math.sin(x / 9);
    const marsh = (x, z) => bump(x, z, 7, 17, 9, 5);
    const height = (x, z) => ground(
      (5.5 * bump(x, z, 21, 26, 7, 5) + 4 * bump(x, z, -30, -34, 9, 7) + 3.5 * bump(x, z, 31, -37, 8, 6) + 3.5 * bump(x, z, -30, 27, 8, 7)) * rough(x, z),
      Math.max(bed(z - huai(x), 4.4), smooth(-0.6, 1.2, z - shore(x))));
    return {
      size: [76, 88], height,
      mist: [[-11, -32], [11, -32], [0, -23], [-15, -22], [15, -22], [0, -38]],
      paint(P) {
        P.river(huai, -38, 38, 4.4);
        P.line(P.along(shore, -38, 38), 3.4, 0.92);
        [1.1, 2.4, 4.1, 6].forEach((off, i) => {
          for (let x = -38 + P.rnd() * 3; x < 36;) {
            const x1 = Math.min(38, x + 6 + P.rnd() * 16);
            P.line(P.along((v) => shore(v) + off, x, x1), 2.4 - i * 0.15, 0.8 - i * 0.08, "#3d566e");
            x = x1 + 1.2 + P.rnd() * (2 + i);
          }
        });
        P.tufts(260, (x, z) => level(height)(x, z) && marsh(x, z) < 0.3);
        P.tufts(900, (x, z) => marsh(x, z) > 0.42, true);
        P.road([[0, -26], [0, -8], [-4, 4], [-10, 12], [-9, 20], [3, 28], [17, 33], [28, 35.4]]);
        P.road([[-10, 12], [-3, 13.6], [3, 15.6]], true);
        P.name("Huai River", 22, 2.4, 1.9, { water: true, track: 0.4 });
        P.name("Yinling", -17.4, 12.6, 1.4);
        P.name("the great marsh", 8, 24.4, 1.35);
        P.name("Dongcheng", 22, 20.4, 1.4);
        P.name("the Great River", -14, 41.6, 2.2, { water: true, track: 0.45 });
        P.name("Wu River crossing", 24, 34, 1.25);
      },
    };
  })();

  // The whole country, for the opening: Qin in the west behind its mountains, six kingdoms to the east.
  // Only the two great rivers are drawn, and the hills are kept low so that they hide nothing.
  const realm = (function () {
    const north = (z) => -12 + 1.4 * Math.sin(z / 6);                      // the Yellow River, coming down from the north
    const east = (x) => -4.6 - 0.27 * (x + 12) + 1.6 * Math.sin(x / 7);    // then turning east across the plain to the sea
    const great = (x) => 25.5 + 2 * Math.sin(x / 11 + 0.6);
    const ridge = (z) => -5 - 0.12 * (z + 8);                              // the mountain wall east of Qin
    const height = (x, z) => {
      const qinling = 5 * smooth(7, 2.5, Math.abs(z - 9 - 1.5 * Math.sin(x / 9))) * smooth(-2, -9, x);
      const wall = 4.2 * smooth(5, 1.8, Math.abs(x - ridge(z))) * smooth(6, 0, z) * smooth(-35, -27, z);
      const loess = 2.4 * smooth(-18, -25, z) * smooth(-16, -22, x);
      const wet = Math.max(
        z < -5.6 ? bed(x - north(z), 2.6) : 0,
        x > -13.6 ? bed(z - east(x), 2.8) : 0,
        bed(z - great(x), 3.8));
      return ground((qinling + wall + loess) * rough(x, z), wet);
    };
    return {
      size: [80, 70], height,
      paint(P) {
        const town = (x, z) => P.line([[x - 0.7, z - 0.7], [x + 0.7, z - 0.7], [x + 0.7, z + 0.7], [x - 0.7, z + 0.7], [x - 0.7, z - 0.7]], 2.2, 0.85);
        const realmName = (text, x, z, size) => P.name(text, x, z, size, { track: 0.8, a: 0.55 });
        P.river(great, -40, 40, 3.8);
        P.river(east, -13, 40, 2.8);
        P.river(north, -35, -5.9, 2.6, true);
        P.tufts(150, level(height));
        P.road([[16.5, -0.2], [13, -5.5], [4, -5.8], [-4, -5.6], [-12, -2.6], [-24, -5.4]]);      // the main road, through the pass
        P.road([[16, 2.5], [8, 9.6], [-3, 12.4], [-12, 10], [-19, 3], [-25, -3]], true);          // the back road, over the mountains
        P.road([[17, -0.5], [15.4, -8], [12.4, -18]]);                                            // the road north
        [[17, 0.6], [11.5, -19.5], [14.5, 9.4], [27, 32]].forEach(([x, z]) => town(x, z));
        // the seven kingdoms
        realmName("Qin", -29, 0, 2.7);
        realmName("Zhao", 10, -27.5, 2.5);
        realmName("Yan", 27, -29.5, 2.5);
        realmName("Qi", 29, -4, 2.5);
        realmName("Wei", 9, -2.4, 1.9);
        realmName("Hann", 2, 1.6, 1.9);
        realmName("Chu", 8, 19.4, 3.1);
        P.name("Yellow River", 29.5, -21.4, 1.6, { water: true, track: 0.35, tilt: -0.24 });
        P.name("the Great River", -14, 31, 2, { water: true, track: 0.45 });
        P.name("the pass", -14.5, -0.6, 1.2);
        P.name("the back road", -1, 14.8, 1.2, { tilt: 0.1 });
        P.name("Pei", 19.8, 0.7, 1.4);
        P.name("Julu", 14.8, -19.4, 1.4);
        P.name("Daze", 17.6, 9.5, 1.3);
        P.name("east of the river", 17.6, 32.4, 1.3);
      },
    };
  })();

  return { realm, julu, hongmen, chencang, pengcheng, jingxing, weishui, gaixia };
})();

// Runs the conversation: the opening page, the narrator's sentences and faces, the choices, the moves
// the reader makes on the table, and the chapter list. The words come from campaign.js; the 3D table is stage.js.
(function () {
  "use strict";
  const C = window.CAMPAIGN;
  const $ = (id) => document.getElementById(id);
  const DONE = "chuhan-done"; // chapters this viewer has finished, kept in their browser
  const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  // the battles are numbered; an optional opening stands before them without a number
  const numeral = (ch) => (ch.optional ? "" : NUMERALS[C.chapters.filter((c) => !c.optional).indexOf(ch)]);
  const pickRow = (text, go) => el("button", { type: "button", class: "choice", onclick: go }, el("span", null, inked(text)));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    kids.flat().forEach((c) => { if (c != null && c !== false) n.append(c); });
    return n;
  }

  // ---------- the narrator's faces ----------
  // The portrait is a profile in pen. Only the brow, the eye and the mouth are redrawn for each mood:
  // [brow, upper lid, iris x, iris y, iris size, mouth line, mouth open]
  const FACES = {
    calm: ["M71.6 51.6C74.8 49.6 79.4 49.4 82.6 50.4", "M73.4 56.8C75.4 54.8 78.6 54.6 80.8 56.2", 78.6, 56.9, 1.45, "M87.2 78.4C85 79.2 82.8 79.3 80.8 78.9"],
    wry: ["M71.4 50C74.6 47.2 79.4 46.8 82.8 48.6", "M73.4 57C75.6 55.8 78.6 55.6 80.8 56.6", 78.4, 57.3, 1.3, "M87.2 78.4C85 79.4 82.6 79 80.6 77.4"],
    excited: ["M71.2 48.6C74.6 45.8 79.6 45.6 83 47.6", "M73.2 56.6C75.2 53.6 79 53.4 81 55.8", 78.6, 56.6, 1.7, "", true],
    alarmed: ["M71.6 50.4C75 48 79.6 46.6 83 46.4", "M73.2 56.6C75.2 53.6 79 53.4 81 55.8", 78.8, 56.5, 1.7, "", true],
    grim: ["M71.4 50.2C74.8 50.4 79.6 51.4 82.8 52.8", "M73.6 57C75.8 55.9 78.8 55.9 80.8 56.8", 78.8, 57.4, 1.25, "M87.2 78.6C85 79 82.8 79.6 80.6 80.8"],
    impressed: ["M71.4 50C74.6 47.2 79.4 46.8 82.8 48.6", "M73.3 56.7C75.3 54.2 78.8 54 80.9 56", 78.6, 56.8, 1.55, "M87.2 78.4C85 79.6 82.6 79.4 80.4 77.8"],
    thinking: ["M71.6 50.8C74.8 48.4 79.4 48.2 82.6 49.6", "M73.4 56.8C75.4 54.8 78.6 54.6 80.8 56.2", 79.4, 56.1, 1.4, "M87.2 78.5C85.6 78.9 83.8 78.9 82.4 78.7"],
  };
  function face(mood) {
    const [brow, lid, ix, iy, ir, mouth, open] = FACES[mood] || FACES.calm;
    const lips = open
      ? '<path d="M87.1 78.3C85 78.7 82.8 78.5 81 77.7C82.6 80.9 84.8 81.9 86.8 81.4Z" fill="#3a2a1e"/><path class="c" d="M86.8 81.5C86.7 83 85.6 84 84.4 84.4"/>'
      : `<path class="c" d="${mouth}"/><path class="c" d="M87 79.6C86.8 81.4 85.6 82.8 84.4 83.8"/>`;
    return `<path class="c" d="${brow}"/><path class="c" d="${lid}"/><circle cx="${ix}" cy="${iy}" r="${ir}" fill="#3a2a1e"/>` +
      '<path class="h" d="M74.6 58.8C76.4 59.5 78.6 59.3 80 58.5"/>' + lips;
  }
  let moodNow = "";
  function setFace(mood) {
    if (mood === moodNow) return;
    moodNow = mood;
    $("face").innerHTML = face(mood);
    const p = $("portrait");
    p.classList.add("turn");
    setTimeout(() => p.classList.remove("turn"), 110);
    // news that startles him lifts his head
    p.classList.remove("start");
    if (mood === "excited" || mood === "alarmed") { void p.getBoundingClientRect(); p.classList.add("start"); }
  }

  // ---------- the table ----------
  const stage = window.THREE && window.Stage ? window.Stage.create($("table")) : null;
  if (!stage) $("table").append(el("p", { class: "nowebgl", text: "The 3D table needs WebGL, which this browser has switched off. The story still plays below." }));
  // the drawn panel that is laid over the map for scenes that happen indoors (scenes.js)
  const cutscene = window.Cut ? window.Cut.create($("cut")) : null;
  let loaded = null, loading = null; // the chapter whose ground is on the table, and the one being drawn
  // draws a chapter's ground and armies, once
  function lay(ch) {
    if (loaded === ch.id) return Promise.resolve();
    if (loading && loading.id === ch.id) return loading.drawn;
    const drawn = stage.load(ch).then(() => { loaded = ch.id; if (loading && loading.id === ch.id) loading = null; });
    loading = { id: ch.id, drawn };
    return drawn;
  }

  // ---------- where we are ----------
  let screen = "landing"; // landing | cover (the chapter list) | play
  let chapter = null, beat = 0, line = 0, picked = {}, ended = false;
  const playable = (ch) => !!(ch && ch.beats);
  const find = (id) => C.chapters.find((ch) => ch.id === id);

  const done = (function () {
    try { const a = JSON.parse(localStorage.getItem(DONE) || "[]"); return new Set(Array.isArray(a) ? a : []); }
    catch (err) { return new Set(); }
  })();
  const saveDone = () => { try { localStorage.setItem(DONE, JSON.stringify([...done])); } catch (err) { /* storage unavailable */ } };

  // the table after beat b: every "set" so far, laid over the ones before it. A cutscene is kept the same
  // way: which room (scene), where its people are (act), and where the eye is (view).
  function stateAt(b, ch) {
    const units = {}, beats = (ch || chapter).beats;
    let mist = 0, cam = null, scene = null, view = null, act = {};
    for (let i = 0; i <= b; i++) {
      const bt = beats[i];
      if ("scene" in bt) { scene = bt.scene || null; act = {}; view = null; } // a new drawing starts empty
      for (const [id, s] of Object.entries(bt.set || {})) units[id] = { ...(units[id] || { vis: "shown" }), ...s };
      // where someone comes in from belongs to the beat that says so, and is not carried on
      for (const [id, s] of Object.entries(bt.act || {})) act[id] = { vis: "shown", ...(act[id] || {}), from: null, ...s };
      if (bt.mist != null) mist = bt.mist;
      if (bt.cam) cam = bt.cam;
      if (bt.view) view = bt.view;
    }
    return { units, mist, cam, scene, cast: (ch || chapter).cast, act, view, focus: beats[b].focus || null };
  }
  // lay the cutscene over the map, or take it away, to match this beat
  function applyCut(animate) {
    const st = chapter && screen === "play" ? stateAt(beat) : null, showing = !!(st && st.scene);
    if (cutscene) cutscene.apply(showing ? st : null, animate);
    document.body.classList.toggle("cutting", showing);
    placeCut();
  }

  // ---------- one sentence at a time ----------
  // <bites>
  // A line of the script is handed over a sentence at a time, so that a tap never brings a paragraph.
  // Two sentences share a tap only when both are short.
  const BITE = 92;
  function sentences(text) {
    const out = [], stop = /[.!?][’”]?\s+(?=[‘“A-Z0-9])/g;
    let at = 0, m;
    while ((m = stop.exec(text))) { out.push(text.slice(at, m.index + m[0].length).trim()); at = m.index + m[0].length; }
    if (at < text.length) out.push(text.slice(at).trim());
    return out;
  }
  function bites(text) {
    const out = [];
    let cur = "", open = false; // open: a quotation is still running
    for (const s of sentences(text)) {
      if (cur && cur.length + 1 + s.length <= BITE) cur += " " + s;
      else {
        if (cur) out.push(cur);
        cur = (open && s[0] !== "‘" ? "‘" : "") + s; // speech that runs on opens with its quote mark again
      }
      for (let i = 0; i < s.length; i++) {
        if (s[i] === "‘") open = true;
        else if (s[i] === "’" && /[.!?,”]/.test(s[i - 1] || "")) open = false;
      }
    }
    if (cur) out.push(cur);
    return out;
  }
  // </bites>
  const bitten = new WeakMap();
  function bitesOf(lines) {
    if (!bitten.has(lines)) bitten.set(lines, lines.flatMap(([mood, text]) => bites(text).map((t) => [mood, t])));
    return bitten.get(lines);
  }
  // what the narrator has to say in this beat, or null when the reader has to answer or act first
  function linesNow() {
    const bt = chapter.beats[beat];
    if (bt.tap) return null;
    if (!bt.choice) return bitesOf(bt.lines);
    return picked[beat] == null ? null : bitesOf(bt.choice.options[picked[beat]].reply);
  }

  // ---------- notes on names ----------
  // every phrase the glossary knows, longest first, so that "Han Xin" is found before "Han"
  const noted = new Map();
  (window.GLOSSARY || []).forEach((entry) => entry.keys.forEach((k) => noted.set(k, entry)));
  const finder = noted.size ? new RegExp("\\b(?:" + [...noted.keys()].sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b", "g") : null;
  // a line cut into plain text and terms. A term already met in this scene is left as plain text.
  function pieces(text, met) {
    const out = [];
    let at = 0;
    if (finder) for (const m of text.matchAll(finder)) {
      const entry = noted.get(m[0]);
      if (met.has(entry)) continue;
      met.add(entry);
      if (m.index > at) out.push({ text: text.slice(at, m.index) });
      out.push({ text: m[0], entry });
      at = m.index + m[0].length;
    }
    if (at < text.length) out.push({ text: text.slice(at) });
    return out;
  }
  // ---------- the three leads ----------
  // Liu Bang, Han Xin and Xiang Yu are each written in their own colour wherever they are named
  const leads = C.cast || [];
  const leadFinder = leads.length ? new RegExp("\\b(?:" + leads.map((c) => c.name).join("|") + ")\\b", "g") : null;
  const leadOf = (name) => leads.find((c) => c.name === name);
  // a text cut into plain stretches and leads' names
  function cut(text) {
    const out = [];
    let at = 0;
    if (leadFinder) for (const m of text.matchAll(leadFinder)) {
      if (m.index > at) out.push({ text: text.slice(at, m.index) });
      out.push({ text: m[0], lead: leadOf(m[0]) });
      at = m.index + m[0].length;
    }
    if (at < text.length) out.push({ text: text.slice(at) });
    return out;
  }
  // the same text as page content, the names in their colours
  const inked = (text) => cut(text || "").map((p) => (p.lead ? el("span", { class: "lead " + p.lead.tone, text: p.text }) : p.text));

  let noteOn = null; // the underlined term whose note is showing
  function hideNote() {
    $("note").hidden = true;
    if (noteOn) noteOn.classList.remove("open");
    noteOn = null;
  }
  function showNote(entry, term) {
    const same = noteOn === term;
    hideNote();
    if (same) return; // a second tap puts the note away
    $("note").replaceChildren(el("b", { class: "name" }, inked(entry.name)), ...inked(entry.text));
    $("note").hidden = false;
    noteOn = term; term.classList.add("open");
  }

  // ---------- talking ----------
  // one sentence, inked in a word at a time from the left. Nothing moves; the words only darken.
  function say(mood, text, met) {
    const lineEl = $("line");
    lineEl.hidden = false;
    lineEl.dataset.mood = mood;
    setFace(mood);
    $("line-sr").textContent = text;
    let n = 0;
    const words = (t) => t.split(/(\s+)/).filter(Boolean).map((w) => (/^\s+$/.test(w) ? w
      : el("span", { class: "w", style: "animation-delay:" + Math.min(n++ * 24, 560) + "ms", text: w })));
    // a name that is also an underlined term keeps both; elsewhere the plain stretches are searched for names
    const named = pieces(text, met || new Set()).flatMap((p) => (p.entry ? [{ ...p, lead: leadOf(p.text) }] : cut(p.text)));
    lineEl.replaceChildren(...named.flatMap((p) => {
      if (!p.entry && !p.lead) return words(p.text);
      const inner = p.entry && !p.lead
        ? cut(p.text).flatMap((q) => (q.lead ? [el("span", { class: "lead " + q.lead.tone }, words(q.text))] : words(q.text)))
        : words(p.text);
      const span = el("span", { class: ((p.entry ? "term " : "") + (p.lead ? "lead " + p.lead.tone : "")).trim() }, inner);
      if (p.entry) {
        span.tabIndex = 0; span.setAttribute("role", "button");
        span.addEventListener("click", (e) => { e.stopPropagation(); showNote(p.entry, span); });
        span.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); showNote(p.entry, span); } });
      }
      return [span];
    }));
  }

  function render() {
    const bt = chapter.beats[beat], lines = ended ? null : linesNow();
    const prompt = $("prompt"), choices = $("choices"), lineEl = $("line"), nextBtn = $("btn-next");
    const acting = !ended && !!bt.tap;
    hideNote();
    // how far through the chapter: a hairline that fills
    const here = lines ? (line + 1) / lines.length : acting || ended ? 1 : 0.5;
    $("dots").firstElementChild.style.width = (ended ? 100 : ((beat + here) / chapter.beats.length) * 100).toFixed(1) + "%";
    $("btn-back").disabled = beat === 0 && line === 0 && !ended;
    $("caption").classList.toggle("act", acting);
    // the thing to touch is either an army on the map or a person in a cutscene
    const tap = acting && screen === "play" ? bt.tap : null;
    if (stage) stage.setTarget(tap && tap.unit ? tap.unit : null);
    if (cutscene) cutscene.setTarget(tap && tap.actor ? tap.actor : null);

    if (ended) {
      setFace("calm");
      const at = C.chapters.indexOf(chapter), after = C.chapters.slice(at + 1).find(playable);
      prompt.hidden = false; prompt.textContent = !after ? "That is the whole war." : chapter.optional ? "That is how it began." : "End of chapter " + numeral(chapter) + ".";
      lineEl.hidden = true; $("line-sr").textContent = prompt.textContent;
      const rows = [["Play this chapter again", () => open(chapter.id)], ["All the chapters", showCover]];
      if (after) rows.unshift(["Next: " + after.title, () => open(after.id)]);
      choices.replaceChildren(...rows.map(([text, go]) => pickRow(text, go)));
      nextBtn.disabled = true; nextBtn.textContent = "Next";
      return;
    }
    if (acting) { // the reader makes this move: on the table, or with the button
      setFace(bt.tap.mood || "wry");
      prompt.hidden = false; prompt.replaceChildren(...inked(bt.tap.prompt));
      lineEl.hidden = true; $("line-sr").textContent = bt.tap.prompt;
      choices.replaceChildren();
      nextBtn.disabled = false; nextBtn.textContent = bt.tap.button || "Do it";
      return;
    }
    if (!lines) { // stopped at a question
      setFace("thinking");
      prompt.hidden = false; prompt.replaceChildren(...inked(bt.choice.prompt));
      lineEl.hidden = true; $("line-sr").textContent = bt.choice.prompt;
      choices.replaceChildren(...bt.choice.options.map((o, i) => pickRow(o.text, () => pick(i))));
      nextBtn.disabled = true; nextBtn.textContent = "Next";
      return;
    }
    prompt.hidden = true; choices.replaceChildren();
    nextBtn.disabled = false;
    nextBtn.textContent = beat === chapter.beats.length - 1 && line === lines.length - 1 ? "Finish" : "Next";
    const met = new Set(); // terms already underlined earlier in this scene
    for (let i = 0; i < line; i++) pieces(lines[i][1], met);
    say(lines[line][0], lines[line][1], met);
  }

  function next() {
    if (!chapter || ended) return;
    const lines = linesNow();
    if (!lines && !chapter.beats[beat].tap) return; // a question waits for its answer
    if (lines && line < lines.length - 1) { line++; return render(); }
    if (beat < chapter.beats.length - 1) {
      beat++; line = 0;
      if (stage) stage.apply(stateAt(beat), true);
      applyCut(true);
      return render();
    }
    ended = true; done.add(chapter.id); saveDone(); drawCover();
    render();
  }
  function back() {
    if (!chapter) return;
    if (ended) { ended = false; return render(); }
    if (line > 0) { line--; return render(); }
    if (chapter.beats[beat].choice && picked[beat] != null) { delete picked[beat]; return render(); }
    if (beat === 0) return;
    beat--;
    const lines = linesNow();
    line = lines ? lines.length - 1 : 0;
    if (stage) stage.apply(stateAt(beat), false);
    applyCut(false);
    render();
  }
  function pick(i) { picked[beat] = i; line = 0; render(); }

  // ---------- the three pages ----------
  const top = document.querySelector(".top");
  // tell the table how much of the page the words cover, so the drawing sits in what is left
  function fit() {
    if (!stage) return placeCut();
    if (screen === "landing") stage.setInset($("landing-foot").offsetHeight - 44, $("landing-top").offsetHeight - 44);
    else stage.setInset($("talk").offsetHeight, top.offsetHeight - 30);
    placeCut();
  }
  // the cutscene panel sits in the middle of what the title and the narrator leave free, four wide to three high
  // On a short phone there is not room for both the drawing and his portrait: the portrait gives way.
  function placeCut() {
    const a = top.getBoundingClientRect().bottom - 30 + 8, full = Math.min(window.innerWidth - 32, 428) * 0.75;
    const tight = document.body.classList.contains("cutting") && $("talk").getBoundingClientRect().top - 10 - a < full * 0.72;
    document.body.classList.toggle("tight", tight);
    const b = tight ? $("caption").getBoundingClientRect().top - 12 : $("talk").getBoundingClientRect().top - 10;
    const room = Math.max(96, b - a), h = Math.min(room, full), w = h / 0.75;
    const s = $("cut").style;
    s.width = w + "px"; s.height = h + "px"; s.left = (window.innerWidth - w) / 2 + "px"; s.top = a + (room - h) / 2 + "px";
  }
  function show(name) {
    screen = name;
    document.body.dataset.screen = name;
    $("landing").hidden = name !== "landing";
    $("cover").hidden = name !== "cover";
    hideNote();
    if (stage) {
      stage.still = name === "cover"; // no need to keep re-inking a drawing that is covered
      stage.spin(name === "landing");
      if (name !== "play") stage.setTarget(null);
    }
    applyCut(false);
    fit();
  }
  const nextUp = () => C.chapters.filter(playable).find((ch) => !done.has(ch.id)) || C.chapters.find(playable);

  function drawCover() {
    $("begin-label").textContent = done.size ? "Continue" : "Begin";
    $("chapters").replaceChildren(...C.chapters.map((ch) => {
      const state = !playable(ch) ? "Not drawn yet" : done.has(ch.id) ? "Played" : "";
      const inner = [
        el("span", { class: "n", text: numeral(ch) }),
        el("span", { class: "t", text: ch.title }),
        el("span", { class: "d" }, el("span", { text: ch.date }), state ? el("span", { text: state }) : null),
      ];
      return el("li", null, playable(ch)
        ? el("button", { type: "button", class: "chapter", onclick: () => open(ch.id) }, inner)
        : el("div", { class: "chapter stub" }, inner));
    }));
  }
  function showCover() {
    show("cover");
    if (location.hash.length > 1) { try { location.hash = ""; } catch (err) { /* hash unavailable */ } }
  }
  // the opening page: the title, one line, and the map of the country turning underneath
  async function showLanding() {
    show("landing");
    const L = C.landing || {}, ch = find(L.chapter) || C.chapters.find(playable);
    if (!stage || !ch) return;
    await lay(ch);
    if (screen !== "landing" || loaded !== ch.id) return; // the reader has already moved on
    const state = stateAt(Math.min(L.beat || 0, ch.beats.length - 1), ch);
    if (L.cam) state.cam = L.cam;
    stage.apply(state, false);
    stage.spin(true);
  }
  async function putOnTable(ch, glide) {
    if (!stage) return;
    await lay(ch);
    if (chapter !== ch || screen !== "play" || loaded !== ch.id) return;
    stage.apply(stateAt(beat), !!glide);
  }
  function open(id, at) {
    const ch = find(id);
    if (!playable(ch)) return showCover();
    const glide = screen === "landing" && loaded === ch.id; // its map is already turning on the table: fly in from there
    chapter = ch; ended = false;
    beat = at && at.beat < ch.beats.length ? at.beat : 0;
    picked = (at && at.picked) || {};
    const lines = linesNow();
    line = at && lines && at.line < lines.length ? at.line : 0;
    moodNow = "";
    show("play");
    $("ch-title").textContent = ch.title;
    $("ch-date").textContent = ch.date;
    if (location.hash.slice(1) !== id) { try { location.hash = id; } catch (err) { /* hash unavailable */ } }
    render();
    putOnTable(ch, glide);
  }

  // ---------- wiring ----------
  $("who-name").textContent = C.narrator.name;
  $("hook").replaceChildren(...inked(C.hook));
  $("cast").replaceChildren(...leads.map((c) => el("div", null, el("dt", { class: c.tone, text: c.name }), el("dd", { text: c.role }))));
  $("note").addEventListener("click", hideNote);
  $("btn-next").addEventListener("click", next);
  $("btn-back").addEventListener("click", back);
  // a tap anywhere on his words brings the next sentence. A move on the table is never skipped this way.
  $("caption").addEventListener("click", (e) => {
    if (!chapter || ended || chapter.beats[beat].tap || e.target.closest("button, .term")) return;
    next();
  });
  $("btn-campaign").addEventListener("click", showCover);
  $("btn-list").addEventListener("click", showCover);
  $("btn-begin").addEventListener("click", () => { const ch = nextUp(); if (ch) open(ch.id); });
  $("btn-view").addEventListener("click", () => stage && stage.resetView());

  document.addEventListener("keydown", (e) => {
    if (!chapter || screen !== "play" || e.altKey || e.ctrlKey || e.metaKey) return;
    const onButton = e.target.closest && e.target.closest("button, [role=button]");
    const bt = chapter.beats[beat];
    if (e.key === "ArrowRight" || ((e.key === "Enter" || e.key === " ") && !onButton)) { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
    else if (/^[1-9]$/.test(e.key) && !ended && bt.choice && picked[beat] == null) {
      const i = Number(e.key) - 1;
      if (i < bt.choice.options.length) pick(i);
    }
  });

  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (!id) { if (screen === "play") showCover(); return; }
    if (playable(find(id)) && (screen !== "play" || !chapter || chapter.id !== id)) open(id);
  });

  if (stage) {
    stage.onTouch(() => $("hint").classList.add("gone"));
    // the reader touched the unit the story asked for
    stage.onPick(() => { if (screen === "play" && chapter && !ended && chapter.beats[beat].tap) next(); });
  }
  if (cutscene) cutscene.onPick(() => { if (screen === "play" && chapter && !ended && chapter.beats[beat].tap) next(); });
  const watch = new ResizeObserver(fit);
  [$("talk"), top, $("landing-top"), $("landing-foot")].forEach((n) => watch.observe(n));
  window.addEventListener("resize", fit);

  // ---------- start ----------
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ id: chapter && screen === "play" ? chapter.id : null, beat, line, picked }));
  let started = false;
  function start(data) {
    if (started) return;
    started = true;
    data = data || {};
    drawCover();
    const fromHash = location.hash.slice(1);
    if (playable(find(fromHash))) return open(fromHash);
    if (playable(find(data.id))) return open(data.id, data);
    showLanding();
  }
  if (hot && hot.ready) { hot.ready(start); setTimeout(start, 800); }
  else start((hot && hot.data) || {});
})();

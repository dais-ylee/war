// VI. The Wei River, winter 204 BC: Han Xin dams a river with sandbags and plays the coward.
// Only the thread: Xiang Yu's best general comes to stop Han Xin; Han Xin dries up the river, runs
// away across it, and lets the water go once the general has followed.
window.CAMPAIGN.chapters.push({
  id: "weishui", title: "Ten thousand sandbags", date: "Winter 204 BC",
  terrain: "weishui",
  units: [
    { id: "hx", side: "han", kind: "infantry", label: "Han Xin" },
    { id: "h2", side: "han", kind: "infantry", label: "" },
    { id: "hc", side: "han", kind: "cavalry", label: "" },
    { id: "dam", side: "han", kind: "dam", label: "Sandbags" },
    { id: "fl", side: "han", kind: "flood", label: "" },
    { id: "lj", side: "chu", kind: "infantry", label: "Xiang Yu’s general" },
    { id: "c2", side: "chu", kind: "infantry", label: "His army" },
  ],
  beats: [
    {
      cam: { az: 14, el: 44, dist: 72, look: [4, -2] },
      set: { hx: { at: [-9, 0], rot: 90 }, h2: { at: [-13, -11], rot: 90 }, hc: { at: [-14, 11] } },
      lines: [
        ["impressed", "Han Xin keeps winning in the north. One kingdom after another falls to him."],
        ["grim", "So Xiang Yu sends his best general, with a huge army, to stop Han Xin."],
      ],
    },
    {
      cam: { az: -18, el: 40, dist: 65, look: [8, 0] },
      set: { lj: { at: [12, 0], rot: 90 }, c2: { at: [17, -10], rot: 90 } },
      lines: [
        ["calm", "A river runs between the two armies. It is shallow enough to wade."],
        ["wry", "Xiang Yu’s general thinks Han Xin is a coward. He wants a quick fight."],
      ],
    },
    {
      choice: {
        prompt: "What should Han Xin do?",
        options: [
          { text: "Stay on his own side of the river", reply: [
            ["grim", "Han Xin is far from home, and short of food. He cannot wait."],
          ] },
          { text: "Cross at night and attack the camp", reply: [
            ["grim", "Xiang Yu’s general has far more men. Han Xin would be crushed."],
          ] },
          { text: "Attack, then pretend to run away", best: true, reply: [
            ["impressed", "Yes. Show Xiang Yu’s general the coward he expects to see."],
            ["excited", "But first, Han Xin does something to the river."],
          ] },
        ],
      },
    },
    {
      cam: { az: 20, el: 34, dist: 43, look: [2, 17] },
      set: { dam: { at: [0.6, 24] } },
      lines: [
        ["calm", "At night, Han Xin’s men pile sandbags across the river, upstream."],
        ["wry", "By morning the river is almost dry."],
      ],
    },
    {
      cam: { az: -8, el: 48, dist: 65, look: [2, 2] },
      tap: { unit: "hx", prompt: "Tap Han Xin to cross and attack.", button: "Attack" },
    },
    {
      set: { hx: { at: [6.6, 0] } },
      lines: [
        ["calm", "Han Xin crosses the dry riverbed, and attacks."],
      ],
    },
    { tap: { unit: "hx", prompt: "Tap Han Xin to run back across.", button: "Run", mood: "alarmed" } },
    {
      cam: { az: -8, el: 48, dist: 65, look: [0, 2] },
      set: { hx: { at: [-11, 0] }, lj: { at: [-4.4, 0] }, c2: { at: [9.5, -7] } },
      lines: [
        ["alarmed", "Han Xin pretends to lose, and runs back across!"],
        ["wry", "Xiang Yu’s general laughs, and chases Han Xin over the riverbed."],
      ],
    },
    {
      cam: { az: 8, el: 50, dist: 64, look: [2, 8] },
      tap: { unit: "dam", prompt: "Tap the sandbags to let the river go.", button: "Let it go", mood: "excited" },
    },
    {
      set: { dam: { vis: "broken" }, fl: { from: [1.2, 21], at: [-1.2, -10] } },
      lines: [
        ["excited", "Han Xin’s men pull the sandbags away. The whole river comes down at once!"],
        ["alarmed", "Xiang Yu’s general is cut off. Most of his army is stuck on the far bank."],
      ],
    },
    {
      cam: { az: 12, el: 46, dist: 68, look: [2, 0] },
      set: {
        fl: { at: [-2.1, -26], vis: "hidden" }, lj: { vis: "broken" }, hx: { at: [-8.6, 0] }, hc: { at: [-6, 8] },
        c2: { at: [21, -11], vis: "broken" },
      },
      lines: [
        ["grim", "Han Xin turns round, and kills Xiang Yu’s general."],
        ["calm", "The rest of the general’s army runs away."],
      ],
    },
    {
      cam: { az: 0, el: 60, dist: 83, look: [0, 0] },
      lines: [
        ["impressed", "Now the whole north is yours. Xiang Yu has no allies left."],
        ["thinking", "Xiang Yu offers Han Xin a deal: leave Liu Bang, and share the world."],
        ["calm", "Han Xin says no. He stays loyal to you."],
      ],
    },
  ],
});

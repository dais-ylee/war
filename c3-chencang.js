// III. Chencang, 206 BC: Han Xin takes command and finds another way through the mountains.
// Only the thread: you are shut in, you make Han Xin your general, he goes round by an old road,
// and you are out.
window.CAMPAIGN.chapters.push({
  id: "chencang", title: "The burned road", date: "Autumn 206 BC",
  terrain: "chencang",
  units: [
    { id: "nz", side: "han", kind: "camp", label: "Your camp" },
    { id: "lb", side: "han", kind: "infantry", label: "You" },
    { id: "hx", side: "han", kind: "infantry", label: "Han Xin" },
    { id: "zh", side: "dark", kind: "infantry", label: "The army on watch" },
  ],
  beats: [
    {
      cam: { az: 0, el: 60, dist: 83, look: [0, 2] },
      set: { nz: { at: [5, 28] }, lb: { at: [-5, 24] }, zh: { at: [13, -20] } },
      lines: [
        ["calm", "You are stuck in Han, the far valley Xiang Yu gave you. Mountains shut you in."],
        ["wry", "There was one road out. You burned it, so Xiang Yu would think you had given up."],
        ["grim", "Xiang Yu set an army to watch the place where that road came out."],
      ],
    },
    {
      cam: { az: 16, el: 36, dist: 40, look: [6, 25] },
      set: { hx: { at: [15, 24] } },
      lines: [
        ["grim", "Your men are homesick. Every night more of them run away."],
        ["impressed", "So you take a gamble. You give your whole army to a young unknown: Han Xin."],
      ],
    },
    {
      cam: { az: 0, el: 60, dist: 85, look: [0, 0] },
      lines: [
        ["thinking", "Han Xin must get your army out. But the road is ash, and its far end is watched."],
      ],
    },
    {
      choice: {
        prompt: "What should Han Xin do?",
        options: [
          { text: "Rebuild the burned road", reply: [
            ["grim", "The army on watch would hear every hammer, and be waiting at the far end."],
          ] },
          { text: "Stay and train for a few years", reply: [
            ["grim", "Every month you wait, more of your men run home."],
          ] },
          { text: "Find another way through the mountains", best: true, reply: [
            ["impressed", "There is one: an old road far to the west, almost forgotten."],
          ] },
        ],
      },
    },
    { tap: { unit: "hx", prompt: "Tap Han Xin to take the old road.", button: "March" } },
    {
      cam: { az: -24, el: 44, dist: 72, look: [-10, -2] },
      set: { hx: { at: [-29, -11] }, lb: { at: [-23, 12] } },
      lines: [
        ["excited", "Han Xin leads your army out by the old road, far from the army on watch!"],
      ],
    },
    {
      cam: { az: -34, el: 36, dist: 44, look: [-20, -16] },
      set: { zh: { at: [-15, -17], rot: 70 }, hx: { at: [-26, -11] } },
      lines: [
        ["alarmed", "The army on watch rushes over to stop Han Xin. Han Xin beats it."],
      ],
    },
    {
      cam: { az: 0, el: 60, dist: 83, look: [0, -4] },
      set: { zh: { at: [22, -15], vis: "broken" }, hx: { at: [12, -17] }, lb: { at: [-14, -17] } },
      lines: [
        ["impressed", "You are out. Now all of Qin’s old land is yours."],
        ["wry", "Xiang Yu is far away, fighting a revolt."],
        ["thinking", "Xiang Yu thinks you will stop here. You will not."],
      ],
    },
  ],
});

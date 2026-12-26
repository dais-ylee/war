// IV. Pengcheng, 205 BC: Xiang Yu takes back his capital with thirty thousand horsemen.
// Only the thread: you take his capital with a huge army, he comes round behind you with a small one,
// and you barely get away.
window.CAMPAIGN.chapters.push({
  id: "pengcheng", title: "Thirty thousand horsemen", date: "Spring 205 BC",
  terrain: "pengcheng",
  units: [
    { id: "pc", side: "pale", kind: "city", label: "Xiang Yu’s capital" },
    { id: "h1", side: "han", kind: "infantry", label: "Your army" },
    { id: "h2", side: "han", kind: "infantry", label: "Your allies" },
    { id: "h3", side: "han", kind: "infantry", label: "" },
    { id: "lb", side: "han", kind: "rider", label: "You" },
    { id: "x1", side: "chu", kind: "cavalry", label: "Xiang Yu" },
    { id: "x2", side: "chu", kind: "cavalry", label: "Xiang Yu’s riders" },
  ],
  beats: [
    {
      cam: { az: 0, el: 60, dist: 81, look: [0, -2] },
      set: { pc: { at: [10, -6] }, h1: { at: [1, 5] }, h2: { at: [-5, -11] }, h3: { at: [13, 9] } },
      lines: [
        ["calm", "Now you march east, straight at Xiang Yu."],
        ["impressed", "Other kings join you. Your army grows to half a million men."],
        ["wry", "Xiang Yu is away at another war. You walk into his capital."],
      ],
    },
    {
      cam: { az: -18, el: 34, dist: 43, look: [6, 0] },
      lines: [
        ["wry", "Your men find Xiang Yu’s treasure and his wine. They drink every day."],
      ],
    },
    {
      choice: {
        prompt: "What does Xiang Yu do?",
        options: [
          { text: "Marches his whole army home", reply: [
            ["thinking", "A big army is slow. You would see it coming for days."],
          ] },
          { text: "Asks his allies for help", reply: [
            ["wry", "His allies are with you now. They follow whoever is winning."],
          ] },
          { text: "Comes at once with only his horsemen", best: true, reply: [
            ["impressed", "Thirty thousand riders, against half a million men?"],
            ["grim", "Yes. You have read Xiang Yu right."],
          ] },
        ],
      },
    },
    {
      cam: { az: -30, el: 40, dist: 78, look: [-9, -6] },
      set: { x1: { at: [-20, -29] }, x2: { at: [-28, -29] } },
      tap: { unit: "x1", prompt: "Tap Xiang Yu to ride round behind your army.", button: "Ride" },
    },
    {
      set: { x1: { at: [-26, -7] }, x2: { at: [-27, 3] } },
      lines: [
        ["calm", "Xiang Yu rides round by night. At dawn he is behind you."],
      ],
    },
    {
      cam: { az: -10, el: 48, dist: 70, look: [4, -6] },
      set: { x1: { at: [-3, -6] }, x2: { at: [-9, 3] }, h2: { at: [14, -14], vis: "broken" }, h1: { at: [4, 9] }, h3: { at: [14, 12] } },
      lines: [
        ["excited", "Xiang Yu charges. By noon he is back inside his capital!"],
        ["grim", "Your huge army never even forms a line."],
      ],
    },
    {
      cam: { az: 14, el: 42, dist: 65, look: [2, 14] },
      set: { h3: { at: [9, 21.5], vis: "broken" }, h1: { at: [-3, 18] }, x1: { at: [5, 11] }, x2: { at: [-15, 7] } },
      lines: [
        ["alarmed", "Your men run. Xiang Yu drives them into the river."],
      ],
    },
    {
      cam: { az: -20, el: 36, dist: 44, look: [-2, 13] },
      mist: 1,
      set: { h1: { vis: "hidden" }, h2: { vis: "hidden" }, h3: { vis: "hidden" }, lb: { at: [-2, 12] }, x1: { at: [6, 8] }, x2: { at: [-10, 8] } },
      lines: [
        ["alarmed", "Xiang Yu’s riders surround you, three deep!"],
        ["thinking", "Then a great storm blows up. Sand fills the air, and noon turns dark as night."],
      ],
    },
    { tap: { unit: "lb", prompt: "Tap yourself to escape in the storm.", button: "Escape", mood: "alarmed" } },
    {
      cam: { az: 0, el: 60, dist: 83, look: [0, 0] },
      mist: 0.2,
      set: { lb: { at: [-36, 20] } },
      lines: [
        ["calm", "You get away with a few dozen riders."],
        ["grim", "Xiang Yu captures your father and your wife."],
        ["calm", "The kings who joined you go back to Xiang Yu."],
        ["thinking", "Thirty thousand riders beat half a million men. That is what Xiang Yu can do."],
      ],
    },
  ],
});

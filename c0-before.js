// Before the war, 221 to 208 BC. Only the thread: Qin takes everything, the people rise, and the two
// leaders set off in different directions with a prize waiting for whoever gets to the capital first.
// It asks no questions, but the reader makes four of its moves on the table.
window.CAMPAIGN.chapters.push({
  id: "before", title: "Before the war", date: "221 to 208 BC", optional: true,
  terrain: "realm",
  units: [
    { id: "xy", side: "dark", kind: "city", label: "Qin’s capital" },
    { id: "qa", side: "dark", kind: "infantry", label: "Qin’s armies" },
    { id: "qb", side: "dark", kind: "infantry", label: "" },
    { id: "cs", side: "pale", kind: "light", label: "Rebels" },
    { id: "xa", side: "chu", kind: "infantry", label: "Xiang Yu" },
    { id: "la", side: "han", kind: "infantry", label: "You" },
    { id: "zh", side: "dark", kind: "infantry", label: "Qin’s main army" },
  ],
  beats: [
    {
      cam: { az: 0, el: 60, dist: 81, look: [0, -2] },
      set: { xy: { at: [-30, -9] }, qa: { at: [-19.5, -7.5] } },
      lines: [
        ["calm", "I am Sima Qian. I wrote down the story of this war."],
        ["calm", "China was once seven kingdoms. The strongest was Qin, in the west."],
      ],
    },
    { tap: { unit: "qa", prompt: "Tap Qin’s armies to send them east.", button: "Send them" } },
    {
      cam: { az: 10, el: 56, dist: 79, look: [2, -4] },
      set: { qa: { at: [6, -15] }, qb: { from: [-19.5, -5], at: [23, 11] } },
      lines: [
        ["excited", "Qin conquered the other six kingdoms!"],
        ["grim", "Qin’s king became the First Emperor. He ruled by fear."],
      ],
    },
    {
      cam: { az: -6, el: 50, dist: 56, look: [12, 4] },
      set: { qa: { vis: "hidden" }, qb: { vis: "hidden" }, cs: { at: [9.5, 9] } },
      lines: [
        ["calm", "Then the First Emperor died."],
      ],
    },
    { tap: { unit: "cs", prompt: "Tap the rebels to rise against Qin.", button: "Rise up" } },
    {
      cam: { az: 16, el: 46, dist: 60, look: [20, 11] },
      set: { cs: { vis: "hidden" }, xa: { from: [32, 30], at: [28, 18] }, la: { at: [23.5, 5] } },
      lines: [
        ["excited", "The whole east rose up against Qin!"],
        ["calm", "Two rebel leaders matter in this story."],
        ["wry", "One is you. You are Liu Bang, a village constable. Nobody special."],
        ["impressed", "The other is Xiang Yu. He is young, noble, and a ferocious fighter."],
      ],
    },
    {
      cam: { az: -8, el: 54, dist: 72, look: [2, -4] },
      set: { zh: { at: [10, -15] } },
      lines: [
        ["impressed", "The rebels make a deal: whoever reaches Qin’s capital first will be king there."],
      ],
    },
    { tap: { unit: "la", prompt: "Tap your army to march on Qin’s capital.", button: "March" } },
    {
      set: { la: { at: [3, 8.6] } },
      lines: [
        ["calm", "You take the back road west, toward Qin’s capital."],
      ],
    },
    { tap: { unit: "xa", prompt: "Tap Xiang Yu to send him north.", button: "Send him" } },
    {
      set: { xa: { at: [19, -4.5] } },
      lines: [
        ["calm", "Xiang Yu goes north, to fight Qin’s main army."],
      ],
    },
  ],
});

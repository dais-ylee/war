// V. Jingxing, 205 BC: Han Xin fights with a river at his back, and swaps the enemy's flags.
// Only the thread: a small new army against a big one in a camp; the river keeps his own men from
// running, and the red flags make the enemy think it has already lost.
window.CAMPAIGN.chapters.push({
  id: "jingxing", title: "Backs to the river", date: "Autumn 205 BC",
  terrain: "jingxing",
  units: [
    { id: "hx", side: "han", kind: "infantry", label: "Han Xin" },
    { id: "r1", side: "han", kind: "infantry", label: "Han Xin’s men" },
    { id: "r2", side: "han", kind: "infantry", label: "" },
    { id: "hr", side: "han", kind: "cavalry", label: "Hidden riders" },
    { id: "z1", side: "dark", kind: "infantry", label: "Zhao’s army" },
    { id: "z2", side: "dark", kind: "infantry", label: "" },
    { id: "zc", side: "dark", kind: "camp", label: "Zhao’s camp" },
    { id: "rf", side: "han", kind: "camp", label: "Red flags" },
  ],
  beats: [
    {
      cam: { az: 0, el: 60, dist: 83, look: [0, 0] },
      set: { hx: { at: [-33, 3] }, zc: { at: [30, 0] }, z1: { at: [21, -5], rot: 90 }, z2: { at: [21, 5], rot: 90 } },
      lines: [
        ["grim", "You cannot beat Xiang Yu head on. So you try another way."],
        ["calm", "You send Han Xin north, to conquer the kingdoms on Xiang Yu’s side."],
        ["calm", "The first kingdom is Zhao. Zhao’s army is huge, and sits in a walled camp."],
        ["wry", "Han Xin’s army is small. Most of his men have never fought."],
      ],
    },
    {
      cam: { az: 30, el: 40, dist: 72, look: [6, -8] },
      set: { hx: { at: [-17, -0.5] }, hr: { at: [22, -22], vis: "ghost" } },
      lines: [
        ["calm", "At night, Han Xin hides two thousand riders in the hills by Zhao’s camp."],
        ["thinking", "Each rider carries a red flag. Red is your colour."],
      ],
    },
    {
      choice: {
        prompt: "Where does Han Xin line up his men?",
        options: [
          { text: "On a hill, with a way back", reply: [
            ["grim", "New soldiers with a way back will use it."],
          ] },
          { text: "Hidden, as an ambush", reply: [
            ["wry", "Zhao’s army will not walk into it. It can stay safe in its camp."],
          ] },
          { text: "On the plain, with a river behind them", best: true, reply: [
            ["impressed", "With nowhere to run? Yes. That is the whole idea."],
          ] },
        ],
      },
    },
    {
      cam: { az: 18, el: 42, dist: 49, look: [8, 0] },
      set: { r1: { at: [3.2, -6], rot: 90 }, r2: { at: [5.4, 6], rot: 90 } },
      lines: [
        ["calm", "Han Xin lines up his men with a river at their backs."],
        ["wry", "Zhao’s soldiers laugh. Everybody knows you never fight with water behind you."],
      ],
    },
    {
      cam: { az: -6, el: 50, dist: 76, look: [2, 0] },
      tap: { unit: "hx", prompt: "Tap Han Xin to attack Zhao’s army.", button: "Attack" },
    },
    {
      cam: { az: -12, el: 46, dist: 65, look: [10, 0] },
      set: { hx: { at: [12, -0.5], rot: 90 }, z1: { at: [16.5, -4.5], rot: 90 }, z2: { at: [16.5, 4.5], rot: 90 } },
      lines: [
        ["excited", "Han Xin attacks. Zhao’s army comes out to fight him."],
      ],
    },
    { tap: { unit: "hx", prompt: "Tap Han Xin to run back to the river.", button: "Run", mood: "alarmed" } },
    {
      cam: { az: 24, el: 38, dist: 47, look: [10, 0] },
      set: { hx: { at: [7.6, 0], rot: 90 }, z1: { at: [12.4, -5], rot: 90 }, z2: { at: [12.8, 5.5], rot: 90 } },
      lines: [
        ["alarmed", "Han Xin pretends to lose, and runs back to the river!"],
        ["calm", "All of Zhao’s army leaves its camp to chase him."],
        ["impressed", "At the river, Han Xin’s men cannot run. So they fight like mad, and hold."],
      ],
    },
    {
      cam: { az: 30, el: 40, dist: 58, look: [20, -8] },
      set: { hr: { vis: "shown" } },
      tap: { unit: "hr", prompt: "Tap the hidden riders to take the empty camp.", button: "Ride in" },
    },
    {
      cam: { az: 40, el: 30, dist: 38, look: [26, -2] },
      set: { hr: { at: [25, -5] }, zc: { vis: "hidden" }, rf: { at: [30, 0] } },
      lines: [
        ["excited", "The hidden riders gallop into Zhao’s empty camp!"],
        ["calm", "They pull down Zhao’s flags, and put up red ones."],
      ],
    },
    {
      cam: { az: -10, el: 46, dist: 62, look: [19, 0] },
      set: {
        z1: { at: [20, -6], vis: "broken" }, z2: { at: [20, 6], vis: "broken" },
        hx: { at: [13, 0] }, r1: { at: [10, -9] }, r2: { at: [11, 9] }, hr: { vis: "hidden" },
      },
      lines: [
        ["calm", "Zhao’s army cannot break the line at the river. It turns back to its camp."],
        ["alarmed", "Red flags are flying all over the camp!"],
        ["grim", "Zhao’s soldiers think they have already lost. They panic and run."],
        ["impressed", "Han Xin wins. Zhao is yours."],
      ],
    },
    {
      cam: { az: 0, el: 60, dist: 83, look: [0, 0] },
      lines: [
        ["thinking", "Han Xin used two tricks."],
        ["thinking", "The river made his own men brave. The red flags made the enemy afraid."],
      ],
    },
  ],
});

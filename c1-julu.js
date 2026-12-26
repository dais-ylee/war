// I. Julu, 207 BC: Xiang Yu sinks his own boats. Only the thread: he crosses, he sinks the boats, he
// wins, and every other rebel kneels to him. The reader makes the three moves by touching the table.
window.CAMPAIGN.chapters.push({
  id: "julu", title: "The boats at Julu", date: "Winter 207 BC",
  terrain: "julu",
  units: [
    { id: "ju", side: "pale", kind: "city", label: "Julu" },
    { id: "wl", side: "dark", kind: "infantry", label: "Qin’s main army" },
    { id: "sj", side: "dark", kind: "infantry", label: "" },
    { id: "l1", side: "pale", kind: "camp", label: "Other rebels" },
    { id: "l2", side: "pale", kind: "camp", label: "" },
    { id: "xy", side: "chu", kind: "infantry", label: "Xiang Yu" },
    { id: "yb", side: "chu", kind: "infantry", label: "Xiang Yu’s men" },
    { id: "bo", side: "chu", kind: "boats", label: "Xiang Yu’s boats" },
  ],
  beats: [
    {
      cam: { az: 0, el: 60, dist: 81, look: [0, 0] },
      set: {
        ju: { at: [10, -20] }, wl: { at: [4, -11] }, sj: { at: [22, -16], rot: 60 },
        l1: { at: [-12, -29] }, l2: { at: [30, -29] },
        xy: { at: [3, 29] }, yb: { at: [-8, 28] }, bo: { at: [0, 18] },
      },
      lines: [
        ["calm", "This is Xiang Yu’s battle. You are far away, on the road to Qin’s capital."],
        ["thinking", "Watch how Xiang Yu fights. One day you will have to beat him."],
        ["grim", "Qin’s main army has surrounded the town of Julu."],
        ["wry", "Other rebel armies came to help. They are too scared to attack."],
      ],
    },
    {
      cam: { az: -20, el: 34, dist: 41, look: [-2, 24] },
      tap: { unit: "xy", prompt: "Tap Xiang Yu to send him over the river.", button: "Cross" },
    },
    {
      cam: { az: 12, el: 44, dist: 65, look: [0, 6] },
      set: { yb: { at: [-9, 8] }, xy: { at: [3, 9] } },
      lines: [
        ["calm", "Xiang Yu crosses the river. His army is much smaller than Qin’s."],
        ["thinking", "Behind Xiang Yu are the boats he came in."],
      ],
    },
    {
      choice: {
        prompt: "What does Xiang Yu do with his boats?",
        options: [
          { text: "Guards them", reply: [
            ["grim", "Then his men would fight with one eye on the way home."],
          ] },
          { text: "Waits for the other rebels", reply: [
            ["wry", "The other rebels are waiting to see who wins."],
          ] },
          { text: "Sinks them", best: true, reply: [
            ["excited", "Yes! You have read Xiang Yu right."],
          ] },
        ],
      },
    },
    {
      cam: { az: -24, el: 30, dist: 38, look: [0, 14] },
      tap: { unit: "bo", prompt: "Tap the boats to sink them.", button: "Sink them" },
    },
    {
      set: { bo: { vis: "broken" } },
      lines: [
        ["excited", "Xiang Yu sinks every boat!"],
        ["thinking", "Now his men cannot go home. They must win or die."],
      ],
    },
    {
      cam: { az: 14, el: 42, dist: 60, look: [2, 0] },
      tap: { unit: "xy", prompt: "Tap Xiang Yu to attack.", button: "Attack" },
    },
    {
      cam: { az: 20, el: 46, dist: 67, look: [2, -10] },
      set: { yb: { at: [-8, -3] }, xy: { at: [7, -5] } },
      lines: [
        ["excited", "Xiang Yu’s men attack. Each one fights like ten!"],
      ],
    },
    {
      cam: { az: -10, el: 50, dist: 72, look: [2, -12] },
      set: { wl: { vis: "broken" }, sj: { vis: "broken" }, xy: { at: [9, -9] } },
      lines: [
        ["impressed", "Xiang Yu destroys Qin’s main army."],
        ["impressed", "The other rebel leaders come to Xiang Yu on their knees."],
        ["calm", "From now on, every rebel army answers to Xiang Yu."],
      ],
    },
    {
      cam: { az: 0, el: 60, dist: 83, look: [0, 0] },
      lines: [
        ["wry", "But while Xiang Yu was fighting, you reached Qin’s capital first."],
        ["calm", "Xiang Yu is about to find out."],
      ],
    },
  ],
});

// VII. Gaixia, winter 202 BC: the songs of Chu, and the one boat at the Great River.
// Only the thread: you break the truce, Han Xin traps Xiang Yu, the songs take the heart out of his
// men, he rides for home, and at the river he will not get in the boat.
window.CAMPAIGN.chapters.push({
  id: "gaixia", title: "Songs on every side", date: "Winter 202 BC",
  terrain: "gaixia",
  units: [
    { id: "gx", side: "chu", kind: "city", label: "Gaixia" },
    { id: "cu", side: "chu", kind: "infantry", label: "" },
    { id: "xy", side: "chu", kind: "cavalry", label: "Xiang Yu" },
    { id: "hx", side: "han", kind: "infantry", label: "Han Xin" },
    { id: "kl", side: "han", kind: "infantry", label: "Left wing" },
    { id: "fr", side: "han", kind: "infantry", label: "Right wing" },
    { id: "lb", side: "han", kind: "infantry", label: "You" },
    { id: "gy", side: "han", kind: "cavalry", label: "Your horsemen" },
    { id: "bt", side: "pale", kind: "boats", label: "One boat" },
  ],
  beats: [
    {
      cam: { az: 0, el: 60, dist: 84, look: [-6, -14] },
      set: { gx: { at: [0, -31] }, cu: { at: [0, -21] }, xy: { at: [9, -23] }, lb: { at: [-27, -6], rot: 60 } },
      lines: [
        ["calm", "You and Xiang Yu have fought for years. Both armies are worn out."],
        ["calm", "So you make peace. You take the west. Xiang Yu takes the east."],
        ["calm", "Xiang Yu gives back your father and your wife, and turns for home."],
        ["grim", "Then you break the peace."],
      ],
    },
    { tap: { unit: "lb", prompt: "Tap your army to go after Xiang Yu.", button: "Chase him" } },
    {
      cam: { az: 0, el: 60, dist: 79, look: [0, -15] },
      set: { lb: { at: [0, -1], rot: 0 }, hx: { at: [0, -9] }, kl: { at: [-19, -13] }, fr: { at: [19, -13] } },
      lines: [
        ["impressed", "Han Xin joins you with his army. Now you have three times Xiang Yu’s men."],
      ],
    },
    {
      cam: { az: -14, el: 46, dist: 68, look: [0, -18] },
      set: { hx: { at: [0, -12] }, cu: { at: [0, -17] }, xy: { at: [8, -19] } },
      lines: [
        ["calm", "Han Xin attacks in the middle, then backs away. Xiang Yu follows him in."],
      ],
    },
    { tap: { unit: "hx", prompt: "Tap Han Xin to close the trap.", button: "Close it", mood: "excited" } },
    {
      set: { kl: { at: [-10, -19], rot: 60 }, fr: { at: [10.5, -14], rot: -60 } },
      lines: [
        ["excited", "Han Xin’s two wings close on Xiang Yu from both sides!"],
      ],
    },
    {
      cam: { az: -16, el: 44, dist: 65, look: [0, -22] },
      set: {
        cu: { at: [0, -24.6] }, xy: { at: [8.5, -24.8] }, hx: { at: [0, -15] },
        kl: { at: [-14, -27], rot: 90 }, fr: { at: [15, -29], rot: 90 }, lb: { at: [0, -7] },
      },
      lines: [
        ["grim", "For the first time in his life, Xiang Yu loses a battle."],
        ["calm", "Xiang Yu shuts himself inside the town of Gaixia. He has little food."],
      ],
    },
    {
      choice: {
        prompt: "How do you finish Xiang Yu?",
        options: [
          { text: "Storm the walls", reply: [
            ["grim", "Xiang Yu’s men fight hardest when they are trapped. You would lose half your army."],
          ] },
          { text: "Starve them out", reply: [
            ["thinking", "That takes months. Your allies may not stay that long."],
          ] },
          { text: "Make his men homesick", best: true, reply: [
            ["impressed", "Yes. Listen."],
          ] },
        ],
      },
    },
    {
      cam: { az: 20, el: 30, dist: 43, look: [0, -26] },
      mist: 0.55,
      lines: [
        ["calm", "Night falls. From all around the town comes singing."],
        ["impressed", "Your soldiers are singing the songs of Chu, Xiang Yu’s homeland."],
        ["grim", "Xiang Yu’s men hear the songs of home, and lose heart."],
        ["alarmed", "Xiang Yu thinks you have already conquered his homeland."],
      ],
    },
    { tap: { unit: "xy", prompt: "Tap Xiang Yu to break out of the town.", button: "Break out", mood: "alarmed" } },
    {
      cam: { az: 0, el: 60, dist: 96, look: [0, -6] },
      mist: 0.15,
      set: { xy: { at: [-4, 2] }, cu: { vis: "broken" }, gy: { from: [0, -14], at: [0, -9] } },
      lines: [
        ["excited", "That night Xiang Yu breaks out, with eight hundred riders!"],
        ["calm", "Your horsemen chase him south."],
      ],
    },
    {
      cam: { az: 24, el: 36, dist: 44, look: [17, 25] },
      mist: 0,
      set: { xy: { at: [20.6, 25.6] }, gy: { at: [10, 22] } },
      lines: [
        ["calm", "Your horsemen hunt Xiang Yu for days. In the end he has twenty-eight riders left."],
      ],
    },
    {
      cam: { az: -20, el: 34, dist: 40, look: [23, 33] },
      set: { xy: { at: [27, 33.4] }, bt: { at: [30.5, 38.8] }, gy: { at: [9, 29] } },
      lines: [
        ["calm", "Xiang Yu reaches the Great River. His homeland is on the other side."],
        ["calm", "One man is waiting there, with one boat. He offers to row Xiang Yu home."],
      ],
    },
    {
      choice: {
        prompt: "Does Xiang Yu get in the boat?",
        options: [
          { text: "Yes. He goes home and raises a new army", reply: [
            ["wry", "That is what you would do. Xiang Yu is not you."],
          ] },
          { text: "No. He stays on this bank", best: true, reply: [
            ["thinking", "Yes. By now you know Xiang Yu."],
          ] },
        ],
      },
    },
    {
      cam: { az: -6, el: 42, dist: 42, look: [23, 33] },
      set: { gy: { at: [17, 31.5] } },
      lines: [
        ["grim", "Xiang Yu refuses the boat."],
        ["grim", "He took eight thousand young men from his homeland to war. None are coming back."],
        ["grim", "Xiang Yu says he cannot face their fathers."],
      ],
    },
    {
      set: { xy: { vis: "broken" } },
      lines: [
        ["grim", "Xiang Yu turns and fights on foot. Then he kills himself."],
        ["calm", "Xiang Yu was thirty years old."],
      ],
    },
    {
      cam: { az: 0, el: 60, dist: 103, look: [0, 2] },
      lines: [
        ["impressed", "You become emperor. Your family rules China for four hundred years."],
        ["calm", "The Chinese still call themselves the people of Han."],
        ["thinking", "Xiang Yu was the better fighter. So why did you win?"],
        ["wry", "You listened to people cleverer than you. Xiang Yu listened to no one."],
      ],
    },
  ],
});

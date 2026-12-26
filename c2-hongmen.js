// II. The feast at Hong Gate, 206 BC: you talk your way out of your own execution.
// Only the thread: Xiang Yu means to kill you, you go and apologise, his adviser tries twice to have you
// killed at dinner, and you slip out. The armies are on the map; the dinner is a cutscene ("feast").
window.CAMPAIGN.chapters.push({
  id: "hongmen", title: "The feast at Hong Gate", date: "206 BC",
  terrain: "hongmen",
  units: [
    { id: "lc", side: "han", kind: "camp", label: "Your camp" },
    { id: "l1", side: "han", kind: "infantry", label: "Your army" },
    { id: "xc", side: "chu", kind: "camp", label: "Hong Gate" },
    { id: "x1", side: "chu", kind: "infantry", label: "Xiang Yu" },
    { id: "x2", side: "chu", kind: "infantry", label: "Xiang Yu’s army" },
    { id: "lb", side: "han", kind: "cavalry", label: "You" },
  ],
  // the people at the dinner, back to front. lead: whose colour the figure wears.
  cast: [
    { id: "fz", side: "chu", label: "Xiang Yu’s adviser", head: "old", poses: ["sit", "ring", "stand"] },
    { id: "xy", side: "chu", label: "Xiang Yu", poses: ["sit"] },
    { id: "lb", side: "han", label: "You", lead: "Liu Bang", poses: ["sit", "bow", "stand"] },
    { id: "sd", side: "chu", label: "Swordsman", poses: ["dance"] },
    { id: "bg", side: "han", label: "Your bodyguard", head: "wild", poses: ["guard"] },
  ],
  beats: [
    {
      cam: { az: 0, el: 60, dist: 81, look: [0, -2] },
      set: { lc: { at: [-27, 5] }, l1: { at: [-29, -5] } },
      lines: [
        ["impressed", "You reached Qin’s capital first. By the rebels’ deal, you should be king here."],
      ],
    },
    {
      cam: { az: 24, el: 40, dist: 68, look: [8, -6] },
      set: { x1: { from: [44, -14], at: [32, -12] }, x2: { from: [44, -22], at: [31, -22] } },
      lines: [
        ["alarmed", "Then Xiang Yu arrives, with four times as many men as you."],
        ["grim", "Xiang Yu is furious that you got here first."],
      ],
    },
    { tap: { unit: "x1", prompt: "Tap Xiang Yu to make camp.", button: "Make camp" } },
    {
      cam: { az: -6, el: 48, dist: 76, look: [-2, -3] },
      set: { xc: { at: [24, -5] }, x1: { at: [31, -15] }, x2: { at: [14, -18] }, lb: { at: [-21, 1] } },
      lines: [
        ["calm", "Xiang Yu camps at Hong Gate, close to your camp."],
        ["grim", "Xiang Yu’s adviser tells him to kill you at once."],
        ["grim", "Xiang Yu gives the order: attack at dawn."],
        ["thinking", "You hear of it that night."],
      ],
    },
    {
      choice: {
        prompt: "What do you do?",
        options: [
          { text: "Fight Xiang Yu", reply: [
            ["grim", "Xiang Yu has four times your men. You would not live to see noon."],
          ] },
          { text: "Run away tonight", reply: [
            ["grim", "Every other rebel army answers to Xiang Yu. There is nowhere to run."],
          ] },
          { text: "Go to Xiang Yu and apologise", best: true, reply: [
            ["impressed", "Straight into the camp of the man who wants you dead."],
            ["excited", "That is exactly what Liu Bang did. Watch."],
          ] },
        ],
      },
    },
    { tap: { unit: "lb", prompt: "Tap your riders to go to Xiang Yu’s camp.", button: "Ride" } },
    {
      set: { lb: { from: [-21, 1], at: [16, -9] } },
      lines: [
        ["calm", "At dawn you ride into Xiang Yu’s camp, with only a hundred men."],
      ],
    },

    // ----- Xiang Yu's tent: the dinner -----
    {
      scene: "feast", view: [185, 195, 300],
      act: { fz: { at: 76 }, xy: { at: 124 }, lb: { at: 238, pose: "bow", from: 420 } },
      lines: [
        ["calm", "You bow to Xiang Yu. You say you only kept Qin safe for him."],
        ["wry", "Xiang Yu believes you. He asks you to stay and drink."],
      ],
    },
    {
      view: [200, 198, 300],
      act: { lb: { at: 326, pose: "sit" }, fz: { pose: "ring", do: "lift" } },
      lines: [
        ["alarmed", "Xiang Yu’s adviser lifts a jade ring. It is a secret signal: kill Liu Bang."],
        ["thinking", "Xiang Yu sees the signal three times. He does nothing."],
      ],
    },
    {
      act: { fz: { pose: "sit", do: null }, sd: { at: 222, from: -30, do: "sway" } },
      lines: [
        ["alarmed", "So Xiang Yu’s adviser sends in a swordsman, to dance for the guests."],
        ["grim", "The swordsman’s real job is to kill you."],
      ],
    },
    {
      view: [270, 192, 330],
      act: { bg: { at: 420, from: 470 } },
      tap: { actor: "bg", prompt: "Tap your bodyguard to send him in.", button: "Burst in", mood: "alarmed" },
    },
    {
      view: [225, 192, 330],
      act: { bg: { at: 230 }, sd: { at: -40, vis: "hidden", do: null } },
      lines: [
        ["excited", "Your bodyguard bursts in, and glares at Xiang Yu!"],
        ["wry", "Xiang Yu only says: ‘A brave man! Give him wine.’"],
      ],
    },
    {
      view: [290, 192, 330],
      act: { bg: { at: 394 } },
      lines: [
        ["calm", "A little later, you say you need the toilet."],
      ],
    },
    { tap: { actor: "lb", prompt: "Tap yourself to slip out of the tent.", button: "Slip out" } },
    {
      act: { lb: { at: 478, pose: "stand", face: 1, vis: "hidden" }, bg: { at: 486, face: 1, vis: "hidden" } },
      lines: [
        ["wry", "You walk out with your bodyguard. You do not come back."],
      ],
    },

    // ----- the map: the ride home -----
    {
      scene: null,
      cam: { az: -8, el: 60, dist: 77, look: [-2, 2] },
      set: { lb: { from: [16, -9], at: [-22, 8] } },
      lines: [
        ["calm", "You ride home by a back path under the hills."],
      ],
    },

    // ----- Xiang Yu's tent, without you -----
    {
      scene: "feast", view: [130, 195, 250],
      act: { fz: { at: 76, pose: "stand", lean: 5 }, xy: { at: 124 } },
      lines: [
        ["grim", "Xiang Yu’s adviser is furious."],
        ["grim", "‘Liu Bang will take the world from you,’ he tells Xiang Yu."],
      ],
    },

    // ----- the map: what came of it -----
    {
      scene: null,
      cam: { az: 0, el: 60, dist: 83, look: [0, -2] },
      lines: [
        ["calm", "Xiang Yu shares out the empire. He keeps the best land for himself."],
        ["wry", "You get the worst: a far-off valley called Han."],
        ["thinking", "Xiang Yu’s adviser was right. Xiang Yu had you at his table, and let you go."],
      ],
    },
  ],
});

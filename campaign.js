// The script of the campaign. This file holds the narrator; each chapter is its own file (c1-julu.js
// and so on) and adds itself to CAMPAIGN.chapters. stage.js draws the table, lands.js the ground,
// and app.js runs the conversation.
//
// A chapter is a list of beats. A beat changes the table and gives the narrator some lines, or stops
// to ask the reader a question, or waits for the reader to make the next move on the table.
//   units: id, side (han | chu | dark | pale), kind (infantry | cavalry | rider | light | camp | city |
//          boats | dam | flood), label.
//   set:   where each unit is after this beat. at: [x, z] on the table (north is -z, east is +x).
//          rot is the block's angle in degrees. vis: shown | ghost (lying in wait) | broken | hidden.
//          from: [x, z] is where a unit that was off the table comes in from.
//   mist:  0 to 1.   cam: az (turn), el (tilt), dist, look: [x, z].
//   lines: [mood, text]. Moods: calm, wry, excited, alarmed, grim, impressed, thinking.
//          The reader is given one sentence to a tap (two when both are short), so write sentences
//          that stand alone, and keep each under about 80 characters.
// How it is told: the reader is Liu Bang, and the narrator says "you". Only three people have names
// (Liu Bang, Xiang Yu, Han Xin); everyone else is what they are to those three ("Xiang Yu’s adviser",
// "your bodyguard"), and their names live in the notes (glossary.js). Only the thread of each chapter
// is told: what the problem was, what was done, what came of it. One plain fact to a sentence.
//   choice: { prompt, options: [{ text, best, reply: [[mood, text]] }] }
//   tap:   { unit, prompt, button }. The unit is ringed on the table and the story waits until the
//          reader touches it (or presses the button). The beat after it shows what the move did.
// What happens indoors is shown as a cutscene instead: a drawn room with the people in it (scenes.js).
//   A unit whose label is "" carries no name tag (the second block of an army need not say its name again).
//   cast:  the chapter's people. id, side, label, head (plain | old | wild), poses (the first is the default),
//          lead (the name of the lead whose colour the figure wears, when its label is not that name).
//   scene: "feast" lays the drawing over the map; scene: null goes back to the map.
//   act:   where each person is after this beat, laid over the beats before it like "set".
//          at: x along the floor. pose. face: 1 right, -1 left. vis: shown | hidden. from: x to come in
//          from. lean: degrees forward. do: sway | lift | strike | null (a movement that keeps going).
//   view:  [centre x, centre y, width] of what the panel shows. focus: [ids] drawn in full, the rest faint.
//   tap:   { actor, prompt, button } rings a person instead of an army.
// A chapter marked optional: true is listed without a number and says so on the cover.

window.CAMPAIGN = {
  narrator: { name: "Sima Qian" },
  // the opening page: one line under the title, and what lies on the table behind it
  // (a chapter, the beat of it to show, and where to look from while it turns)
  hook: "You are Liu Bang. You and Xiang Yu bring down an empire. Then you fight over it.",
  landing: { chapter: "before", beat: 5, cam: { az: 24, el: 32, dist: 64, look: [2, 3] } },
  // The three leads. Each name is written in its own colour wherever it appears, in the talk and on the maps.
  // tone: han (red), xin (green) or chu (indigo); the colours themselves are set in index.html and stage.js.
  // role: the two words under the name on the chapter list.
  cast: [
    { name: "Liu Bang", tone: "han", role: "you" },
    { name: "Han Xin", tone: "xin", role: "your general" },
    { name: "Xiang Yu", tone: "chu", role: "your enemy" },
  ],
  chapters: [],
};

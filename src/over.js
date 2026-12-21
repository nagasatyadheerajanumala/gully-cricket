import { marker } from "./share.js";
export const over = [
  [
    "19.0",
    "164/5",
    "16 off 6",
    "Long-on drops back. One over left.",
    "Mira",
    marker + "Six off the last ball. I’m saying it now.",
    "",
  ],
  [
    "19.1",
    "168/5",
    "12 off 5",
    "Sliced over point. Four!",
    "LankaLion",
    "That was a great ball until it left his hand.",
    "4",
  ],
  [
    "19.2",
    "169/5",
    "11 off 4",
    "A single to deep cover.",
    "YorkerKing",
    marker + "Sri Lanka by four. Save this.",
    "1",
  ],
  [
    "19.3",
    "169/6",
    "11 off 3",
    "Middle stump goes flying!",
    "LankaLion",
    "Anyone got a spare middle stump?",
    "W",
  ],
  [
    "19.4",
    "173/6",
    "7 off 2",
    "First ball, straight past the bowler.",
    "Mira",
    "How does a new batter hit THAT first up?",
    "4",
  ],
  [
    "19.5",
    "175/6",
    "5 off 1",
    "A dive makes the second run.",
    "CoverDrive",
    "If this goes for six I’m naming my dog Long On.",
    "2",
  ],
  [
    "20.0",
    "181/6",
    "India win by 4 wickets",
    "Into the top tier! Six to win.",
    "Mira",
    "Someone check on Long On 😂",
    "6",
  ],
];
export function stamp(t = Date.now()) {
  return { toMillis: () => t, toDate: () => new Date(t) };
}
export function sample(i) {
  const [, , , , nick, body] = over[i];
  return {
    id: "ball" + i,
    uid: "demo" + nick,
    nick,
    body,
    at: stamp(),
    votes: [3, 2, 1, 6, 4, 8, 5][i],
  };
}

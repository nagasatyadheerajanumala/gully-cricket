// Run manually. Keep examples here separate from training data.
import { train, examples } from "../src/lens.js";
const holdout = {
  Questions: [
    "who bowls after this ?",
    "how many overs left ?",
    "what is DLS ?",
    "was there an edge ?",
    "why did they review ?",
  ],
  Predictions: [
    "my call a boundary",
    "i predict a tie",
    "they will win easily",
    "calling it now he gets out",
    "my call two wides",
  ],
  Tactics: [
    "save the yorker for later",
    "bring a slip in",
    "bowl spin at both ends",
    "pace off on this pitch",
    "attack the stumps",
  ],
  Reactions: [
    "what a six 🔥",
    "wow gone !",
    "beautiful shot 👏",
    "what a wicket",
    "unbelievable 😂",
  ],
  Conversation: [
    "good evening friends",
    "hello everyone from london",
    "hi guys",
    "thanks for that",
    "see you tomorrow",
  ],
};
const classify = train(examples);
const matrix = {};
let seen = 0,
  accepted = 0,
  correct = 0;
for (const [truth, lines] of Object.entries(holdout)) {
  matrix[truth] = {};
  for (const line of lines) {
    const predicted = classify(line)?.label ?? "abstain";
    matrix[truth][predicted] = (matrix[truth][predicted] || 0) + 1;
    seen++;
    if (predicted !== "abstain") accepted++;
    if (predicted === truth) correct++;
  }
}
console.table(matrix);
console.log({
  seen,
  coverage: accepted / seen,
  accuracyOverall: correct / seen,
  accuracyWhenAccepted: accepted ? correct / accepted : null,
});

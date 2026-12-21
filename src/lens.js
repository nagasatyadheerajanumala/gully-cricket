// A small multinomial naive Bayes baseline. Examples are original, not fan logs.
// The classifier never receives timestamps, account IDs or hidden posts.
export const examples = {
  Questions: [
    "what is the target ?",
    "how many runs do they need ?",
    "who is on strike ?",
    "why is that a wide ?",
    "where is the slip ?",
    "did it carry ?",
    "can someone explain this rule ?",
    "is he out ?",
    "when does play start ?",
    "was that a no ball ?",
  ],
  Tactics: [
    "bring back spin now",
    "need a yorker at the death",
    "keep a slip for the new ball",
    "move long on wider",
    "bowl slower cutters into the pitch",
    "save an over of pace",
    "field is too deep",
    "attack off stump with swing",
    "use a short ball next",
    "left hander against leg spin",
  ],
  Predictions: [
    "my call six next ball",
    "my call wicket this over",
    "i predict india win",
    "my call sri lanka win",
    "will go for four",
    "calling it now a hundred",
    "i reckon this ends level",
    "my call three runs",
    "we will win by ten",
    "my call a dot",
  ],
  Reactions: [
    "what a catch wow",
    "six six 🔥",
    "four !",
    "howzat !",
    "gone wicket !",
    "unbelievable shot",
    "no way 😂",
    "that was close",
    "beautiful batting 👏",
    "lets go 🔥",
  ],
  Conversation: [
    "hello everyone",
    "watching from home",
    "good morning guys",
    "anyone here from dubai",
    "tea time",
    "good game friends",
    "love this team",
    "thanks mate",
    "hi all",
    "great to see you",
  ],
};
const tokenize = (text) =>
  text.toLowerCase().match(/[\p{L}\p{N}]+|[?!🔥👏😂]/gu) || [];
export function train(samples) {
  const vocab = new Set();
  const model = Object.entries(samples).map(([label, lines]) => {
    const features = lines.flatMap(tokenize),
      counts = new Map();
    for (const word of features) {
      vocab.add(word);
      counts.set(word, (counts.get(word) || 0) + 1);
    }
    return { label, counts, size: features.length };
  });
  return (text) => {
    const words = [...new Set(tokenize(text))].filter((w) => vocab.has(w));
    if (!words.length) return null;
    const ranked = model
      .map(({ label, counts, size }) => ({
        label,
        score: words.reduce(
          (sum, w) =>
            sum + Math.log(((counts.get(w) || 0) + 1) / (size + vocab.size)),
          0,
        ),
      }))
      .sort((a, b) => b.score - a.score);
    const margin = ranked[0].score - ranked[1].score;
    return margin < 0.5 ? null : { label: ranked[0].label, margin };
  };
}
const classify = train(examples);
export function summarize(rows, predict = classify) {
  const buckets = new Map(),
    seen = new Set();
  for (const row of rows.slice(-50).reverse()) {
    const key = row.body.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const result = predict(row.body);
    if (!result || result.label === "Conversation") continue;
    const group = buckets.get(result.label) || {
      label: result.label,
      count: 0,
      margin: -Infinity,
    };
    group.count++;
    if (result.margin > group.margin) {
      group.body = row.body;
      group.margin = result.margin;
    }
    buckets.set(result.label, group);
  }
  return [...buckets.values()].sort((a, b) => b.count - a.count);
}
export function digest(node, rows) {
  const topics = summarize(rows);
  node.replaceChildren();
  const note = document.createElement("p");
  note.textContent = topics.length
    ? "Estimated topics · last 50 visible posts · fan opinions"
    : "Waiting for more cricket talk. English only for now.";
  node.append(note);
  for (const { label, count, body } of topics) {
    const line = document.createElement("p"),
      tag = document.createElement("b");
    tag.textContent = label + " · " + count + "  ";
    line.append(tag, document.createTextNode(body));
    node.append(line);
  }
}

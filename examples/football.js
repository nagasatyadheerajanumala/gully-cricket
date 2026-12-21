// Fictional local example. Import evaluateLineup from src/sports/index.js in a bundle.
// No backend permissions or video access are needed to implement a scoring rule.
export const fiveASide = {
  id: "park-friendly",
  title: "Harbour v Rovers",
  subtitle: "Fictional football example",
  size: 5,
  roster: [
    { id: "h1", name: "Ray", team: "Harbour", goals: 0, assists: 1, saves: 4 },
    { id: "h2", name: "Adi", team: "Harbour", goals: 1, assists: 0, saves: 0 },
    { id: "h3", name: "Jam", team: "Harbour", goals: 0, assists: 0, saves: 0 },
    { id: "r1", name: "Bo", team: "Rovers", goals: 1, assists: 0, saves: 0 },
    { id: "r2", name: "Sol", team: "Rovers", goals: 1, assists: 1, saves: 0 },
    { id: "r3", name: "Kit", team: "Rovers", goals: 0, assists: 1, saves: 6 },
  ],
  points: (p) => 5 * p.goals + 3 * p.assists + p.saves,
  explain: (p) =>
    p.goals + " goals · " + p.assists + " assists · " + p.saves + " saves",
  terms:
    "Five per goal, three per assist, one per save. Double for the captain.",
};

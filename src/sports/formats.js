export const formats = {
  cricket: {
    size: 11,
    points: (p) => p.runs + 25 * p.wickets + 8 * p.catches,
    fields: ["runs", "wickets", "catches"],
    terms: "1 per run, 25 per bowling wicket, 8 per catch or stumping.",
  },
  football: {
    size: 5,
    points: (p) => 5 * p.goals + 3 * p.assists + p.saves,
    fields: ["goals", "assists", "saves"],
    terms: "5 per goal, 3 per assist, 1 per save.",
  },
  basketball: {
    size: 5,
    points: (p) =>
      p.points + 2 * p.assists + p.rebounds + 3 * (p.blocks + p.steals),
    fields: ["points", "assists", "rebounds", "blocks", "steals"],
    terms: "1 per point or rebound, 2 per assist, 3 per block or steal.",
  },
};

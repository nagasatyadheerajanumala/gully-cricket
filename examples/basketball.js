import { formats } from "../src/sports/formats.js";
export const basketball = {
  ...formats.basketball,
  id: "court-friendly",
  title: "Comets v Waves",
  subtitle: "Fictional basketball",
  roster: [
    ["Rio", 18, 6, 2, 0, 1],
    ["Kiran", 12, 2, 12, 3, 0],
    ["CJ", 9, 5, 4, 0, 4],
    ["Ari", 8, 0, 5, 2, 1],
    ["Mo", 15, 4, 6, 1, 1],
    ["Sam", 22, 4, 3, 0, 2],
    ["Paz", 11, 3, 8, 2, 0],
    ["Ash", 6, 8, 1, 0, 1],
    ["Jo", 13, 0, 12, 4, 0],
    ["Max", 7, 2, 5, 0, 3],
  ].map(([name, points, assists, rebounds, blocks, steals], i) => ({
    name,
    id: "b" + i,
    team: i < 5 ? "Comets" : "Waves",
    points,
    assists,
    rebounds,
    blocks,
    steals,
  })),
  explain: (p) =>
    p.points +
    " PTS · " +
    p.assists +
    " AST · " +
    p.rebounds +
    " REB · " +
    p.blocks +
    " BLK · " +
    p.steals +
    " STL",
};

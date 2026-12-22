"""Build an offline India men's T20I index. No network or provider keys."""
import sys, json, zipfile
from collections import defaultdict

CUTOFF = "2025-09-26"
BOWLER_WICKETS = {"bowled", "caught", "caught and bowled", "stumped", "lbw", "hit wicket"}


def records(data):
    ids = data["info"]["registry"]["people"]
    pairs = defaultdict(lambda: [0] * 7)
    for innings in data["innings"]:
        if innings.get("super_over"):
            continue
        for over in innings["overs"]:
            phase = 0 if over["over"] < 6 else 1 if over["over"] < 15 else 2
            for d in over["deliveries"]:
                runs = d["runs"]
                bat = d["batter"]
                values = pairs[ids[bat], ids[d["bowler"]], phase]
                values[0] += runs["batter"]
                values[1] += "wides" not in d.get("extras", {})
                values[2] += runs["total"] == 0
                if not runs.get("non_boundary"):
                    values[3] += runs["batter"] == 4
                    values[4] += runs["batter"] == 6
                values[5] += sum(w["player_out"] == bat and w["kind"] in BOWLER_WICKETS
                                 for w in d.get("wickets", []))
                values[6] += 1
    return pairs


def build(source):
    matches = []
    with zipfile.ZipFile(source) as archive:
        for path in sorted(archive.namelist()):
            if not path.endswith(".json") or not path[:-5].isdigit():
                continue
            data = json.loads(archive.read(path))
            info = data["info"]
            if (info["match_type"] != "T20" or info["team_type"] != "international"
                    or info["gender"] != "male" or "India" not in info["teams"]
                    or info["dates"][0] > CUTOFF or not data.get("innings")):
                continue
            matches.append((info["dates"][0], path[:-5], data))
    if not matches:
        raise ValueError("No matching fixtures")
    players, fixtures, lines, squads = {}, [], [], {}
    for date, match, data in sorted(matches):
        info = data["info"]
        ids = info["registry"]["people"]
        if match in ("1415755", "1496937"):
            squads[match] = [ids[name] for team in info["players"].values() for name in team]
        for team in info["players"].values():
            for name in team:
                players[ids[name]] = name
        for (bat, bowl, phase), counts in sorted(records(data).items()):
            lines.append([bat, bowl, len(fixtures), phase, *counts])
        fixtures.append([date, match, next(t for t in info["teams"] if t != "India")])
    ids = sorted(set(x for row in lines for x in row[:2]))
    indices = {pid: n for n, pid in enumerate(ids)}
    return dict(squads=squads,players=[[pid, players[pid]] for pid in ids], matches=fixtures,
                rows=[[indices[a], indices[b], *counts] for a, b, *counts in lines])


if __name__ == "__main__":
    result = build(sys.argv[1])
    print(len(result["matches"]), "matches,", len(result["players"]), "players,", len(result["rows"]), "splits", file=sys.stderr)
    json.dump(result, sys.stdout, ensure_ascii=False, separators=(",", ":"))

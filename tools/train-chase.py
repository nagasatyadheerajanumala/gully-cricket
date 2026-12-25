"""Train on India men's T20I chases before 2024. Stdlib only."""
import json
import math
import sys
import zipfile

SPLIT = "2024-01-01"
END = "2025-09-26"


def extract(match):
    info = match["info"]
    date = info["dates"][0]
    if (info["match_type"] != "T20" or info["team_type"] != "international"
            or info["gender"] != "male" or "India" not in info["teams"]
            or date > END or info["overs"] != 20 or info["balls_per_over"] != 6
            or "method" in info["outcome"] or len(match.get("innings", [])) < 2):
        return
    inn = match["innings"][1]
    target = inn.get("target", {})
    if target.get("overs") != 20 or "runs" not in target or inn.get("penalty_runs"):
        return
    needed, lost, legal, rows = target["runs"], 0, 0, []
    for over in inn["overs"]:
        for d in over["deliveries"]:
            needed -= d["runs"]["total"]
            lost += sum(w["kind"] != "retired hurt" for w in d.get("wickets", []))
            if {"wides", "noballs"}.intersection(d.get("extras", {})):
                continue
            legal += 1
            if legal in range(36, 120, 6) and needed > 0 and lost < 10:
                rows.append((legal, needed, lost))
    if needed > 0 and legal < 120 and lost < 10:
        return
    if rows:
        return date, int(needed <= 0), rows


def features(balls, need, lost):
    return [1, (need * 6 / (120 - balls) - 8) / 4, (lost - 4) / 3, (balls - 78) / 42]


def predict(x, weights):
    return 1 / (1 + math.exp(-sum(a*b for a,b in zip(x,weights))))


def train(rows):
    weights = [0.] * 4
    for _ in range(800):
        grad = [0.] * 4
        for x, y in rows:
            error = predict(x, weights) - y
            for i in range(4):
                grad[i] += error * x[i]
        for i in range(4):
            weights[i] -= .4 * (grad[i] / len(rows) + (.002 * weights[i] if i else 0))
    return weights


def build(path):
    train_rows, test_rows = [], []
    counts = [0, 0]
    with zipfile.ZipFile(path) as archive:
        for name in sorted(archive.namelist()):
            if not name.endswith(".json") or not name[:-5].isdigit():
                continue
            game = extract(json.loads(archive.read(name)))
            if not game:
                continue
            date, y, rows = game
            counts[int(date >= SPLIT)] += 1
            dest = train_rows if date < SPLIT else test_rows
            dest.extend((features(*r), y) for r in rows)
    weights = train(train_rows)
    base = sum(y for _,y in train_rows) / len(train_rows)
    def brier(f):
        return round(sum((f(x)-y)**2 for x,y in test_rows)/len(test_rows), 5)
    return dict(split=SPLIT, through=END, trainMatches=counts[0], testMatches=counts[1],
                trainRows=len(train_rows), testRows=len(test_rows), weights=weights,
                baselineRate=base, baseline=brier(lambda x:base), brier=brier(lambda x:predict(x, weights)))


if __name__ == "__main__":
    print(json.dumps(build(sys.argv[1]), indent=2))

#!/usr/bin/env python3
"""build.py — builds index.html / en.html / curtain.html / events.html
from data/live-snapshot.json (a COPY of ui-v2-today/src/data.json, which was
fetched live at 04:55 on 22/12/2026).

No number is typed by hand: all figures come from the snapshot file.
Run from anywhere:  python3 scripts/build.py
"""
import json, os, re, datetime

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAP = os.path.join(HERE, "data", "live-snapshot.json")
D = json.load(open(SNAP, encoding="utf-8"))

def n(x):
    return f"{round(float(x)):,}"

# ── sanity: fail loudly if the snapshot is missing figures ──
for k in ("events", "tasks", "totals"):
    assert k in D, f"snapshot missing {k}"
t = D["tasks"][:1]
assert t, "no tasks in snapshot"

print("snapshot:", D["generatedAtLocal"], "· tasks", len(D["tasks"]), "· events", len(D["events"]))
print("totals:", json.dumps(D["totals"], ensure_ascii=False))

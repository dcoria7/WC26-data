#!/usr/bin/env python3
"""
Exporta para cada equipo clasificado (de `firebase_groups_json.json`) sus partidos
“recientes” y “próximos” usando SOLO `firebase_preworldcup_matches_json.json`.

Salida:
- `classified_teams_matches_export.json` en la raíz del workspace.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

REPO_DIR = Path(__file__).resolve().parent
GROUPS_JSON = REPO_DIR / "firebase_groups_json.json"
PRE_JSON = REPO_DIR / "firebase_preworldcup_matches_json.json"
OUT_JSON = REPO_DIR / "classified_teams_matches_export.json"


MONTHS_ES = {
    "enero": 1,
    "febrero": 2,
    "marzo": 3,
    "abril": 4,
    "mayo": 5,
    "junio": 6,
    "julio": 7,
    "agosto": 8,
    "septiembre": 9,
    "octubre": 10,
    "noviembre": 11,
    "diciembre": 12,
}


DATE_RE = re.compile(r"(\d{1,2}) de ([A-Za-záéíóúñ]+) (\d{4})")


def parse_spanish_date(date_str: Any) -> Optional[date]:
    if not isinstance(date_str, str):
        return None
    if date_str.strip().lower() == "por confirmar":
        return None
    m = DATE_RE.search(date_str)
    if not m:
        return None
    d = int(m.group(1))
    month_name = m.group(2).lower()
    y = int(m.group(3))
    mnum = MONTHS_ES.get(month_name)
    if not mnum:
        return None
    return date(y, mnum, d)


def is_placeholder_team(name: str) -> bool:
    n = (name or "").strip().lower()
    return (
        "ganador" in n
        or "tbd" in n
        or "path" in n
        or "fifa" in n
        or "uefa" in n
        or n == "tbd"
    )


def load_groups() -> List[str]:
    data = json.loads(GROUPS_JSON.read_text(encoding="utf-8"))
    groups = data.get("all_groups", {})
    teams: List[str] = []
    for _, g in groups.items():
        for t in g.get("teams", []):
            name = t.get("name")
            if isinstance(name, str) and not is_placeholder_team(name):
                teams.append(name)
    # dedupe but keep stable order
    seen = set()
    out: List[str] = []
    for t in teams:
        if t not in seen:
            out.append(t)
            seen.add(t)
    return out


def load_pre_matches() -> List[Dict[str, Any]]:
    data = json.loads(PRE_JSON.read_text(encoding="utf-8"))
    am = data.get("all_matches", {}).get("matches", [])
    return am if isinstance(am, list) else []


def match_involves_team(m: Dict[str, Any], team: str) -> bool:
    return m.get("homeTeam") == team or m.get("awayTeam") == team


def normalize_match(m: Dict[str, Any]) -> Dict[str, Any]:
    """
    Conserva el match “como viene” pero asegurando un formato estable para export.
    """
    return {
        "id": m.get("id"),
        "homeTeam": m.get("homeTeam"),
        "awayTeam": m.get("awayTeam"),
        "homeIcon": m.get("homeIcon"),
        "awayIcon": m.get("awayIcon"),
        "status": m.get("status"),
        "date": m.get("date"),
        "time": m.get("time"),
        "venue": m.get("venue"),
        "phase": m.get("phase"),
        "groupId": m.get("groupId"),
        "matchday": m.get("matchday"),
        "qualifier": m.get("qualifier"),
        "homeScore": m.get("homeScore"),
        "awayScore": m.get("awayScore"),
    }


def main(dry_run: bool = True) -> None:
    teams = load_groups()
    pre_matches = load_pre_matches()

    today = date.today()
    # “Últimos 6 meses + todo lo que quede hasta el Mundial”
    start = date(today.year, today.month, today.day)
    # rest 6 months (aprox 184 days to avoid month-boundary complexity)
    start = today.toordinal() - 184
    start = date.fromordinal(start)

    end = date(2026, 7, 19)

    # Pre-index matches date parsing
    parsed_matches: List[Tuple[date, Dict[str, Any]]] = []
    for m in pre_matches:
        dt = parse_spanish_date(m.get("date"))
        if dt is None:
            continue
        if start <= dt <= end:
            parsed_matches.append((dt, m))

    # Export structure
    export: Dict[str, Any] = {
        "window": {"start": start.isoformat(), "end": end.isoformat(), "today": today.isoformat()},
        "teams": {},
    }

    team_counts: Dict[str, Dict[str, int]] = {}
    for team in teams:
        recent: List[Tuple[date, Dict[str, Any]]] = []
        upcoming: List[Tuple[date, Dict[str, Any]]] = []
        for dt, m in parsed_matches:
            if not match_involves_team(m, team):
                continue
            if dt <= today:
                recent.append((dt, m))
            else:
                upcoming.append((dt, m))

        # recent: más reciente primero; upcoming: más cercano primero
        recent.sort(key=lambda x: x[0], reverse=True)
        upcoming.sort(key=lambda x: x[0])

        export["teams"][team] = {
            "recent": [normalize_match(m) for _, m in recent],
            "upcoming": [normalize_match(m) for _, m in upcoming],
        }
        team_counts[team] = {"recent": len(recent), "upcoming": len(upcoming)}

    if dry_run:
        total_recent = sum(v["recent"] for v in team_counts.values())
        total_upcoming = sum(v["upcoming"] for v in team_counts.values())
        print(f"DRY RUN")
        print(f"Teams (reales): {len(teams)}")
        print(f"Ventana: {start.isoformat()} -> {end.isoformat()} (today={today.isoformat()})")
        print(f"Total matches en recent: {total_recent}")
        print(f"Total matches en upcoming: {total_upcoming}")
        # muestra quick sanity: 5 equipos con más upcoming
        top_up = sorted(team_counts.items(), key=lambda kv: kv[1]["upcoming"], reverse=True)[:5]
        print("Top upcoming equipos:")
        for t, c in top_up:
            print(f" - {t}: recent={c['recent']} upcoming={c['upcoming']}")
        return

    # write export
    OUT_JSON.write_text(json.dumps(export, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: export generado en {OUT_JSON} (teams={len(teams)})")


if __name__ == "__main__":
    import argparse

    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true", help="Escribe classified_teams_matches_export.json")
    args = ap.parse_args()
    main(dry_run=not args.write)


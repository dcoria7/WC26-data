#!/usr/bin/env python3
"""
Sincroniza `firebase_preworldcup_matches_json.json` agregando partidos faltantes
desde `MANUAL_ADDITIONS` y, si existe, `missing_friendlies_report.json` (diff ESPN vs JSON).

Nota:
- En el entorno, Python no puede hacer fetch web directo (403); el reporte se genera aparte.
- El script mergea, deduplica por (fecha, equipos, fase), mapea iconos (incl. TEAMS del Mundial)
  y reordena por fecha descendente (más reciente arriba).
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from build_wc26_tournament_data import TEAMS as WC_TEAMS

REPO_DIR = Path(__file__).resolve().parent
PRE_JSON = REPO_DIR / "firebase_preworldcup_matches_json.json"
WC_JSON = REPO_DIR / "firebase_matches_json.json"
MISSING_REPORT_JSON = REPO_DIR / "missing_friendlies_report.json"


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


def parse_spanish_date(date_str: Optional[str]) -> Optional[Tuple[int, int, int]]:
    """
    Convierte '27 de marzo 2026' -> (2026, 3, 27).
    Devuelve None si el texto no matchea o es 'Por confirmar'.
    """
    if not date_str or not isinstance(date_str, str):
        return None
    if date_str.strip().lower() == "por confirmar":
        return None
    m = re.search(r"(\d{1,2}) de ([A-Za-záéíóúñ]+) (\d{4})", date_str)
    if not m:
        return None
    day = int(m.group(1))
    month_name = m.group(2).lower()
    year = int(m.group(3))
    month = MONTHS_ES.get(month_name)
    if not month:
        return None
    return (year, month, day)


def next_match_id(matches: List[Dict[str, Any]]) -> str:
    nums = []
    for m in matches:
        mid = m.get("id", "")
        if isinstance(mid, str) and mid.startswith("match_"):
            try:
                nums.append(int(mid.split("_")[1]))
            except Exception:
                pass
    max_num = max(nums) if nums else 0
    return f"match_{max_num + 1:03d}"


def load_json(path: Path) -> Dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def load_missing_report_additions() -> List[Dict[str, Any]]:
    """Partidos listados en `missing_friendlies_report.json` (ESPN vs JSON local)."""
    if not MISSING_REPORT_JSON.exists():
        return []
    data = load_json(MISSING_REPORT_JSON)
    out: List[Dict[str, Any]] = []
    for row in data.get("missing", []):
        if not isinstance(row, dict):
            continue
        home = row.get("homeOrTeamA")
        away = row.get("awayOrTeamB")
        date = row.get("date")
        if not isinstance(home, str) or not isinstance(away, str) or not isinstance(date, str):
            continue
        out.append(
            {
                "phase": "friendly",
                "groupId": "amistoso",
                "qualifier": "Amistoso internacional",
                "status": "scheduled",
                "date": date,
                "time": "Por confirmar",
                "venue": "Por confirmar",
                "homeTeam": home,
                "awayTeam": away,
            }
        )
    return out


def save_json(path: Path, data: Dict[str, Any]) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def is_placeholder_team(team: Any) -> bool:
    if not isinstance(team, str):
        return True
    tl = team.strip().lower()
    if tl in {"tbd", "tbd ", "tbd\t"}:
        return True
    if "ganador" in tl or "path" in tl or "repechaje" in tl or "ic path" in tl or "uefa path" in tl:
        return True
    return False


def build_icon_map(pre_matches: List[Dict[str, Any]], wc_matches: List[Dict[str, Any]]) -> Dict[str, str]:
    """
    Prioriza iconos ya existentes en preworldcup; si no, toma iconos del dataset del Mundial.
    Si el equipo no existe en ninguno, cae a 'tbd'.
    """
    icon_map: Dict[str, str] = {}

    for m in pre_matches:
        for role in ["home", "away"]:
            t = m.get(f"{role}Team")
            icon = m.get(f"{role}Icon")
            if isinstance(t, str) and isinstance(icon, str) and not is_placeholder_team(t):
                icon_map.setdefault(t, icon)

    for m in wc_matches:
        for role in ["home", "away"]:
            t = m.get(f"{role}Team")
            icon = m.get(f"{role}Icon")
            if isinstance(t, str) and isinstance(icon, str) and not is_placeholder_team(t):
                icon_map.setdefault(t, icon)

    return icon_map


def make_dedupe_key(match_obj: Dict[str, Any]) -> Optional[Tuple[str, frozenset, Optional[str]]]:
    """
    Deduplica por: (phase, conjunto(home/away), date).
    """
    phase = match_obj.get("phase")
    if not isinstance(phase, str):
        return None
    home = match_obj.get("homeTeam")
    away = match_obj.get("awayTeam")
    if not isinstance(home, str) or not isinstance(away, str):
        return None
    date = match_obj.get("date")
    if not isinstance(date, str):
        date = None
    return (phase, frozenset({home, away}), date)


MANUAL_ADDITIONS: List[Dict[str, Any]] = [
    # Ejemplo/arranque para corregir el caso que reportaste:
    # Alemania amistosos 27 y 30 de marzo 2026.
    # Fuentes consultadas (externas): ESPN + Bundesliga (verificar hora/venue si tu UI lo exige).
    {
        "phase": "friendly",
        "groupId": "amistoso",
        "qualifier": "Amistoso internacional",
        "status": "scheduled",
        "date": "27 de marzo 2026",
        "time": "3:45 PM",
        "venue": "Basel (Por confirmar)",
        "homeTeam": "Suiza",
        "awayTeam": "Alemania",
        "homeIcon": "ch",
        "awayIcon": "de",
    },
    {
        "phase": "friendly",
        "groupId": "amistoso",
        "qualifier": "Amistoso internacional",
        "status": "scheduled",
        "date": "30 de marzo 2026",
        "time": "2:45 PM",
        "venue": "Stuttgart (Por confirmar)",
        "homeTeam": "Alemania",
        "awayTeam": "Ghana",
        "homeIcon": "de",
        "awayIcon": "gh",
    },
    # ESPN lista partidos para el 9 de junio 2026 (amistosos).
    # gameIds (referencia): 401866138 (Moldova-Armenia), 401861661 (Hungary-Kazakhstan)
    {
        "phase": "friendly",
        "groupId": "amistoso",
        "qualifier": "Amistoso internacional",
        "status": "scheduled",
        "date": "9 de junio 2026",
        "time": "Por confirmar",
        "venue": "Por confirmar",
        "homeTeam": "Moldavia",
        "awayTeam": "Armenia",
    },
    {
        "phase": "friendly",
        "groupId": "amistoso",
        "qualifier": "Amistoso internacional",
        "status": "scheduled",
        "date": "9 de junio 2026",
        "time": "Por confirmar",
        "venue": "Por confirmar",
        "homeTeam": "Hungría",
        "awayTeam": "Kazajistán",
    },
]


def main() -> None:
    pre = load_json(PRE_JSON)
    pre_matches: List[Dict[str, Any]] = pre.get("all_matches", {}).get("matches", [])
    if not isinstance(pre_matches, list):
        raise SystemExit("Formato inesperado: all_matches.matches no es una lista")

    wc = load_json(WC_JSON)
    wc_matches: List[Dict[str, Any]] = wc.get("all_matches", {}).get("matches", [])

    icon_map = build_icon_map(pre_matches, wc_matches)
    for name, code in WC_TEAMS.items():
        if isinstance(name, str) and isinstance(code, str) and code not in {"", "tbd"}:
            icon_map.setdefault(name, code)

    existing_keys = set()
    for m in pre_matches:
        k = make_dedupe_key(m)
        if k:
            existing_keys.add(k)

    added: List[Dict[str, Any]] = []
    additions_to_process = list(MANUAL_ADDITIONS) + load_missing_report_additions()
    # Mantener el mismo esquema de ids consecutivos
    for add in additions_to_process:
        base = {
            "id": next_match_id(pre_matches),
            "homeTeam": add["homeTeam"],
            "homeIcon": add.get("homeIcon") or icon_map.get(add["homeTeam"], "tbd"),
            "awayTeam": add["awayTeam"],
            "awayIcon": add.get("awayIcon") or icon_map.get(add["awayTeam"], "tbd"),
            "homeScore": None,
            "awayScore": None,
            "status": add.get("status", "scheduled"),
            "date": add["date"],
            "time": add.get("time", ""),
            "venue": add.get("venue", ""),
            "phase": add["phase"],
            "groupId": add.get("groupId", "amistoso"),
            "matchday": None,
            "qualifier": add.get("qualifier", "Amistoso internacional"),
        }

        k = make_dedupe_key(base)
        if k and k in existing_keys:
            continue

        pre_matches.append(base)
        existing_keys.add(k)
        added.append(base)

    # Reordenar por fecha descendente (para que “más reciente” quede arriba,
    # consistente con tu inversión previa del array).
    def sort_key(m: Dict[str, Any]) -> Tuple[int, int, int]:
        d = parse_spanish_date(m.get("date"))
        if not d:
            return (0, 0, 0)
        return d

    pre_matches.sort(key=sort_key, reverse=True)

    pre["all_matches"]["matches"] = pre_matches
    save_json(PRE_JSON, pre)

    print(f"OK: pre-mundial: {len(pre_matches)} partidos totales.")
    print(f"Añadidos: {len(added)}")
    for m in added:
        print(f" - {m['id']}: {m['homeTeam']} vs {m['awayTeam']} ({m['date']})")


if __name__ == "__main__":
    main()


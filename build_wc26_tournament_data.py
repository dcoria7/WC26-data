#!/usr/bin/env python3
"""
Genera firebase_matches_json.json y firebase_groups_json.json para el Mundial 2026.
Calendario de fase de grupos según FIFA / Wikipedia (partidos 1–72, horarios locales de sede).
"""
import json
from pathlib import Path

DIR = Path(__file__).resolve().parent

TBD = "tbd"

# Nombre en español, código icono (flag-icons / mismo criterio que pre-mundial)
TEAMS = {
    "México": "mx",
    "Sudáfrica": "za",
    "Corea del Sur": "kr",
    "Ganador rep. UEFA D": TBD,
    "Canadá": "ca",
    "Ganador rep. UEFA A": TBD,
    "Catar": "qa",
    "Suiza": "ch",
    "Brasil": "br",
    "Marruecos": "ma",
    "Haití": "ht",
    "Escocia": "gb-sct",
    "Estados Unidos": "us",
    "Paraguay": "py",
    "Australia": "au",
    "Ganador rep. UEFA C": TBD,
    "Alemania": "de",
    "Curazao": "cw",
    "Costa de Marfil": "ci",
    "Ecuador": "ec",
    "Países Bajos": "nl",
    "Japón": "jp",
    "Ganador rep. UEFA B": TBD,
    "Túnez": "tn",
    "Bélgica": "be",
    "Egipto": "eg",
    "Irán": "ir",
    "Nueva Zelanda": "nz",
    "España": "es",
    "Cabo Verde": "cv",
    "Arabia Saudí": "sa",
    "Uruguay": "uy",
    "Francia": "fr",
    "Senegal": "sn",
    "Ganador FIFA PO2": TBD,
    "Noruega": "no",
    "Argentina": "ar",
    "Argelia": "dz",
    "Austria": "at",
    "Jordania": "jo",
    "Portugal": "pt",
    "Ganador FIFA PO1": TBD,
    "Uzbekistán": "uz",
    "Colombia": "co",
    "Inglaterra": "gb-eng",
    "Croacia": "hr",
    "Ghana": "gh",
    "Panamá": "pa",
}

def team_row(name: str) -> dict:
    return {
        "name": name,
        "icon": TEAMS[name],
        "points": 0,
        "played": 0,
        "won": 0,
        "drawn": 0,
        "lost": 0,
        "goals_for": 0,
        "goals_against": 0,
        "goal_difference": 0,
    }

GROUPS_ORDER = [
    ("group_a", "Grupo A", ["México", "Sudáfrica", "Corea del Sur", "Ganador rep. UEFA D"]),
    ("group_b", "Grupo B", ["Canadá", "Ganador rep. UEFA A", "Catar", "Suiza"]),
    ("group_c", "Grupo C", ["Brasil", "Marruecos", "Haití", "Escocia"]),
    ("group_d", "Grupo D", ["Estados Unidos", "Paraguay", "Australia", "Ganador rep. UEFA C"]),
    ("group_e", "Grupo E", ["Alemania", "Curazao", "Costa de Marfil", "Ecuador"]),
    ("group_f", "Grupo F", ["Países Bajos", "Japón", "Ganador rep. UEFA B", "Túnez"]),
    ("group_g", "Grupo G", ["Bélgica", "Egipto", "Irán", "Nueva Zelanda"]),
    ("group_h", "Grupo H", ["España", "Cabo Verde", "Arabia Saudí", "Uruguay"]),
    ("group_i", "Grupo I", ["Francia", "Senegal", "Ganador FIFA PO2", "Noruega"]),
    ("group_j", "Grupo J", ["Argentina", "Argelia", "Austria", "Jordania"]),
    ("group_k", "Grupo K", ["Portugal", "Ganador FIFA PO1", "Uzbekistán", "Colombia"]),
    ("group_l", "Grupo L", ["Inglaterra", "Croacia", "Ghana", "Panamá"]),
]

# Tuplas: (número FIFA, local, visitante, fecha, hora local sede, sede, groupId, jornada)
# Fuente: Wikipedia 2026 FIFA World Cup group stage (FIFA match numbers 1–72).
SCHEDULE = [
    (1, "México", "Sudáfrica", "11 de junio 2026", "1:00 PM", "Estadio Azteca, Ciudad de México", "group_a", 1),
    (2, "Corea del Sur", "Ganador rep. UEFA D", "11 de junio 2026", "8:00 PM", "Estadio Akron, Zapopan", "group_a", 1),
    (3, "Canadá", "Ganador rep. UEFA A", "12 de junio 2026", "3:00 PM", "BMO Field, Toronto", "group_b", 1),
    (4, "Estados Unidos", "Paraguay", "12 de junio 2026", "6:00 PM", "SoFi Stadium, Inglewood", "group_d", 1),
    (5, "Haití", "Escocia", "13 de junio 2026", "9:00 PM", "Gillette Stadium, Foxborough", "group_c", 1),
    (6, "Australia", "Ganador rep. UEFA C", "13 de junio 2026", "9:00 PM", "BC Place, Vancouver", "group_d", 1),
    (7, "Brasil", "Marruecos", "13 de junio 2026", "6:00 PM", "MetLife Stadium, East Rutherford", "group_c", 1),
    (8, "Catar", "Suiza", "13 de junio 2026", "12:00 PM", "Levi's Stadium, Santa Clara", "group_b", 1),
    (9, "Costa de Marfil", "Ecuador", "14 de junio 2026", "7:00 PM", "Lincoln Financial Field, Philadelphia", "group_e", 1),
    (10, "Alemania", "Curazao", "14 de junio 2026", "12:00 PM", "NRG Stadium, Houston", "group_e", 1),
    (11, "Países Bajos", "Japón", "14 de junio 2026", "3:00 PM", "AT&T Stadium, Arlington", "group_f", 1),
    (12, "Ganador rep. UEFA B", "Túnez", "14 de junio 2026", "8:00 PM", "Estadio BBVA, Guadalupe", "group_f", 1),
    (13, "Arabia Saudí", "Uruguay", "15 de junio 2026", "6:00 PM", "Hard Rock Stadium, Miami Gardens", "group_h", 1),
    (14, "España", "Cabo Verde", "15 de junio 2026", "12:00 PM", "Mercedes-Benz Stadium, Atlanta", "group_h", 1),
    (15, "Irán", "Nueva Zelanda", "15 de junio 2026", "6:00 PM", "SoFi Stadium, Inglewood", "group_g", 1),
    (16, "Bélgica", "Egipto", "15 de junio 2026", "12:00 PM", "Lumen Field, Seattle", "group_g", 1),
    (17, "Francia", "Senegal", "16 de junio 2026", "3:00 PM", "MetLife Stadium, East Rutherford", "group_i", 1),
    (18, "Ganador FIFA PO2", "Noruega", "16 de junio 2026", "6:00 PM", "Gillette Stadium, Foxborough", "group_i", 1),
    (19, "Argentina", "Argelia", "16 de junio 2026", "8:00 PM", "Arrowhead Stadium, Kansas City", "group_j", 1),
    (20, "Austria", "Jordania", "16 de junio 2026", "9:00 PM", "Levi's Stadium, Santa Clara", "group_j", 1),
    (21, "Ghana", "Panamá", "17 de junio 2026", "7:00 PM", "BMO Field, Toronto", "group_l", 1),
    (22, "Inglaterra", "Croacia", "17 de junio 2026", "3:00 PM", "AT&T Stadium, Arlington", "group_l", 1),
    (23, "Portugal", "Ganador FIFA PO1", "17 de junio 2026", "12:00 PM", "NRG Stadium, Houston", "group_k", 1),
    (24, "Uzbekistán", "Colombia", "17 de junio 2026", "8:00 PM", "Estadio Azteca, Ciudad de México", "group_k", 1),
    (25, "Ganador rep. UEFA D", "Sudáfrica", "18 de junio 2026", "12:00 PM", "Mercedes-Benz Stadium, Atlanta", "group_a", 2),
    (26, "Suiza", "Ganador rep. UEFA A", "18 de junio 2026", "12:00 PM", "SoFi Stadium, Inglewood", "group_b", 2),
    (27, "Canadá", "Catar", "18 de junio 2026", "3:00 PM", "BC Place, Vancouver", "group_b", 2),
    (28, "México", "Corea del Sur", "18 de junio 2026", "7:00 PM", "Estadio Akron, Zapopan", "group_a", 2),
    (29, "Brasil", "Haití", "19 de junio 2026", "9:00 PM", "Lincoln Financial Field, Philadelphia", "group_c", 2),
    (30, "Escocia", "Marruecos", "19 de junio 2026", "6:00 PM", "Gillette Stadium, Foxborough", "group_c", 2),
    (31, "Ganador rep. UEFA C", "Paraguay", "19 de junio 2026", "9:00 PM", "Levi's Stadium, Santa Clara", "group_d", 2),
    (32, "Estados Unidos", "Australia", "19 de junio 2026", "12:00 PM", "Lumen Field, Seattle", "group_d", 2),
    (33, "Alemania", "Costa de Marfil", "20 de junio 2026", "4:00 PM", "BMO Field, Toronto", "group_e", 2),
    (34, "Ecuador", "Curazao", "20 de junio 2026", "7:00 PM", "Arrowhead Stadium, Kansas City", "group_e", 2),
    (35, "Países Bajos", "Ganador rep. UEFA B", "20 de junio 2026", "12:00 PM", "NRG Stadium, Houston", "group_f", 2),
    (36, "Túnez", "Japón", "20 de junio 2026", "10:00 PM", "Estadio BBVA, Guadalupe", "group_f", 2),
    (37, "Uruguay", "Cabo Verde", "21 de junio 2026", "6:00 PM", "Hard Rock Stadium, Miami Gardens", "group_h", 2),
    (38, "España", "Arabia Saudí", "21 de junio 2026", "12:00 PM", "Mercedes-Benz Stadium, Atlanta", "group_h", 2),
    (39, "Bélgica", "Irán", "21 de junio 2026", "12:00 PM", "SoFi Stadium, Inglewood", "group_g", 2),
    (40, "Nueva Zelanda", "Egipto", "21 de junio 2026", "6:00 PM", "BC Place, Vancouver", "group_g", 2),
    (41, "Noruega", "Senegal", "22 de junio 2026", "8:00 PM", "MetLife Stadium, East Rutherford", "group_i", 2),
    (42, "Francia", "Ganador FIFA PO2", "22 de junio 2026", "5:00 PM", "Lincoln Financial Field, Philadelphia", "group_i", 2),
    (43, "Argentina", "Austria", "22 de junio 2026", "12:00 PM", "AT&T Stadium, Arlington", "group_j", 2),
    (44, "Jordania", "Argelia", "22 de junio 2026", "8:00 PM", "Levi's Stadium, Santa Clara", "group_j", 2),
    (45, "Inglaterra", "Ghana", "23 de junio 2026", "4:00 PM", "Gillette Stadium, Foxborough", "group_l", 2),
    (46, "Panamá", "Croacia", "23 de junio 2026", "7:00 PM", "BMO Field, Toronto", "group_l", 2),
    (47, "Portugal", "Uzbekistán", "23 de junio 2026", "12:00 PM", "NRG Stadium, Houston", "group_k", 2),
    (48, "Colombia", "Ganador FIFA PO1", "23 de junio 2026", "8:00 PM", "Estadio Akron, Zapopan", "group_k", 2),
    (49, "Escocia", "Brasil", "24 de junio 2026", "6:00 PM", "Hard Rock Stadium, Miami Gardens", "group_c", 3),
    (50, "Marruecos", "Haití", "24 de junio 2026", "6:00 PM", "Mercedes-Benz Stadium, Atlanta", "group_c", 3),
    (51, "Suiza", "Canadá", "24 de junio 2026", "12:00 PM", "BC Place, Vancouver", "group_b", 3),
    (52, "Ganador rep. UEFA A", "Catar", "24 de junio 2026", "12:00 PM", "Lumen Field, Seattle", "group_b", 3),
    (53, "Ganador rep. UEFA D", "México", "24 de junio 2026", "7:00 PM", "Estadio Azteca, Ciudad de México", "group_a", 3),
    (54, "Sudáfrica", "Corea del Sur", "24 de junio 2026", "7:00 PM", "Estadio BBVA, Guadalupe", "group_a", 3),
    (55, "Curazao", "Costa de Marfil", "25 de junio 2026", "4:00 PM", "Lincoln Financial Field, Philadelphia", "group_e", 3),
    (56, "Ecuador", "Alemania", "25 de junio 2026", "4:00 PM", "MetLife Stadium, East Rutherford", "group_e", 3),
    (57, "Japón", "Ganador rep. UEFA B", "25 de junio 2026", "6:00 PM", "AT&T Stadium, Arlington", "group_f", 3),
    (58, "Túnez", "Países Bajos", "25 de junio 2026", "6:00 PM", "Arrowhead Stadium, Kansas City", "group_f", 3),
    (59, "Ganador rep. UEFA C", "Estados Unidos", "25 de junio 2026", "7:00 PM", "SoFi Stadium, Inglewood", "group_d", 3),
    (60, "Paraguay", "Australia", "25 de junio 2026", "7:00 PM", "Levi's Stadium, Santa Clara", "group_d", 3),
    (61, "Noruega", "Francia", "26 de junio 2026", "3:00 PM", "Gillette Stadium, Foxborough", "group_i", 3),
    (62, "Senegal", "Ganador FIFA PO2", "26 de junio 2026", "3:00 PM", "BMO Field, Toronto", "group_i", 3),
    (63, "Egipto", "Irán", "26 de junio 2026", "8:00 PM", "Lumen Field, Seattle", "group_g", 3),
    (64, "Nueva Zelanda", "Bélgica", "26 de junio 2026", "8:00 PM", "BC Place, Vancouver", "group_g", 3),
    (65, "Cabo Verde", "Arabia Saudí", "26 de junio 2026", "7:00 PM", "NRG Stadium, Houston", "group_h", 3),
    (66, "Uruguay", "España", "26 de junio 2026", "6:00 PM", "Estadio Akron, Zapopan", "group_h", 3),
    (67, "Panamá", "Inglaterra", "27 de junio 2026", "5:00 PM", "MetLife Stadium, East Rutherford", "group_l", 3),
    (68, "Croacia", "Ghana", "27 de junio 2026", "5:00 PM", "Lincoln Financial Field, Philadelphia", "group_l", 3),
    (69, "Argelia", "Austria", "27 de junio 2026", "9:00 PM", "Arrowhead Stadium, Kansas City", "group_j", 3),
    (70, "Jordania", "Argentina", "27 de junio 2026", "9:00 PM", "AT&T Stadium, Arlington", "group_j", 3),
    (71, "Colombia", "Portugal", "27 de junio 2026", "7:30 PM", "Hard Rock Stadium, Miami Gardens", "group_k", 3),
    (72, "Ganador FIFA PO1", "Uzbekistán", "27 de junio 2026", "7:30 PM", "Mercedes-Benz Stadium, Atlanta", "group_k", 3),
]


def build_matches() -> list:
    by_num = {row[0]: row for row in SCHEDULE}
    out = []
    for n in range(1, 73):
        _, home, away, date_s, time_s, venue, gid, md = by_num[n]
        out.append({
            "id": f"match_{n:03d}",
            "homeTeam": home,
            "homeIcon": TEAMS[home],
            "awayTeam": away,
            "awayIcon": TEAMS[away],
            "homeScore": None,
            "awayScore": None,
            "status": "scheduled",
            "date": date_s,
            "time": time_s,
            "venue": venue,
            "phase": "group_stage",
            "groupId": gid,
            "matchday": md,
            "qualifier": None,
        })
    return out


def build_groups() -> dict:
    ag = {}
    for gid, title, teams in GROUPS_ORDER:
        ag[gid] = {
            "name": title,
            "teams": [team_row(t) for t in teams],
        }
    return ag


def main():
    matches = build_matches()
    groups = build_groups()

    matches_json = {
        "all_matches": {
            "matches": matches,
        },
    }
    groups_json = {"all_groups": groups}

    (DIR / "firebase_matches_json.json").write_text(
        json.dumps(matches_json, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    (DIR / "firebase_groups_json.json").write_text(
        json.dumps(groups_json, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"OK: {len(matches)} partidos, {len(groups)} grupos -> firebase_matches_json.json, firebase_groups_json.json")


if __name__ == "__main__":
    main()

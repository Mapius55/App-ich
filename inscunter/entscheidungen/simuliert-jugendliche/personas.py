# 100 erfundene Jugendliche für einen simulierten Test. Fester Zufallswert, damit es nachvollziehbar bleibt.
import json, random
r = random.Random(20261207)
def w(d):
    k = list(d); return r.choices(k, weights=[d[x] for x in k])[0]
namen_w = "Lea Mia Elena Lina Alina Nina Emma Sara Lara Leonie Jana Selina Aylin Zoe Malea Ronja Elif Noemi Luana Anja Seraina Mira Ladina Fabienne Céline".split()
namen_m = "Noah Luca Leon Elias Levin Nico Jonas Gian Dario Mattia Fabio Liam Ilir Samuel Tim Jan Robin Andrin Joel Arian Nils Yannick Luis Flurin Kenan".split()
namen_d = "Alex Kim Robin Sascha Noa Charlie".split()
orte = {"Stadt": ["Zürich", "Bern", "Basel", "Luzern", "St. Gallen", "Winterthur", "Chur"],
        "Agglomeration": ["Dietikon", "Emmen", "Köniz", "Wil SG", "Domat/Ems", "Baden", "Uster"],
        "Land": ["Thusis", "Ilanz", "Entlebuch", "Wattwil", "Langnau i.E.", "Appenzell", "Disentis"]}
lehren = ["Fachfrau/-mann Gesundheit", "Informatik", "Polymechanik", "Kauffrau/-mann", "Detailhandel", "Zimmerei", "Coiffeur/-euse", "Elektroinstallation", "Logistik", "Landwirtschaft", "Koch/Köchin", "Mediamatik"]
hobbys = ["Fussball", "Gaming", "Skaten", "Wandern", "Klettern", "Musik machen", "Zeichnen", "Snowboard/Ski", "Fotografie", "Mode", "Tanzen", "Unihockey", "Biken", "Pfadi/Jubla", "Lesen", "Kochen", "Fitness", "Anime", "Reiten", "Schwimmen", "Theater", "Basketball", "Autos/Töffli", "Serien"]
apps = {"WhatsApp": 95, "TikTok": 75, "Snapchat": 70, "Instagram": 70, "YouTube": 80, "BeReal": 15, "Discord": 30, "Strava": 8, "Pinterest": 25, "Twitch": 15, "Reddit": 10}
besonders = ["neu zugezogen, kennt noch kaum jemanden", "Legasthenie, liest ungern lange Texte", "trägt Brille, braucht grosse Schrift", "Deutsch ist Zweitsprache", "hat nach Schulwechsel den alten Freundeskreis verloren", "hatte schon eine schlechte Erfahrung mit Fremden online", "will Content Creator werden", "sehr schüchtern", "chronisch krank, oft wenig Energie", "ADHS", "viel Sport im Verein, Agenda voll", "sehr knappes Datenvolumen", "queer und vorsichtig, wem er/sie sich zeigt", "wohnt unter der Woche im Internat", "kümmert sich nachmittags um jüngere Geschwister", "spart Geld, kann sich wenig leisten"]
P = []
for i in range(100):
    alter = w({14: 15, 15: 17, 16: 18, 17: 18, 18: 17, 19: 15})
    g = w({"weiblich": 47, "männlich": 47, "nonbinär": 6})
    name = r.choice(namen_w if g == "weiblich" else namen_m if g == "männlich" else namen_d)
    art = w({"Stadt": 40, "Agglomeration": 35, "Land": 25})
    if alter <= 15: tat = w({"Sek": 70, "Gymnasium": 30})
    else: tat = w({"Lehre": 55, "Gymnasium/Kanti": 25, "FMS": 8, "Zwischenjahr": 7, "jobbt": 5})
    if tat == "Lehre": tat = "Lehre " + r.choice(lehren)
    a = sorted(set(r.choices(list(apps), weights=list(apps.values()), k=5)))
    P.append({
        "id": f"P{i+1:03d}", "name": name, "alter": alter, "geschlecht": g,
        "wohnort": r.choice(orte[art]), "wohnart": art, "taetigkeit": tat,
        "draussen": w({"selten": 30, "manchmal": 40, "oft": 30}),
        "sozial": w({"introvertiert": 30, "mittel": 40, "extrovertiert": 30}),
        "bildschirmzeit": w({"tief": 20, "mittel": 45, "hoch": 35}),
        "apps": a, "hobbys": r.sample(hobbys, 2),
        "eltern": w({"locker": 30, "normal": 50, "streng": 20}),
        "telefon": w({"iPhone": 60, "Android": 40}),
        "besonderheit": r.choice(besonders) if r.random() < 0.35 else None,
    })
# Gemischte Gruppen: jede Gruppe bekommt alle Altersstufen.
P.sort(key=lambda p: (p["alter"], p["id"]))
gruppen = [[] for _ in range(5)]
for k, p in enumerate(P): gruppen[k % 5].append(p)
for g, ps in enumerate(gruppen):
    json.dump(sorted(ps, key=lambda p: p["id"]), open(f"personas-{g+1}.json", "w"), ensure_ascii=False, indent=1)
json.dump(sorted(P, key=lambda p: p["id"]), open("personas.json", "w"), ensure_ascii=False, indent=1)
from collections import Counter
print(Counter(p["alter"] for p in P), Counter(p["geschlecht"] for p in P), Counter(p["wohnart"] for p in P), Counter(p["draussen"] for p in P), sum(1 for p in P if p["besonderheit"]))

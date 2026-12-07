# Wertet die simulierten Antworten aus. Aufruf: python3 -I auswerten.py <ordner>
# Liest antworten-1..5.json (frisch von den Prüfern) oder sonst antworten.json.
import json, sys, statistics as st
from collections import Counter, defaultdict
D = sys.argv[1]
P = {p["id"]: p for p in json.load(open(f"{D}/personas.json"))}
import os
if os.path.exists(f"{D}/antworten-1.json"):
    A = []
    for g in range(1, 6):
        for a in json.load(open(f"{D}/antworten-{g}.json")):
            a["_gruppe"] = g; A.append(a)
else:
    A = json.load(open(f"{D}/antworten.json"))
ids = [a["id"] for a in A]
assert len(A) == 100 and len(set(ids)) == 100 and set(ids) == set(P), (len(A), len(set(ids)))
GR = {"Chur", "Domat/Ems", "Thusis", "Ilanz", "Disentis"}
def proz(n, N=None): N = N or len(A); return f"{round(100*n/N)} %"
def verteilung(key, werte, menge=A):
    c = Counter(a[key] for a in menge); return " · ".join(f"{w}: {c.get(w,0)}" for w in werte)
aktiv = lambda a: a["nutzung"] in ("jede_woche", "ab_und_zu")
def nps(menge):
    n = len(menge); p = sum(a["empfehlen"] >= 9 for a in menge); d = sum(a["empfehlen"] <= 6 for a in menge)
    return round(100 * (p - d) / n)
out = []
o = out.append
o(f"N = {len(A)}")
o("verstanden: " + verteilung("verstanden", ["sofort", "nach_einer_weile", "nicht"]))
g = [a["gesamt"] for a in A]
o(f"gesamt: Mittel {st.mean(g):.1f}, Median {st.median(g)}, Verteilung " + " ".join(f"{k}:{Counter(g)[k]}" for k in range(11)))
o(f"empfehlen: Mittel {st.mean(a['empfehlen'] for a in A):.1f}, NPS {nps(A)} (9-10: {sum(a['empfehlen']>=9 for a in A)}, 0-6: {sum(a['empfehlen']<=6 for a in A)})")
o("installieren: " + verteilung("installieren", ["ja", "vielleicht", "nein"]))
o("nutzung: " + verteilung("nutzung", ["jede_woche", "ab_und_zu", "einmal_ausprobieren", "gar_nicht"]))
o(f"selbst_einladen: {sum(a['selbst_einladen'] for a in A)}")
o("mit_fremden: " + verteilung("mit_fremden", ["ja", "nur_mit_freund", "nein"]))
o("eltern: " + verteilung("eltern", ["egal", "fragen_nach", "dagegen"]))
def gruppe(name, f):
    o(f"\n## nach {name}")
    t = defaultdict(list)
    for a in A: t[f(P[a["id"]], a)].append(a)
    for k in sorted(t):
        m = t[k]; n = len(m)
        o(f"{k:>22}: n={n:3d}  gesamt {st.mean(x['gesamt'] for x in m):.1f}  install ja {sum(x['installieren']=='ja' for x in m):2d}  aktiv {sum(aktiv(x) for x in m):2d} ({proz(sum(aktiv(x) for x in m), n)})  gar_nicht {sum(x['nutzung']=='gar_nicht' for x in m):2d}  NPS {nps(m)}  fremde nein {sum(x['mit_fremden']=='nein' for x in m)}  eltern dagegen {sum(x['eltern']=='dagegen' for x in m)}")
gruppe("Alter", lambda p, a: "14-15" if p["alter"] <= 15 else "16-17" if p["alter"] <= 17 else "18-19")
gruppe("Wohnart", lambda p, a: p["wohnart"])
gruppe("Graubünden", lambda p, a: "GR (Beispiel-Treffen nah)" if p["wohnort"] in GR else "anderswo")
gruppe("draussen", lambda p, a: p["draussen"])
gruppe("sozial", lambda p, a: p["sozial"])
gruppe("Geschlecht", lambda p, a: p["geschlecht"])
gruppe("Eltern", lambda p, a: "Eltern " + p["eltern"])
gruppe("Besonderheit", lambda p, a: "mit Besonderheit" if p["besonderheit"] else "ohne")
gruppe("Prüfer (Modell)", lambda p, a: f"Gruppe {a['_gruppe']}")
o("\n## bestes (Codes)")
for k, n in Counter(c for a in A for c in a["bestes"]).most_common(): o(f"{n:3d} {k}")
o("\n## stoert (Codes)")
for k, n in Counter(c for a in A for c in a["stoert"]).most_common(): o(f"{n:3d} {k}")
o("\n## verwirrend (Bilder)")
for k, n in Counter(v["bild"] for a in A for v in a.get("verwirrend", [])).most_common(): o(f"{n:3d} {k}")
print("\n".join(out))
if os.path.exists(f"{D}/antworten-1.json"): json.dump(sorted(A, key=lambda a: a["id"]), open(f"{D}/antworten.json", "w"), ensure_ascii=False, indent=1)

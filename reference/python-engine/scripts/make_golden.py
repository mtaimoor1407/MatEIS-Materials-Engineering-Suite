"""Generate golden test vectors from the Python reference engine.

The website's TypeScript tests (tests/*.test.ts) must reproduce every value written here.
Run:  python scripts/make_golden.py
"""
import json
import sys
import tempfile
from itertools import combinations
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
OUT = ROOT.parent.parent / "tests" / "golden"
OUT.mkdir(parents=True, exist_ok=True)

from core.corrosion.emf import ENVIRONMENT_FACTORS, EMFDatabase, assess_couple  # noqa: E402
from core.corrosion.materials import MATERIALS  # noqa: E402
from core.corrosion.protection import ANODES, ENVIRONMENTS, get_environment, recommend, size_anodes  # noqa: E402
from core.corrosion.rates import (butler_volmer_data, electrochemical_rate, service_life, stern_geary,  # noqa: E402
                                  tafel_extrapolation, weight_loss_rate)
from core.phase.diagrams import get_diagram  # noqa: E402
from core.phase.microstructure import analyze  # noqa: E402
from core.selection.database import MaterialDatabase  # noqa: E402
from core.selection.filters import Constraints, apply_constraints  # noqa: E402
from core.selection.indices import INDICES, rank_materials  # noqa: E402


def dump(name, data):
    (OUT / name).write_text(json.dumps(data, indent=1, ensure_ascii=False), encoding="utf-8")
    print("wrote", name)


# ----------------------------------------------------------------------------- phase
GRID = {
    "fe_c": ([0, 0.005, 0.022, 0.1, 0.35, 0.5, 0.76, 1.0, 1.4, 2.14, 3.0, 4.3, 5.5, 6.7],
             [0, 25, 400, 600, 726.99, 727, 760, 800, 912, 1000, 1147, 1200, 1300, 1400, 1493, 1500, 1550, 1600]),
    "cu_ni": ([0, 10, 31.5, 35, 42.5, 50, 70, 100], [1000, 1085, 1100, 1200, 1250, 1300, 1400, 1455, 1500, 1600]),
    "pb_sn": ([0, 5, 18.3, 40, 61.9, 80, 97.8, 100], [0, 25, 100, 150, 183, 200, 250, 300, 350]),
}
phase = []
for key, (xs, ts) in GRID.items():
    d = get_diagram(key)
    for x in xs:
        for t in ts:
            eq = d.equilibrium(x, t)
            m = analyze(d, eq)
            phase.append({
                "diagram": key, "x": x, "t": t, "region": eq.region.name,
                "phases": [{"phase": p.phase, "composition": p.composition, "fraction": p.fraction} for p in eq.phases],
                "tieLine": list(eq.tie_line) if eq.tie_line else None,
                "effectiveTemperature": eq.effective_temperature,
                "classification": m.classification,
                "constituents": [{"name": c.name, "fraction": c.fraction, "texture": c.texture} for c in m.constituents],
            })
dump("phase.json", {"cases": phase, "areas": {k: {"total": get_diagram(k).total_area(), "bounding": get_diagram(k).bounding_area()} for k in GRID}})

# ----------------------------------------------------------------------------- selection
db = MaterialDatabase(Path(tempfile.mkdtemp()) / "g.db")
db.seed_from_json(ROOT / "data" / "materials_seed.json")
df = db.to_dataframe()
indices = {}
for key, idx in INDICES.items():
    ranked = rank_materials(df, idx)
    indices[key] = {"formula": idx.formula, "unit": idx.unit, "slope": idx.guide_slope, "values": {r["name"]: r["index_value"] for _, r in ranked.iterrows()}}
scenarios = [
    ("strength>=200", Constraints(ranges={"strength": (200, None)})),
    ("density<=3", Constraints(ranges={"density": (None, 3)})),
    ("cost<=5", Constraints(ranges={"cost": (None, 5)})),
    ("metal+composite light strong", Constraints(classes=("Metal", "Composite"), ranges={"density": (None, 3.0), "strength": (250, None)})),
    ("polymers", Constraints(classes=("Polymer",))),
    ("impossible", Constraints(ranges={"strength": (1e12, None)})),
    ("exact boundary", Constraints(ranges={"strength": (275, 275)})),
]
filters = []
for label, c in scenarios:
    kept = apply_constraints(df, c)
    filters.append({"label": label, "classes": list(c.classes), "ranges": {k: list(v) for k, v in c.ranges.items()}, "names": sorted(kept["name"].tolist())})
dump("selection.json", {"indices": indices, "filters": filters})

# ----------------------------------------------------------------------------- corrosion
cor: dict = {"ew": {k: m.equivalent_weight for k, m in MATERIALS.items()}}
cor["weightLoss"] = [dict(args=a, **{k: v for k, v in zip(("mm", "mpy", "um", "rating", "massLoss"), (lambda r: (r.mm_per_year, r.mpy, r.um_per_year, r.rating, r.mass_loss_g_m2_year))(weight_loss_rate(*a)))})
                     for a in [(10, 9.98, 20, 720, 7.85), (5, 4.95, 3 * 6.4516, 1000, 7.85), (100, 99, 50, 8766, 2.7), (10, 5, 20, 100, 8.96), (2.0, 1.9999, 10, 10000, 7.85)]]
cor["icorr"] = [dict(args=a, **{k: v for k, v in zip(("mm", "mpy", "rating", "massLoss"), (lambda r: (r.mm_per_year, r.mpy, r.rating, r.mass_loss_g_m2_year))(electrochemical_rate(*a)))})
                for a in [(1, 27.92, 7.85), (10, 27.92, 7.85), (0.05, 8.99, 2.7), (500, 32.69, 7.14), (2.5, 25.12, 8.0)]]
cor["stern"] = [dict(args=a, B=stern_geary(*a)[0], icorr=stern_geary(*a)[1]) for a in [(5000, 0.12, 0.12), (1200, 0.08, 0.12), (2e4, 0.06, 0.1)]]
cor["life"] = [dict(args=a, years=service_life(*a)) for a in [(10, 0.5), (10, 0.5, 0.5), (6, 0.1179, 0.5), (3, 2.0)]]
tafel = []
for icorr, ecorr, ba, bc, eta, n, win in [(1e-5, -0.45, 0.08, 0.12, 0.40, 161, (0.10, 0.35)), (5e-6, -0.30, 0.06, 0.10, 0.40, 161, (0.10, 0.35)), (2e-4, 0.05, 0.1, 0.1, 0.35, 71, (0.08, 0.3))]:
    e, i = butler_volmer_data(icorr, ecorr, ba, bc, eta, n)
    f = tafel_extrapolation(e, i, ecorr, win)
    tafel.append({"E": [float(v) for v in e], "I": [float(v) for v in i], "eCorr": ecorr, "window": list(win),
                  "fit": {"betaA": f.beta_a, "betaC": f.beta_c, "iCorr": f.i_corr, "eCorrFit": f.e_corr_fit, "r2Anodic": f.r2_anodic, "r2Cathodic": f.r2_cathodic, "nAnodic": f.n_anodic, "nCathodic": f.n_cathodic}})
cor["tafel"] = tafel

emf = EMFDatabase(Path(tempfile.mkdtemp()) / "e.db")
emf.seed_from_json(ROOT / "data" / "emf_series.json")
galv = []
pick = {"standard": ["Zinc", "Iron", "Copper", "Aluminum", "Magnesium", "Silver", "Nickel", "Gold"],
        "seawater": ["Zinc", "Carbon / mild steel", "Copper", "Stainless steel 304 (passive)", "Aluminum (1100 / 5052 / 6061)", "Titanium (commercially pure)", "Brass (admiralty)", "Cast iron"]}
for series, names in pick.items():
    for a, b in combinations(names, 2):
        for ratio in (0.1, 1, 10, 100):
            for env in ("Seawater immersion", "Indoor dry atmosphere", "Rural atmosphere", "Freshwater immersion"):
                g = assess_couple(emf.find(a, series), emf.find(b, series), ratio, env)
                galv.append({"series": series, "a": a, "b": b, "ratio": ratio, "env": env, "anode": g.anode.name, "cathode": g.cathode.name,
                             "deltaE": g.delta_e, "score": g.score, "level": g.level, "mitigations": len(g.mitigations), "explanation": len(g.explanation)})
cor["galvanic"] = galv
cor["anodes"] = [dict(anode=k, args=a, current=d.current_a, charge=d.charge_ah, mass=d.mass_kg)
                 for k in ANODES for a in [(10, 100, 10, 1.0, 0.85), (50, 100, 25, 0.1, 0.85), (200, 20, 30, 0.2, 0.9)]
                 for d in [size_anodes(ANODES[k], *a)]]
recs = []
for key, m in MATERIALS.items():
    for env in ENVIRONMENTS:
        for life, rate, partner, level in [(25, None, None, None), (20, 0.12, "Copper", "Severe"), (10, 0.5, "Cast iron", "Low")]:
            rr = recommend(m, get_environment(env), life, rate, partner, level)
            recs.append({"material": key, "env": env, "life": life, "rate": rate, "partner": partner, "level": level,
                         "items": [{"category": r.category, "title": r.title, "priority": r.priority, "details": len(r.details)} for r in rr]})
cor["recommend"] = recs
dump("corrosion.json", cor)

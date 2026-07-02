"""Imprime una muestra aleatoria de reseñas por modelo (apoyo al análisis cualitativo)."""

import json
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

raw = json.loads((ROOT / "data/raw/phi4_mini_electronica.json").read_text(encoding="utf-8"))
c = raw["message"]["content"]
print("PHI RAW inicio:", repr(c[:130]))
print("PHI RAW fin:", repr(c[-90:]))
print()

for m in ["llama3_1_8b", "mistral_7b_instruct", "phi4_mini"]:
    regs = [
        json.loads(l)
        for l in (ROOT / f"data/dataset_{m}.jsonl").read_text(encoding="utf-8").splitlines()
    ]
    print(f"===== {m} =====")
    random.seed(1)
    for r in random.sample(regs, 6):
        print(f"[{r['etiqueta']:8}] ({r['categoria']}) {r['producto']}: {r['resena']}")
    print()

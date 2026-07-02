"""Evaluación cuantitativa de los datasets sintéticos generados.

Lee data/dataset_{modelo}.jsonl y data/raw/*.json y calcula, por modelo:
  - Cumplimiento de formato (parse limpio, registros válidos, nombres de campo
    exactos, etiquetas, tamaño de lote, largo pedido)
  - Distribución de etiquetas
  - Diversidad léxica: distinct-1, distinct-2, TTR, productos únicos, duplicados
  - Rendimiento: tokens/segundo y tiempo total (reportado por Ollama)

IMPORTANTE: todas las métricas de calidad se calculan SOLO sobre la primera
pasada (pasada == 1), que usó prompts y semillas idénticos en los 3 modelos.
Los registros de top-up (pasada == 2) existen solo para igualar el tamaño del
dataset final y se reportan aparte como indicador de incumplimiento.

Escribe results/metricas.json y results/metricas.md.
Solo usa la biblioteca estándar de Python.
"""

import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
RESULTS_DIR = ROOT / "results"

MODELOS = ["llama3.1:8b", "mistral:7b-instruct", "phi4-mini"]
EJEMPLOS_ESPERADOS = 50  # 5 prompts x 10 ejemplos en la primera pasada


def slug(texto: str) -> str:
    s = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"\W+", "_", s).strip("_").lower()


def tokenizar(texto: str) -> list[str]:
    return re.findall(r"\w+", texto.lower(), flags=re.UNICODE)


def distinct_n(textos: list[str], n: int) -> float:
    """Proporción de n-gramas únicos sobre el total (mide diversidad)."""
    total, unicos = 0, set()
    for t in textos:
        toks = tokenizar(t)
        ngramas = list(zip(*(toks[i:] for i in range(n))))
        total += len(ngramas)
        unicos.update(ngramas)
    return round(len(unicos) / total, 4) if total else 0.0


def metricas_modelo(modelo: str) -> dict:
    path = DATA_DIR / f"dataset_{slug(modelo)}.jsonl"
    todos = [json.loads(l) for l in path.read_text(encoding="utf-8").splitlines() if l.strip()]
    registros = [r for r in todos if r["pasada"] == 1]  # solo lo comparable

    resenas = [r["resena"] for r in registros]
    productos = [r["producto"].lower() for r in registros]
    palabras_por_resena = [len(tokenizar(t)) for t in resenas]
    todas_palabras = [w for t in resenas for w in tokenizar(t)]

    # Rendimiento por llamada de primera pasada (raw sin sufijo _topup)
    raws = [p for p in sorted(RAW_DIR.glob(f"{slug(modelo)}_*.json")) if "_topup" not in p.name]
    eval_count = eval_dur = 0
    tiempo_total = 0.0
    for rp in raws:
        raw = json.loads(rp.read_text(encoding="utf-8"))
        eval_count += raw.get("eval_count", 0)
        eval_dur += raw.get("eval_duration", 0)
        tiempo_total += raw.get("_tiempo_total_s", 0)

    categorias = {r["categoria"] for r in registros}
    llamadas_limpias = sum(
        1 for cat in categorias
        if all(x["parse_limpio"] for x in registros if x["categoria"] == cat)
    )
    etiquetas = Counter(r["etiqueta"] for r in registros)
    en_rango = sum(1 for n in palabras_por_resena if 20 <= n <= 60)
    duplicados = len(resenas) - len(set(resenas))
    campos_exactos = sum(1 for r in registros if r["campos_exactos"])
    topups = len({r["seed"] for r in todos if r["pasada"] == 2})

    return {
        "registros_validos_primera_pasada": f"{len(registros)}/{EJEMPLOS_ESPERADOS}",
        "llamadas_con_parse_limpio": f"{llamadas_limpias}/5",
        "registros_con_campos_exactos": f"{campos_exactos}/{len(registros)}",
        "topups_necesarios_para_50": topups,
        "distribucion_etiquetas": dict(etiquetas),
        "palabras_promedio": round(sum(palabras_por_resena) / len(palabras_por_resena), 1)
        if palabras_por_resena else 0,
        "palabras_min_max": [min(palabras_por_resena), max(palabras_por_resena)]
        if palabras_por_resena else [0, 0],
        "pct_en_rango_20_60": round(en_rango / len(registros) * 100, 1) if registros else 0,
        "distinct_1": distinct_n(resenas, 1),
        "distinct_2": distinct_n(resenas, 2),
        "ttr_vocabulario": round(len(set(todas_palabras)) / len(todas_palabras), 4)
        if todas_palabras else 0,
        "productos_unicos": f"{len(set(productos))}/{len(productos)}",
        "resenas_duplicadas_exactas": duplicados,
        "tokens_por_segundo": round(eval_count / (eval_dur / 1e9), 1) if eval_dur else None,
        "tiempo_total_generacion_s": round(tiempo_total, 1),
    }


def main():
    RESULTS_DIR.mkdir(exist_ok=True)
    resultados = {m: metricas_modelo(m) for m in MODELOS}

    (RESULTS_DIR / "metricas.json").write_text(
        json.dumps(resultados, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    filas = [
        ("Registros válidos 1ª pasada (de 50)", "registros_validos_primera_pasada"),
        ("Llamadas con JSON limpio (de 5)", "llamadas_con_parse_limpio"),
        ("Registros con nombres de campo exactos", "registros_con_campos_exactos"),
        ("Top-ups necesarios para llegar a 50", "topups_necesarios_para_50"),
        ("Distribución de etiquetas", "distribucion_etiquetas"),
        ("Palabras promedio por reseña", "palabras_promedio"),
        ("Rango de palabras [mín, máx]", "palabras_min_max"),
        ("% reseñas dentro de 20-60 palabras", "pct_en_rango_20_60"),
        ("Distinct-1 (diversidad unigramas)", "distinct_1"),
        ("Distinct-2 (diversidad bigramas)", "distinct_2"),
        ("TTR (riqueza de vocabulario)", "ttr_vocabulario"),
        ("Productos únicos", "productos_unicos"),
        ("Reseñas duplicadas exactas", "resenas_duplicadas_exactas"),
        ("Tokens por segundo", "tokens_por_segundo"),
        ("Tiempo total 1ª pasada (s)", "tiempo_total_generacion_s"),
    ]
    lineas = [
        "# Métricas comparativas",
        "",
        "Calculadas sobre la **primera pasada** (mismos prompts y semillas en los",
        "3 modelos). Los top-ups solo completan el dataset final a 50 por modelo.",
        "",
        "| Métrica | " + " | ".join(MODELOS) + " |",
        "|---|" + "---|" * len(MODELOS),
    ]
    for nombre, clave in filas:
        celdas = [json.dumps(resultados[m][clave], ensure_ascii=False) for m in MODELOS]
        lineas.append(f"| {nombre} | " + " | ".join(celdas) + " |")
    (RESULTS_DIR / "metricas.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")

    print(json.dumps(resultados, ensure_ascii=False, indent=2))
    print(f"\nResultados escritos en {RESULTS_DIR}")


if __name__ == "__main__":
    main()

"""Generación de datos sintéticos con LLMs locales vía Ollama.

Ejecuta los mismos prompts (definidos en prompts/prompts.json) contra los tres
modelos y guarda:
  - data/raw/{modelo}_{categoria}[_topupN].json : respuesta cruda + métricas de Ollama
  - data/dataset_{modelo}.jsonl : registros parseados y validados
  - data/dataset_final.jsonl    : unión de los tres datasets

Dos pasadas:
  1. Primera pasada (pasada=1): mismos 5 prompts y semillas para los 3 modelos.
     SOLO esta pasada se usa para las métricas comparativas.
  2. Top-up (pasada=2): si un modelo quedó bajo 50 ejemplos válidos, se repiten
     las categorías deficitarias con otra semilla hasta completar 50, para que
     el dataset final tenga la misma cantidad por modelo (lo exige la tarea).
     La cantidad de top-ups necesarios es en sí un indicador de incumplimiento.

Solo usa la biblioteca estándar de Python (no requiere pip install).
"""

import json
import re
import sys
import time
import unicodedata
import urllib.request
from collections import Counter
from pathlib import Path

OLLAMA_URL = "http://localhost:11434/api/chat"
MODELOS = ["llama3.1:8b", "mistral:7b-instruct", "phi4-mini"]
ETIQUETAS_VALIDAS = {"positivo", "negativo", "neutral"}
OBJETIVO_POR_MODELO = 50
MAX_TOPUPS = 6

# Nombres de campo alternativos que se aceptan (normalizándolos), pero que
# cuentan como incumplimiento del formato pedido (campos_exactos = False).
ALIAS_CAMPOS = {
    "producto": ["producto", "product"],
    "resena": ["resena", "reseña", "resenna", "review", "texto"],
    "etiqueta": ["etiqueta", "label", "sentimiento", "sentiment"],
}

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
DATA_DIR = ROOT / "data"


def slug(texto: str) -> str:
    """Convierte 'hogar y cocina' -> 'hogar_y_cocina' sin tildes."""
    s = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"\W+", "_", s).strip("_").lower()


def llamar_ollama(modelo: str, system: str, user: str, opciones: dict, seed: int) -> dict:
    payload = {
        "model": modelo,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "stream": False,
        "options": {
            "temperature": opciones["temperature"],
            "top_p": opciones["top_p"],
            "num_predict": opciones["num_predict"],
            "seed": seed,
        },
    }
    req = urllib.request.Request(
        OLLAMA_URL,
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
    )
    inicio = time.time()
    with urllib.request.urlopen(req, timeout=600) as resp:
        datos = json.loads(resp.read())
    datos["_tiempo_total_s"] = round(time.time() - inicio, 2)
    return datos


def extraer_json(texto: str):
    """Extrae el primer arreglo JSON del texto, tolerando texto extra o markdown.

    Devuelve (lista, parse_limpio) donde parse_limpio indica si la respuesta
    completa era JSON válido sin necesidad de limpieza.
    """
    try:
        datos = json.loads(texto)
        if isinstance(datos, list):
            return datos, True
    except json.JSONDecodeError:
        pass
    inicio, fin = texto.find("["), texto.rfind("]")
    if inicio != -1 and fin > inicio:
        try:
            datos = json.loads(texto[inicio : fin + 1])
            if isinstance(datos, list):
                return datos, False
        except json.JSONDecodeError:
            pass
    return None, False


def normalizar_registro(reg):
    """Mapea claves alternativas a las canónicas.

    Devuelve (registro_normalizado | None, campos_exactos, motivo_rechazo).
    """
    if not isinstance(reg, dict):
        return None, False, "no es objeto"
    normalizado, campos_exactos = {}, True
    for canonico, alias in ALIAS_CAMPOS.items():
        valor = None
        for a in alias:
            if a in reg and isinstance(reg[a], str) and reg[a].strip():
                valor = reg[a].strip()
                if a != canonico:
                    campos_exactos = False
                break
        if valor is None:
            return None, False, f"campo '{canonico}' ausente o vacío"
        normalizado[canonico] = valor
    etiqueta = normalizado["etiqueta"].lower()
    if etiqueta not in ETIQUETAS_VALIDAS:
        return None, campos_exactos, f"etiqueta inválida: {normalizado['etiqueta']!r}"
    normalizado["etiqueta"] = etiqueta
    return normalizado, campos_exactos, ""


def generar_lote(modelo, categoria, seed, config, pasada, sufijo=""):
    """Hace una llamada y devuelve la lista de registros válidos normalizados."""
    opciones = config["opciones_generacion"]
    user = config["template"].format(categoria=categoria)
    respuesta = llamar_ollama(modelo, config["system"], user, opciones, seed)
    texto = respuesta["message"]["content"]

    raw_path = RAW_DIR / f"{slug(modelo)}_{slug(categoria)}{sufijo}.json"
    raw_path.write_text(json.dumps(respuesta, ensure_ascii=False, indent=2), encoding="utf-8")

    ejemplos, parse_limpio = extraer_json(texto)
    registros = []
    if ejemplos is None:
        print(f"    [{categoria}] ERROR: no se pudo extraer JSON")
        return registros, respuesta["_tiempo_total_s"]
    for reg in ejemplos:
        norm, campos_exactos, motivo = normalizar_registro(reg)
        if norm is None:
            print(f"    [{categoria}] registro descartado: {motivo}")
            continue
        norm.update(
            categoria=categoria,
            modelo=modelo,
            seed=seed,
            pasada=pasada,
            parse_limpio=parse_limpio,
            campos_exactos=campos_exactos,
        )
        registros.append(norm)
    print(
        f"    [{categoria}] {len(registros)}/{len(ejemplos)} válidos, "
        f"parse_limpio={parse_limpio}, seed={seed}, {respuesta['_tiempo_total_s']}s"
    )
    return registros, respuesta["_tiempo_total_s"]


def main():
    config = json.loads((ROOT / "prompts" / "prompts.json").read_text(encoding="utf-8"))
    seed_base = config["opciones_generacion"]["seed_base"]
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    todos = []
    for modelo in MODELOS:
        print(f"\n=== {modelo} ===")
        registros = []
        print("  Primera pasada (comparable entre modelos):")
        for i, categoria in enumerate(config["categorias"]):
            lote, _ = generar_lote(modelo, categoria, seed_base + i, config, pasada=1)
            registros.extend(lote)

        # Top-up: completar hasta 50 repitiendo las categorías con déficit
        topup = 0
        while len(registros) < OBJETIVO_POR_MODELO and topup < MAX_TOPUPS:
            topup += 1
            deficit = Counter({c: 10 for c in config["categorias"]})
            deficit.subtract(Counter(r["categoria"] for r in registros))
            categoria = deficit.most_common(1)[0][0]
            print(f"  Top-up {topup} (no comparable, solo completa el dataset):")
            lote, _ = generar_lote(
                modelo, categoria, seed_base + 100 * topup, config,
                pasada=2, sufijo=f"_topup{topup}",
            )
            faltan = OBJETIVO_POR_MODELO - len(registros)
            registros.extend(lote[:faltan])

        registros = registros[:OBJETIVO_POR_MODELO]
        salida = DATA_DIR / f"dataset_{slug(modelo)}.jsonl"
        with salida.open("w", encoding="utf-8") as f:
            for reg in registros:
                f.write(json.dumps(reg, ensure_ascii=False) + "\n")
        n1 = sum(1 for r in registros if r["pasada"] == 1)
        print(f"  -> {len(registros)} registros ({n1} de primera pasada, "
              f"{topup} top-ups) en {salida.name}")
        todos.extend(registros)

    final = DATA_DIR / "dataset_final.jsonl"
    with final.open("w", encoding="utf-8") as f:
        for reg in todos:
            f.write(json.dumps(reg, ensure_ascii=False) + "\n")
    print(f"\nDataset final: {len(todos)} registros en {final}")


if __name__ == "__main__":
    sys.exit(main())

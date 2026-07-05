import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

import evaluate  
import generate  


def verificar_entorno() -> bool:
    print("== Verificando entorno ==")
    try:
        with urllib.request.urlopen("http://localhost:11434/api/tags", timeout=5) as r:
            tags = json.loads(r.read())
    except (urllib.error.URLError, OSError):
        print("ERROR: Ollama no responde en localhost:11434.")
        print("  Instálalo con: curl -fsSL https://ollama.com/install.sh | sh")
        print("  O inícialo con: sudo systemctl start ollama")
        return False

    disponibles = {m["name"] for m in tags.get("models", [])}
    ok = True
    for modelo in generate.MODELOS:
        if modelo in disponibles or f"{modelo}:latest" in disponibles:
            print(f"  [ok] {modelo}")
        else:
            print(f"  [FALTA] {modelo} -> descárgalo con: ollama pull {modelo}")
            ok = False
    return ok


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    grupo = parser.add_mutually_exclusive_group()
    grupo.add_argument("--solo-generar", action="store_true",
                       help="genera el dataset sin calcular métricas")
    grupo.add_argument("--solo-evaluar", action="store_true",
                       help="recalcula métricas sobre el dataset ya generado")
    args = parser.parse_args()

    if not args.solo_evaluar:
        if not verificar_entorno():
            return 1
        print("\n== Paso 1/2: generación del dataset ==")
        generate.main()
        if args.solo_generar:
            return 0

    print("\n== Paso 2/2: evaluación comparativa ==")
    evaluate.main()
    print("\nListo. Revisa results/metricas.md y docs/analisis.md.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

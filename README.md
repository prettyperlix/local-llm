# LLMs locales: generación y evaluación de datos sintéticos
## 1. Instalación (reproducir desde cero)

```bash
# Dentro de WSL2 / Ubuntu
sudo apt-get install -y zstd
curl -fsSL https://ollama.com/install.sh | sh

ollama pull llama3.1:8b
ollama pull mistral:7b-instruct
ollama pull phi4-mini
```

## 2. Ejecución

```bash
# Pipeline completo: verifica el entorno, genera el dataset y calcula métricas
python3 main.py

# Pasos por separado:
python3 main.py --solo-generar   # solo generación
python3 main.py --solo-evaluar   # solo métricas (requiere dataset generado)
```

`main.py` primero comprueba que Ollama esté corriendo y que los tres modelos
estén descargados (indica el comando exacto si falta algo), y luego ejecuta
`src/generate.py` y `src/evaluate.py` en orden.


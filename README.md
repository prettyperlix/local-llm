# LLMs locales: generación y evaluación de datos sintéticos

Tarea del ramo Deep Learning: ejecutar tres modelos de lenguaje de manera local
(**LLaMA**, **Phi** y **Mistral**), generar un dataset sintético con los mismos
prompts en los tres modelos, y comparar su desempeño de forma cualitativa y
cuantitativa.

## 1. Entorno utilizado

| Componente | Detalle |
|---|---|
| Sistema operativo | Windows 11 Home + **WSL2 Ubuntu 26.04 LTS** (todo se ejecuta dentro de WSL) |
| CPU | AMD Ryzen 7 5700X (8 núcleos / 16 hilos) |
| GPU | NVIDIA GeForce RTX 3070 Ti, **8 GB VRAM** (CUDA disponible dentro de WSL2) |
| RAM | 15 GB asignados a WSL2 (+ 4 GB swap) |
| Herramienta de ejecución | **Ollama 0.31.1** (servicio systemd, API HTTP en `localhost:11434`) |
| Python | 3.14.4 (solo biblioteca estándar, no requiere `pip install`) |

### Modelos y variantes exactas

| Modelo | Tag de Ollama | Parámetros | Cuantización | Contexto | Tamaño en disco |
|---|---|---|---|---|---|
| LLaMA 3.1 | `llama3.1:8b` | 8.0B | Q4_K_M | 131k | 4.9 GB |
| Mistral 7B Instruct v0.3 | `mistral:7b-instruct` | 7.2B | Q4_K_M | 32k | 4.4 GB |
| Phi-4 Mini | `phi4-mini` | 3.8B | Q4_K_M | 131k | 2.5 GB |

Los tres usan la **misma cuantización (Q4_K_M)** y caben completos en los 8 GB
de VRAM, por lo que la comparación de calidad y velocidad es justa. La
justificación de cada elección está en [docs/decisiones.md](docs/decisiones.md).

### Configuración de generación (idéntica para los tres modelos)

- `temperature = 0.8`, `top_p = 0.9` (favorece diversidad sin perder coherencia)
- `num_predict = 2048` (suficiente para 10 reseñas en JSON)
- `seed = 42 + índice_del_prompt` → **reproducible**: el prompt *i* usa la misma
  semilla en los tres modelos.

## 2. Instalación (reproducir desde cero)

```bash
# Dentro de WSL2 / Ubuntu
sudo apt-get install -y zstd
curl -fsSL https://ollama.com/install.sh | sh

ollama pull llama3.1:8b
ollama pull mistral:7b-instruct
ollama pull phi4-mini
```

## 3. Ejecución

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

## 4. Estructura del repositorio

```
main.py                   # Orquestador: verificación de entorno -> generación -> evaluación
prompts/prompts.json      # Prompt system + template + categorías + hiperparámetros
src/generate.py           # Generación vía API de Ollama, parseo y validación
src/evaluate.py           # Métricas cuantitativas comparativas
data/raw/                 # Respuestas crudas de cada llamada (con timings de Ollama)
data/dataset_<modelo>.jsonl   # Dataset validado por modelo (50 ejemplos c/u)
data/dataset_final.jsonl      # Dataset final combinado (150 ejemplos)
results/metricas.{json,md}    # Métricas comparativas
docs/decisiones.md        # Todas las decisiones de diseño y su justificación
docs/analisis.md          # Análisis cualitativo y cuantitativo + conclusiones
docs/presentacion.md      # Guion de la presentación / video (máx. 20 min)
```

## 5. Tópico y formato del dataset

**Reseñas de productos de una tienda online chilena, etiquetadas por
sentimiento** (`positivo` / `negativo` / `neutral`), en 5 categorías de
producto. Cada registro:

```json
{"producto": "...", "resena": "...", "etiqueta": "positivo",
 "categoria": "electrónica", "modelo": "llama3.1:8b", "seed": 42, "parse_limpio": true}
```

Formato elegido: **JSONL** (una línea = un ejemplo), estándar de facto para
datasets de NLP: fácil de parsear en streaming, compatible con
`datasets`/pandas, y permite adjuntar metadatos por registro.

## 6. Criterios de comparación

1. **Cumplimiento del formato**: ¿la salida fue JSON válido sin limpieza?
   ¿los registros tienen los campos y etiquetas pedidos? ¿respetó las 20-60 palabras?
2. **Coherencia**: fluidez y consistencia interna de la reseña (análisis cualitativo).
3. **Relevancia al tópico**: ¿habla del producto y la categoría pedida, en español chileno?
4. **Diversidad**: distinct-1/distinct-2, TTR, productos únicos, duplicados exactos.
5. **Rendimiento**: tokens/segundo y tiempo total (extra, no pedido por el enunciado).

Resultados y conclusiones en [docs/analisis.md](docs/analisis.md).

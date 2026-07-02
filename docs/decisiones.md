# Decisiones de diseño y justificación

Registro de todas las decisiones tomadas en la tarea, con su porqué.

## 1. Herramienta de ejecución: Ollama

**Alternativas consideradas:** llama.cpp directo, LM Studio, vLLM, Hugging Face
`transformers`.

**Se eligió Ollama porque:**
- Expone una **API HTTP uniforme** (`/api/chat`) para los tres modelos, lo que
  garantiza que el código de generación sea idéntico entre modelos (comparación justa).
- Gestiona automáticamente la GPU (CUDA en WSL2) y la descarga de pesos
  cuantizados listos para usar, con **tags versionados** (`llama3.1:8b`) que
  hacen el experimento reproducible.
- Aplica el **chat template correcto de cada modelo** automáticamente; con
  llama.cpp habría que armar los templates a mano y un error invalidaría la comparación.
- vLLM está orientado a serving de alto rendimiento y requiere más VRAM;
  `transformers` sin cuantización no cabe en 8 GB para modelos de 7-8B en fp16.
- LM Studio es GUI: menos automatizable y menos reproducible por script.

## 2. Selección de variantes de modelo

El enunciado pide LLaMA, Phi y Mistral. Las variantes concretas se eligieron
bajo la restricción de **8 GB de VRAM** (RTX 3070 Ti):

| Elección | Justificación |
|---|---|
| `llama3.1:8b` (8B) | Versión instruct de LLaMA más usada que cabe en 8 GB en Q4. |
| `mistral:7b-instruct` (7.2B, v0.3) | El Mistral 7B es el modelo insignia open-weights de Mistral AI; tamaño casi idéntico a LLaMA 8B. |
| `phi4-mini` (3.8B) | La familia Phi apuesta por modelos pequeños entrenados con datos de alta calidad; Phi-4 14B no cabe cómodamente en 8 GB (Q4 ≈ 9 GB), así que se usó la variante mini. Esta **diferencia de tamaño (3.8B vs ~8B) se considera explícitamente en el análisis**: es parte del interés de la comparación (¿compite un modelo chico bien entrenado contra modelos del doble de tamaño?). |

**Cuantización:** los tres en **Q4_K_M** (la default de Ollama). Al ser la misma,
la degradación por cuantización afecta a todos por igual y no sesga la comparación.

## 3. Tópico: reseñas de productos con etiqueta de sentimiento

**Elegido:** reseñas de clientes de una tienda online chilena, en 5 categorías
(electrónica, hogar y cocina, ropa y calzado, deportes y aire libre, alimentos
y bebidas), etiquetadas `positivo` / `negativo` / `neutral`.

**Justificación:**
- **Claramente delimitado** (lo exige el enunciado): dominio e-commerce, idioma
  español de Chile, 5 categorías fijas, 3 etiquetas cerradas, largo de 20-60 palabras.
- **Uso downstream real:** un dataset así sirve directamente para entrenar/evaluar
  un clasificador de sentimiento, uno de los usos más comunes de datos sintéticos.
- **Evaluable objetivamente:** las etiquetas cerradas y el rango de largo permiten
  medir cumplimiento de formato de manera automática; la coherencia
  reseña-etiqueta permite evaluación cualitativa concreta.
- **Exige diversidad medible:** productos distintos y categorías variadas hacen
  que la diversidad (o su falta) sea visible en las métricas.
- El español chileno agrega dificultad interesante: permite observar si los
  modelos generan español neutro genérico o logran localismos.

## 4. Diseño de los prompts

Un **prompt system** común ("responde solo JSON válido...") + un **template de
usuario** parametrizado por categoría. 5 prompts × 10 ejemplos = 50 por modelo.

**Decisiones dentro del prompt** (ver `prompts/prompts.json`):
- **Especifica todo lo que exige el enunciado:** tópico, formato de salida
  (arreglo JSON con campos `producto`, `resena`, `etiqueta`), cantidad exacta
  (10), idioma (español de Chile), etiquetas permitidas, y restricciones de
  calidad (20-60 palabras, primera persona, detalles concretos, productos
  distintos, coherencia reseña-etiqueta).
- **Cuota mínima por etiqueta** (≥3 positivo, ≥3 negativo, ≥2 neutral): sin
  esto los LLM tienden a generar casi todo positivo y el dataset queda
  desbalanceado.
- **Lotes de 10 y no de 50:** pedir 50 de una vez degrada el cumplimiento (los
  modelos pierden la cuenta y repiten); lotes chicos por categoría además
  fuerzan diversidad temática.
- **Los 3 modelos reciben exactamente los mismos prompts y opciones** (exigencia
  del enunciado para comparación justa).

## 5. NO usar el modo `format: json` de Ollama

Ollama puede forzar sintaxis JSON válida en la salida (constrained decoding).
**Se decidió no usarlo** porque uno de los criterios de comparación exigidos es
el **cumplimiento del formato solicitado**: forzar JSON por decodificación
restringida ocultaría las diferencias reales entre modelos. En su lugar, el
parser (`extraer_json`) registra si la respuesta fue JSON limpio o necesitó
limpieza (campo `parse_limpio`), y eso se reporta como métrica.

## 6. Hiperparámetros de muestreo

- `temperature = 0.8`: suficientemente alta para diversidad (crítica en datos
  sintéticos), sin llegar al punto en que se degrada la coherencia y el formato.
- `top_p = 0.9`: recorta la cola de tokens improbables (menos alucinación de
  formato) manteniendo variedad.
- `seed = 42 + i` (i = índice del prompt): reproducibilidad total; el prompt
  *i* usa la misma semilla en los tres modelos.
- `num_predict = 2048`: 10 reseñas de ≤60 palabras en JSON usan ~1.200-1.800
  tokens; 2048 da margen sin permitir divagaciones infinitas.

## 7. Formato de almacenamiento: JSONL

- Una línea = un ejemplo → fácil de leer en streaming, robusto (una línea
  corrupta no invalida el archivo), estándar en NLP (compatible con Hugging
  Face `datasets`, pandas, etc.).
- Cada registro lleva metadatos (`modelo`, `categoria`, `seed`, `parse_limpio`)
  que permiten trazar cada ejemplo hasta la llamada exacta que lo generó.
- Se guardan además las **respuestas crudas** en `data/raw/` (incluyen timings
  de Ollama), para auditar el pipeline y calcular métricas de rendimiento.

## 8. Validación de registros y alias de campos

Un registro se descarta si: no es objeto JSON, le falta algún campo, algún
campo está vacío, o la etiqueta no es una de las tres permitidas. Se normaliza
etiqueta a minúsculas y se recortan espacios.

**Alias de campos:** en la primera ejecución se detectó que LLaMA a veces
escribe el campo `reseña` (con tilde) en vez de `resena` como pide el prompt.
El contenido es utilizable, así que el parser **acepta alias conocidos**
(`reseña`, `review`, `label`, etc.) normalizándolos al nombre canónico, pero
marca el registro con `campos_exactos = false`. Así no se pierde dato útil y
a la vez la desviación queda contabilizada como métrica de incumplimiento de
formato. Descartar esos registros habría confundido dos cosas distintas:
calidad del contenido y obediencia literal al esquema.

## 8b. Top-up para igualar la cantidad de ejemplos

El enunciado exige que **cada modelo genere la misma cantidad de ejemplos**,
pero en la práctica Phi-4 Mini entrega 8-9 reseñas cuando se le piden 10. Para
cumplir ambas cosas sin romper la comparación justa se usan dos pasadas:

1. **Primera pasada** (5 prompts, semillas 42-46, idéntica para los 3 modelos):
   es la única que se usa para las métricas comparativas.
2. **Top-up** (semillas 142, 242, ...): si un modelo quedó bajo 50 válidos, se
   repite la categoría más deficitaria hasta completar 50. Estos registros van
   al dataset final marcados con `pasada = 2` y **la cantidad de top-ups
   necesarios se reporta como métrica de incumplimiento** (un modelo perfecto
   necesita 0).

## 9. Métricas de evaluación

| Criterio del enunciado | Métrica implementada |
|---|---|
| Cumplimiento de formato | % llamadas con JSON limpio, registros válidos/50, % reseñas en 20-60 palabras, distribución de etiquetas |
| Diversidad | distinct-1 y distinct-2 (n-gramas únicos/totales), TTR, productos únicos, duplicados exactos |
| Coherencia | Análisis cualitativo con ejemplos reales (docs/analisis.md) |
| Relevancia al tópico | Análisis cualitativo: pertenencia a la categoría, idioma, coherencia reseña-etiqueta |
| (Extra) Rendimiento | tokens/s y tiempo total, desde los timings que reporta Ollama |

**distinct-n** (Li et al., 2016) se eligió por ser el estándar simple para
diversidad de texto generado y no requerir dependencias externas. La coherencia
y relevancia se evalúan cualitativamente porque medirlas automáticamente
requeriría otro LLM como juez, lo que introduciría sesgo (el juez sería uno de
los evaluados o un modelo externo no local).

## 10. Solo biblioteca estándar de Python

`generate.py` y `evaluate.py` usan únicamente stdlib (`urllib`, `json`, `re`).
Elimina problemas de compatibilidad de wheels con Python 3.14 y hace el repo
ejecutable sin `pip install`, lo que facilita la revisión.

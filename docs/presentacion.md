# Guion de presentación / video (máx. 20 minutos)

Estructura sugerida de diapositivas y tiempos. La presentación en formato
PowerPoint está en `docs/presentacion.pptx`.

| # | Diapositiva | Tiempo | Qué decir |
|---|---|---|---|
| 1 | Portada | 0:30 | Título, integrantes, ramo, fecha. |
| 2 | Objetivo de la tarea | 1:00 | Ejecutar 3 LLMs locales, generar datos sintéticos con los mismos prompts y compararlos cualitativa y cuantitativamente. |
| 3 | Entorno | 2:00 | WSL2 Ubuntu 26.04 sobre Windows 11, Ryzen 7 5700X, RTX 3070 Ti 8 GB, 15 GB RAM. Ollama 0.31.1 como runtime (API única, GPU automática, tags reproducibles). |
| 4 | Modelos | 2:00 | llama3.1:8b, mistral:7b-instruct (7.2B), phi4-mini (3.8B). Todos Q4_K_M — misma cuantización = comparación justa. Por qué phi4-mini y no phi4-14B (no cabe en 8 GB de VRAM). |
| 5 | Tópico elegido | 1:30 | Reseñas de productos de tienda online chilena con etiqueta de sentimiento. Justificación: delimitado, evaluable objetivamente, uso downstream real (clasificador de sentimiento). |
| 6 | Diseño de prompts | 2:30 | System + template por categoría (5 categorías × 10 ejemplos = 50 por modelo). Mostrar el prompt: formato JSON, etiquetas cerradas, 20-60 palabras, cuota mínima por etiqueta. Mismos prompts y semillas para los 3. Decisión clave: NO usar `format: json` de Ollama para poder medir obediencia de formato. |
| 7 | Pipeline | 2:00 | Diagrama: prompts → API Ollama → respuestas crudas → extracción/validación → JSONL. Alias de campos (`reseña`→`resena`) contabilizado como incumplimiento. Top-ups para igualar 50 por modelo (métrica en sí misma). |
| 8 | Resultados cuantitativos: formato | 2:30 | Tabla de metricas.md. Mistral 100% esquema exacto; LLaMA JSON limpio pero 10 registros con campo `reseña`; Phi 0/5 JSON limpio (markdown), lotes de 8-9. Hallazgo: nadie cumple 20-60 palabras (LLaMA 74%, Phi 55%, Mistral 14%). |
| 9 | Resultados cuantitativos: diversidad y velocidad | 1:30 | Phi gana en distinct-1/2 y TTR, y es 1.5× más rápido (133 tok/s). Cero duplicados en todos. |
| 10 | Análisis cualitativo | 3:00 | Un ejemplo bueno y uno malo por modelo (de analisis.md): LLaMA natural y consistente; Mistral inventa palabras ("Abrealcances", "Forno") y etiqueta mal neutrales; Phi incoherente (cámara en hogar y cocina, WH-1000XM4 como "speaker", elogio etiquetado negativo). |
| 11 | Conclusiones | 2:00 | 1) LLaMA mejor equilibrio global. 2) Mistral mejor obediencia de esquema. 3) Phi confirma trade-off tamaño/calidad. 4) Las restricciones duras se garantizan con código, no con prompts. 5) El español chileno no sale por instrucción. |
| 12 | Demo (opcional si queda tiempo) | 1:30 | `python3 main.py` en vivo o grabado: verificación de entorno, una llamada a un modelo y el JSONL resultante. |

**Total: ~20 min.** Si van justos, recorten la demo y la diapositiva 9.

## Consejos para grabar el video

- Muestren el `nvidia-smi` y `ollama list` en pantalla al explicar el entorno (evidencia de ejecución local).
- Al hablar del prompt, muéstrenlo completo en pantalla (`prompts/prompts.json`).
- En la parte cualitativa, lean en voz alta 2-3 reseñas: el error de "Bluetooth Speaker WH-1000XM4" y el "Forno Microondas" son memorables y demuestran análisis propio.
- Cierren explicando qué harían distinto (few-shot para chilenismos, validación de largo post-hoc).

# Métricas comparativas

Calculadas sobre la **primera pasada** (mismos prompts y semillas en los
3 modelos). Los top-ups solo completan el dataset final a 50 por modelo.

| Métrica | llama3.1:8b | mistral:7b-instruct | phi4-mini |
|---|---|---|---|
| Registros válidos 1ª pasada (de 50) | "50/50" | "50/50" | "42/50" |
| Llamadas con JSON limpio (de 5) | "5/5" | "5/5" | "0/5" |
| Registros con nombres de campo exactos | "40/50" | "50/50" | "42/42" |
| Top-ups necesarios para llegar a 50 | 0 | 0 | 1 |
| Distribución de etiquetas | {"positivo": 21, "negativo": 19, "neutral": 10} | {"positivo": 23, "negativo": 13, "neutral": 14} | {"positivo": 17, "neutral": 12, "negativo": 13} |
| Palabras promedio por reseña | 21.1 | 16.2 | 20.5 |
| Rango de palabras [mín, máx] | [10, 31] | [10, 24] | [12, 31] |
| % reseñas dentro de 20-60 palabras | 74.0 | 14.0 | 54.8 |
| Distinct-1 (diversidad unigramas) | 0.346 | 0.37 | 0.4267 |
| Distinct-2 (diversidad bigramas) | 0.7353 | 0.7599 | 0.8655 |
| TTR (riqueza de vocabulario) | 0.346 | 0.37 | 0.4267 |
| Productos únicos | "50/50" | "50/50" | "42/42" |
| Reseñas duplicadas exactas | 0 | 0 | 0 |
| Tokens por segundo | 84.7 | 93.5 | 133.3 |
| Tiempo total 1ª pasada (s) | 44.1 | 45.5 | 25.0 |

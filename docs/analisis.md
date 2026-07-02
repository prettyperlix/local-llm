# Análisis cualitativo y cuantitativo

Comparación de LLaMA 3.1 8B, Mistral 7B Instruct y Phi-4 Mini (3.8B) en la
generación de reseñas sintéticas de productos etiquetadas por sentimiento.
Todas las cifras corresponden a la **primera pasada** (mismos 5 prompts y
mismas semillas en los tres modelos; 50 ejemplos solicitados a cada uno).
Fuente: `results/metricas.json`, generado por `src/evaluate.py`.

## 1. Resultados cuantitativos

| Métrica | llama3.1:8b | mistral:7b-instruct | phi4-mini |
|---|---|---|---|
| Registros válidos (de 50) | **50** | **50** | 42 |
| Llamadas con JSON limpio (de 5) | **5/5** | **5/5** | 0/5 |
| Registros con nombres de campo exactos | 40/50 | **50/50** | 42/42 |
| Top-ups necesarios para completar 50 | **0** | **0** | 1 |
| Distribución etiquetas (pos/neg/neu) | 21/19/10 | 23/13/14 | 17/13/12 |
| Palabras promedio por reseña | **21.1** | 16.2 | 20.5 |
| % reseñas dentro de 20-60 palabras | **74.0%** | 14.0% | 54.8% |
| Distinct-1 (diversidad de unigramas) | 0.346 | 0.370 | **0.427** |
| Distinct-2 (diversidad de bigramas) | 0.735 | 0.760 | **0.866** |
| TTR (riqueza de vocabulario) | 0.346 | 0.370 | **0.427** |
| Productos únicos | 50/50 | 50/50 | 42/42 |
| Reseñas duplicadas exactas | 0 | 0 | 0 |
| Tokens por segundo (RTX 3070 Ti) | 84.7 | 93.5 | **133.3** |
| Tiempo total 1ª pasada (s) | 44.1 | 45.5 | **25.0** |

### 1.1 Cumplimiento del formato solicitado

- **Mistral fue el único con cumplimiento perfecto del esquema**: 5/5 respuestas
  fueron JSON válido sin limpieza, 50/50 registros con los nombres de campo
  exactos, y siempre entregó los 10 ejemplos pedidos.
- **LLaMA** también entregó siempre JSON limpio y 10 ejemplos por lote, pero en
  una categoría escribió el campo `reseña` (con tilde) en vez de `resena`
  (10 registros con `campos_exactos = false`). Es un error sutil pero real: un
  consumidor estricto del esquema habría perdido esa categoría completa.
- **Phi-4 Mini es el más débil en formato**: **nunca** entregó JSON limpio
  (envuelve todo en un bloque markdown ` ```json ... ``` ` pese a que el prompt
  lo prohíbe explícitamente), entregó 8-9 ejemplos cuando se pedían 10
  exactos, y descartamos 1 registro por campos faltantes. Fue el único que
  necesitó una llamada extra (top-up) para completar sus 50 ejemplos.
- **Largo pedido (20-60 palabras): ningún modelo lo cumple bien**, y es el
  hallazgo transversal más interesante. LLaMA es el que más se acerca (74% en
  rango, promedio 21.1 palabras) y **Mistral es el peor por lejos (14%,
  promedio 16.2)**: sistemáticamente escribe reseñas más cortas que el mínimo.
  Los LLM son malos contando palabras; si el largo importa, hay que
  controlarlo post-hoc (filtrar/regenerar) y no confiar en el prompt.
- **Balance de etiquetas**: los tres respetaron aproximadamente la cuota mínima
  pedida (≥3 pos, ≥3 neg, ≥2 neu por lote). LLaMA es el más balanceado entre
  positivo y negativo; Mistral carga hacia positivo (23/13/14).

### 1.2 Diversidad

- **Phi-4 Mini genera el texto más diverso** en todas las métricas (distinct-1
  0.427, distinct-2 0.866, TTR 0.427). Sus reseñas usan más vocabulario
  distinto y menos frases plantilla.
- LLaMA es el menos diverso: reutiliza estructuras como "Me gustó X, pero Y" y
  "Estoy muy contento con...". Con temperature 0.8 igual mantiene distancia del
  texto plantilla, pero se nota el patrón al leer varias seguidas.
- Ningún modelo produjo duplicados exactos ni repitió productos dentro de su
  dataset — el diseño de lotes de 10 por categoría ayudó a forzar variedad.
- Matiz importante: la mayor diversidad de Phi viene en parte acompañada de
  **ruido** (ver 2.3): productos en inglés, combinaciones extrañas. Diversidad
  no es gratis si baja la coherencia.

### 1.3 Rendimiento (criterio extra)

Phi-4 Mini, al tener la mitad de parámetros, es ~1.5x más rápido (133 vs ~90
tokens/s) y usa la mitad de VRAM. Para generar datos sintéticos a gran escala
esa diferencia importa; la pregunta es si la calidad acompaña (ver conclusión).

## 2. Análisis cualitativo

Muestreo aleatorio reproducible con `src/muestras.py` (seed 1). Se evaluó
coherencia interna, relevancia al tópico/categoría y consistencia
reseña-etiqueta.

### 2.1 LLaMA 3.1 8B: el más natural y consistente

Reseñas fluidas, con estructura de reseña real (experiencia + detalle concreto
+ veredicto) y buena consistencia con la etiqueta:

> *[negativo] Licuadora Con Hielo: "La licuadora con hielo que compré es
> demasiado ruidosa y no es lo suficientemente potente para hacer batidos
> densos. No la recomiendo."*

Debilidades: tono de español neutro (no logra el matiz chileno pedido), y
algunas etiquetas discutibles en reseñas mixtas, p. ej. una reseña de gafas
"positivo" que dedica la mitad del texto a una queja.

### 2.2 Mistral 7B: obediente en el esquema, flojo en el idioma

Cumplimiento estructural perfecto, pero es el que más errores lingüísticos
comete: palabras inventadas o de otros idiomas (*"Abrealcances de Acero
Inoxidable"*, *"Forno Microondas"* — "forno" es italiano/portugués), y
etiquetas neutras para textos claramente negativos:

> *[neutral] Equipo de kitesurf: "El kit es caro y no estoy muy contento con el
> rendimiento..."* — esto es una reseña negativa etiquetada como neutral.

Además sus reseñas son demasiado cortas (16 palabras de promedio), lo que
las hace menos ricas como dato de entrenamiento.

### 2.3 Phi-4 Mini: diverso y rápido, pero incoherente

El texto es variado y con vocabulario amplio, pero comete los errores de
coherencia y relevancia más graves de los tres:

- **Fuera de categoría**: generó una *"Cámara Fotográfica con 16 MP"* dentro de
  *hogar y cocina*.
- **Inconsistencia reseña-etiqueta**: *"Fotos impresionantes en condiciones de
  poca luz. No se ha recibido aún el paquete..."* etiquetada **negativo** —
  el texto mezcla un elogio del producto con un reclamo de envío incompatible
  (¿cómo probó la cámara si no le llegó?).
- **Incoherencia factual**: *"Bluetooth Speaker Sony WH-1000XM4"* (el WH-1000XM4
  es un audífono, no un parlante); *"Cable Suizo Speedball 120 m Para Surf"*
  (producto que no existe como tal).
- Nombres de producto frecuentemente en inglés pese a pedir español.

### 2.4 Relevancia al tópico (los tres)

Los tres modelos se mantuvieron dentro del dominio e-commerce y (salvo los
deslices de Phi) dentro de la categoría pedida, siempre en primera persona y
mencionando detalles concretos (precio, envío, calidad) como se pidió. Ninguno
logró un registro chileno reconocible: el "español (Chile)" del prompt produjo
español neutro en los tres. Para lograr localismos probablemente se necesitan
ejemplos few-shot dentro del prompt, no solo la instrucción.

## 3. Conclusiones

1. **Mejor equilibrio global: LLaMA 3.1 8B.** Formato casi perfecto, el mejor
   cumplimiento del largo, y el texto más natural y coherente. Es el que
   usaríamos para producir este dataset.
2. **Mejor cumplimiento estricto de esquema: Mistral 7B.** Único con 100% de
   campos exactos y JSON limpio, ideal para pipelines automatizados, pero
   penalizado por reseñas demasiado cortas, errores de idioma y etiquetas
   neutras mal asignadas.
3. **Phi-4 Mini confirma el trade-off tamaño/calidad**: con la mitad de
   parámetros es el más rápido y el más diverso, pero el peor en obediencia de
   formato y coherencia. Para datos sintéticos donde el esquema y la
   consistencia de etiquetas importan (nuestro caso), 3.8B no alcanza; como
   generador barato de "borradores" a filtrar después, es atractivo.
4. **Lección transversal sobre datos sintéticos**: las instrucciones "duras"
   (contar 10 ejemplos, 20-60 palabras, sin markdown) no se pueden delegar al
   modelo: hay que **validar y filtrar programáticamente** (nuestro pipeline
   descarta/normaliza y repone con top-ups). El prompt controla el *qué*; el
   *cuánto* y el *cómo exacto* los garantiza el código.
5. **Ninguno logró español chileno** solo por instrucción; el estilo regional
   requiere few-shot o fine-tuning.

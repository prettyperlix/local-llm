// Genera docs/presentacion.pptx — presentación de la tarea "LLMs locales".
// Ejecutar: node docs/presentacion.js  (requiere pptxgenjs)

const pptxgen = require("pptxgenjs");

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.author = "Grupo LLMs locales";
pres.title = "LLMs locales: generación y evaluación de datos sintéticos";

// Paleta "Midnight Executive"
const NAVY = "1E2761";
const ICE = "CADCFC";
const WHITE = "FFFFFF";
const INK = "23272F";
const MUTED = "5A6472";
const TINT = "EEF3FC"; // fondo de tarjetas
const GOOD = "2C5F2D";
const BAD = "990011";

const HEAD = "Cambria";
const BODY = "Calibri";

const makeShadow = () => ({ type: "outer", color: "000000", blur: 6, offset: 2, angle: 45, opacity: 0.13 });

function titleBar(slide, texto, kicker) {
  if (kicker) {
    slide.addText(kicker.toUpperCase(), {
      x: 0.5, y: 0.28, w: 9, h: 0.3, margin: 0,
      fontFace: BODY, fontSize: 12, bold: true, color: MUTED, charSpacing: 3,
    });
  }
  slide.addText(texto, {
    x: 0.5, y: kicker ? 0.55 : 0.4, w: 9, h: 0.75, margin: 0,
    fontFace: HEAD, fontSize: 30, bold: true, color: NAVY,
  });
}

function card(slide, x, y, w, h, fill = TINT) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, fill: { color: fill }, rectRadius: 0.07,
    line: { color: "DDE5F2", width: 0.75 }, shadow: makeShadow(),
  });
}

// ---------- 1. Portada ----------
{
  const s = pres.addSlide();
  s.background = { color: NAVY };
  s.addText("LLMs LOCALES", {
    x: 0.7, y: 1.35, w: 8.6, h: 1.0, margin: 0,
    fontFace: HEAD, fontSize: 54, bold: true, color: WHITE,
  });
  s.addText("Generación y evaluación de datos sintéticos con LLaMA, Mistral y Phi", {
    x: 0.7, y: 2.45, w: 8.0, h: 0.9, margin: 0,
    fontFace: BODY, fontSize: 20, color: ICE,
  });
  s.addText([
    { text: "Ramo: Deep Learning", options: { breakLine: true } },
    { text: "Integrantes: [completar nombres]", options: { breakLine: true } },
    { text: "Julio 2026" },
  ], {
    x: 0.7, y: 4.15, w: 8, h: 1.1, margin: 0,
    fontFace: BODY, fontSize: 14, color: "9FB4E8", paraSpaceAfter: 4,
  });
}

// ---------- 2. Objetivo ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Objetivo de la tarea", "Qué se pidió");
  const items = [
    ["1", "Ejecutar 3 LLMs localmente", "LLaMA, Phi y Mistral corriendo en nuestro propio hardware, documentando el entorno completo."],
    ["2", "Generar datos sintéticos", "Mismo tópico, mismos prompts y misma cantidad de ejemplos para los tres modelos."],
    ["3", "Comparar y analizar", "Coherencia, relevancia, diversidad y cumplimiento de formato, con análisis cualitativo y cuantitativo."],
  ];
  items.forEach(([n, t, d], i) => {
    const x = 0.5 + i * 3.1;
    card(s, x, 1.7, 2.9, 3.1);
    s.addShape(pres.shapes.OVAL, { x: x + 0.25, y: 2.0, w: 0.55, h: 0.55, fill: { color: NAVY } });
    s.addText(n, { x: x + 0.25, y: 2.0, w: 0.55, h: 0.55, margin: 0, align: "center", valign: "middle", fontFace: HEAD, fontSize: 20, bold: true, color: WHITE });
    s.addText(t, { x: x + 0.25, y: 2.75, w: 2.4, h: 0.75, margin: 0, fontFace: BODY, fontSize: 16, bold: true, color: NAVY });
    s.addText(d, { x: x + 0.25, y: 3.5, w: 2.4, h: 1.15, margin: 0, fontFace: BODY, fontSize: 11.5, color: INK });
  });
}

// ---------- 3. Entorno ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Entorno de ejecución", "Todo corre local");
  const rows = [
    ["Sistema", "Windows 11 + WSL2 Ubuntu 26.04 LTS"],
    ["CPU", "AMD Ryzen 7 5700X — 8 núcleos / 16 hilos"],
    ["GPU", "NVIDIA RTX 3070 Ti — CUDA en WSL2"],
    ["RAM", "15 GB asignados a WSL2 (+4 GB swap)"],
    ["Runtime", "Ollama 0.31.1 — servicio con API HTTP local"],
    ["Código", "Python 3.14, solo biblioteca estándar"],
  ];
  s.addTable(
    rows.map(([k, v]) => [
      { text: k, options: { bold: true, color: NAVY, fontFace: BODY, fontSize: 13, fill: { color: TINT } } },
      { text: v, options: { color: INK, fontFace: BODY, fontSize: 13, fill: { color: WHITE } } },
    ]),
    { x: 0.5, y: 1.65, w: 5.9, colW: [1.5, 4.4], border: { pt: 0.75, color: "DDE5F2" }, rowH: 0.52, valign: "middle", margin: 0.08 }
  );
  card(s, 6.8, 1.65, 2.7, 3.15, NAVY);
  s.addText("8 GB", { x: 6.8, y: 2.1, w: 2.7, h: 1.0, margin: 0, align: "center", fontFace: HEAD, fontSize: 60, bold: true, color: WHITE });
  s.addText("de VRAM: la restricción que definió qué variantes de modelo usar", {
    x: 7.05, y: 3.2, w: 2.2, h: 1.3, margin: 0, align: "center", fontFace: BODY, fontSize: 12.5, color: ICE,
  });
  s.addText("Por qué Ollama: API única para los 3 modelos (comparación justa), GPU automática, chat template correcto por modelo y tags versionados (reproducible).", {
    x: 0.5, y: 5.0, w: 9, h: 0.5, margin: 0, fontFace: BODY, fontSize: 11.5, italic: true, color: MUTED,
  });
}

// ---------- 4. Modelos ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Los tres modelos", "Misma cuantización, comparación justa");
  const modelos = [
    ["LLaMA 3.1", "llama3.1:8b", "8.0B parámetros", "4.9 GB · contexto 131k", "Meta — la referencia open-weights"],
    ["Mistral 7B", "mistral:7b-instruct", "7.2B parámetros", "4.4 GB · contexto 32k", "Mistral AI — v0.3 instruct"],
    ["Phi-4 Mini", "phi4-mini", "3.8B parámetros", "2.5 GB · contexto 131k", "Microsoft — pequeño, datos de alta calidad"],
  ];
  modelos.forEach(([nombre, tag, params, det, desc], i) => {
    const x = 0.5 + i * 3.1;
    card(s, x, 1.6, 2.9, 2.9);
    s.addText(nombre, { x: x + 0.25, y: 1.85, w: 2.4, h: 0.45, margin: 0, fontFace: HEAD, fontSize: 19, bold: true, color: NAVY });
    s.addText(tag, { x: x + 0.25, y: 2.32, w: 2.4, h: 0.32, margin: 0, fontFace: "Courier New", fontSize: 11, color: MUTED });
    s.addText(params, { x: x + 0.25, y: 2.75, w: 2.4, h: 0.4, margin: 0, fontFace: BODY, fontSize: 15, bold: true, color: INK });
    s.addText(det, { x: x + 0.25, y: 3.15, w: 2.4, h: 0.35, margin: 0, fontFace: BODY, fontSize: 11.5, color: MUTED });
    s.addText(desc, { x: x + 0.25, y: 3.6, w: 2.4, h: 0.75, margin: 0, fontFace: BODY, fontSize: 11, color: INK });
  });
  s.addText([
    { text: "Los tres en cuantización Q4_K_M ", options: { bold: true } },
    { text: "→ la degradación afecta a todos por igual. Phi-4 completo (14B) no cabe en 8 GB de VRAM; usar la variante mini convierte la comparación en una pregunta interesante: ¿compite un 3.8B bien entrenado contra modelos del doble de tamaño?" },
  ], { x: 0.5, y: 4.75, w: 9, h: 0.75, margin: 0, fontFace: BODY, fontSize: 12, color: INK });
}

// ---------- 5. Tópico ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Tópico: reseñas de productos con sentimiento", "Dataset sintético");
  s.addText([
    { text: "Reseñas de clientes de una tienda online chilena, etiquetadas ", options: {} },
    { text: "positivo / negativo / neutral", options: { bold: true, color: NAVY } },
    { text: ", en 5 categorías de producto.", options: {} },
  ], { x: 0.5, y: 1.55, w: 5.3, h: 0.85, margin: 0, fontFace: BODY, fontSize: 14, color: INK });
  const razones = [
    ["Delimitado", "dominio, idioma, 3 etiquetas cerradas, 20-60 palabras"],
    ["Evaluable", "formato y etiquetas verificables automáticamente"],
    ["Útil", "sirve tal cual para entrenar un clasificador de sentimiento"],
    ["Exigente", "productos distintos y 5 categorías fuerzan diversidad"],
  ];
  razones.forEach(([t, d], i) => {
    const y = 2.5 + i * 0.72;
    s.addShape(pres.shapes.OVAL, { x: 0.5, y: y + 0.03, w: 0.16, h: 0.16, fill: { color: NAVY } });
    s.addText([
      { text: t + ": ", options: { bold: true, color: NAVY } },
      { text: d, options: { color: INK } },
    ], { x: 0.8, y: y - 0.12, w: 5.0, h: 0.62, margin: 0, fontFace: BODY, fontSize: 12.5 });
  });
  card(s, 6.0, 1.55, 3.5, 3.7, "F4F7FD");
  s.addText("Un registro del dataset (JSONL)", { x: 6.25, y: 1.75, w: 3.0, h: 0.3, margin: 0, fontFace: BODY, fontSize: 11, bold: true, color: MUTED });
  s.addText(
    '{\n  "producto": "Monitor curvo",\n  "resena": "Estoy muy contento\n   con este monitor, la imagen\n   es increíble y el precio fue\n   justo por lo que ofrece.",\n  "etiqueta": "positivo",\n  "categoria": "electrónica",\n  "modelo": "llama3.1:8b",\n  "seed": 42\n}',
    { x: 6.25, y: 2.1, w: 3.1, h: 3.0, margin: 0, fontFace: "Courier New", fontSize: 10.5, color: INK }
  );
}

// ---------- 6. Prompts ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Diseño de los prompts", "Idénticos para los tres modelos");
  const specs = [
    ["Estructura", "1 prompt system + 1 template × 5 categorías. 10 ejemplos por llamada → 50 por modelo."],
    ["Especifica todo", "tópico, arreglo JSON con campos exactos, cantidad, idioma, etiquetas permitidas, 20-60 palabras, detalles concretos."],
    ["Cuota por etiqueta", "≥3 positivo, ≥3 negativo, ≥2 neutral por lote — evita el sesgo positivo típico."],
    ["Reproducible", "temperature 0.8, top_p 0.9, semilla fija por prompt (42-46), la misma en los 3 modelos."],
  ];
  specs.forEach(([t, d], i) => {
    const y = 1.6 + i * 0.92;
    card(s, 0.5, y, 5.4, 0.8);
    s.addText(t, { x: 0.75, y: y + 0.09, w: 1.55, h: 0.62, margin: 0, fontFace: BODY, fontSize: 12, bold: true, color: NAVY, valign: "middle" });
    s.addText(d, { x: 2.35, y: y + 0.09, w: 3.4, h: 0.62, margin: 0, fontFace: BODY, fontSize: 10, color: INK, valign: "middle" });
  });
  card(s, 6.2, 1.6, 3.3, 3.6, NAVY);
  s.addText("Decisión clave", { x: 6.45, y: 1.85, w: 2.8, h: 0.35, margin: 0, fontFace: BODY, fontSize: 12, bold: true, color: ICE });
  s.addText("NO usamos el modo format:json de Ollama", { x: 6.45, y: 2.25, w: 2.8, h: 0.8, margin: 0, fontFace: HEAD, fontSize: 17, bold: true, color: WHITE });
  s.addText("Forzar JSON por decodificación restringida ocultaría las diferencias reales de obediencia al formato — justamente uno de los criterios a comparar.", {
    x: 6.45, y: 3.15, w: 2.8, h: 1.85, margin: 0, fontFace: BODY, fontSize: 11.5, color: ICE,
  });
}

// ---------- 7. Pipeline ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Pipeline de generación y validación", "De prompt a dataset");
  const pasos = [
    ["Prompts", "5 categorías ×\n3 modelos"],
    ["API Ollama", "respuestas crudas\n+ timings (data/raw)"],
    ["Validación", "parseo, campos,\netiquetas, alias"],
    ["Dataset JSONL", "50 por modelo,\n150 en total"],
  ];
  pasos.forEach(([t, d], i) => {
    const x = 0.55 + i * 2.35;
    card(s, x, 1.9, 2.05, 1.6, i === 3 ? NAVY : TINT);
    s.addText(t, { x: x + 0.12, y: 2.05, w: 1.81, h: 0.4, margin: 0, align: "center", fontFace: BODY, fontSize: 14, bold: true, color: i === 3 ? WHITE : NAVY });
    s.addText(d, { x: x + 0.12, y: 2.5, w: 1.81, h: 0.85, margin: 0, align: "center", fontFace: BODY, fontSize: 10.5, color: i === 3 ? ICE : INK });
    if (i < 3) s.addText("→", { x: x + 2.0, y: 2.4, w: 0.4, h: 0.5, margin: 0, align: "center", fontFace: BODY, fontSize: 22, bold: true, color: MUTED });
  });
  s.addText([
    { text: "Dos reglas que salieron de la práctica:", options: { bold: true, color: NAVY, breakLine: true } },
    { text: "Alias de campos: LLaMA a veces escribe “reseña” en vez de “resena”. Se acepta normalizándolo, pero cuenta como incumplimiento (campos_exactos = false).", options: { bullet: true, breakLine: true } },
    { text: "Top-up: Phi entrega 8-9 ejemplos cuando se le piden 10. Llamadas extra (con otra semilla) completan los 50; cuántas hicieron falta es en sí una métrica. La comparación usa solo la 1ª pasada.", options: { bullet: true } },
  ], { x: 0.5, y: 3.85, w: 9, h: 1.6, margin: 0, fontFace: BODY, fontSize: 12, color: INK, paraSpaceAfter: 6 });
}

// ---------- 8. Resultados: formato ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Resultados: cumplimiento de formato", "Cuantitativo 1/2");
  s.addChart(pres.charts.BAR, [{
    name: "% reseñas dentro de 20-60 palabras",
    labels: ["LLaMA 3.1 8B", "Mistral 7B", "Phi-4 Mini"],
    values: [74.0, 14.0, 54.8],
  }], {
    x: 0.4, y: 1.6, w: 4.9, h: 3.3, barDir: "col",
    chartColors: [NAVY, "8496C8", ICE],
    chartArea: { fill: { color: "FFFFFF" } },
    catAxisLabelColor: MUTED, valAxisLabelColor: MUTED,
    catAxisLabelFontSize: 11, valAxisLabelFontSize: 10,
    valGridLine: { color: "E2E8F0", size: 0.5 }, catGridLine: { style: "none" },
    showValue: true, dataLabelPosition: "outEnd", dataLabelColor: INK, dataLabelFontSize: 11,
    showLegend: false, showTitle: true, title: "Cumplen el largo pedido (20-60 palabras)",
    titleColor: NAVY, titleFontSize: 13, titleFontFace: BODY,
    valAxisMaxVal: 100,
  });
  const bullets = [
    [GOOD, "Mistral: esquema perfecto — 5/5 JSON limpio, 50/50 campos exactos, siempre 10 ejemplos."],
    [INK, "LLaMA: JSON limpio 5/5, pero 10 registros con campo “reseña” en vez de “resena”."],
    [BAD, "Phi: 0/5 JSON limpio (siempre envuelve en markdown), lotes de 8-9, necesitó 1 top-up."],
    [BAD, "Nadie respeta bien el largo: los LLM no saben contar palabras. Mistral promedia 16 (mínimo pedido: 20)."],
  ];
  bullets.forEach(([c, t], i) => {
    s.addText(t, {
      x: 5.6, y: 1.65 + i * 0.92, w: 4.0, h: 0.88, margin: 0,
      fontFace: BODY, fontSize: 11.5, color: c,
    });
  });
}

// ---------- 9. Resultados: diversidad y velocidad ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Resultados: diversidad y velocidad", "Cuantitativo 2/2");
  s.addChart(pres.charts.BAR, [{
    name: "Distinct-2",
    labels: ["LLaMA", "Mistral", "Phi-4 Mini"],
    values: [0.735, 0.760, 0.866],
  }], {
    x: 0.4, y: 1.6, w: 4.4, h: 3.1, barDir: "col",
    chartColors: [NAVY, "8496C8", ICE],
    chartArea: { fill: { color: "FFFFFF" } },
    catAxisLabelColor: MUTED, valAxisLabelColor: MUTED,
    catAxisLabelFontSize: 11, valAxisLabelFontSize: 10,
    valGridLine: { color: "E2E8F0", size: 0.5 }, catGridLine: { style: "none" },
    showValue: true, dataLabelPosition: "outEnd", dataLabelColor: INK, dataLabelFontSize: 11,
    dataLabelFormatCode: "0.00",
    showLegend: false, showTitle: true, title: "Diversidad (bigramas únicos / totales)",
    titleColor: NAVY, titleFontSize: 13, titleFontFace: BODY,
  });
  s.addChart(pres.charts.BAR, [{
    name: "Tokens/s",
    labels: ["LLaMA", "Mistral", "Phi-4 Mini"],
    values: [84.7, 93.5, 133.3],
  }], {
    x: 5.1, y: 1.6, w: 4.4, h: 3.1, barDir: "col",
    chartColors: [NAVY, "8496C8", ICE],
    chartArea: { fill: { color: "FFFFFF" } },
    catAxisLabelColor: MUTED, valAxisLabelColor: MUTED,
    catAxisLabelFontSize: 11, valAxisLabelFontSize: 10,
    valGridLine: { color: "E2E8F0", size: 0.5 }, catGridLine: { style: "none" },
    showValue: true, dataLabelPosition: "outEnd", dataLabelColor: INK, dataLabelFontSize: 11,
    showLegend: false, showTitle: true, title: "Velocidad de generación (tokens/s)",
    titleColor: NAVY, titleFontSize: 13, titleFontFace: BODY,
  });
  s.addText("Phi-4 Mini gana en ambas: más vocabulario y ~1.5× más rápido (la mitad de parámetros). Cero reseñas duplicadas y cero productos repetidos en los tres modelos. La pregunta es si la calidad acompaña →", {
    x: 0.5, y: 4.9, w: 9, h: 0.6, margin: 0, fontFace: BODY, fontSize: 12, italic: true, color: MUTED,
  });
}

// ---------- 10. Cualitativo ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Análisis cualitativo: leyendo las reseñas", "Coherencia y relevancia");
  const cols = [
    ["LLaMA 3.1 8B", GOOD, "El más natural y consistente",
      "“La licuadora es demasiado ruidosa y no es lo suficientemente potente para batidos densos. No la recomiendo.”",
      "Estructura de reseña real y etiquetas casi siempre coherentes. Pero: español neutro, frases plantilla (“Me gustó X, pero Y”)."],
    ["Mistral 7B", INK, "Obediente en el esquema, flojo en el idioma",
      "“Abrealcances de Acero Inoxidable” · “Forno Microondas”",
      "Inventa palabras y mezcla idiomas. Reseñas muy cortas (16 palabras promedio) y textos negativos etiquetados “neutral”."],
    ["Phi-4 Mini", BAD, "Diverso y rápido, pero incoherente",
      "“Bluetooth Speaker Sony WH-1000XM4” (es un audífono) · cámara de fotos en “hogar y cocina”",
      "Errores factuales, productos fuera de categoría, elogios etiquetados “negativo”, nombres en inglés."],
  ];
  cols.forEach(([nombre, c, veredicto, cita, detalle], i) => {
    const x = 0.5 + i * 3.1;
    card(s, x, 1.55, 2.9, 3.6);
    s.addText(nombre, { x: x + 0.22, y: 1.75, w: 2.46, h: 0.35, margin: 0, fontFace: HEAD, fontSize: 15, bold: true, color: NAVY });
    s.addText(veredicto, { x: x + 0.22, y: 2.12, w: 2.46, h: 0.55, margin: 0, fontFace: BODY, fontSize: 10.5, bold: true, color: c });
    s.addText(cita, { x: x + 0.22, y: 2.75, w: 2.46, h: 1.05, margin: 0, fontFace: BODY, fontSize: 10, italic: true, color: INK });
    s.addText(detalle, { x: x + 0.22, y: 3.85, w: 2.46, h: 1.15, margin: 0, fontFace: BODY, fontSize: 9.5, color: MUTED });
  });
  s.addText("Ninguno logró español chileno reconocible solo por instrucción — se necesitaría few-shot o fine-tuning.", {
    x: 0.5, y: 5.22, w: 9, h: 0.35, margin: 0, fontFace: BODY, fontSize: 11, italic: true, color: MUTED,
  });
}

// ---------- 11. Conclusiones ----------
{
  const s = pres.addSlide();
  s.background = { color: NAVY };
  s.addText("Conclusiones", { x: 0.7, y: 0.5, w: 8.6, h: 0.7, margin: 0, fontFace: HEAD, fontSize: 32, bold: true, color: WHITE });
  const concl = [
    ["Mejor equilibrio: LLaMA 3.1 8B", "formato casi perfecto, mejor largo, texto más natural y coherente. Nuestra elección para este dataset."],
    ["Mejor esquema: Mistral 7B", "único con 100% de campos exactos y JSON limpio — ideal para pipelines automatizados, pero corto y con errores de idioma."],
    ["Phi-4 Mini confirma el trade-off tamaño/calidad", "el más rápido y diverso, el peor en formato y coherencia. Como generador barato a filtrar, atractivo; solo, no alcanza."],
    ["Las restricciones duras se garantizan con código", "contar ejemplos, largo, esquema: validación programática (descartar, normalizar, reponer), no solo prompts."],
  ];
  concl.forEach(([t, d], i) => {
    const y = 1.45 + i * 0.98;
    s.addShape(pres.shapes.OVAL, { x: 0.7, y: y + 0.05, w: 0.42, h: 0.42, fill: { color: ICE } });
    s.addText(String(i + 1), { x: 0.7, y: y + 0.05, w: 0.42, h: 0.42, margin: 0, align: "center", valign: "middle", fontFace: HEAD, fontSize: 15, bold: true, color: NAVY });
    s.addText([
      { text: t + ": ", options: { bold: true, color: WHITE } },
      { text: d, options: { color: ICE } },
    ], { x: 1.35, y: y - 0.06, w: 8.0, h: 0.95, margin: 0, fontFace: BODY, fontSize: 12.5 });
  });
}

// ---------- 12. Cierre ----------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  titleBar(s, "Material y reproducibilidad", "Repositorio");
  const items = [
    ["main.py", "orquestador: verificación → generación → evaluación"],
    ["prompts/prompts.json", "prompts y hiperparámetros exactos"],
    ["src/generate.py · evaluate.py", "pipeline completo, solo stdlib de Python"],
    ["data/", "respuestas crudas + datasets JSONL (150 registros)"],
    ["results/metricas.{json,md}", "todas las métricas comparativas"],
    ["docs/", "decisiones justificadas, análisis y este guion"],
  ];
  items.forEach(([k, v], i) => {
    const y = 1.6 + i * 0.55;
    s.addText(k, { x: 0.5, y, w: 3.6, h: 0.45, margin: 0, fontFace: "Courier New", fontSize: 12, bold: true, color: NAVY });
    s.addText(v, { x: 4.2, y, w: 5.3, h: 0.45, margin: 0, fontFace: BODY, fontSize: 12, color: INK });
  });
  s.addText("Reproducir: ollama pull → python3 main.py (semillas fijas: mismos resultados).", {
    x: 0.5, y: 5.0, w: 9, h: 0.4, margin: 0, fontFace: BODY, fontSize: 12, italic: true, color: MUTED,
  });
}

pres.writeFile({ fileName: __dirname + "/presentacion.pptx" }).then(() => console.log("pptx OK"));

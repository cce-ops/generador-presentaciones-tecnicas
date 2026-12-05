# Generador de Presentaciones Técnicas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Crear `index.html`, una herramienta gratuita autocontenida que una la secuencia de diapositivas y el tema visual del Conversor, los simuladores del Estructurador y la carga de imágenes del Generador, y exporte un `.pptx` editable en el navegador.

**Architecture:** Un único archivo HTML con tres bloques de script identificados (`core-logic`, `pptx-engine`, `ui-logic`). El motor OOXML/ZIP se porta del Generador (es el que incrusta imágenes) y se amplía con los 5 temas y 6 acentos del Conversor. Un solo modelo de diapositiva alimenta visor, miniaturas y exportación; el estado se guarda en `localStorage`.

**Tech Stack:** HTML5, CSS embebido, JavaScript ES2022 sin dependencias de ejecución (Lucide CDN opcional), ZIP Store + OOXML escrito a mano, `node:test` + `node:vm` para pruebas sin npm.

**Spec:** `docs/superpowers/specs/2026-12-05-generador-presentaciones-tecnicas-design.md`

## Global Constraints

- Repositorio: `cce-ops/generador-presentaciones-tecnicas`; aplicación en `index.html`; uso local (`file://`) y GitHub Pages.
- Un solo archivo HTML para la aplicación; sin backend, base de datos, autenticación ni llamadas de red salvo el CDN opcional de iconos.
- Todo el texto de la interfaz en español.
- Clave de persistencia exacta: `generador-presentaciones-tecnicas-v1`.
- 5 temas (`SLIDE_THEMES`) y 6 acentos (`ACCENT_PALETTES`) con los valores del Conversor.
- Salida PPTX 16:9: 10 × 5,625 pulgadas.
- Bloques de script con `id` exactos: `core-logic`, `pptx-engine`, `ui-logic`.
- Las pruebas son `node --test tests/*.test.mjs`, sin dependencias instalables.

## Review Focus

| Riesgo no cubierto por una historia explícita | Comportamiento esperado | Prueba asignada |
|---|---|---|
| `p − cv ≤ 0` en punto de equilibrio | Aviso explícito y `pe: null`, nunca `NaN` ni división infinita | Task 6, step 1 |
| TMAR = 0 o sin flujos en VAN/TIR | VAN calculable, TIR `null` con aviso, sin excepción | Task 6, step 2 |
| SVG con `&`, `<` o acentos | Se incrusta como PNG rasterizado; el ZIP no se corrompe | Task 4, step 1 |
| Tema oscuro + acento claro en tablas | `inkOnDark`/`inkOnLight` aplicados al texto de celdas | Task 3, step 4 |
| `localStorage` con JSON inválido o versión antigua | `initApp()` carga el estado por defecto sin lanzar error | Task 1, step 2 |

---

### Task 1: Esqueleto, modelo de estado y persistencia

**Files:**
- Create: `index.html` (bloque `core-logic` y estructura mínima)
- Test: `tests/core.test.mjs`, `tests/helpers.mjs`

**Interfaces:**
- Consumes: nada.
- Produces: `STORE_KEY`, `appState`, `SLIDE_THEMES`, `ACCENT_PALETTES`, `createBlankSlide()`, `saveState()`, `initApp()`, `setActiveSlide(id)`, `storage` (inyectable para pruebas).

- [ ] **Step 1: Crear `tests/helpers.mjs` con `loadCore()`**

```js
export function loadCore(storageStub = null) {
  const html = fs.readFileSync(INDEX, 'utf8');
  const code = html.match(/<script id="core-logic">([\s\S]*?)<\/script>/)[1];
  const ctx = { console, localStorage: storageStub, window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx;
}
```

Verificar que la expresión regular coincide con el bloque y que `vm.runInContext` no lanza.

- [ ] **Step 2: Escribir pruebas fallidas de estado y persistencia**

```js
test('createBlankSlide devuelve el modelo completo', () => {
  const s = loadCore().createBlankSlide();
  assert.equal(s.layout, 'titulo');
  assert.deepEqual(s.bullets, []);
  assert.deepEqual(s.images, []);
  assert.equal(s.included, true);
  assert.match(s.id, /^slide-/);
});
test('saveState guarda bajo la clave versionada', () => {
  const store = new Map();
  const ctx = loadCore(storageStub(store));
  ctx.appState.deckTitle = 'Prueba';
  ctx.saveState();
  assert.equal(JSON.parse(store.get(ctx.STORE_KEY)).deckTitle, 'Prueba');
  ctx.appState.deckTitle = 'Otro';
  ctx.initApp();
  assert.equal(ctx.appState.deckTitle, 'Prueba');
});
test('initApp tolera JSON corrupto y versión antigua', () => {
  const store = new Map([[STORE_KEY, '{no es json']]);
  const ctx = loadCore(storageStub(store));
  assert.doesNotThrow(() => ctx.initApp());
  assert.ok(ctx.appState.slides.length > 0);
});
```

- [ ] **Step 3: Ejecutar y confirmar que fallan**

Run: `node --test tests/core.test.mjs`
Expected: FAIL (funciones no definidas / archivo sin bloque `core-logic`).

- [ ] **Step 4: Implementar el bloque `core-logic` en `index.html`**

Definir: `STORE_KEY` con el valor exacto; `SLIDE_THEMES` y `ACCENT_PALETTES` copiados del Conversor (ids `tecnico-claro`, `pizarra-ejecutiva`, `dossier-piedra`, `blueprint-industrial`, `ecodiseno-canopy`; acentos `azul`, `petrol`, `verde`, `ambar`, `carmesi`, `purpura`); `appState` con las claves `slides, activeSlideId, themeId, accentId, deckTitle, deckMeta, images, simState, filename`; `createBlankSlide()` con el modelo del spec; `saveState()` con `try/catch`; `initApp()` con validación de forma y fallback; `setActiveSlide(id)`.

- [ ] **Step 5: Ejecutar y confirmar que pasan**

Run: `node --test tests/core.test.mjs`
Expected: PASS (3 pruebas).

- [ ] **Step 6: Commit**

```bash
git add index.html tests/core.test.mjs tests/helpers.mjs
git commit -m "feat: estado, temas y persistencia del generador"
```

---

### Task 2: Secuencia de diapositivas y vista previa

**Files:**
- Modify: `index.html` (`core-logic` y `ui-logic`)
- Test: `tests/core.test.mjs`

**Interfaces:**
- Consumes: `appState`, `createBlankSlide()`, `setActiveSlide(id)` de Task 1.
- Produces: `addSlide()`, `duplicateSlide()`, `moveSlide(dir)`, `deleteSlide()`, `renderSequence()`, `renderPreview()`.

- [ ] **Step 1: Añadir pruebas fallidas de las operaciones de secuencia**

```js
test('duplicateSlide inserta copia después de la activa', () => {
  const ctx = loadCore();
  ctx.initApp();
  const id = ctx.appState.activeSlideId;
  const n = ctx.appState.slides.length;
  ctx.duplicateSlide();
  assert.equal(ctx.appState.slides.length, n + 1);
  assert.equal(ctx.appState.slides[n].title, ctx.appState.slides.find(s => s.id === id).title);
  assert.notEqual(ctx.appState.slides[n].id, id);
});
test('moveSlide(-1) y moveSlide(1) respetan los extremos', () => {
  const ctx = loadCore();
  ctx.initApp();
  const first = ctx.appState.slides[0].id;
  ctx.setActiveSlide(first);
  ctx.moveSlide(-1);
  assert.equal(ctx.appState.slides[0].id, first);
});
test('deleteSlide elimina la activa y selecciona otra', () => {
  const ctx = loadCore();
  ctx.initApp();
  const n = ctx.appState.slides.length;
  ctx.deleteSlide();
  assert.equal(ctx.appState.slides.length, n - 1);
  assert.ok(ctx.appState.slides.some(s => s.id === ctx.appState.activeSlideId));
});
```

- [ ] **Step 2: Ejecutar y confirmar que fallan**

Run: `node --test tests/core.test.mjs`
Expected: FAIL (`duplicateSlide is not defined`).

- [ ] **Step 3: Implementar las cuatro operaciones en `core-logic`**

`addSlide()` inserta al final y selecciona; `duplicateSlide()` clona con nuevo `id` y `origen` preservado; `moveSlide(dir)` intercambia con el vecino solo si existe; `deleteSlide()` no permite dejar 0 diapositivas. Todas llaman a `saveState()`. En `ui-logic`, `renderSequence()` pinta la tira numerada y `renderPreview()` el 16:9, con los botones *+ Añadir diapositiva*, *Duplicar*, *Subir*, *Bajar*, *Eliminar*, *← Anterior* y *Siguiente →*.

- [ ] **Step 4: Verificar en navegador**

Abrir `index.html`, comprobar que los 5 botones y la navegación funcionan y que el contador muestra `DIAPOSITIVA NN DE NN · VISTA PREVIA EN VIVO (16:9)`.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/core.test.mjs
git commit -m "feat: secuencia de diapositivas y vista previa 16:9"
```

---

### Task 3: Panel Tema y color

**Files:**
- Modify: `index.html` (`core-logic` y `ui-logic`)
- Test: `tests/core.test.mjs`

**Interfaces:**
- Consumes: `SLIDE_THEMES`, `ACCENT_PALETTES`, `appState` de Task 1.
- Produces: `selectTheme(id)`, `selectAccent(id)`, `pptxColors()` → `{ bg, card, ink, muted, border, accent, accentInk }` con hex sin `#`.

- [ ] **Step 1: Escribir la prueba fallida de resolución de colores**

```js
test('pptxColors aplica acento claro sobre tema claro y oscuro sobre tema oscuro', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.selectTheme('tecnico-claro');
  ctx.selectAccent('azul');
  assert.deepEqual(ctx.pptxColors(), {
    bg: 'FFFFFF', card: 'F4F4F4', ink: '161616', muted: '525252',
    border: 'D8D8D8', accent: '0F62FE', accentInk: 'FFFFFF'
  });
  ctx.selectTheme('pizarra-ejecutiva');
  assert.equal(ctx.pptxColors().accent, '6EA6FF');
  assert.equal(ctx.pptxColors().accentInk, '0F1722');
});
```

- [ ] **Step 2: Ejecutar y confirmar que falla**

Run: `node --test tests/core.test.mjs`
Expected: FAIL (`selectTheme is not defined`).

- [ ] **Step 3: Implementar `selectTheme`, `selectAccent` y `pptxColors()`**

`pptxColors()` devuelve los campos del tema y elige `hexLight`/`inkOnLight` para temas claros y `hexDark`/`inkOnDark` para oscuros (`theme.dark`). En `ui-logic`, la pestaña *Tema y color* muestra las 5 tarjetas con swatch y descripción y los 6 botones de acento; al pulsar, llama a `renderPreview()` y `renderSequence()` sin perder contenido.

- [ ] **Step 4: Verificar que pasa y revisar el riesgo de contraste**

Run: `node --test tests/core.test.mjs`
Expected: PASS; `accentInk` cambia a `0F1722` en tema oscuro (tabla de Review Focus).

- [ ] **Step 5: Commit**

```bash
git add index.html tests/core.test.mjs
git commit -m "feat: temas y acentos compartidos entre visor y PPTX"
```

---

### Task 4: Motor de exportación PPTX con imágenes

**Files:**
- Modify: `index.html` (bloque `pptx-engine`)
- Test: `tests/pptx.test.mjs`

**Interfaces:**
- Consumes: `pptxColors()` de Task 3, `appState` de Task 1.
- Produces: `PptxGenJS` con `addSlide()`, `addText({ text, x, y, w, h, color, bold })`, `addTable({ headers, rows, x, y, w, color })`, `addImage({ data, x, y, w, h })`, `writeFile({ fileName })`; `buildDeck()` → objeto `{ slides, colors }`; `exportPptx()` → `Uint8Array` con ZIP válido.

- [ ] **Step 1: Escribir la prueba fallida del ZIP y de las imágenes**

```js
test('exportPptx genera un ZIP con cabecera local y entrada de imagen', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.appState.slides[0].images.push({ dataUrl: DATA_URI_PNG, x: 5, y: 1, w: 4, h: 2 });
  const bytes = ctx.exportPptx();
  assert.equal(bytes[0], 0x50); assert.equal(bytes[1], 0x4b); // PK
  const names = zipEntryNames(bytes);
  assert.ok(names.includes('ppt/slides/slide1.xml'));
  assert.ok(names.some(n => n.startsWith('ppt/media/')));
});
test('SVG con caracteres especiales se rasteriza sin romper el XML', () => {
  const ctx = loadCore();
  const uri = ctx.svgToDataUri('<svg><text>A &amp; B</text></svg>');
  assert.match(uri, /^data:image\/png;base64,/);
  const bytes = ctx.exportPptx();
  assert.doesNotThrow(() => zipEntryNames(bytes));
});
```

- [ ] **Step 2: Ejecutar y confirmar que falla**

Run: `node --test tests/pptx.test.mjs`
Expected: FAIL (`exportPptx is not defined`).

- [ ] **Step 3: Portar el motor del Generador y ampliarlo**

Copiar la clase `PptxGenJS`, `buildZip`, `crc32`, `escXml`, `inToEmu`, `dataUriToUint8` y `svgToDataUri` del bloque `pptx-engine` de `Generador_de_presentaciones_técnicas.html`. `buildDeck()` convierte cada slide del modelo en llamadas `addText`/`addTable`/`addImage`, usando `pptxColors()`. `exportPptx()` llama a `writeFile` con `fileName` derivado de `appState.filename`. En `ui-logic`, el botón *Descargar .pptx* usa `Blob` y `URL.createObjectURL`, dentro de `try/catch` con banner de error.

- [ ] **Step 4: Verificar que pasan y abrir el archivo**

Run: `node --test tests/pptx.test.mjs`, después descargar el `.pptx` desde el navegador y abrirlo en LibreOffice.

Expected: PASS; el archivo abre con 1 diapositiva, tabla e imagen.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/pptx.test.mjs
git commit -m "feat: exportador PPTX con temas e imágenes"
```

---

### Task 5: Pestañas Apuntes, Diagramas e Imágenes

**Files:**
- Modify: `index.html` (`core-logic` y `ui-logic`)
- Test: `tests/core.test.mjs`

**Interfaces:**
- Consumes: `createBlankSlide()`, `addSlide()` de Tasks 1–2, `svgToDataUri()` de Task 4.
- Produces: `parseNotesToSlides(raw, maxBullets)` → `slide[]`; `buildDiagramSvg(kind, params)` → string SVG; `handleFilesSelected(files)` → promesa que añade a `appState.images`.

- [ ] **Step 1: Escribir la prueba fallida del parser**

```js
test('parseNotesToSlides convierte títulos y viñetas', () => {
  const ctx = loadCore();
  const slides = ctx.parseNotesToSlides('# Tema A\n- Punto 1\n- Punto 2\n# Tema B\n- Punto 3', 5);
  assert.equal(slides.length, 2);
  assert.equal(slides[0].title, 'Tema A');
  assert.deepEqual(slides[0].bullets, ['Punto 1', 'Punto 2']);
  assert.equal(slides[1].title, 'Tema B');
});
```

- [ ] **Step 2: Ejecutar y confirmar que falla**

Run: `node --test tests/core.test.mjs`
Expected: FAIL (`parseNotesToSlides is not defined`).

- [ ] **Step 3: Implementar parser, diagramas e imágenes**

Portar el parser del Generador (`#` inicia diapositiva, `-` viñeta, límite `maxBullets`), `buildDiagramSvg` para `qfd`, `ishikawa`, `pert`, `lids`, `organigrama`, y `handleFilesSelected` con `FileReader` para PNG/JPG/SVG, más los dos botones de ejemplo SVG. Los diagramas se convierten con `svgToDataUri()` y se añaden como imagen a la diapositiva activa.

- [ ] **Step 4: Verificar**

Run: `node --test tests/core.test.mjs`; comprobar en navegador que arrastrar un PNG añade una miniatura y que los ejemplos SVG aparecen en la vista previa.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/core.test.mjs
git commit -m "feat: apuntes, diagramas y carga de imágenes"
```

---

### Task 6: Laboratorio con seis simuladores y sincronización

**Files:**
- Modify: `index.html` (`core-logic` y `ui-logic`)
- Test: `tests/simulators.test.mjs`

**Interfaces:**
- Consumes: `appState`, `createBlankSlide()`, `setActiveSlide()`.
- Produces: `calcVanTirPr(d)`, `calcPhdTarifa(d)`, `calcPrestamo(d)`, `calcTae(d)`, `calcPuntoEquilibrio(d)`, `calcAmfe(d)`, `syncSimulatorToSlide(id)`.

- [ ] **Step 1: Escribir pruebas fallidas con los valores del spec**

```js
test('PHD/PHT y tarifa con IVA', () => {
  const r = loadCore().calcPhdTarifa({ S: 30000, ssPct: 23.6, ocd: 1200, h: 1800,
    alfa: 1.2, delta: 0.15, m: 12, tis: 25, iva: 21 });
  assert.equal(r.phd, Math.round(((30000 + 7080 + 1200) / 1800) * 100) / 100);
  assert.ok(r.tarifaConIva > r.tarifaSinIva);
});
test('TAE = (1 + TIN/m)^m - 1', () => {
  const r = loadCore().calcTae({ tin: 6, m: 12 });
  assert.equal(r.tae, Math.round((Math.pow(1 + 0.06 / 12, 12) - 1) * 1e6) / 1e6);
});
test('punto de equilibrio con margen nulo devuelve null', () => {
  const r = loadCore().calcPuntoEquilibrio({ cf: 1000, p: 10, cv: 10, bo: 0 });
  assert.equal(r.pe, null);
  assert.equal(r.noAlcanzable, true);
});
test('AMFE = S*O*D', () => {
  assert.equal(loadCore().calcAmfe({ s: 8, o: 4, d: 5 }).npr, 160);
});
```

- [ ] **Step 2: Añadir la prueba de VAN/TIR/PR sin TMAR**

```js
test('VAN con tmar=0 no lanza y TIR es null sin flujos', () => {
  const ctx = loadCore();
  const r = ctx.calcVanTirPr({ i0: 1000, tmar: 0, flujos: [] });
  assert.equal(r.van, -1000);
  assert.equal(r.tir, null);
  assert.equal(r.pr, null);
});
```

- [ ] **Step 3: Ejecutar y confirmar que fallan**

Run: `node --test tests/simulators.test.mjs`
Expected: FAIL (funciones no definidas).

- [ ] **Step 4: Implementar los seis cálculos y la sincronización**

Portar las fórmulas de `validador-ingenieria-lamb/app/tools/calculations.py` (`calcular_phd_tarifa`, `calcular_prestamo`, `tae`, `calcular_punto_equilibrio`) y el JS del Estructurador (VAN/TIR/PR, AMFE). Redondeo a céntimos en cada paso de PHD/Tarifa. `calcPrestamo(d)` devuelve `cuota`, `im`, `tae`, `amortizacion[]`, `totalPagado`, `interesesTotales`. `syncSimulatorToSlide(id)` busca `slide.origen === 'simulador:'+id`; si existe, actualiza su `table` y `callout`; si no, inserta una diapositiva nueva con esa tabla tras la activa y la selecciona. En `ui-logic`, la pestaña *Laboratorio* muestra las seis subpestañas con sus KPIs y el botón *Actualizar diapositiva con estos valores*.

- [ ] **Step 5: Verificar**

Run: `node --test tests/simulators.test.mjs`
Expected: PASS (5 pruebas; `pe: null` y `tir: null` cubren los riesgos de Review Focus).

- [ ] **Step 6: Commit**

```bash
git add index.html tests/simulators.test.mjs
git commit -m "feat: laboratorio con seis simuladores sincronizados"
```

---

### Task 7: Integración, README y verificación final

**Files:**
- Create: `README.md`
- Modify: `index.html` (ajustes finales de `ui-logic`)

**Interfaces:**
- Consumes: todos los de Tasks 1–6.
- Produces: aplicación completa; `npm` no necesario.

- [ ] **Step 1: Ejecutar toda la batería**

Run: `node --test tests/*.test.mjs`
Expected: PASS (todas las pruebas de los 6 tasks anteriores).

- [ ] **Step 2: Escribir `README.md`**

Incluir: qué hace, apertura con doble clic, publicación en GitHub Pages (rama `main`, `/`), uso de las seis pestañas, lista de simuladores con sus fórmulas, exportación `.pptx`, persistencia local, licencia GPL-3.0 y enlace al spec.

- [ ] **Step 3: Comprobación manual en navegador**

Verificar los 9 criterios de aceptación del spec, en especial: 5 temas × 6 acentos, los 5 botones de secuencia tras recarga, PNG/JPG/SVG en el PPTX exportado, los 6 simuladores y su botón de sincronización, y apertura del `.pptx` en LibreOffice.

- [ ] **Step 4: Commit**

```bash
git add README.md index.html
git commit -m "docs: README y verificación final del generador"
```

---

## Self-review

- **Cobertura del spec:** §3 arquitectura → Task 1/4; §4.1 pestañas → Tasks 2/3/5/6; §4.2 secuencia → Task 2; §4.3 estado → Task 1; §5 simuladores → Task 6; §6 modelo → Task 1; §7 errores → Tasks 1/4/6; §8 verificación → Tasks 4/7; §9 criterios → Task 7. Sin huecos.
- **Tipos y nombres:** `pptxColors()`, `createBlankSlide()`, `syncSimulatorToSlide(id)` y los seis `calc*` se usan con los mismos nombres en todas las tareas.
- **Proporción:** el plan decide nombres, claves, valores y pruebas; no transcribe el cuerpo de los algoritmos salvo la firma y las aserciones.

### Task 8: Plantilla del Conversor y restauración

- [ ] Prueba: `defaultState()` devuelve 4 diapositivas con layouts `portada, metricas, dos_columnas, proceso` y tema `ecodiseno-canopy`/`verde`.
- [ ] Prueba: `restaurarPlantilla()` reemplaza el estado por esas 4 diapositivas.
- [ ] Implementar `defaultState()` con los datos literales del Conversor, `restaurarPlantilla()` y el botón en la cabecera.
- [ ] Verificar `node --test tests/*.test.mjs` y el lienzo en navegador.

### Task 9: Edición directa en el lienzo

- [ ] Pruebas: `anadirTabla()`, `moverElemento(tipo,id,x,y)`, `redimensionarElemento(tipo,id,w,h)`, `eliminarElemento(tipo,id)` y `setCanvasText(campo,valor)`.
- [ ] Implementar contenido editable, selección, arrastre, redimensionado, borrado y botón *+ Tabla*; `renderPreview()` enlaza los eventos y `buildDeck()` exporta las tablas con su geometría.
- [ ] Verificar suite y navegador; confirmar que el `.pptx` se abre en LibreOffice.

# Generador de Presentaciones Técnicas — diseño

- **Fecha:** 2026-12-05
- **Estado:** borrador pendiente de revisión del usuario
- **Tipo:** proyecto nuevo (arquitectónico)

## 1. Contexto y objetivo

El usuario tiene tres aplicaciones HTML independientes para generar presentaciones `.pptx` a partir de apuntes técnicos de *Projectes d'Enginyeria*:

| Archivo original | Aporte que se quiere conservar |
|---|---|
| `Conversor_de_Apuntes_a_PowerPoint.html` | Panel **Secuencia de la presentación** (Añadir / Duplicar / Subir / Bajar / Eliminar, miniaturas, vista previa 16:9, Anterior/Siguiente) y **Personalización visual del .pptx** (5 temas y 6 colores de acento, pestaña *Tema y color*) |
| `Estructurador_de_Apuntes_Técnicos_y_Generador_PowerPoint.html` | **Laboratorio interactivo** con calculadoras sincronizadas con el PPTX (VAN/TIR/PR y AMFE) |
| `Generador_de_presentaciones_técnicas.html` | Pestaña de **Imágenes**: arrastrar PNG/JPG/SVG, biblioteca y ejemplos, incrustados en el `.pptx` |

**Objetivo:** una herramienta gratuita y definitiva que agrupe esas tres partes en una sola aplicación, que genere un `.pptx` editable directamente en el navegador y que pueda publicarse gratis en GitHub Pages.

**Supuesto confirmado por el usuario:** el despliegue es *HTML único + GitHub Pages*. Se descarta cualquier backend o integración LTI en esta fase.

## 2. No objetivos

- Backend, base de datos, autenticación o llamadas a IA/LAMB.
- Integración LTI 1.1 con Atenea (se podrá migrar después a la plantilla LAMB, pero no se implementa ahora).
- Colaboración multiusuario, plantillas `.potx` externas, editor de texto enriquecido y gráficos animados.
- Mantener dos motores de exportación: se conserva **uno solo**.

## 3. Arquitectura

### 3.1 Formato

Un único archivo `index.html` con CSS y JavaScript embebidos, en un repositorio nuevo `cce-ops/generador-presentaciones-tecnicas`. El mismo archivo se abre con doble clic (`file://`) y se sirve desde GitHub Pages. Dependencia externa opcional: Lucide (iconos) por CDN; si no carga, los botones funcionan con texto.

### 3.2 Motor de exportación

Se toma como base el escritor OOXML+ZIP del **Generador** (`PptxGenJS` embebido, creador de ZIP con CRC-32 y `addImage({ data })`), porque es el único que ya incrusta imágenes. Se amplía con:

- los 5 temas y 6 acentos del Conversor (`SLIDE_THEMES`, `ACCENT_PALETTES`), aplicados a fondos, tarjetas, texto, bordes y acentos de diapositivas y tablas;
- la dirección de acento claro/oscuro (`hexLight`/`hexDark`, `inkOnLight`/`inkOnDark`) según el tema;
- salida 16:9 (10 × 5,625 in) y `writeFile({ fileName })` con `Blob`.

El escritor del Conversor y el del Estructurador se descartan para evitar dos implementaciones divergentes.

### 3.3 Estado y persistencia

Objeto `appState` único con: `slides[]`, `activeSlideId`, `themeId`, `accentId`, `deckTitle`, `deckMeta`, `images[]`, `simState{}` (valores de entradas de los seis simuladores) y `filename`. Toda mutación llama a `saveState()` → `localStorage` bajo clave versionada `generador-presentaciones-tecnicas-v1`. `initApp()` restaura el estado o carga la plantilla por defecto.

## 4. Interfaz

### 4.1 Panel izquierdo — seis pestañas

1. **Apuntes** — textarea con `# Título` y viñetas `-`; botón *Procesar apuntes*; presets del Generador (Proyecto Integral, Propiedad Industrial, PDS/QFD/AMFE, PERT/Gantt/EVM, Oficina Técnica).
2. **Diagramas** — selector de esquema (QFD, Ishikawa, PERT/Gantt, Rueda LiDS, organigrama), editor de parámetros y conversión SVG→PNG para exportar.
3. **Imágenes** — zona de arrastre, selector de archivos, botones *Ejemplo SVG: Rueda LiDS* y *Ejemplo SVG: Organigrama OT*, biblioteca de imágenes adjuntas con vista previa y borrado.
4. **Diapositiva** — edición de la activa: `layout`, `kicker`, `título`, `subtítulo`, `viñetas`, `callout`, `nota` e `incluida`.
5. **Tema y color** — lista de los 5 temas con swatch y descripción; rejilla de los 6 colores de acento. Los cambios actualizan el visor y el exportador.
6. **Laboratorio** — pestañas de simuladores (§5).

### 4.2 Panel central — secuencia y vista previa

- Cabecera *Secuencia de la presentación* con los botones **+ Añadir diapositiva**, **Duplicar**, **Subir**, **Bajar**, **Eliminar** (del Conversor).
- Tira de miniaturas con numeración `01`, `02`… y etiqueta de layout; clic para seleccionar.
- Etiqueta `DIAPOSITIVA NN DE NN · VISTA PREVIA EN VIVO (16:9)` y botones **← Anterior** / **Siguiente →**.
- Vista previa en vivo que refleja tema, acento, contenido e imágenes.

### 4.3 Cabecera y estado

Botón *Descargar .pptx*, título de la presentación y barra de estado con mensajes de acierto o error.

## 5. Laboratorio interactivo

Cada simulador tiene entradas, KPIs en tarjetas y un botón **Actualizar diapositiva con estos valores**. El botón busca una diapositiva con `origen` igual al simulador; si existe, sustituye su tabla/KPIs; si no, inserta una nueva después de la activa. Los cálculos se portan a JavaScript desde `validador-ingenieria-lamb/app/tools/calculations.py` y del JS del Estructurador.

| Pestaña | Entradas | Salidas y fórmula |
|---|---|---|
| **VAN / TIR / PR** | Inversión `I₀`, TMAR `r`, flujos anuales `F₁…Fₙ` | `VAN = -I₀ + Σ Fₜ/(1+r)ᵗ`; TIR por bisección; PR = primer año con acumulado ≥ 0 |
| **Costes PHD / PHT / Tarifa** | `S`, `%SS`, `OCD`, `H`, `α`, `δ`, `m`, `%IS`, `%IVA` | `SS = S·%SS/100`; `PHD = (S+SS+OCD)/H`; `PHT = (1+δ)·α·PHD`; beneficio `= m%·PHT`; `IS = beneficio·%IS/100`; tarifa sin IVA `= PHT+beneficio+IS`; tarifa con IVA `= TF·(1+%IVA/100)`. Redondeo a céntimos en cada paso |
| **Préstamo francés** | Capital `C₀`, TIN, capitalizaciones `m`, años | `i = TIN/m`; `n = años·m`; cuota `= C₀·i/(1-(1+i)⁻ⁿ)`; total pagado, intereses totales y cuadro de amortización |
| **TAE** | TIN, capitalizaciones `m` | `TAE = (1 + TIN/m)ᵐ − 1`; tipo efectivo `Im = TAE` |
| **Punto de equilibrio** | Costes fijos `CF`, precio `p`, coste variable `cv`, beneficio objetivo `BO` | Margen `μ = p−cv`; `PE = CF/μ`; `PE objetivo = (CF+BO)/μ`; ingresos y costes variables en PE; aviso si `μ ≤ 0` |
| **AMFE** | Severidad `S`, Ocurrencia `O`, Detección `D` (deslizadores 1–10) | `NPR = S·O·D` y criterio de prioridad según severidad |

## 6. Modelo de diapositiva

```
{
  id, layout, kicker, title, subtitle, bullets[], callout,
  table: { headers[], rows[][] } | null,
  images: [{ dataUrl, name, x, y, w, h }],
  note, included, origen: 'apuntes' | 'diagrama' | 'simulador:<id>'
}
```

Un solo modelo alimenta el visor, las miniaturas y el exportador. Los layouts incluyen portada, KPIs, dos columnas, pasos, tabla e imagen.

## 7. Manejo de errores

- Entradas no numéricas o vacías → 0 con aviso en la barra de estado.
- Divisiones por cero (punto de equilibrio con margen ≤ 0, préstamo sin cuota) → mensaje explícito, sin `NaN` en pantalla ni en el PPTX.
- Fallo en la generación del `.pptx` → `try/catch` con banner de error; no se pierde el estado.
- Recursos CDN no disponibles → la aplicación sigue operativa sin iconos.

## 8. Verificación

Comprobaciones manuales en navegador:

1. Abrir `index.html` con `file://` y desde servidor estático local.
2. Los 5 botones de secuencia y persistencia del orden tras recargar.
3. Los 5 temas × 6 acentos en vista previa y en el PPTX exportado.
4. Carga de PNG/JPG/SVG y de los dos ejemplos; imagen visible en el visor y en el PPTX.
5. Los 6 simuladores con valores por defecto y su botón de sincronización.
6. El `.pptx` se abre en LibreOffice/PowerPoint con diapositivas, tablas, colores e imágenes correctos.
7. El estado sobrevive a recarga; la exportación fallida no borra el estado.

## 9. Criterios de aceptación

1. Un único `index.html` autocontenido, sin servidor, usable en local y en GitHub Pages.
2. El `.pptx` exportado es editable y coincide con la vista previa.
3. Secuencia, temas, acentos, imágenes y los 6 simuladores funcionan según §4–§5.
4. Sin conexión, todo funciona salvo los iconos opcionales.
5. README con uso, exportación y despliegue en GitHub Pages.

## 10. Estructura de archivos

```
generador-presentaciones-tecnicas/
├── index.html                 # aplicación completa
├── README.md                  # uso, exportación, GitHub Pages
└── docs/superpowers/specs/
    └── 2026-12-05-generador-presentaciones-tecnicas-design.md
```

## 11. Riesgos

- **Fusión de motores PPTX:** mitigado eligiendo el del Generador y ampliándolo, sin mantener dos.
- **Tamaño del archivo:** aceptado (aprox. 150–200 KB) a cambio de portabilidad.
- **SVG en PowerPoint:** se rasteriza a PNG antes de incrustar, como en el original.

## 12. Enmienda 2026-12-05 (aprobada por el usuario)

1. **Plantilla por defecto del Conversor**: cuatro diapositivas (`portada`, `metricas`, `dos_columnas`, `proceso`) con los contenidos reales de *Diseño Sostenible, Economía Circular y Ecodiseño*, tema `ecodiseno-canopy` y acento `verde`. Se aplica solo si no hay estado guardado; un botón *Restaurar plantilla* permite recuperarla sin borrar otros trabajos salvo confirmación.
2. **Edición directa en el lienzo**: texto editable con `contenteditable` (kicker, título, subtítulo, viñetas, columnas, callout y nota); tablas e imágenes seleccionables, movibles con arrastre, redimensionables desde una esquina y borrables con un botón; botón *+ Tabla* en el lienzo. La pestaña *Diapositiva* sigue siendo el editor preciso alternativo. Mismo modelo de datos para ambas vías.

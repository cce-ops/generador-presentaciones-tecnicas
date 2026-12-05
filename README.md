# Generador de Presentaciones Técnicas

Herramienta gratuita, autocontenida y sin servidor que reúne en una sola página las mejores partes de tres aplicaciones previas:

- el **secuenciador de diapositivas** y la **personalización visual** del *Conversor de Apuntes a PowerPoint*;
- el **laboratorio interactivo** del *Estructurador de Apuntes Técnicos y Generador PowerPoint*;
- la pestaña de **imágenes** del *Generador de presentaciones técnicas*.

Todo se procesa en el navegador: se generan apuntes, esquemas, simuladores e imágenes, y se descarga un archivo `.pptx` editable. No hay backend, base de datos, claves ni coste.

## Uso

Abre `index.html` con doble clic, o visita la página publicada en GitHub Pages. El estado se guarda en `localStorage` bajo la clave `generador-presentaciones-tecnicas-v1` y se restaura al recargar.

### Pestañas

| Pestaña | Qué hace |
|---|---|
| **Apuntes** | Escribe `# Título` y viñetas `-`; botón *Procesar apuntes*. Límite de viñetas configurable. Hay un ejemplo cargable. |
| **Diagramas** | Inserta QFD, Ishikawa, PERT, Rueda LiDS u organigrama como imagen vectorial en la diapositiva activa. |
| **Imágenes** | Arrastra PNG/JPG/SVG o usa los ejemplos; biblioteca con vista previa y opción de quitar. Se incrustan en el PPTX. |
| **Diapositiva** | Vista previa y secuencia: **+ Añadir**, **Duplicar**, **Subir**, **Bajar**, **Eliminar**, **← Anterior** y **Siguiente →**. |
| **Tema y color** | 5 temas (Técnico Claro, Pizarra Ejecutiva, Dossier Piedra, Blueprint Industrial, Ecodiseño Natural) y 6 acentos. Cambian la vista previa y el archivo exportado. |
| **Laboratorio** | Seis simuladores con botón *Actualizar diapositiva con estos valores*. |

### Simuladores

| Simulador | Cálculo |
|---|---|
| VAN / TIR / PR | `VAN = −I₀ + Σ Fₜ/(1+r)ᵗ`; TIR por bisección; periodo de retorno. |
| Costes PHD / PHT / Tarifa | `PHD = (S + SS + OCD)/H`; `PHT = (1+δ)·α·PHD`; tarifa con beneficio, IS e IVA. |
| Préstamo francés | Cuota `C₀·i/(1−(1+i)⁻ⁿ)`, cuadro de amortización, total pagado e intereses. |
| TAE | `(1 + TIN/m)ᵐ − 1`. |
| Punto de equilibrio | `PE = CF/(p−cv)`; con beneficio objetivo `(CF+BO)/(p−cv)`; aviso si el margen es nulo. |
| AMFE | `NPR = S·O·D`. |

Las fórmulas de costes, préstamo, TAE y punto de equilibrio se han portado de `validador-ingenieria-lamb/app/tools/calculations.py`.

## Exportación

El botón **Descargar .pptx** genera un paquete OOXML válido con un escritor ZIP/CRC-32 implementado en JavaScript (sin librerías). El resultado es 16:9, incluye tablas nativas de PowerPoint e imágenes incrustadas, y se abre en PowerPoint o LibreOffice Impress.

## Pruebas

```bash
node --test tests/*.test.mjs
```

Sin dependencias: usa `node:test` y `node:vm` para evaluar los bloques `core-logic` y `pptx-engine` del HTML.

## Publicación en GitHub Pages

1. Subir la rama `main` al repositorio `cce-ops/generador-presentaciones-tecnicas`.
2. En *Settings → Pages*, elegir **Deploy from a branch**, rama `main` y carpeta `/`.
3. La URL será `https://cce-ops.github.io/generador-presentaciones-tecnicas/`.

## Licencia

GPL-3.0.

## Diseño

Especificación y plan en `docs/superpowers/specs/` y `docs/superpowers/plans/`.

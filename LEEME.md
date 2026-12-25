# Guía rápida

Cada página es un archivo `.qmd`: Markdown con fórmulas de LaTeX. Al guardar un cambio en GitHub, el sitio se vuelve a publicar solo.

## Dónde está cada cosa

| Quiero cambiar... | Archivo |
|---|---|
| Mi nombre en el menú | `_quarto.yml` |
| La página de inicio | `index.qmd` |
| Un curso | `cursos/<curso>/index.qmd` |
| Entradas del blog | carpeta `blog/` |
| Actividad académica, Acerca de | `actividad.qmd`, `acerca.qmd` |
| Archivos PDF | carpeta `pdf/` |

No hace falta tocar la carpeta `recursos/`.

## Inicio de todo archivo

```
---
title: "Título de la nota"
---
```

Las entradas del blog llevan también `description`, `date: 2027-01-15` y `categories: [cálculo]`.

## LaTeX

- En línea: `$x^2$`. Centrada: `$$ ... $$`.
- Varias líneas: `\begin{aligned} ... \end{aligned}` dentro de `$$ ... $$`.
- Macros: escribe `\newcommand{\R}{\mathbb{R}}` al principio de la nota, después del encabezado.
- No funcionan `\section`, `\textbf`, `itemize` ni `\usepackage`. Usa `## Sección`, `**negritas**` y `- elemento`.

Teoremas (también `def-`, `lem-`, `prp-`, `cor-`, `exm-`, `exr-`):

```
::: {#thm-rolle}
## Rolle
Enunciado.
:::

Por el @thm-rolle, ...
```

## Gráficas

```
::: {.grafica f="a*sin(b*x)" controles="a: 0, 1, 3; b: 1, 2, 5" x="-7,7" y="-4,4"}
:::
```

- `f`: la función de x. Puedes agregar `g` y `h` para comparar.
- `controles`: `nombre: mínimo, inicial, máximo`, separados por punto y coma.
- `x`, `y`: la ventana que se muestra.
- `tangente="si"`: agrega la recta tangente a `f` y su pendiente.
- `iguales="si"`: usa la misma escala en los dos ejes.
- `implicita="x^2/a^2 + y^2/b^2 - 1"`: en vez de `f`, dibuja la curva donde la expresión vale 0.

- `tenue`: una función de referencia, en gris.
- `puntos="1,15.1; 2,18.2"`: mediciones aisladas.
- `desde="0"`: la curva empieza en ese valor de x.
- `ejes="t (h), C (mg/L)"`: nombres de los ejes.
- `franja="10,20"`: sombrea una ventana terapéutica e informa el tiempo dentro de ella. Se completa con `unidades="h, mg/L"`, y con `hasta="24"` si el cálculo debe terminar antes del borde.
- `etiquetas="D: Dosis"`: nombre completo de un control.
- Un control puede llevar un cuarto número, el tamaño del paso: `T: 4, 8, 24, 1`.
- `animar="h: 6, 0.05, 8"`: agrega el botón Reproducir; el control h va de 6 a 0.05 en 8 segundos.
- `tangente="t"`: tangente en el punto que marca el control t. Con `nombre="A"` la lectura dice A(t).
- `secante="a, h"`: secante entre a y a+h, junto a la tangente en a. Los valores pueden ser controles o números.
- `moleculas="exp(-0.15*x)" especies="NADH, NAD⁺"`: cien partículas que se transforman; la fórmula da la fracción que queda. Requiere `tangente="t"`.
- `dosis="P, D, T"`: suma dosis repetidas. La primera es P; las siguientes, D cada T horas. `f` es la respuesta a una dosis.

Escribe siempre el producto con `*`: `2*x`, no `2x`. Funciones: `sin`, `cos`, `tan`, `exp`, `ln`, `sqrt`, `abs`. Constante: `PI`.
Como nombre de un control usa una letra distinta de `x`, `y`, `e`.

Si algo está mal escrito, la página muestra un aviso en rojo en lugar de la gráfica.

## Construcciones con puntos que se arrastran

Para figuras geométricas interactivas (curso de geometría), use un bloque HTML con la clase `escena`. El guion es JavaScript y dispone de las ayudas `punto`, `fijo`, `deslizador`, `recta`, `segmento`, `vector`, `poligono`, `circulo`, `curva`, `implicita`, `texto`, `lectura`, `par` y `num`; el tablero se llama `b`, así que no use `b` como nombre de variable.

````
```{=html}
<div class="widget escena" data-x="-5,5" data-y="-4,4">
<script type="text/plain" class="guion">
var p = punto(-2, -1, 'p'), q = punto(3, 1, 'q');
recta(p, q);
lectura(function () { return 'p = ' + par(p) + ', q = ' + par(q); });
</script>
</div>
```
````

El motor está en `recursos/escenas.js`.

## Cuestionarios

La opción correcta lleva `[x]` y la explicación va en `[...]{.retro}`:

```
::: {.cuestionario}
1. ¿Cuánto vale la derivada de $x^2$ en $x=3$?

   - [ ] 9 [Es el valor de la función.]{.retro}
   - [x] 6 [Es $2x$ en $x=3$.]{.retro}
:::
```

Sirven como práctica: no identifican al alumno ni guardan calificaciones, y las respuestas pueden leerse en este repositorio.

## Demostraciones y soluciones desplegables

```
::: {.desplegable titulo="Solución"}
Texto que se abre con un clic.
:::
```

## Videos

`{{< video https://www.youtube.com/watch?v=CLAVE >}}`

## Estilo

Trato de usted, sin emojis, títulos con mayúscula solo al inicio.

## Licencias

Letras: Crimson Text y Source Sans 3 (licencia OFL, en `recursos/fuentes/`).


Las gráficas usan JSXGraph (licencia MIT, incluida en `recursos/`).

## Comentarios, estadísticas y DOI

Las tres cosas se activan desde `_quarto.yml`, sin tocar `recursos/`.

**Comentarios (giscus).** Al final de cada entrada hay una sección de preguntas. Mientras `giscus-categoria-id` esté vacío, la sección ofrece el correo y el formulario de erratas. Para activar los comentarios:

1. En el repositorio: *Settings → General → Features*, marque *Discussions*.
2. Instale la aplicación giscus en el repositorio: <https://github.com/apps/giscus>.
3. Entre a <https://giscus.app/es>, escriba el repositorio, elija la categoría *Announcements* y copie el valor de `data-category-id` (empieza con `DIC_`).
4. Péguelo en `giscus-categoria-id` en `_quarto.yml`.

Las preguntas aparecen en la pestaña *Discussions* del repositorio; ahí se moderan (ocultar, borrar o bloquear).

**Estadísticas de visitas (GoatCounter).** Cree una cuenta gratuita en <https://www.goatcounter.com> con un código, por ejemplo `matematico-anonimo`, y escríbalo en `goatcounter` en `_quarto.yml`. No usa cookies ni guarda datos personales. Las estadísticas se consultan en `https://<código>.goatcounter.com`.

**DOI (Zenodo).** Entre a <https://zenodo.org> con su cuenta de GitHub, vaya a *GitHub* en el menú de su cuenta y active este repositorio. Después, en GitHub, cree un *release* (*Releases → Draft a new release*, etiqueta `v2026.12`). Zenodo archiva esa versión y le asigna un DOI; cada release posterior recibe uno nuevo, con un DOI general que siempre apunta a la última. Los datos del registro están en `.zenodo.json`.

**Erratas.** Los reportes llegan como *Issues* con la etiqueta `errata`. Al corregir uno, agregue un renglón en la tabla de `erratas.qmd`.

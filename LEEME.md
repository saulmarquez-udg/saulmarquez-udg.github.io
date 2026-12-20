# Guía rápida

Cada página es un archivo `.qmd`: Markdown con fórmulas de LaTeX. Al guardar un cambio en GitHub, el sitio se vuelve a publicar solo.

## Dónde está cada cosa

| Quiero cambiar... | Archivo |
|---|---|
| Mi nombre en el menú | `_quarto.yml` |
| La página de inicio | `index.qmd` |
| Un curso | `cursos/<curso>/index.qmd` |
| Entradas del blog | carpeta `blog/` |
| Investigación, CV, enlaces | `investigacion.qmd`, `cv.qmd`, `enlaces.qmd` |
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

Escribe siempre el producto con `*`: `2*x`, no `2x`. Funciones: `sin`, `cos`, `tan`, `exp`, `ln`, `sqrt`, `abs`. Constante: `PI`.
Como nombre de un control usa una letra distinta de `x`, `y`, `e`.

Si algo está mal escrito, la página muestra un aviso en rojo en lugar de la gráfica.

## Licencias

Las gráficas usan JSXGraph (licencia MIT, incluida en `recursos/`).

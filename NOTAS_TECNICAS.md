# Notas técnicas — Mawinun

Documentación de implementación. El README queda con la presentación del juego.

## Los árboles y el fuego

El bosque se arma con cinco especies: lenga, radal, ciprés, coihue y ñire.

- `assets/arboles/` tiene un PNG por especie, **recortado al árbol** (sin el margen transparente del archivo original). Los originales de Photoshop quedaron en `assets/`.
- `assets/llamas/` tiene **una sola animación de fuego compartida** (`llama0..6.png`): el fuego de los `fuego*.png` originales, separado del árbol y con fondo transparente.
- En `crearArboles()` las especies se reparten en partes iguales y se mezclan al azar (mazo + Fisher-Yates), así nunca sale un bosque de una sola especie.
- Un árbol se dibuja siempre igual (su PNG); el estado `"FUEGO"` es el mismo PNG **más la animación de llamas encima**, ubicada según `AJUSTE_LLAMA` (x, y, w, h en fracciones del tamaño del árbol). El ciprés usa valores propios porque su copa es angosta.
- Para sumar una especie nueva: exportar el PNG, recortarlo, agregar el nombre a `ESPECIES`, cargarlo en `preload()` y darle una entrada en `AJUSTE_LLAMA`. No hace falta dibujar llamas nuevas.
- `cantidadFotogramasLlama = 4` usa `llama0..3`; los fotogramas `llama4..6` existen y se activan subiendo ese número.

## Tiempos de la barra y de la portada

La barra de confirmación se mide en **segundos**, no en frames, para que se sienta igual a 30 o 60 fps:

- `TIEMPO_GESTO = 1.5` → segundos de gesto sostenido (dos manos abiertas, o ↓) para confirmar.
- `TIEMPO_VACIADO = 3.0` → si soltás, la barra tarda 3 s en vaciarse (tolera parpadeos de la detección).
- `ESPERA_INTRO = 5000` → la portada no se puede confirmar antes de 5 s (tiempo para leer). Mientras corre, la barra se llena en gris tenue.
- `ESPERA_FINAL = 2500` → resguardo en victoria/derrota.
- En la portada, la zona muerta del medio (`LW * 0.4` a `LW * 0.6`) no cambia el modo.

## Puntaje

Se calcula una sola vez al terminar la partida, en `prepararResultado()`.

- Cada árbol apagado guarda `tiempoApagado` (segundos de partida en que quedó a salvo).
- `promedioApagado` = promedio de esos tiempos sobre los árboles salvados.
- Fórmula:

```
puntaje = salvados * PUNTOS_POR_ARBOL
        + (salvados / total) * min(BONUS_MAXIMO, max(0, TIEMPO_OBJETIVO_PROMEDIO - promedioApagado) * PUNTOS_BONUS_POR_SEGUNDO)
```

Constantes (arriba del todo en `sketch.js`):

| Constante | Valor | Qué hace |
|---|---|---|
| `PUNTOS_POR_ARBOL` | 100 | base por cada árbol salvado |
| `TIEMPO_OBJETIVO_PROMEDIO` | 40 s | promedio a partir del cual no hay bonus |
| `PUNTOS_BONUS_POR_SEGUNDO` | 60 | puntos por cada segundo de diferencia |
| `BONUS_MAXIMO` | 2500 | techo del bonus |

El bonus se multiplica por la proporción del bosque salvada para que nunca convenga
salvar pocos árboles rápido: 5/30 con promedio 4 s da 860, y 30/30 con promedio 45 s da 3000.

Ejemplos reales (verificados): 30/30 con promedio 12 s = 4680; 20/30 con promedio 17,5 s = 2900;
30/30 con promedio 45 s = 3000 (sin bonus).

## Lluvia

Todo en **segundos reales**, así cae igual a 30, 55 o 60 fps (compu y celular):

- `VELOCIDAD_GOTA_MIN = 240` y `VELOCIDAD_GOTA_MAX = 360` → caída en px/segundo.
- `INTERVALO_GOTA = 0.05` → segundos entre gotas mientras llueve. Mantiene la densidad en cualquier framerate.
- `deltaTimeEnSegundos()` es el helper que usan la lluvia y la barra de confirmación.

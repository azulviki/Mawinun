---Mawinun--- Juego sobre el cuidado del bosque y la experiencia espiritual.

El juego/experiencia nace de la necesidad de ser una nube. Del dolor que causa ver un árbol quemándose. Una invocación a través de la tecnología para llamar al agua, para hacer llover.

Hay tres maneras de jugar a ser una nube lluviosa (al menos en este juego):

*Con las flechitas del teclado a la izquierda y a la derecha se mueve la nube en eje X. Con la flechita hacia abajo se hace llover.

*Con webcam integrada o la que tengas. La idea es que a través de la cámara de la compu se puede mover la mano en el eje horizontal y así mover la nube con su agua.

*Con el celu. El mismo mecanismo. La cámara del celu funciona como sensor.

Consejo: en caso de jugar desde un celu, elegir la opción de abrir con un navegador, no directamente desde el link de whatsapp. 

## Los árboles y el fuego (notas técnicas)

El bosque se arma con cinco especies: lenga, radal, ciprés, coihue y ñire.

- `assets/arboles/` tiene un PNG por especie, **recortado al árbol** (sin el margen transparente del archivo original). Los originales de Photoshop quedaron en `assets/` (`lenga.png`, `radal.png`, etc.) por si hay que reexportar.
- `assets/llamas/` tiene **una sola animación de fuego compartida** (`llama0..6.png`): es el fuego de los `fuego*.png` originales, separado del árbol y con fondo transparente.
- En `crearArboles()` se reparten las especies en partes iguales y se mezclan al azar (mazo + Fisher-Yates), así nunca sale un bosque de una sola especie. Cada árbol guarda su `especie`.
- Un árbol se dibuja siempre igual (su PNG); el estado `"FUEGO"` es el mismo PNG **más la animación de llamas encima**, ubicada según `AJUSTE_LLAMA` (x, y, w, h en fracciones del tamaño del árbol). El ciprés usa valores propios porque su copa es angosta.
- Para sumar una especie nueva: exportar el PNG, recortarlo, agregar el nombre a `ESPECIES`, cargarlo en `preload()` y darle una entrada en `AJUSTE_LLAMA`. No hace falta dibujar llamas nuevas.
- `cantidadFotogramasLlama = 4` usa `llama0..3`. Los fotogramas `llama4..6` existen pero no se usan; alcanza con subir ese número para usarlos todos.

## Tiempos de la barra y de la portada

La barra de confirmación (la que se llena para empezar) se mide en **segundos**, no en frames, para que se sienta igual a 30 o 60 fps:

- `TIEMPO_GESTO = 1.5` → segundos de gesto sostenido (dos manos abiertas, o ↓) para confirmar.
- `TIEMPO_VACIADO = 3.0` → si soltás, la barra tarda 3 s en vaciarse (tolera parpadeos de la detección).
- `ESPERA_INTRO = 5000` → la portada no se puede confirmar antes de 5 s (tiempo para leer). Mientras corre, la barra se llena en gris tenue.
- `ESPERA_FINAL = 2500` → resguardo en victoria/derrota.
- En la portada, la zona muerta del medio (`LW * 0.4` a `LW * 0.6`) no cambia el modo: solo se elige SENCILLO/COMPLEJO si la nube va bien a un lado.

## Resultados y formulario (ABM)

El juego ahora incluye el formulario que guarda la partida en la base del ABM.

- Al terminar la partida (se acaba el tiempo o se apagan los 30 árboles) aparece el formulario: nombre, ubicación y **Guardar resultado**.
- El **×** del formulario lo cierra sin guardar y destraba el reinicio (antes el cartel quedaba tapando la pantalla).
- `URL_GUARDAR_PARTIDA` (arriba del todo en `sketch.js`) apunta a `http://localhost/abm_mawinun/guardar_partida.php`. Si el juego se sube a otro hosting, esa URL se cambia ahí.
- Para revisar el formulario sin jugar una partida: abrir `index.html?formulario=1`.
- Puntaje = cantidad de árboles apagados; duración = segundos reales jugados (sin contar las pausas por rotación de pantalla).

## Cómo probarlo en la compu

Copia desplegada en XAMPP: `C:\xampp\htdocs\Mawinun` (Apache + MySQL del panel de XAMPP tienen que estar encendidos).

- Juego: http://localhost/Mawinun/
- Formulario directo: http://localhost/Mawinun/?formulario=1
- Panel con las partidas guardadas: http://localhost/abm_mawinun/

## Lluvia

Todo en **segundos reales**, así cae igual a 30, 55 o 60 fps (compu y celular):

- `VELOCIDAD_GOTA_MIN = 240` y `VELOCIDAD_GOTA_MAX = 360` → caída en px/segundo (antes 7–11 px por frame, que a 60 fps eran ~420–660 px/s).
- `INTERVALO_GOTA = 0.05` → segundos entre gotas mientras llueve (antes: una cada 3 frames). Mantiene la densidad en cualquier framerate.
- `deltaTimeEnSegundos()` es el helper que usan tanto la lluvia como la barra de confirmación.





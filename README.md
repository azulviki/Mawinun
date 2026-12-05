---Mawinun--- Juego sobre el cuidado del bosque y la experiencia espiritual.

El juego/experiencia nace de la necesidad de ser una nube. Del dolor que causa ver un árbol quemándose. Una invocación a través de la tecnología para llamar al agua, para hacer llover.

Hay tres maneras de jugar a ser una nube lluviosa (al menos en este juego):

*Con las flechitas del teclado a la izquierda y a la derecha se mueve la nube en eje X. Con la flechita hacia abajo se hace llover.

*Con webcam integrada o la que tengas. La idea es que a través de la cámara de la compu se puede mover la mano en el eje horizontal y así mover la nube con su agua.

*Con el celu. El mismo mecanismo. La cámara del celu funciona como sensor.

Consejo: en caso de jugar desde un celu, elegir la opción de abrir con un navegador, no directamente desde el link de whatsapp. 

## Resultados y formulario (ABM)

- Al terminar la partida (se acaba el tiempo o se apagan los 30 árboles) aparece el formulario: nombre, ubicación y **Guardar resultado**.
- El **×** del formulario lo cierra sin guardar y destraba el reinicio.
- `URL_GUARDAR_PARTIDA` (arriba del todo en `sketch.js`) apunta a `/abm_mawinun/guardar_partida.php` (ruta relativa al servidor).
- Para ver el formulario sin jugar una partida: abrir `index.html?formulario=1`.
- Puntaje = cantidad de árboles apagados; duración = segundos reales jugados.

## Cómo probarlo en la compu

- Juego: http://localhost/Mawinun/
- Formulario directo: http://localhost/Mawinun/?formulario=1
- Panel con las partidas guardadas: http://localhost/abm_mawinun/
- Base de datos: http://localhost/phpmyadmin/ (base `mawinun_db`, tabla `puntajes`)

Con XAMPP encendido (Apache + MySQL). Para la entrega local está el paquete
`MAWINUN_ENTREGA`, que arranca todo con doble click en `INICIAR_MAWINUN.bat`.

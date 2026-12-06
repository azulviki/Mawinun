# Publicar Mawinun en la web (juego + base de datos)

Guía para que el juego y el ABM (formulario + base de datos) funcionen online, no solo en la compu.

## Lo primero: qué necesita cada parte

| Parte | Tecnología | Dónde puede vivir |
|---|---|---|
| El juego (`Mawinun/`) | HTML + JS (p5) | Cualquier hosting, incluso uno estático (Netlify, GitHub Pages) |
| El ABM (`abm_mawinun/`) | PHP + MySQL | **Necesita hosting con PHP y base de datos** |
| La base (`mawinun_db`) | MySQL/MariaDB | En el mismo hosting que el PHP |

Como el juego guarda el resultado pegándole a `abm_mawinun/guardar_partida.php`, **lo más simple es subir los dos juntos al mismo dominio**: así la ruta es relativa y no hay que tocar código ni lidiar con CORS.

## Opciones de hosting

| Opción | Costo | Sirve |
|---|---|---|
| **InfinityFree** (infinityfree.com) | Gratis | PHP 8 + MySQL, sin anuncios. Alcanza para la entrega. |
| **Hostinger / HostGuru** | ~2-3 USD/mes | PHP + MySQL + dominio propio, más estable. |
| Servidor de la facultad | — | Si te dan FTP y PHP/MySQL, es la opción más prolija para entregar. |
| Netlify / Vercel / GitHub Pages | Gratis | **Solo el juego.** No ejecutan PHP ni dan MySQL. |

> La cámara del juego (MediaPipe) pide **HTTPS**. Todos estos hostings lo dan por defecto. Si abrís la web por `http://`, las manos no funcionan (el teclado sí).

## Paso a paso (ejemplo con InfinityFree)

1. **Crear la cuenta y el sitio**
   - Registrarte, crear un "Account" (te da un dominio tipo `tunombre.infinityfreeapp.com`).

2. **Crear la base de datos**
   - En el panel: *MySQL Databases* → crear base (`if0_XXXXXXX_mawinun`).
   - Anotá: **host MySQL**, **nombre de la base**, **usuario** y **contraseña**.

3. **Importar la tabla**
   - Entrar a *phpMyAdmin* desde el panel, elegir la base creada, pestaña **Importar**.
   - Subir `abm_mawinun/mawinun_db.sql` (es el dump del proyecto: crea la tabla `puntajes`).
   - Si el import falla, crear la tabla a mano con el SQL que está al final de esta guía.

4. **Subir los archivos**
   - Por **FTP** (FileZilla) o el *File Manager* del panel, a la carpeta raíz (`htdocs`):
     ```
     htdocs/
     ├── Mawinun/        ← el juego completo (index.html, sketch.js, assets, libs)
     └── abm_mawinun/    ← el ABM en PHP
     ```
   - Ojo: el juego pesa ~75 MB (assets + libs de MediaPipe). Si el panel tiene límite de subida, comprimí en `.zip`, subí el zip y descomprimí desde el File Manager.

5. **Poner las credenciales**
   - En `abm_mawinun/`, copiar `config_web.example.php` a **`config_web.php`** y completar:
     ```php
     return [
         "host"      => "sqlXXX.infinityfree.com",
         "basedatos" => "if0_123456_mawinun",
         "usuario"   => "if0_123456",
         "password"  => "tu-clave",
     ];
     ```
   - `conexion.php` lo toma solo. Si ese archivo no existe, usa los valores de XAMPP local (`localhost`, `root`, sin clave), así el proyecto sigue andando en la compu.

6. **Probar**
   - Juego: `https://tusitio/ Mawinun/`
   - Formulario directo: `https://tusitio/Mawinun/?formulario=1`
   - Panel: `https://tusitio/abm_mawinun/`
   - Guardar una partida y verificar que aparezca en el panel.

## Qué se configura solo y qué no

- **No hace falta cambiar el juego**: `URL_GUARDAR_PARTIDA` vale `/abm_mawinun/guardar_partida.php` (ruta relativa a la raíz del dominio).
- Si subís el juego a una **subcarpeta** distinta, o el ABM en otro dominio, ahí sí hay que tocar esa constante en `sketch.js` y habilitar CORS en el PHP.
- Variables de entorno soportadas (para hosting tipo Render/Railway): `MAWINUN_DB_HOST`, `MAWINUN_DB_NAME`, `MAWINUN_DB_USER`, `MAWINUN_DB_PASS`, `MAWINUN_DB_PORT`.

## Antes de publicarlo: dos cosas de seguridad

1. **El panel del ABM no tiene login.** Cualquiera con la URL puede editar o borrar partidas. Para una entrega alcanza, pero si lo dejás online, protegelo:
   - Lo más rápido: *Password Protect Directory* del panel del hosting (crea un `.htpasswd`), o un `.htaccess` con `Require valid-user`.
2. **`guardar_partida.php` acepta cualquier POST.** Alguien podría llenar la tabla de basura. Mitigación simple: agregar un campo `token` con un valor fijo en el juego y validarlo en el PHP.

## SQL para crear la tabla a mano

```sql
CREATE TABLE `puntajes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `jugador` varchar(100) NOT NULL,
  `puntaje` int(11) NOT NULL,
  `fecha` datetime NOT NULL DEFAULT current_timestamp(),
  `duracion` int(11) NOT NULL,
  `promedio` decimal(5,1) NOT NULL DEFAULT 0.0,
  `ubicacion` varchar(150) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
```

Si ya tenés la tabla creada de antes y te falta la columna:

```sql
ALTER TABLE puntajes ADD COLUMN promedio DECIMAL(5,1) NOT NULL DEFAULT 0 AFTER duracion;
```

## Resumen

- Local (entrega presencial): paquete `MAWINUN_ENTREGA`, todo adentro, sin internet.
- Web: hosting con **PHP + MySQL**, subir `Mawinun/` y `abm_mawinun/`, importar la base y completar `config_web.php`. El juego no se toca.

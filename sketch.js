// --- RESULTADOS PARA EL ABM (base de datos) ---
let puntajeFinal = 0;
let duracionFinal = 0;
let resultadoPreparado = false;
let resultadoGuardado = false;

// Endpoint que guarda la partida (PHP del ABM en XAMPP).
// Ruta relativa a la raíz del servidor: así funciona igual en localhost,
// en otro puerto o en otro equipo (no hay que cambiarla al llevarse el proyecto).
const URL_GUARDAR_PARTIDA = "/abm_mawinun/guardar_partida.php";

// --- VARIABLES GLOBALES ---
let escena = "INTRO";
let arboles = [];
let gotas = [];
let cantidadArboles = 30;
let modoJuego = "SENCILLO"; // "SENCILLO" o "COMPLEJO"

const DISTANCIA_MINIMA_ARBOLES = 55; //  píxeles mínimos entre centros de árboles
const INTENTOS_MAXIMOS_POSICION = 30; // intentos antes de resignarse y colocarlo igual

// Control de la Nube
let nubeX;
let nubeY;
let radioNube;

//Las briznas del pasto
let briznasPasto = [];

// MECÁNICA DE TIEMPO
let tiempoLimite = 60;
let tiempoRestante;
let tiempoInicioJuego = 0;
let framesPausados = 0;
let tiempoInicioPausa = 0;
let tiempoAcumuladoPausa = 0;

// VARIABLES DE CONTROL (Compartidas)
let manoAbierta = false;
let manoAbiertaAnterior = false;
let tiempoInicioEscena = 0;
let últimoTouchTime = 0;

// --- VARIABLES DE DETECCIÓN DE "2 MANOS ABIERTAS" ---
let nivelJuntarManos = 0; // de 0 a 1
// La barra se mide en segundos (no en frames), así se siente igual a 30 o a 60 fps.
// Antes se llenaba por frame y tardaba 0,2 s: cualquier movimiento de manos
// disparaba el inicio sin dejar leer la portada.
const TIEMPO_GESTO = 1.5;   // segundos de gesto sostenido para confirmar
const TIEMPO_VACIADO = 3.0; // segundos que tarda en vaciarse si soltás (tolera parpadeos)

// Resguardo tras cada cambio de escena: tiempo para leer antes de poder confirmar
const ESPERA_INTRO = 5000;  // portada: tiene 4 líneas de instrucciones
const ESPERA_FINAL = 2500;  // victoria / derrota

function esperaDeEscena() {
  return escena === "INTRO" ? ESPERA_INTRO : ESPERA_FINAL;
}

//MODO COMPLEJO
const PROBABILIDAD_REENCENDIDO = 0.0010; // Una vez cada pocos segundos, por árbol apagado
const MAX_REENCENDIDOS = 1; // Máximo de veces que un árbol puede reencenderse

let cantidadManosDetectadas = 0;
let estadoDosManosAbiertas = false;

// --- CONTROL DE PANTALLA COMPLETA Y WAKE LOCK ---
let wakeLock = null;

// --- VARIABLES MEDIA PIPE (Cámara) ---
let video;
let hands;

// --- VARIABLES WEBSOCKET / OSC  ---
// let ws;
// let celularManoX = 0;

// ==========================================
// LIENZO LÓGICO FIJO 16:9 (responsive)
// ==========================================
const LW = 960;
const LH = 540;
let escalaJuego = 1;
let offsetX = 0;
let offsetY = 0;
let enLandscape = true;
let estabaPausadoPorRotacion = false;

// --- VARIABLES PARA LAS IMÁGENES y ANIMACIÓN ---
let imgPortada;
let imgVictoria;
let imgDerrota;
let imgNubeGris;
let imgNubeAgua;
let imgGota;

// --- ESPECIES DE ÁRBOL ---
// Cada árbol del bosque es de una especie al azar (ver crearArboles()).
const ESPECIES = ["lenga", "radal", "cipres", "coihue", "nire"];
let imagenesArboles = {}; // { lenga: p5.Image, ... } (imágenes ya recortadas al árbol)

// La llama es UNA sola animación compartida por todas las especies:
// assets/llamas/llama0..N.png (solo el fuego, con fondo transparente).
let animacionLlama = [];
let cantidadFotogramasLlama = 4;

// Ajuste de la llama por especie, en fracciones del tamaño con que se dibuja
// el árbol: x/y = esquina superior izquierda del sprite de fuego,
// w/h = tamaño del sprite. Se calculó midiendo cada silueta.
const AJUSTE_LLAMA = {
  lenga:  { x: -0.02, y: 0.02, w: 1.05, h: 0.50 },
  radal:  { x: -0.02, y: 0.02, w: 1.05, h: 0.50 },
  coihue: { x: -0.02, y: 0.02, w: 1.05, h: 0.50 },
  nire:   { x: -0.02, y: 0.02, w: 1.05, h: 0.50 },
  cipres: { x: 0.00, y: -0.06, w: 1.00, h: 0.40 } // copa angosta: llama más chica
};

// --- LLUVIA (gotas) ---
// En segundos reales (no por frame): así la lluvia cae igual a 30 o a 60 fps,
// en la compu y en el celular. 240-360 px/s equivalen a los 4-6 px/frame
// que se veían a 60 fps.
const VELOCIDAD_GOTA_MIN = 240; // píxeles por segundo
const VELOCIDAD_GOTA_MAX = 360; // píxeles por segundo
const INTERVALO_GOTA = 0.05;    // segundos entre gotas mientras llueve
let acumuladorGotas = 0;        // acumula el tiempo para soltar la próxima gota

// Devuelve el tiempo entre frames en segundos (con tope por si hay un salto)
function deltaTimeEnSegundos() {
  if (!(deltaTime > 0)) return 1 / 60;
  return min(deltaTime / 1000, 0.1);
}

// --- PUNTAJE ---
// Base: cada árbol salvado vale PUNTOS_POR_ARBOL.
// Bonus de velocidad: según cuánto más rápido que TIEMPO_OBJETIVO_PROMEDIO
// promediaste el apagado de los árboles, multiplicado por la proporción del
// bosque que salvaste (así nunca conviene salvar pocos árboles rápido).
const PUNTOS_POR_ARBOL = 100;
const TIEMPO_OBJETIVO_PROMEDIO = 40; // segundos: promediar esto o más = sin bonus
const PUNTOS_BONUS_POR_SEGUNDO = 60; // puntos por segundo de diferencia
const BONUS_MAXIMO = 2500;           // techo del bonus de velocidad

// Variables del resultado de la partida (se usan en la pantalla final y el ABM)
let arbolesSalvados = 0;   // cuántos árboles quedaron apagados
let promedioApagado = 0;   // segundos promedio que tardaste en apagar cada árbol salvado
let bonusVelocidad = 0;    // puntos extra por haber apagado rápido

// Segundos jugados, sin contar las pausas por rotación de pantalla
function segundosJugados() {
  return (millis() - tiempoInicioJuego - tiempoAcumuladoPausa) / 1000;
}

// --- CONTROLES DE TECLADO ---
let velocidadNubeTeclado = 8;

// ==========================================
// CARGA DE MATERIAL GRÁFICO
// ==========================================
function preload() {
  imgPortada = loadImage('assets/portada.png');
  imgVictoria = loadImage('assets/victoria.png');
  imgDerrota = loadImage('assets/derrota.png');
  imgNubeGris = loadImage('assets/nube_gris.png');
  imgNubeAgua = loadImage('assets/nube_agua.png');
  imgGota = loadImage('assets/gota.png');

  // Un PNG por especie, ya recortado al árbol (sin margen transparente)
  for (let i = 0; i < ESPECIES.length; i++) {
    imagenesArboles[ESPECIES[i]] = loadImage('assets/arboles/' + ESPECIES[i] + '.png');
  }

  // Animación de fuego: solo las llamas, compartida por todas las especies
  for (let i = 0; i < cantidadFotogramasLlama; i++) {
    animacionLlama[i] = loadImage('assets/llamas/llama' + i + '.png');
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);

  radioNube = 120;
  nubeX = LW / 2;
  nubeY = LH * 0.26;
  frameInicial = frameCount;
  tiempoInicioEscena = millis();

  calcularEscala();

  // El pasto se genera una sola vez: usa las medidas fijas del lienzo lógico,
  // no depende del tamaño de la ventana. (Antes solo se generaba al cambiar
  // de pestaña, por eso no aparecía al abrir el juego por primera vez.)
  generarPasto();

  // Solicitar que la pantalla no se apague al iniciar
  solicitarWakeLock();

  // Reactivar Wake Lock si la pestaña vuelve a tener foco
  document.addEventListener("visibilitychange", async () => {
    if (wakeLock !== null && document.visibilityState === "visible") {
      await solicitarWakeLock();
    }
  });

  // ==========================================
  // MEDIA PIPE (Cámara optimizada para móviles)
  // ==========================================
  video = createCapture({
    audio: false,
    video: {
      facingMode: "user",
      width: { ideal: 320 },
      height: { ideal: 240 }
    }
  });

  // Fuerza atributos requeridos por iOS/Android para reproducir video sin congelar la pantalla
  if (video.elt) {
    video.elt.setAttribute('playsinline', '');
    video.elt.setAttribute('muted', '');
  }
  video.hide();



  hands = new Hands({
  locateFile: (file) => `libs/mediapipe/hands/${file}`
});

  hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 0,
    minDetectionConfidence: 0.3,
    minTrackingConfidence: 0.3
  });

  hands.onResults(onHandResults);

  const camera = new Camera(video.elt, {
    onFrame: async () => {
      if (video.elt && video.elt.readyState === 4) { // Asegura que el video esté listo
        await hands.send({ image: video.elt });
      }
    },
    width: 320,
    height: 240
  });
  camera.start();
  // ==========================================
  // WEBSOCKET / OSC (Comentado)
  // ==========================================
  // conectarWS();

  // Formulario de resultados (ABM)
  configurarFormularioResultado();

  crearArboles();
}

// Función para generar las posiciones del pasto
function generarPasto() {
  briznasPasto = [];
  let cantidadBriznas = 600;

  for (let i = 0; i < cantidadBriznas; i++) {
    briznasPasto.push({
      x: random(0, LW),
      y: random(LH * 0.66, LH - 10), // Solo dentro de la zona del suelo
      largo: random(1, 3),
      inclinacion: random(-3, 3), // Pequeño ángulo aleatorio
      tono: color(random(45, 65), random(75, 95), random(50, 70)) // Variantes de verde
    });
  }
}

// ==========================================
// FUNCIONES DE PANTALLA COMPLETA Y WAKE LOCK
// ==========================================
async function solicitarWakeLock() {
  try {
    if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      console.log("Pantalla bloqueada para evitar que se apague");
    }
  } catch (err) {
    console.log("No se pudo activar Screen Wake Lock:", err.message);
  }
}

// ¿El click/touch cayó sobre el formulario de resultados?
// Si es así no se pide pantalla completa ni se cancela el toque (hay que poder escribir).
function clickEnFormulario(evento) {
  let x, y;

  if (evento && evento.touches && evento.touches.length > 0) {
    // En el celular las coordenadas vienen dentro de touches[], no en el evento
    x = evento.touches[0].clientX;
    y = evento.touches[0].clientY;
  } else if (evento && evento.changedTouches && evento.changedTouches.length > 0) {
    x = evento.changedTouches[0].clientX;
    y = evento.changedTouches[0].clientY;
  } else if (evento && typeof evento.clientX === "number") {
    x = evento.clientX;
    y = evento.clientY;
  } else {
    x = mouseX; // coordenadas del canvas (p5)
    y = mouseY;
  }

  let elemento = document.elementFromPoint(x, y);
  return !!(elemento && elemento.closest && elemento.closest("#formularioResultado"));
}

function touchStarted(evento) {
  // Sobre el formulario NO se previene el toque: si se devuelve false, p5 hace
  // preventDefault y en el celular no se puede escribir ni tocar la cruz.
  if (clickEnFormulario(evento)) return true;

  activarPantallaCompleta();
  solicitarWakeLock();
  return false;
}

function mousePressed(evento) {
  if (clickEnFormulario(evento)) return; // dejar usar el formulario
  activarPantallaCompleta();
  solicitarWakeLock();
}

function activarPantallaCompleta() {
  let elem = document.documentElement;
  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(err => console.log(err));
    } else if (elem.webkitRequestFullscreen) { /* Safari / iOS */
      elem.webkitRequestFullscreen();
    }
  }
}

function calcularEscala() {
  enLandscape = windowWidth >= windowHeight;
  escalaJuego = min(windowWidth / LW, windowHeight / LH);
  offsetX = (windowWidth - LW * escalaJuego) / 2;
  offsetY = (windowHeight - LH * escalaJuego) / 2;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  calcularEscala();
}

function crearArboles() {
  arboles = [];
  // Mazo de especies: se reparten por igual y se mezclan al azar,
  // así nunca sale un bosque de una sola especie.
  let especies = sortearEspecies(cantidadArboles);

  for (let i = 0; i < cantidadArboles; i++) {
    let posicion = generarPosicionValida();
    let nuevoArbol = new Arbol(posicion.x, posicion.y, especies[i]);
    nuevoArbol.estado = "FUEGO";
    arboles.push(nuevoArbol);
  }
}

function sortearEspecies(cantidad) {
  let mazo = [];
  while (mazo.length < cantidad) {
    mazo = mazo.concat(ESPECIES);
  }
  mazo = mazo.slice(0, cantidad);

  // Mezcla Fisher-Yates
  for (let i = mazo.length - 1; i > 0; i--) {
    let j = floor(random(i + 1));
    let aux = mazo[i];
    mazo[i] = mazo[j];
    mazo[j] = aux;
  }
  return mazo;
}

function generarPosicionValida() {
  let intentos = 0;
  let x, y;
  let posicionValida = false;

  while (!posicionValida && intentos < INTENTOS_MAXIMOS_POSICION) {
    x = random(radioNube / 2, LW - radioNube / 2);
    y = random(LH * 0.68, LH - 60);

    posicionValida = true;
    for (let i = 0; i < arboles.length; i++) {
      let d = dist(x, y, arboles[i].x, arboles[i].y);
      if (d < DISTANCIA_MINIMA_ARBOLES) {
        posicionValida = false;
        break;
      }
    }
    intentos++;
  }

  // Si tras varios intentos no encontró lugar libre, lo coloca igual
  // (evita loops infinitos o árboles faltantes si el canvas está muy lleno)
  return { x: x, y: y };
}

// ==========================================
// CONEXIÓN Y EVENTOS WEBSOCKET / OSC (Comentados)
// ==========================================
/*
function conectarWS() {
  ws = new WebSocket("ws://localhost:3333");

  ws.onmessage = function(event) {
    let unpaquetito = JSON.parse(event.data);
    oscReceived(unpaquetito.address, unpaquetito.value);
  };

  ws.onopen = function() {
    console.log("Conectado al bridge OSC");
  };

  ws.onclose = function() {
    console.log("Se cortó la conexión, reintentando en 2s...");
    setTimeout(conectarWS, 2000);
  };

  ws.onerror = function(err) {
    console.log("Error de WebSocket:", err);
    ws.close();
  };
}

function oscReceived(address, value) {
  if (address === "/oscControl/la_nube/x") {
    celularManoX = value[0];
    nubeX = map(celularManoX, 0, 1, 0, width);
  }

  if (address === "/oscControl/la_nube/agua") {
    let estadoBoton = value[0];
    últimoTouchTime = millis();
    manoAbierta = (estadoBoton === 1);
  }
}
*/

// ==========================================
// FONDO ILUSTRADO: DEGRADÉ + HORIZONTE CON COLINAS
// ==========================================
function dibujarFondoHorizonte(progreso) {
  push();
  noStroke();

  // 1. DEGRADÉ DE CIELO: mezcla entre amanecer y noche según el progreso del tiempo
  let cArribaAmanecer = color(50, 70, 130);     // Azul suave de amanecer
  let cHorizonteAmanecer = color(255, 150, 110); // Naranja cálido de amanecer

  let cArribaNoche = color(5, 8, 22);            // Azul casi negro de noche
  let cHorizonteNoche = color(15, 15, 40);       // Horizonte oscuro de noche

  let cArriba = lerpColor(cArribaAmanecer, cArribaNoche, progreso);
  let cHorizonte = lerpColor(cHorizonteAmanecer, cHorizonteNoche, progreso);

  for (let y = 0; y < LH * 0.65; y += 4) {
    let inter = map(y, 0, LH * 0.65, 0, 1);
    let c = lerpColor(cArriba, cHorizonte, inter);
    fill(c);
    rect(0, y, LW, 5);
  }

  // 2. MONTAÑAS/COLINAS LEJANAS (Capa 1 - Silueta suave)
  fill(80, 95, 90, 100);
  beginShape();
  vertex(0, LH * 0.65);
  bezierVertex(LW * 0.2, LH * 0.52, LW * 0.4, LH * 0.62, LW * 0.6, LH * 0.55);
  bezierVertex(LW * 0.75, LH * 0.50, LW * 0.88, LH * 0.62, LW, LH * 0.58);
  vertex(LW, LH);
  vertex(0, LH);
  endShape(CLOSE);

  // 3. COLINAS INTERMEDIAS (Capa 2 - Más verde/bosque apagado)
  fill(45, 75, 65);
  beginShape();
  vertex(0, LH * 0.62);
  bezierVertex(LW * 0.25, LH * 0.68, LW * 0.45, LH * 0.58, LW * 0.7, LH * 0.64);
  bezierVertex(LW * 0.85, LH * 0.67, LW * 0.95, LH * 0.60, LW, LH * 0.63);
  vertex(LW, LH);
  vertex(0, LH);
  endShape(CLOSE);

  // 4. SUELO / PRADERA (Donde están los árboles)
  fill(35, 55, 45);
  rect(0, LH * 0.65, LW, LH * 0.35);

  // Línea sutil de luz sobre la pradera
  stroke(180, 190, 120, 100);
  strokeWeight(2);
  line(0, LH * 0.65, LW, LH * 0.65);

  // ==========================================
  // 5. TEXTURA DE BASTONCITOS DE PASTO
  // ==========================================
  strokeCap(ROUND);
  strokeWeight(1); // Grosor del bastoncito

  for (let i = 0; i < briznasPasto.length; i++) {
    let b = briznasPasto[i];
    stroke(b.tono);
    // Dibujamos un pequeño bastoncito vertical/inclinado
    line(b.x, b.y, b.x + b.inclinacion, b.y - b.largo);
  }

  pop();
}

function draw() {
  background(0);

  // Reseteo si la cámara pierde señal por un tiempo
  if (millis() - últimoTouchTime > 500) {
    manoAbierta = false;
    estadoDosManosAbiertas = false;
  }

  if (!enLandscape) {
    if (!estabaPausadoPorRotacion) {
      estabaPausadoPorRotacion = true;
      tiempoInicioPausa = millis(); // se empieza a contar la pausa
    }
    dibujarCartelRotar();
    return;
  } else if (estabaPausadoPorRotacion) {
    estabaPausadoPorRotacion = false;
    tiempoAcumuladoPausa += (millis() - tiempoInicioPausa); // Se suma el tiempo que estuvo pausado
  }

  actualizarControlesTeclado();
  actualizarBarraProgreso();

  push();
  translate(offsetX, offsetY);
  scale(escalaJuego);

  if (escena === "INTRO") {
    pantallaIntro();
  }
  else if (escena === "JUEGO") {
    let incendios = 0;
    for (let i = 0; i < arboles.length; i++) {
      if (arboles[i].estado === "FUEGO") incendios++;
    }

    if (tiempoRestante <= 0) {
      prepararResultado();
      cambiarEscena("DERROTA");
    } else if (incendios === 0) {
      prepararResultado();
      cambiarEscena("VICTORIA");
    }

    actualizarJuego();
  }
  else if (escena === "VICTORIA") {
    pantallaFinal(imgVictoria);
    intentarReiniciar();
  }
  else if (escena === "DERROTA") {
    pantallaFinal(imgDerrota);
    intentarReiniciar();
  }

  // --- HUD DE ESTADO (MediaPipe) ---
  //fill(255, 255, 0);
  //textAlign(RIGHT, TOP);
  //textSize(13);
  //text("Manos en cámara: " + cantidadManosDetectadas + " / 2", LW - 20, 15);
  //text("¿2 Manos levantadas?: " + (estadoDosManosAbiertas ? "SÍ ✅" : "NO ❌"), LW - 20, 32);

  pop();
}

function dibujarCartelRotar() {
  push();
  translate(width / 2, height / 2);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(22);
  text("📱 Girá el celular a horizontal", 0, 0);
  pop();
}

function evaluarManoAbierta(landmarks) {
  let muñeca = landmarks[0];
  let puntaIndice = landmarks[8];
  let baseIndice = landmarks[5];

  let dPunta = dist(muñeca.x, muñeca.y, puntaIndice.x, puntaIndice.y);
  let dBase = dist(muñeca.x, muñeca.y, baseIndice.x, baseIndice.y);

  return dPunta > (dBase * 1.02);
}

function onHandResults(results) {
  let activarBarra = false;

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    cantidadManosDetectadas = results.multiHandLandmarks.length;

    let mano1 = results.multiHandLandmarks[0];
    let xMuñeca1 = 1 - mano1[0].x;

    nubeX = lerp(nubeX, map(xMuñeca1, 0.15, 0.85, radioNube, LW - radioNube), 0.25);
    let mano1Abierta = evaluarManoAbierta(mano1);
    manoAbierta = mano1Abierta;

    if (cantidadManosDetectadas >= 2) {
      let mano2 = results.multiHandLandmarks[1];
      let mano2Abierta = evaluarManoAbierta(mano2);
      if (mano1Abierta && mano2Abierta) {
        activarBarra = true;
      }
    }

    últimoTouchTime = millis();
  } else {
    cantidadManosDetectadas = 0;
    manoAbierta = false;
    activarBarra = false;
  }

  estadoDosManosAbiertas = activarBarra;
}

function actualizarBarraProgreso() {
  let juntandoPorTeclado = keyIsDown(DOWN_ARROW);
  let tiempoSuficiente = (millis() - tiempoInicioEscena > esperaDeEscena());
  let dt = deltaTimeEnSegundos();

  if ((estadoDosManosAbiertas || juntandoPorTeclado) && tiempoSuficiente) {
    nivelJuntarManos = min(1, nivelJuntarManos + dt / TIEMPO_GESTO);
  } else {
    nivelJuntarManos = max(0, nivelJuntarManos - dt / TIEMPO_VACIADO);
  }
}


function actualizarControlesTeclado() {
  if (keyIsDown(LEFT_ARROW)) nubeX -= velocidadNubeTeclado;
  if (keyIsDown(RIGHT_ARROW)) nubeX += velocidadNubeTeclado;
  nubeX = constrain(nubeX, radioNube, LW - radioNube);

  if (keyIsDown(DOWN_ARROW)) {
    manoAbierta = true;
    últimoTouchTime = millis();
  }
}

function accionCompletada() {
  return (millis() - tiempoInicioEscena > esperaDeEscena()) && nivelJuntarManos >= 0.95;
}

function dibujarBarraProgreso(x, y, w, h) {
  push();
  noStroke();
  fill(255, 255, 255, 50);
  rect(x, y, w, h, h / 2);

  // Mientras corre el tiempo de lectura la barra se llena en gris tenue,
  // así se ve que todavía falta y no parece que el juego no responde.
  let transcurrido = constrain((millis() - tiempoInicioEscena) / esperaDeEscena(), 0, 1);
  if (transcurrido < 1 && nivelJuntarManos <= 0) {
    fill(255, 255, 255, 70);
    rect(x, y, w * transcurrido, h, h / 2);
  }

  fill(80, 220, 120);
  rect(x, y, w * nivelJuntarManos, h, h / 2);
  pop();
}

function cambiarEscena(nuevaEscena) {
  escena = nuevaEscena;
  tiempoInicioEscena = millis();
  nivelJuntarManos = 0;
  estadoDosManosAbiertas = false;
  manoAbierta = false;
}

// ==========================================
// RESULTADOS (ABM): formulario al terminar la partida
// ==========================================
function configurarFormularioResultado() {
  let formulario = document.getElementById("formularioResultado");
  if (!formulario) return; // el HTML no tiene el formulario

  let formularioPartida = document.getElementById("formularioPartida");
  let cerrar = document.getElementById("cerrarFormulario");

  // ?formulario=1 lo muestra al toque, para revisarlo sin jugar una partida
  if (location.search.includes("formulario")) {
    formulario.style.display = "block";
  } else {
    formulario.style.display = "none";
  }

  if (formularioPartida) {
    formularioPartida.addEventListener("submit", enviarResultado);
  }

  // Cerrar sin guardar: no bloquea nada, el juego sigue o se puede reiniciar
  if (cerrar) {
    cerrar.addEventListener("click", function () {
      resultadoGuardado = true; // destraba el reinicio
      ocultarFormularioResultado();
    });
  }
}

function prepararResultado() {
  if (resultadoPreparado) return; // se calcula una sola vez por partida

  // Árboles salvados y el momento en que apagaste cada uno
  let salvados = 0;
  let sumaTiempos = 0;

  for (let i = 0; i < arboles.length; i++) {
    if (arboles[i].estado === "APAGADO") {
      salvados++;
      // si por algún motivo no quedó registrado, se usa el tiempo total jugado
      sumaTiempos += (arboles[i].tiempoApagado !== null)
        ? arboles[i].tiempoApagado
        : segundosJugados();
    }
  }

  duracionFinal = floor(segundosJugados());
  arbolesSalvados = salvados;

  // Tiempo promedio que tardaste en apagar cada árbol salvado
  promedioApagado = (salvados > 0) ? (sumaTiempos / salvados) : 0;

  // Puntos: base por árbol + bonus por haber promediado menos que el objetivo,
  // proporcional a cuánto del bosque salvaste.
  let bonusCrudo = max(0, TIEMPO_OBJETIVO_PROMEDIO - promedioApagado) * PUNTOS_BONUS_POR_SEGUNDO;
  bonusVelocidad = round((salvados / arboles.length) * min(bonusCrudo, BONUS_MAXIMO));

  puntajeFinal = round(salvados * PUNTOS_POR_ARBOL + bonusVelocidad);

  resultadoPreparado = true;
}

function mostrarFormularioResultado() {
  let formulario = document.getElementById("formularioResultado");
  if (formulario) formulario.style.display = "block";

  // Resumen de la partida dentro del cartel
  let resumen = document.getElementById("resumenPartida");
  if (resumen) {
    resumen.textContent =
      "Salvados " + arbolesSalvados + "/" + arboles.length +
      " · promedio " + promedioApagado.toFixed(1) + " s" +
      " · puntaje " + puntajeFinal;
  }
}

function ocultarFormularioResultado() {
  let formulario = document.getElementById("formularioResultado");
  if (formulario) formulario.style.display = "none";
}

function enviarResultado(evento) {
  evento.preventDefault();

  let jugador = document.getElementById("jugador").value;
  let ubicacion = document.getElementById("ubicacion").value;
  let mensaje = document.getElementById("mensajeResultado");
  let boton = document.querySelector("#formularioPartida button[type='submit']");

  // Evita mandar dos veces la misma partida si se hace doble click
  if (boton) {
    if (boton.disabled) return;
    boton.disabled = true;
  }
  mensaje.textContent = "Guardando…";

  let datos = new URLSearchParams();
  datos.append("jugador", jugador);
  datos.append("ubicacion", ubicacion);
  datos.append("puntaje", puntajeFinal);
  datos.append("duracion", duracionFinal);
  datos.append("salvados", arbolesSalvados);
  datos.append("total", arboles.length);
  datos.append("promedio", promedioApagado.toFixed(1));

  fetch(URL_GUARDAR_PARTIDA, { method: "POST", body: datos })
    .then(respuesta => respuesta.text())
    .then(resultado => {
      if (resultado.trim() === "OK") {
        mensaje.textContent = "¡Resultado guardado correctamente!";
        resultadoGuardado = true;
        setTimeout(ocultarFormularioResultado, 1500); // se cierra solo
      } else {
        mensaje.textContent = "No se pudo guardar: " + resultado;
      }
    })
    .catch(error => {
      mensaje.textContent = "Error de conexión. Intentá nuevamente.";
      console.log(error);
    })
    .finally(() => {
      if (boton) boton.disabled = false;
    });
}

function intentarReiniciar() {
  // Al terminar la partida, primero se pide el resultado en el formulario.
  // Si no se guardó todavía, el formulario queda a la vista (con la cruz para cerrarlo).
  if (!resultadoGuardado) {
    mostrarFormularioResultado();
  }

  if (accionCompletada()) {
    ocultarFormularioResultado();
    reiniciarJuego();
  }
}

function dibujarBotonesModo(y) {
  // Solo permite cambiar el modo si no se está confirmando la selección (barra en 0).
  // Zona muerta en el medio: si la nube queda cerca del centro no cambia nada,
  // así no salta de modo cada vez que la nube pasa por el medio.
  if (nivelJuntarManos <= 0) {
    if (nubeX < LW * 0.4) modoJuego = "SENCILLO";
    else if (nubeX > LW * 0.6) modoJuego = "COMPLEJO";
  }

  push();
  rectMode(CENTER);
  textAlign(CENTER, CENTER);
  textSize(18);

  let anchoBoton = 190;
  let altoBoton = 46;
  let xSencillo = LW * 0.25;
  let xComplejo = LW * 0.75;

  // Botón SENCILLO
  let activoSencillo = (modoJuego === "SENCILLO");
  stroke(activoSencillo ? color(80, 220, 120) : color(255, 255, 255, 120));
  strokeWeight(activoSencillo ? 4 : 2);
  fill(activoSencillo ? color(20, 90, 50, 220) : color(0, 0, 0, 120));
  rect(xSencillo, y, anchoBoton, altoBoton, 10);
  noStroke();
  fill(activoSencillo ? color(150, 255, 180) : color(255, 255, 255, 180));
  text("🌿 SENCILLO", xSencillo, y);

  // Botón COMPLEJO
  let activoComplejo = (modoJuego === "COMPLEJO");
  stroke(activoComplejo ? color(220, 90, 80) : color(255, 255, 255, 120));
  strokeWeight(activoComplejo ? 4 : 2);
  fill(activoComplejo ? color(100, 30, 25, 220) : color(0, 0, 0, 120));
  rect(xComplejo, y, anchoBoton, altoBoton, 10);
  noStroke();
  fill(activoComplejo ? color(255, 160, 140) : color(255, 255, 255, 180));
  text("🔥 COMPLEJO", xComplejo, y);
  pop();
}

function pantallaIntro() {
  image(imgPortada, 0, 0, LW, LH);

  dibujarBotonesModo(LH * 0.90);

  dibujarBarraProgreso(LW / 2 - 150, LH * 0.97, 300, 14);

  if (accionCompletada()) {
    reiniciarJuego();
  }
}

function actualizarJuego() {

  let segundosTranscurridos = floor((millis() - tiempoInicioJuego - tiempoAcumuladoPausa) / 1000);
  tiempoRestante = tiempoLimite - segundosTranscurridos;
  let progresoTiempo = constrain(segundosTranscurridos / tiempoLimite, 0, 1);

  dibujarFondoHorizonte(progresoTiempo);

  // Lluvia: la gota se suelta cada INTERVALO_GOTA segundos (no cada N frames),
  // así la densidad es la misma a cualquier framerate.
  let dt = deltaTimeEnSegundos();
  if (manoAbierta) {
    acumuladorGotas += dt;
    while (acumuladorGotas >= INTERVALO_GOTA) {
      acumuladorGotas -= INTERVALO_GOTA;
      gotas.push(new Gota(nubeX + random(-radioNube / 2, radioNube / 2), nubeY + 20));
    }
  } else {
    acumuladorGotas = 0;
  }

  push();
  imageMode(CENTER);
  let anchoNubeObjetivo = radioNube * 2;
  let imagenActual = manoAbierta ? imgNubeAgua : imgNubeGris;
  let altoNubeProporcional = (anchoNubeObjetivo * imagenActual.height) / imagenActual.width;

  image(imagenActual, nubeX, nubeY, anchoNubeObjetivo, altoNubeProporcional);
  pop();

  for (let i = gotas.length - 1; i >= 0; i--) {
    gotas[i].actualizar(dt);
    gotas[i].mostrar();
    for (let j = 0; j < arboles.length; j++) {
      gotas[i].chequearColision(arboles[j]);
    }
    if (gotas[i].fueraDePantalla()) gotas.splice(i, 1);
  }

  arboles.sort((a, b) => a.y - b.y);

  for (let i = 0; i < arboles.length; i++) {
    // Reencendido aleatorio, solo en modo COMPLEJO y hasta 2 veces por árbol
    if (modoJuego === "COMPLEJO" &&
      arboles[i].estado === "APAGADO" &&
      arboles[i].vecesReencendido < MAX_REENCENDIDOS &&
      random(1) < PROBABILIDAD_REENCENDIDO) {
      arboles[i].estado = "FUEGO";
      arboles[i].vecesReencendido++;
    }
    arboles[i].mostrar();
  }
}

// ==========================================
// PANTALLAS FINALES CON IMÁGENES PERSONALIZADAS
// ==========================================
function pantallaFinal(imagenFinal) {
  image(imagenFinal, 0, 0, LW, LH);

  dibujarResumenPartida(LH * 0.105);

  dibujarBotonesModo(LH * 0.90);

  dibujarBarraProgreso(LW / 2 - 150, LH * 0.97, 300, 14);
}

// Resumen del puntaje sobre la pantalla de victoria / derrota
function dibujarResumenPartida(y) {
  push();
  rectMode(CENTER);
  textAlign(CENTER, CENTER);
  noStroke();

  // franja oscura para que se lea sobre cualquier fondo
  fill(0, 0, 0, 180);
  rect(LW / 2, y, 620, 82, 14);

  fill(255, 255, 255, 225);
  textFont("Courier New");
  textSize(14);
  text("SALVASTE " + arbolesSalvados + " DE " + arboles.length + " ÁRBOLES", LW / 2, y - 24);

  fill(113, 212, 220); // cyan de la portada
  textSize(25);
  text("PUNTAJE " + puntajeFinal, LW / 2, y + 2);

  fill(255, 255, 255, 170);
  textSize(12);
  text("tiempo promedio " + promedioApagado.toFixed(1) + " s por árbol", LW / 2, y + 27);

  pop();
}

function reiniciarJuego() {
  escena = "JUEGO";
  gotas = [];
  acumuladorGotas = 0;
  manoAbierta = false;
  manoAbiertaAnterior = false;

  // Resultado de la partida anterior: se limpia para la nueva
  puntajeFinal = 0;
  duracionFinal = 0;
  arbolesSalvados = 0;
  promedioApagado = 0;
  bonusVelocidad = 0;
  resultadoPreparado = false;
  resultadoGuardado = false;
  ocultarFormularioResultado();
  let resumenPartida = document.getElementById("resumenPartida");
  if (resumenPartida) resumenPartida.textContent = "";
  let formularioPartida = document.getElementById("formularioPartida");
  if (formularioPartida) formularioPartida.reset();
  let mensajeResultado = document.getElementById("mensajeResultado");
  if (mensajeResultado) mensajeResultado.textContent = "";

  // Guardamos el momento exacto de inicio en milisegundos
  tiempoInicioJuego = millis();
  tiempoAcumuladoPausa = 0;
  tiempoRestante = tiempoLimite;

  tiempoInicioEscena = millis();
  nivelJuntarManos = 0;
  estadoDosManosAbiertas = false;

  crearArboles();
}

class Arbol {
  constructor(x, y, especie) {
    this.x = x;
    this.y = y;
    this.especie = especie;
    this.img = imagenesArboles[especie];
    this.ajusteLlama = AJUSTE_LLAMA[especie];

    this.tam = random(65, 78); // alto del árbol en píxeles
    this.ancho = (this.tam * this.img.width) / this.img.height;

    this.estado = "FUEGO";
    this.saludFuego = 100;
    this.desfaseAnimacion = floor(random(100));
    this.vecesReencendido = 0; // antes: this.seReencendio = false;
    this.tiempoApagado = null; // segundos de partida cuando quedó a salvo
  }

  mostrar() {
    push();
    translate(this.x, this.y);
    imageMode(CENTER);

    // El árbol, en ambos estados (apagado o con fuego debajo)
    image(this.img, 0, -this.tam / 2, this.ancho, this.tam);

    // El fuego es la misma animación de llamas para todas las especies,
    // encimada sobre la copa del árbol con el ajuste de su especie.
    if (this.estado === "FUEGO") {
      let a = this.ajusteLlama;
      let anchoLlama = this.ancho * a.w;
      let altoLlama = this.tam * a.h;
      let indiceFotograma = floor((frameCount + this.desfaseAnimacion) / 6) % cantidadFotogramasLlama;

      let xLlama = -this.ancho / 2 + a.x * this.ancho + anchoLlama / 2;
      let yLlama = -this.tam + a.y * this.tam + altoLlama / 2;

      image(animacionLlama[indiceFotograma], xLlama, yLlama, anchoLlama, altoLlama);
    }
    pop();
  }

  recibirAgua() {
    if (this.estado === "FUEGO") {
      this.saludFuego -= 25;
      if (this.saludFuego <= 0) {
        this.estado = "APAGADO";
        this.saludFuego = 100;
        // Momento (en segundos de partida) en que este árbol quedó a salvo.
        // Si se reenciende y lo apagás de nuevo, se guarda el último.
        this.tiempoApagado = segundosJugados();
      }
    }
  }
}

class Gota {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    // Caída en píxeles por SEGUNDO (antes eran 7-11 px por frame).
    this.velY = random(VELOCIDAD_GOTA_MIN, VELOCIDAD_GOTA_MAX);
    this.tam = random(8, 14);
  }
  actualizar(dt) { this.y += this.velY * dt; }

  mostrar() {
    push();
    imageMode(CENTER);
    image(imgGota, this.x, this.y, this.tam, this.tam * 1.5);
    pop();
  }

  chequearColision(arbol) {
    if (arbol.estado === "FUEGO") {
      let d = dist(this.x, this.y, arbol.x, arbol.y - arbol.tam / 2);
      if (d < arbol.tam * 0.7) {
        arbol.recibirAgua();
        this.y = LH + 100;
      }
    }
  }
  fueraDePantalla() { return this.y > LH; }
}

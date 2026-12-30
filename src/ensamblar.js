import * as THREE from 'three';
import { componentes } from './componentes.js';
import { registrarEnsamble, nombreJugador } from './perfil.js';
import { sonido } from './sonido.js';
import { crearModelo, iluminar } from './modelos.js';
import { darAmbiente } from './realismo.js';

const TIEMPO_TOTAL = 120;
const VIDAS_INICIALES = 3;
const PUNTOS_ACIERTO = 100;
// Sube o baja algunos nombres para que no se tapen entre sí
const AJUSTE_NOMBRE = { 'Ranuras RAM': 34, 'Energía CPU 8 pines': -18 };

export function crearEnsamblar({ mallas, camara, escena }) {
  const raiz = document.querySelector('#ens');
  const elVidas = document.querySelector('#ens-vidas');
  const elProgreso = document.querySelector('#ens-progreso');
  const elTiempo = document.querySelector('#ens-tiempo');
  const elPuntaje = document.querySelector('#ens-puntaje');
  const elPista = document.querySelector('#ens-pista');
  const elBandeja = document.querySelector('#ens-bandeja');
  const elEtiquetas = document.querySelector('#ens-etiquetas');
  const elFinal = document.querySelector('#ens-final');
  const elFinalEstrellas = document.querySelector('#ens-final-estrellas');
  const elFinalTitulo = document.querySelector('#ens-final-titulo');
  const elFinalTexto = document.querySelector('#ens-final-texto');
  const btnMenu = document.querySelector('#btn-ens-menu');
  const btnReintentar = document.querySelector('#btn-ens-reintentar');
  const btnFinalMenu = document.querySelector('#btn-ens-final-menu');

  const raycaster = new THREE.Raycaster();
  const puntero = new THREE.Vector2();
  const punto = new THREE.Vector3();

  let vidas = 0;
  let puntaje = 0;
  let tiempo = 0;
  let colocadas = [];
  let reloj = null;
  let jugando = false;
  let arrastre = null;
  let alSalir = () => {};
  let nombres = [];

  // Huecos: la marca plana donde va cada pieza
  const huecos = componentes.map((c) => {
    const hueco = new THREE.Mesh(
      new THREE.BoxGeometry(c.tamano[0], 0.02, c.tamano[2]),
      new THREE.MeshStandardMaterial({ color: 0x46618c })
    );
    hueco.position.set(c.posicion[0], 0.11, c.posicion[1]);
    hueco.visible = false;
    escena.add(hueco);
    return hueco;
  });

  // Toma una "foto" de cada pieza 3D para ponerla en la bandeja
  function fotografiarPiezas() {
    const foto = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    foto.setSize(160, 120);
    const reflejo = new THREE.Scene();
    darAmbiente(foto, reflejo);
    const imagenes = componentes.map((c) => {
      const mini = new THREE.Scene();
      mini.environment = reflejo.environment;
      mini.environmentIntensity = 0.7;
      const pieza = crearModelo(c);
      pieza.position.y = -c.tamano[1] / 2;
      mini.add(pieza);
      const luz = new THREE.DirectionalLight(0xffffff, 2);
      luz.position.set(3, 6, 5);
      mini.add(luz, new THREE.AmbientLight(0xffffff, 0.2));
      const lejos = Math.max(...c.tamano) * 1.0 + 0.2;
      const ojo = new THREE.PerspectiveCamera(40, 160 / 120, 0.1, 100);
      ojo.position.set(lejos * 0.6, lejos * 0.8, lejos * 0.9);
      ojo.lookAt(0, 0, 0);
      foto.render(mini, ojo);
      return foto.domElement.toDataURL();
    });
    foto.dispose();
    foto.forceContextLoss();
    return imagenes;
  }
  const imagenes = fotografiarPiezas();

  function mezclar(arreglo) {
    return [...arreglo].sort(() => Math.random() - 0.5);
  }

  function detener() {
    clearInterval(reloj);
  }

  function actualizarMarcador() {
    elVidas.textContent = '♥'.repeat(vidas) + '♡'.repeat(VIDAS_INICIALES - vidas);
    elProgreso.textContent = `Colocados: ${colocadas.length} / ${componentes.length}`;
    elTiempo.textContent = `⏱ ${tiempo}s`;
    elPuntaje.textContent = `Puntaje: ${puntaje}`;
  }

  function volver(ficha) {
    ficha.classList.add('volviendo');
    ficha.style.transform = '';
  }

  function acertar(ficha, i) {
    sonido.acierto();
    puntaje += PUNTOS_ACIERTO;
    mallas[i].visible = true;
    iluminar(mallas[i], 0x1e8e4e);
    setTimeout(() => iluminar(mallas[i], 0x000000), 600);
    nombres[i].classList.add('correcta');
    colocadas.push(i);

    ficha.remove();
    elPista.textContent = `¡Correcto! Colocaste: ${componentes[i].nombre}`;
    actualizarMarcador();

    if (colocadas.length === componentes.length) terminar(true);
  }

  function fallar(ficha, destino) {
    vidas -= 1;
    sonido.error();
    const hueco = huecos[destino];
    hueco.material.color.set(0xb3263a);
    setTimeout(() => hueco.material.color.set(0x46618c), 400);

    elPista.textContent = 'Ese no es. La pieza vuelve a la bandeja.';
    volver(ficha);
    actualizarMarcador();

    if (vidas <= 0) terminar(false);
  }

  function empezar(e, ficha, i) {
    if (!jugando || arrastre) return;
    arrastre = { x: e.clientX, y: e.clientY };
    ficha.setPointerCapture(e.pointerId);
    ficha.classList.remove('volviendo');
    ficha.classList.add('arrastrando');
    elPista.textContent = `Pista: ${componentes[i].descripcion}`;
  }

  function mover(e, ficha) {
    if (!arrastre) return;
    ficha.style.transform = `translate(${e.clientX - arrastre.x}px, ${e.clientY - arrastre.y}px)`;
  }

  function soltar(e, ficha, i) {
    if (!arrastre) return;
    arrastre = null;
    ficha.classList.remove('arrastrando');

    puntero.x = (e.clientX / window.innerWidth) * 2 - 1;
    puntero.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(puntero, camara);
    const impactos = raycaster.intersectObjects(huecos);

    if (impactos.length === 0) {
      volver(ficha);
      return;
    }

    const destino = huecos.indexOf(impactos[0].object);
    if (colocadas.includes(destino)) {
      volver(ficha);
      return;
    }

    if (destino === i) {
      acertar(ficha, i);
    } else {
      fallar(ficha, destino);
    }
  }

  function crearFicha(i) {
    const ficha = document.createElement('div');
    ficha.className = 'ficha';
    const imagen = document.createElement('img');
    imagen.src = imagenes[i];
    imagen.alt = 'Pieza';
    imagen.draggable = false;
    ficha.appendChild(imagen);
    ficha.addEventListener('pointerdown', (e) => empezar(e, ficha, i));
    ficha.addEventListener('pointermove', (e) => mover(e, ficha));
    ficha.addEventListener('pointerup', (e) => soltar(e, ficha, i));
    ficha.addEventListener('pointercancel', () => {
      arrastre = null;
      ficha.classList.remove('arrastrando');
      volver(ficha);
    });
    return ficha;
  }

  function terminar(gano) {
    detener();
    jugando = false;
    arrastre = null;

    if (gano) puntaje += tiempo * 5;
    const estrellas = gano ? vidas : 0;
    const resultado = registrarEnsamble(puntaje, estrellas);

    if (gano) sonido.victoria();
    else sonido.derrota();

    elFinalEstrellas.textContent = '★'.repeat(estrellas) + '☆'.repeat(3 - estrellas);
    if (gano) {
      elFinalTitulo.textContent = '¡Placa completa!';
    } else {
      elFinalTitulo.textContent = vidas <= 0 ? 'Se acabaron las vidas' : 'Se acabó el tiempo';
    }

    let texto = `${nombreJugador()}: ${colocadas.length} de ${componentes.length} colocados · Puntaje: ${puntaje} · +${resultado.xpGanado} XP`;
    if (resultado.subioNivel) texto += ` · ¡Subiste al nivel ${resultado.nivel}!`;
    elFinalTexto.textContent = texto;

    actualizarMarcador();
    elFinal.classList.remove('oculto');
  }

  function limpiarPlaca() {
    nombres.forEach((n) => n.remove());
    nombres = [];
    colocadas = [];
    huecos.forEach((h) => (h.visible = false));
    mallas.forEach((m) => {
      m.visible = true;
      iluminar(m, 0x000000);
    });
  }

  // Placa vacía: se ocultan las piezas y quedan los huecos con su nombre
  function vaciarPlaca() {
    mallas.forEach((m) => (m.visible = false));
    huecos.forEach((h) => (h.visible = true));
    nombres = componentes.map((c) => {
      const nombre = document.createElement('div');
      nombre.className = 'etiqueta';
      nombre.textContent = c.nombre;
      elEtiquetas.appendChild(nombre);
      return nombre;
    });
  }

  function comenzar() {
    detener();
    limpiarPlaca();
    vaciarPlaca();
    vidas = VIDAS_INICIALES;
    puntaje = 0;
    tiempo = TIEMPO_TOTAL;
    jugando = true;
    arrastre = null;

    elFinal.classList.add('oculto');
    elPista.textContent = 'Arrastra cada pieza hasta su nombre en la placa.';
    elBandeja.innerHTML = '';
    mezclar(componentes.map((c, i) => i)).forEach((i) => elBandeja.appendChild(crearFicha(i)));
    actualizarMarcador();

    reloj = setInterval(() => {
      tiempo -= 1;
      elTiempo.textContent = `⏱ ${tiempo}s`;
      if (tiempo <= 10 && tiempo > 0) sonido.tic();
      if (tiempo <= 0) terminar(false);
    }, 1000);
  }

  function cerrar() {
    detener();
    jugando = false;
    arrastre = null;
    limpiarPlaca();
    camara.clearViewOffset();
    raiz.classList.add('oculto');
    alSalir();
  }

  function abrir(funcionSalir) {
    alSalir = funcionSalir;
    raiz.classList.remove('oculto');
    // Sube la placa para que la bandeja no la tape
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w > 700) camara.setViewOffset(w, h, 0, h * 0.09, w, h);
    comenzar();
  }

  function actualizar() {
    nombres.forEach((nombre, i) => {
      punto.copy(huecos[i].position);
      punto.project(camara);
      const x = (punto.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-punto.y * 0.5 + 0.5) * window.innerHeight + (AJUSTE_NOMBRE[componentes[i].nombre] || 0);
      nombre.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    });
  }

  btnMenu.addEventListener('click', cerrar);
  btnFinalMenu.addEventListener('click', cerrar);
  btnReintentar.addEventListener('click', comenzar);

  return { abrir, actualizar };
}
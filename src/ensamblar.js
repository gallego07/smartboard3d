import * as THREE from 'three';
import { componentes } from './componentes.js';
import { registrarEnsamble, nombreJugador } from './perfil.js';
import { sonido } from './sonido.js';

const TIEMPO_TOTAL = 120;
const VIDAS_INICIALES = 3;
const PUNTOS_ACIERTO = 100;

export function crearEnsamblar({ mallas, camara }) {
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
    mallas[i].material.emissive.set(0x1e8e4e);

    const etiqueta = document.createElement('div');
    etiqueta.className = 'etiqueta';
    etiqueta.textContent = componentes[i].nombre;
    elEtiquetas.appendChild(etiqueta);

    colocadas.push({ indice: i, malla: mallas[i], etiqueta });
    ficha.remove();
    elPista.textContent = `¡Correcto! Colocaste: ${componentes[i].nombre}`;
    actualizarMarcador();

    if (colocadas.length === componentes.length) terminar(true);
  }

  function fallar(ficha, destino) {
    vidas -= 1;
    sonido.error();
    const malla = mallas[destino];
    malla.material.emissive.set(0xb3263a);
    setTimeout(() => malla.material.emissive.set(0x000000), 400);

    elPista.textContent = 'Ese no es. El nombre vuelve a la bandeja.';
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
    const impactos = raycaster.intersectObjects(mallas);

    if (impactos.length === 0) {
      volver(ficha);
      return;
    }

    const destino = mallas.indexOf(impactos[0].object);
    if (colocadas.some((c) => c.indice === destino)) {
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
    ficha.textContent = componentes[i].nombre;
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
    colocadas.forEach((c) => c.etiqueta.remove());
    colocadas = [];
    mallas.forEach((m) => m.material.emissive.set(0x000000));
  }

  function comenzar() {
    detener();
    limpiarPlaca();
    vidas = VIDAS_INICIALES;
    puntaje = 0;
    tiempo = TIEMPO_TOTAL;
    jugando = true;
    arrastre = null;

    elFinal.classList.add('oculto');
    elPista.textContent = 'Arrastra cada nombre hasta su componente en la placa.';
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
    raiz.classList.add('oculto');
    alSalir();
  }

  function abrir(funcionSalir) {
    alSalir = funcionSalir;
    raiz.classList.remove('oculto');
    comenzar();
  }

  function actualizar() {
    colocadas.forEach(({ malla, etiqueta }) => {
      punto.copy(malla.position);
      punto.y += 0.5;
      punto.project(camara);
      const x = (punto.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-punto.y * 0.5 + 0.5) * window.innerHeight;
      etiqueta.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    });
  }

  btnMenu.addEventListener('click', cerrar);
  btnFinalMenu.addEventListener('click', cerrar);
  btnReintentar.addEventListener('click', comenzar);

  return { abrir, actualizar };
}
import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { abrirQuiz } from './quiz.js';
import { componentes } from './componentes.js';
import { crearEnsamblar } from './ensamblar.js';
import { crearModelo, iluminar } from './modelos.js';
import { darAmbiente, texturaPlaca } from './realismo.js';
import { crearAprender } from './aprender.js';

const app = document.querySelector('#app');
const panel = document.querySelector('#panel');
const panelTitulo = document.querySelector('#panel-titulo');
const panelTexto = document.querySelector('#panel-texto');
const inicio = document.querySelector('#inicio');
const btnAprender = document.querySelector('#btn-aprender');
const btnEnsamblar = document.querySelector('#btn-ensamblar');
const btnPreguntas = document.querySelector('#btn-preguntas');
const btnMenu = document.querySelector('#btn-menu');
const navegacion = document.querySelector('#navegacion');
const listaChips = document.querySelector('#nav-lista');
const btnAnterior = document.querySelector('#btn-anterior');
const btnSiguiente = document.querySelector('#btn-siguiente');
const elContador = document.querySelector('#nav-contador');

let modo = 'inicio';

const escena = new THREE.Scene();

const camara = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);

function ajustarCamara() {
  const proporcion = window.innerWidth / window.innerHeight;
  const alejar = Math.max(1, 0.8 / proporcion);
  camara.position.set(0, 6 * alejar, 7 * alejar);
}
ajustarCamara();

const renderizador = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderizador.setSize(window.innerWidth, window.innerHeight);
renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
app.appendChild(renderizador.domElement);
darAmbiente(renderizador, escena);
renderizador.shadowMap.enabled = true;

const controles = new OrbitControls(camara, renderizador.domElement);
controles.enableDamping = true;

const luz = new THREE.DirectionalLight(0xffffff, 2);
luz.position.set(3, 6, 5);
luz.castShadow = true;
luz.shadow.mapSize.set(1024, 1024);
luz.shadow.normalBias = 0.02;
escena.add(luz);
escena.add(new THREE.AmbientLight(0xffffff, 0.2));

// ----- La placa base -----
const placa = new THREE.Mesh(
  new THREE.BoxGeometry(6, 0.2, 6),
  new THREE.MeshStandardMaterial({ color: 0x0f4a35, roughness: 0.6 })
);
placa.receiveShadow = true;
escena.add(placa);

// Cara superior con el dibujo del circuito
const cara = new THREE.Mesh(
  new THREE.PlaneGeometry(6, 6),
  new THREE.MeshStandardMaterial({ map: texturaPlaca(), roughness: 0.6 })
);
cara.rotation.x = -Math.PI / 2;
cara.position.y = 0.101;
cara.receiveShadow = true;
escena.add(cara);

// ----- Piezas 3D y botones de navegación -----
const mallas = [];
const chips = [];
let actual = -1;

componentes.forEach((c, i) => {
  const malla = crearModelo(c);
  malla.position.set(c.posicion[0], 0.1, c.posicion[1]);
  malla.traverse((parte) => (parte.userData.indice = i));
  escena.add(malla);
  mallas.push(malla);

  const chip = document.createElement('button');
  chip.className = 'chip';
  chip.textContent = c.nombre;
  chip.style.borderColor = '#' + c.color.toString(16).padStart(6, '0');
  chip.addEventListener('click', () => seleccionar(i));
  listaChips.appendChild(chip);
  chips.push(chip);
});

// ----- Modo Ensamblar -----
const ensamblar = crearEnsamblar({ mallas, camara, escena });

// ----- Selección de componentes -----
const aprender = crearAprender({ camara, controles, mallas, chips });
const raycaster = new THREE.Raycaster();
const puntero = new THREE.Vector2();
let inicioX = 0;
let inicioY = 0;

function seleccionar(i) {
  actual = i;
  const c = componentes[i];
  mallas.forEach((m, j) => iluminar(m, j === i ? 0x444444 : 0x000000));
  chips.forEach((chip, j) => chip.classList.toggle('activo', j === i));
  panelTitulo.textContent = c.nombre;
  panelTexto.textContent = c.descripcion;
  elContador.textContent = `${i + 1} / ${componentes.length}`;
  panel.classList.remove('oculto');
  aprender.mostrar(i);
  chips[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
}

function deseleccionar() {
  actual = -1;
  mallas.forEach((m) => iluminar(m, 0x000000));
  chips.forEach((chip) => chip.classList.remove('activo'));
  elContador.textContent = `0 / ${componentes.length}`;
  panel.classList.add('oculto');
  aprender.salir();
}

deseleccionar();

btnSiguiente.addEventListener('click', () => {
  seleccionar((actual + 1) % componentes.length);
});

btnAnterior.addEventListener('click', () => {
  seleccionar(actual <= 0 ? componentes.length - 1 : actual - 1);
});

// ----- Pantalla de inicio -----
btnAprender.addEventListener('click', () => {
  modo = 'aprender';
  inicio.classList.add('oculto');
  btnMenu.classList.remove('oculto');
  navegacion.classList.remove('oculto');
});

btnEnsamblar.addEventListener('click', () => {
  modo = 'ensamblar';
  inicio.classList.add('oculto');
  ensamblar.abrir(() => {
    modo = 'inicio';
    inicio.classList.remove('oculto');
  });
});

btnPreguntas.addEventListener('click', () => {
  modo = 'quiz';
  inicio.classList.add('oculto');
  abrirQuiz(() => {
    modo = 'inicio';
    inicio.classList.remove('oculto');
  });
});

btnMenu.addEventListener('click', () => {
  modo = 'inicio';
  deseleccionar();
  btnMenu.classList.add('oculto');
  navegacion.classList.add('oculto');
  inicio.classList.remove('oculto');
});

renderizador.domElement.addEventListener('pointerdown', (e) => {
  inicioX = e.clientX;
  inicioY = e.clientY;
});

renderizador.domElement.addEventListener('pointerup', (e) => {
  if (modo !== 'aprender') return;

  const movimiento = Math.hypot(e.clientX - inicioX, e.clientY - inicioY);
  if (movimiento > 6) return;

  puntero.x = (e.clientX / window.innerWidth) * 2 - 1;
  puntero.y = -(e.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(puntero, camara);
  const impactos = raycaster.intersectObjects(mallas);

  if (impactos.length > 0) {
    seleccionar(impactos[0].object.userData.indice);
  } else {
    deseleccionar();
  }
});

function animar() {
  controles.update();
  aprender.actualizar();
  ensamblar.actualizar();
 if (modo === 'aprender' || modo === 'ensamblar') renderizador.render(escena, camara);
  requestAnimationFrame(animar);
}
animar();

window.addEventListener('resize', () => {
  camara.aspect = window.innerWidth / window.innerHeight;
  camara.updateProjectionMatrix();
  ajustarCamara();
  renderizador.setSize(window.innerWidth, window.innerHeight);
});
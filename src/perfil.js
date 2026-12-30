import { sonido } from './sonido.js';

const CLAVE = 'smartboard3d-perfil';
const XP_POR_NIVEL = 700;

const inputNombre = document.querySelector('#perfil-nombre');
const inputCorreo = document.querySelector('#perfil-correo');
const formulario = document.querySelector('#registro');
const carne = document.querySelector('#carne');
const elAvatar = document.querySelector('#carne-avatar');
const elSaludo = document.querySelector('#carne-saludo');
const btnCambiar = document.querySelector('#btn-cambiar');
const elNivel = document.querySelector('#perfil-nivel');
const elMejor = document.querySelector('#perfil-mejor');
const elXp = document.querySelector('#perfil-xp');
const elProgreso = document.querySelector('#perfil-progreso');

function nuevoPerfil() {
  return { nombre: '', correo: '', avatar: '🚀', xp: 0, mejorPuntaje: 0, estrellas: [0, 0, 0], estrellasEnsamble: 0 };
}

function cargar() {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado) {
      return { ...nuevoPerfil(), ...JSON.parse(guardado) };
    }
  } catch (error) {
    console.warn('No se pudo leer el perfil', error);
  }
  return nuevoPerfil();
}

let perfil = cargar();

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(perfil));
  } catch (error) {
    console.warn('No se pudo guardar el perfil', error);
  }
}

function mostrar() {
  const nivel = Math.floor(perfil.xp / XP_POR_NIVEL) + 1;
  const xpEnNivel = perfil.xp % XP_POR_NIVEL;
  elNivel.textContent = `Nivel ${nivel}`;
  elMejor.textContent = `Mejor puntaje: ${perfil.mejorPuntaje}`;
  elXp.textContent = `${xpEnNivel} / ${XP_POR_NIVEL} XP`;
  elProgreso.style.width = `${(xpEnNivel / XP_POR_NIVEL) * 100}%`;
}

function sumarXp(puntaje) {
  const nivelAntes = Math.floor(perfil.xp / XP_POR_NIVEL) + 1;
  perfil.xp += puntaje;
  if (puntaje > perfil.mejorPuntaje) perfil.mejorPuntaje = puntaje;
  const nivelDespues = Math.floor(perfil.xp / XP_POR_NIVEL) + 1;
  return {
    xpGanado: puntaje,
    subioNivel: nivelDespues > nivelAntes,
    nivel: nivelDespues,
  };
}

// Suma XP por aprender, sin cambiar el mejor puntaje
export function sumarExperiencia(puntos) {
  perfil.xp += puntos;
  guardar();
  mostrar();
}

export function nombreJugador() {
  return perfil.nombre.trim() || 'Estudiante';
}

export function estrellasDe(indiceReto) {
  return perfil.estrellas[indiceReto] || 0;
}

export function retoDesbloqueado(indiceReto) {
  return indiceReto === 0 || estrellasDe(indiceReto - 1) >= 1;
}

export function registrarPartida(puntaje, indiceReto, estrellas) {
  const estabaAbierto = retoDesbloqueado(indiceReto + 1);
  const resultado = sumarXp(puntaje);

  if (estrellas > estrellasDe(indiceReto)) perfil.estrellas[indiceReto] = estrellas;
  guardar();
  mostrar();

  const existeSiguiente = indiceReto + 1 < perfil.estrellas.length;
  return {
    ...resultado,
    desbloqueo: existeSiguiente && !estabaAbierto && retoDesbloqueado(indiceReto + 1),
  };
}

export function registrarEnsamble(puntaje, estrellas) {
  const resultado = sumarXp(puntaje);

  if (estrellas > (perfil.estrellasEnsamble || 0)) perfil.estrellasEnsamble = estrellas;
  guardar();
  mostrar();

  return resultado;
}

// Muestra el formulario o el carné, según si ya hay un nombre
function mostrarCarne() {
  const registrado = perfil.nombre.trim() !== '';
  formulario.classList.toggle('oculto', registrado);
  carne.classList.toggle('oculto', !registrado);
  elAvatar.textContent = perfil.avatar;
  elSaludo.textContent = `¡Hola, ${perfil.nombre}!`;
}

formulario.addEventListener('submit', (e) => {
  e.preventDefault(); // evita que la página se recargue
  const nombre = inputNombre.value.trim();
  if (!nombre) return;
  perfil.nombre = nombre;
  perfil.correo = inputCorreo.value.trim();
  perfil.avatar = formulario.elements.avatar.value;
  guardar();
  mostrarCarne();
  sonido.victoria();
});

btnCambiar.addEventListener('click', () => {
  formulario.classList.remove('oculto');
  carne.classList.add('oculto');
});

inputNombre.value = perfil.nombre;
inputCorreo.value = perfil.correo;
formulario.elements.avatar.value = perfil.avatar;

mostrarCarne();
mostrar();
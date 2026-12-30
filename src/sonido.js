const CLAVE = 'smartboard3d-silencio';

let contexto = null;
let silenciado = false;

try {
  silenciado = localStorage.getItem(CLAVE) === '1';
} catch (error) {
  console.warn('No se pudo leer el ajuste de sonido', error);
}

function obtenerContexto() {
  if (!contexto) {
    const Motor = window.AudioContext || window.webkitAudioContext;
    if (!Motor) return null;
    contexto = new Motor();
  }
  if (contexto.state === 'suspended') contexto.resume();
  return contexto;
}

function desbloquear() {
  const c = obtenerContexto();
  if (!c) return;
  const buffer = c.createBuffer(1, 1, 22050);
  const fuente = c.createBufferSource();
  fuente.buffer = buffer;
  fuente.connect(c.destination);
  fuente.start(0);
}

['pointerup', 'touchend', 'click'].forEach((evento) => {
  document.addEventListener(evento, desbloquear, { once: true });
});

function tono(frecuencia, duracion, { tipo = 'sine', inicio = 0, volumen = 0.3 } = {}) {
  if (silenciado) return;

  const c = obtenerContexto();
  if (!c) return;
  const t0 = c.currentTime + inicio;

  const oscilador = c.createOscillator();
  const ganancia = c.createGain();

  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(frecuencia, t0);

  ganancia.gain.setValueAtTime(volumen, t0);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);

  oscilador.connect(ganancia);
  ganancia.connect(c.destination);

  oscilador.start(t0);
  oscilador.stop(t0 + duracion);
}

export const sonido = {
  clic: () => tono(600, 0.08, { tipo: 'triangle' }),
  entrar: () => {
    [392, 523, 784].forEach((f, i) => tono(f, 0.18, { tipo: 'triangle', inicio: i * 0.08 }));
  },
  acierto: () => {
    tono(660, 0.12);
    tono(880, 0.22, { inicio: 0.1 });
  },
  error: () => {
    tono(220, 0.25, { tipo: 'sawtooth', volumen: 0.2 });
    tono(165, 0.3, { tipo: 'sawtooth', volumen: 0.2, inicio: 0.15 });
  },
  victoria: () => {
    [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.25, { inicio: i * 0.12 }));
  },
  derrota: () => {
    [392, 330, 262].forEach((f, i) => tono(f, 0.3, { tipo: 'triangle', inicio: i * 0.18 }));
  },
  tic: () => tono(900, 0.05, { tipo: 'square', volumen: 0.1 }),
};

const btnSonido = document.querySelector('#btn-sonido');

function pintarBoton() {
  btnSonido.textContent = silenciado ? '🔇' : '🔊';
  btnSonido.setAttribute('aria-label', silenciado ? 'Activar sonido' : 'Silenciar');
}

btnSonido.addEventListener('click', () => {
  silenciado = !silenciado;
  try {
    localStorage.setItem(CLAVE, silenciado ? '1' : '0');
  } catch (error) {
    console.warn('No se pudo guardar el ajuste de sonido', error);
  }
  pintarBoton();
  sonido.clic();
});

document.addEventListener('click', (e) => {
  if (e.target.closest('#btn-sonido')) return;
  if (e.target.closest('#btn-aprender, #btn-ensamblar, #btn-preguntas')) sonido.entrar();
  else if (e.target.closest('button')) sonido.clic();
});

// ----- Música de fondo suave -----
const MELODIA = [262, 330, 392, 330, 220, 262, 330, 262, 175, 220, 262, 220, 196, 247, 294, 247];
let paso = 0;

setInterval(() => {
  // Solo suena después del primer toque y con la pestaña a la vista
  if (!contexto || contexto.state !== 'running' || document.hidden) return;
  tono(MELODIA[paso % MELODIA.length], 0.5, { volumen: 0.06 });
  paso += 1;
}, 400);

pintarBoton();
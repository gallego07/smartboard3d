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
    contexto = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (contexto.state === 'suspended') contexto.resume();
  return contexto;
}

function tono(frecuencia, duracion, { tipo = 'sine', inicio = 0, volumen = 0.15 } = {}) {
  if (silenciado) return;

  const c = obtenerContexto();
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
  acierto: () => {
    tono(660, 0.12);
    tono(880, 0.22, { inicio: 0.1 });
  },
  error: () => {
    tono(220, 0.25, { tipo: 'sawtooth', volumen: 0.1 });
    tono(165, 0.3, { tipo: 'sawtooth', volumen: 0.1, inicio: 0.15 });
  },
  victoria: () => {
    [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.25, { inicio: i * 0.12 }));
  },
  derrota: () => {
    [392, 330, 262].forEach((f, i) => tono(f, 0.3, { tipo: 'triangle', inicio: i * 0.18 }));
  },
  tic: () => tono(900, 0.05, { tipo: 'square', volumen: 0.06 }),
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
  if (e.target.closest('button')) sonido.clic();
});

pintarBoton();
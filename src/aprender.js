import * as THREE from 'three';
import { componentes } from './componentes.js';
import { sumarExperiencia } from './perfil.js';
import { sonido } from './sonido.js';

const CLAVE = 'smartboard3d-aprendidos';

// Por cada componente: qué pasa si falla, pregunta, respuesta correcta y dos falsas
const RETOS = {
  'Zócalo CPU': ['El computador no arranca y la pantalla queda negra.', '¿Qué se instala aquí?', 'El procesador', 'La memoria RAM', 'El disco duro'],
  'Ranuras RAM': ['Suele pitar y no muestra imagen.', 'Al apagar el PC, lo que había en la RAM…', 'Se borra', 'Queda guardado', 'Pasa a la pila'],
  Chipset: ['Fallan los puertos o la placa no arranca.', '¿Cuál es su trabajo?', 'Coordinar la comunicación', 'Guardar fotos', 'Enfriar el PC'],
  'Ranura PCIe': ['La tarjeta que pongas allí no se detecta.', '¿Qué conectarías aquí?', 'Una tarjeta gráfica', 'La pila', 'El botón de encendido'],
  'Conector 24 pines': ['No enciende nada.', '¿De dónde viene su energía?', 'De la fuente de poder', 'Del monitor', 'Del teclado'],
  'Puertos I/O': ['No funcionan el teclado, el mouse, la red o el audio.', '¿Cuál se conecta aquí?', 'Una memoria USB', 'El procesador', 'Un módulo RAM'],
  'Conectores SATA': ['El PC no encuentra el disco.', '¿Qué se conecta con SATA?', 'Un disco duro', 'Los parlantes', 'El ventilador'],
  'Ranura M.2': ['No se detecta el SSD.', '¿Qué va en esta ranura?', 'Un SSD', 'Una pila', 'Un lector de CD'],
  'Pila de la BIOS': ['Se desajustan la fecha y la hora.', '¿Qué mantiene con el PC apagado?', 'La hora y la configuración', 'Los juegos abiertos', 'La imagen'],
  'Energía CPU 8 pines': ['Encienden los ventiladores, pero no hay imagen.', '¿A quién alimenta?', 'Al procesador', 'Al disco duro', 'A los puertos USB'],
  VRM: ['El PC se apaga o se reinicia solo.', '¿Qué hace con el voltaje?', 'Lo regula y estabiliza', 'Lo guarda para después', 'Lo convierte en datos'],
  'Panel frontal': ['El botón de encendido de la caja no responde.', '¿Qué se conecta aquí?', 'Botones y luces de la caja', 'El monitor', 'La impresora'],
};

export function crearAprender({ camara, controles, mallas, chips }) {
  const panel = document.querySelector('#panel');
  const extra = document.createElement('div');
  extra.id = 'reto-pieza';
  panel.appendChild(extra);

  let aprendidos = [];
  try {
    aprendidos = JSON.parse(localStorage.getItem(CLAVE)) || [];
  } catch (error) {
    console.warn('No se pudo leer el avance', error);
  }

  const inicio = camara.position.clone();
  const destino = inicio.clone();
  const mirar = new THREE.Vector3();
  let moviendo = false;

  function marcar() {
    chips.forEach((chip, i) => chip.classList.toggle('aprendido', aprendidos.includes(componentes[i].nombre)));
  }

  function crear(etiqueta, texto, clase = '') {
    const elemento = document.createElement(etiqueta);
    elemento.textContent = texto;
    elemento.className = clase;
    extra.appendChild(elemento);
    return elemento;
  }

  function mostrar(i) {
    const { nombre } = componentes[i];
    const [falla, pregunta, ...opciones] = RETOS[nombre];
    const correcta = opciones[0];

    // Acerca la cámara a la pieza
    const alejar = Math.max(1, 0.8 / camara.aspect);
    mirar.copy(mallas[i].position);
    destino.set(mirar.x, 3.2 * alejar, mirar.z + 3.4 * alejar);
    moviendo = true;

    extra.innerHTML = '';
    crear('p', `⚠️ Si falla: ${falla}`, 'falla');
    crear('p', `🧠 ${pregunta}`);
    const respuesta = document.createElement('p');

    opciones.sort(() => Math.random() - 0.5).forEach((opcion) => {
      const boton = crear('button', opcion, 'opcion-pieza');
      boton.addEventListener('click', () => {
        if (opcion !== correcta) {
          boton.classList.add('mal');
          respuesta.textContent = 'Casi. Lee otra vez y vuelve a intentar.';
          sonido.error();
          return;
        }
        boton.classList.add('bien');
        sonido.acierto();
        if (!aprendidos.includes(nombre)) {
          aprendidos.push(nombre);
          sumarExperiencia(50);
          try {
            localStorage.setItem(CLAVE, JSON.stringify(aprendidos));
          } catch (error) {
            console.warn('No se pudo guardar el avance', error);
          }
          marcar();
        }
        respuesta.textContent = `¡Bien! Aprendidas: ${aprendidos.length} / ${componentes.length}`;
      });
    });
    extra.appendChild(respuesta);
  }

  // Vuelve a la vista general
  function salir() {
    destino.copy(inicio);
    mirar.set(0, 0, 0);
    moviendo = true;
  }

  // Mueve la cámara poco a poco
  function actualizar() {
    if (!moviendo) return;
    camara.position.lerp(destino, 0.08);
    controles.target.lerp(mirar, 0.08);
    if (camara.position.distanceTo(destino) < 0.02) moviendo = false;
  }

  marcar();
  return { mostrar, salir, actualizar };
}
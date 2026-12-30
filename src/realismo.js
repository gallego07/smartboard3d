import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Da reflejos al metal, como si la placa estuviera en una habitación iluminada
export function darAmbiente(renderizador, escena) {
  renderizador.toneMapping = THREE.ACESFilmicToneMapping;
  const generador = new THREE.PMREMGenerator(renderizador);
  escena.environment = generador.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.55;
  generador.dispose();
}

// Pinta la superficie de la placa: pistas, soldaduras, tornillos y letras
export function texturaPlaca() {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 1024;
  const p = lienzo.getContext('2d');
  p.fillStyle = '#0f4a35';
  p.fillRect(0, 0, 1024, 1024);

  // Números "al azar" que siempre salen iguales
  let semilla = 7;
  const azar = (max) => (semilla = (semilla * 16807) % 2147483647) % max;

  // Pistas de cobre en grupos paralelos
  p.strokeStyle = '#2c7a55';
  p.lineWidth = 2;
  for (let i = 0; i < 70; i++) {
    const x = azar(1024);
    const y = azar(1024);
    const largo = 40 + azar(160);
    const giro = azar(2) ? 1 : -1;
    for (let j = 0; j < 4; j++) {
      p.beginPath();
      p.moveTo(x, y + j * 7);
      p.lineTo(x + largo - j * 3, y + j * 7);
      p.lineTo(x + largo + 40 - j * 3, y + j * 7 + 40 * giro);
      p.stroke();
    }
  }
  // Puntos de soldadura
  for (let i = 0; i < 700; i++) {
    p.fillStyle = azar(3) ? '#8fae9c' : '#c9a54e';
    p.beginPath();
    p.arc(azar(1024), azar(1024), 2 + azar(2), 0, Math.PI * 2);
    p.fill();
  }
  // Condensadores y resistencias diminutos
  for (let i = 0; i < 260; i++) {
    const x = azar(1000);
    const y = azar(1000);
    p.fillStyle = '#d5d9de';
    p.fillRect(x, y, 14, 7);
    p.fillStyle = azar(2) ? '#8a6a45' : '#1c1f26';
    p.fillRect(x + 3, y, 8, 7);
  }
  // Huecos de los tornillos
  [[36, 36], [988, 36], [36, 988], [988, 988], [36, 512], [988, 512]].forEach(([x, y]) => {
    [[22, '#c9a54e'], [11, '#0b1730']].forEach(([r, color]) => {
      p.fillStyle = color;
      p.beginPath();
      p.arc(x, y, r, 0, Math.PI * 2);
      p.fill();
    });
  });
  p.fillStyle = '#e8f1ec';
  p.font = 'bold 26px sans-serif';
  p.fillText('SMARTBOARD 3D  REV 1.0', 90, 1000);

  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  return textura;
}
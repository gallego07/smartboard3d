import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Materiales
const DORADO = 0xe0b84c;
const METAL = 0xc7ced8;
const NEGRO = 0x171a21;

// Dibuja cada componente uniendo figuras pequeñas. La base queda en y = 0.
export function crearModelo(c) {
  const grupo = new THREE.Group();
  const [w, , d] = c.tamano;

  function poner(geometria, color, x, y, z) {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: color === METAL || color === DORADO ? 0.28 : 0.55,
      metalness: color === METAL || color === DORADO ? 0.95 : 0.1,
    });
    const malla = new THREE.Mesh(geometria, material);
    malla.position.set(x, y, z);
    malla.castShadow = true;
    malla.receiveShadow = true;
    grupo.add(malla);
    return malla;
  }
  // caja: ancho, alto, fondo, color, x, z, altura de la base
  const caja = (a, h, f, color, x = 0, z = 0, base = 0) =>
    poner(
      new RoundedBoxGeometry(a, h, f, 2, Math.min(a, h, f) * 0.18),
      color, x, base + h / 2, z
    );
  const cilindro = (r, h, color, x = 0, z = 0, base = 0) =>
    poner(new THREE.CylinderGeometry(r, r, h, 24), color, x, base + h / 2, z);
  // Repite algo n veces repartido entre -largo/2 y largo/2
  const fila = (n, largo, hacer) => {
    for (let i = 0; i < n; i++) hacer(-largo / 2 + (largo * i) / (n - 1), i);
  };

  const dibujos = {
    'Zócalo CPU': () => {
      caja(w, 0.1, d, 0xd8d2c4);
      caja(1.2, 0.05, 1.2, 0x3a3f4b, 0, 0, 0.1);
      fila(9, 1, (x) => fila(9, 1, (z) => caja(0.05, 0.04, 0.05, DORADO, x, z, 0.15)));
      // marco y palanca
      [-0.7, 0.7].forEach((x) => caja(0.1, 0.1, 1.5, METAL, x, 0, 0.1));
      [-0.7, 0.7].forEach((z) => caja(1.3, 0.1, 0.1, METAL, 0, z, 0.1));
      caja(0.05, 0.05, 1.5, METAL, 0.82, 0, 0.2);
      caja(0.2, 0.05, 0.05, METAL, 0.75, 0.75, 0.2);
    },
    'Ranuras RAM': () => {
      [-0.18, 0, 0.18].forEach((x, i) => {
        const color = i === 1 ? NEGRO : 0x2e8b57;
        caja(0.11, 0.2, 2.2, color, x);
        caja(0.03, 0.02, 2.1, DORADO, x, 0, 0.2);
        [-1.15, 1.15].forEach((z) => caja(0.13, 0.32, 0.1, 0xf2f2f2, x, z));
      });
    },
    Chipset: () => {
      caja(w, 0.08, d, NEGRO);
      caja(0.75, 0.05, 0.75, 0x6b7280, 0, 0, 0.08);
      // aletas del disipador
      fila(7, 0.62, (x) => caja(0.05, 0.2, 0.7, METAL, x, 0, 0.13));
    },
    'Ranura PCIe': () => {
      caja(w, 0.18, d, 0x6d2e63);
      caja(w - 0.3, 0.02, 0.07, NEGRO, 0.05, 0, 0.18);
      fila(30, w - 0.4, (x, i) => i !== 5 && caja(0.035, 0.02, 0.15, DORADO, x, 0, 0.185));
      caja(0.18, 0.28, 0.34, 0xf2f2f2, w / 2);
    },
    'Conector 24 pines': () => {
      caja(w, 0.34, d, 0xf1f1ec);
      [-0.09, 0.09].forEach((x) => fila(12, 1.2, (z) => caja(0.1, 0.02, 0.07, NEGRO, x, z, 0.34)));
      caja(0.08, 0.2, 0.4, 0xf1f1ec, w / 2 + 0.04, 0, 0.1);
    },
    'Puertos I/O': () => {
      caja(0.45, 0.78, d, METAL);
      const lado = -0.23;
      // USB azules, red y audio, mirando hacia afuera
      [0.1, 0.32].forEach((y) => caja(0.04, 0.13, 0.36, 0x1d4ed8, lado, -0.62, y));
      [0.1, 0.32].forEach((y) => caja(0.04, 0.13, 0.36, NEGRO, lado, -0.15, y));
      caja(0.04, 0.3, 0.34, NEGRO, lado, 0.3, 0.1);
      [0xf472b6, 0x84cc16, 0x38bdf8].forEach((color, i) => {
        const jack = cilindro(0.085, 0.05, color, lado, 0.68, 0.1 + i * 0.2);
        jack.rotation.z = Math.PI / 2;
      });
      // los mismos puertos se ven desde arriba
      [[-0.62, 0x1d4ed8], [-0.15, NEGRO], [0.3, 0xfacc15], [0.68, 0x84cc16]]
        .forEach(([z, color]) => caja(0.3, 0.03, 0.3, color, 0, z, 0.78));
    },
    'Conectores SATA': () => {
      [-0.22, 0.22].forEach((x) =>
        [-0.13, 0.13].forEach((z) => {
          caja(0.38, 0.18, 0.2, 0x3498db, x, z);
          caja(0.26, 0.02, 0.05, NEGRO, x, z, 0.18);
          caja(0.05, 0.02, 0.1, NEGRO, x + 0.105, z + 0.025, 0.182);
        })
      );
    },
    'Ranura M.2': () => {
      caja(0.14, 0.14, 0.34, NEGRO, -0.53);
      caja(1.04, 0.05, 0.26, 0x0f766e, 0.05, 0, 0.05);
      [-0.22, 0.12].forEach((x) => caja(0.24, 0.04, 0.18, NEGRO, x, 0, 0.1));
      caja(0.14, 0.02, 0.2, 0xf8fafc, 0.38, 0, 0.1);
      cilindro(0.07, 0.14, METAL, 0.58);
    },
    'Pila de la BIOS': () => {
      cilindro(0.27, 0.08, NEGRO);
      cilindro(0.23, 0.09, METAL, 0, 0, 0.08);
      cilindro(0.17, 0.01, 0xe5e7eb, 0, 0, 0.17);
      // signo +
      caja(0.14, 0.012, 0.035, NEGRO, 0, 0, 0.175);
      caja(0.035, 0.012, 0.14, NEGRO, 0, 0, 0.176);
      caja(0.12, 0.12, 0.1, METAL, 0, -0.27);
    },
    'Energía CPU 8 pines': () => {
      caja(w, 0.28, d, NEGRO);
      fila(4, 0.63, (x) =>
        [-0.08, 0.08].forEach((z) => {
          caja(0.14, 0.02, 0.12, 0xfacc15, x, z, 0.28);
          caja(0.06, 0.03, 0.05, NEGRO, x, z, 0.28);
        })
      );
    },
    VRM: () => {
      caja(w, 0.04, d, 0x334155);
      // bobinas y condensadores
      fila(4, 1.05, (x) => {
        caja(0.22, 0.2, 0.2, 0x4b5563, x, 0.08, 0.04);
        caja(0.12, 0.01, 0.1, 0x9ca3af, x, 0.08, 0.24);
      });
      fila(6, 1.2, (x) => {
        cilindro(0.085, 0.24, METAL, x, -0.12, 0.04);
        cilindro(0.06, 0.02, 0x8e6bbf, x, -0.12, 0.28);
      });
    },
    'Panel frontal': () => {
      caja(w, 0.06, d, NEGRO);
      const colores = [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6, 0xf8fafc];
      fila(5, 0.62, (x, i) =>
        [-0.09, 0.09].forEach((z) => {
          caja(0.1, 0.06, 0.1, colores[i], x, z, 0.06);
          caja(0.03, 0.2, 0.03, DORADO, x, z, 0.12);
        })
      );
    },
  };

  dibujos[c.nombre]();
  return unir(grupo);
}

// Junta las partes del mismo color en una sola, para que el juego vaya más fluido
function unir(grupo) {
  const porColor = new Map(); // lista de partes por cada color
  grupo.children.forEach((parte) => {
    const color = parte.material.color.getHex();
    if (!porColor.has(color)) porColor.set(color, []);
    porColor.get(color).push(parte);
  });

  const unido = new THREE.Group();
  porColor.forEach((partes) => {
    const figuras = partes.map((parte) => {
      parte.updateMatrix(); // calcula dónde está y cómo está girada
      const figura = parte.geometry.index ? parte.geometry.toNonIndexed() : parte.geometry.clone();
      return figura.applyMatrix4(parte.matrix); // la deja en su sitio
    });
    const malla = new THREE.Mesh(mergeGeometries(figuras), partes[0].material); // une todo
    malla.castShadow = true;
    malla.receiveShadow = true;
    unido.add(malla);
  });
  return unido;
}

// Enciende o apaga el brillo de todas las partes de un componente
export function iluminar(grupo, color) {
  grupo.traverse((parte) => parte.isMesh && parte.material.emissive.set(color));
}
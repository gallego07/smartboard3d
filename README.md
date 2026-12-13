# SMARTBOARD 3D

Juego educativo 3D para aprender los componentes de una tarjeta madre. Está pensado para usarse en una Smart Board táctil y corre directamente en el navegador, sin instalar nada.

**Jugar:** https://gallego07.github.io/smartboard3d/

## Modos de juego

- **Aprender:** explora una placa 3D con 12 componentes. Toca una pieza, o usa los botones Anterior y Siguiente, para ver su nombre y su función.
- **Ensamblar:** arrastra el nombre de cada componente hasta su lugar en la placa. Tienes 3 vidas y 120 segundos. Si te equivocas, el nombre vuelve a la bandeja.
- **Preguntas:** tres retos de dificultad creciente (Básico, Intermedio y Avanzado), con tiempo por pregunta, 3 vidas y puntaje. Cada reto otorga hasta 3 estrellas y desbloquea el siguiente.

Además incluye perfil del estudiante con nombre, XP y nivel (guardados en el navegador), efectos de sonido y botón para silenciarlos.

## Tecnologías

- JavaScript (ES modules)
- [Three.js](https://threejs.org/) para el 3D
- [Vite](https://vitejs.dev/) como herramienta de desarrollo y empaquetado
- GitHub Pages para la publicación

## Cómo ejecutarlo en tu computador

Requiere [Node.js](https://nodejs.org/) instalado.

```bash
npm install
npm run dev
```

Luego abre la dirección que muestra la terminal (normalmente http://localhost:5173/).

## Publicar una nueva versión

```bash
npm run deploy
```

## Estructura del proyecto

```
smartboard3d/
├── index.html         Pantallas del juego
├── vite.config.js     Configuración de Vite
├── public/            Archivos estáticos
└── src/
    ├── main.js        Escena 3D y modo Aprender
    ├── componentes.js Datos de los 12 componentes
    ├── ensamblar.js   Modo Ensamblar
    ├── quiz.js        Modo Preguntas (retos)
    ├── preguntas.js   Banco de preguntas
    ├── perfil.js      Perfil, XP, nivel y estrellas
    ├── sonido.js      Efectos de sonido
    └── style.css      Estilos
```

## Autoría

Proyecto desarrollado por [@gallego07](https://github.com/gallego07) como parte de un proyecto del SENA.
# Bom · Un paseo entre cerezos

Simulación 3D interactiva de un pasillo de cerezos coreanos en flor, inspirada en la fotografía de referencia. Toda la escena se genera proceduralmente con Three.js: no requiere modelos ni texturas externas.

## Ejecutar

```bash
npm install
npm run dev
```

Abre la dirección que indica Vite. Para generar la versión de producción:

```bash
npm run build
npm run preview
```

## Controles

- **Arrastrar:** mirar alrededor.
- **W A S D / flechas:** caminar; **Shift** acelera.
- **Rueda del ratón:** avanzar o retroceder.
- **Espacio:** iniciar o pausar el paseo automático.
- **R:** volver al inicio.
- **H:** ocultar o mostrar la interfaz.
- En pantallas táctiles, utiliza los botones **↑ / ↓** para caminar.

## Experiencia

- Vistas de paseo, aérea y detalle.
- Paseo automático y movimiento libre en primera persona.
- Cerezos, ramas, flores, sendero, cercos y bancos procedurales.
- Pétalos animados, intensidad regulable y brisa ajustable.
- Iluminación de alba, día y ocaso.
- Sonido ambiental generativo con viento y aves.
- Descarga de fotografías de la escena en PNG y modo de pantalla completa.
- Diseño adaptable a escritorio y dispositivos móviles.

## Estructura

- `src/scene.js`: renderizado, cámara, iluminación e interacción.
- `src/trees.js`: generación de troncos, ramas y floración.
- `src/landscape.js`: sendero, jardín, cercos y pétalos.
- `src/textures.js`: texturas procedurales.
- `src/audio.js`: paisaje sonoro generativo.
- `src/main.js`: controles de la interfaz.
- `src/style.css`: diseño visual y adaptación móvil.

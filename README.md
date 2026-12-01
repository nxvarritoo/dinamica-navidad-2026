# Dinámica navideña 2026

Portal único para las actividades de Navidad del equipo:

- Bingo musical navideño.
- El Precio Justo navideño.
- Acceso al Kahoot «¿Quién es más probable que…?».

Incluye un panel de presentador para crear equipos e integrantes, presentación a pantalla completa, desbloqueo secuencial de pruebas y puntuación en directo. El ranking se abre en una ventana independiente, se oculta durante Kahoot y permite una revelación final sorpresa.

Los datos de la dinámica se guardan en el navegador del presentador. Para mantener sincronizado el ranking, abre sus dos ventanas desde el mismo navegador y dispositivo.

## Ejecutar en local

```bash
npm install
npm run dev
```

La web queda disponible en `http://localhost:8080`.

## Comandos

- `npm run build`: genera la web estática completa en `dist/`.
- `npm test`: ejecuta las pruebas de El Precio Justo.
- `npm run check`: comprueba los tipos del bingo.
- `npm start`: sirve una compilación existente.

El proyecto usa rutas relativas, por lo que funciona tanto en un dominio raíz como en GitHub Pages bajo el nombre del repositorio.

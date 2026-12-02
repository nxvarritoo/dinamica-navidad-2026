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

## Conectar Firebase

La web funciona en modo local sin Firebase. Para compartir la biblioteca de canciones y la configuración del bingo entre dispositivos:

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/) y registra una aplicación Web.
2. Activa **Cloud Firestore** en modo producción.
3. En **Authentication → Sign-in method**, activa `Correo electrónico/contraseña`.
4. En **Authentication → Users**, crea manualmente el usuario administrador. La web no permite registrar usuarios nuevos.
5. En GitHub abre `Settings → Secrets and variables → Actions → Variables` y crea estas variables usando la configuración de tu aplicación Web:

   - `FIREBASE_API_KEY`
   - `FIREBASE_AUTH_DOMAIN`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_STORAGE_BUCKET`
   - `FIREBASE_MESSAGING_SENDER_ID`
   - `FIREBASE_APP_ID`

6. Copia el contenido de `firestore.rules` en **Firestore Database → Rules** y pulsa **Publish**. Estas reglas permiten lectura pública, pero exigen iniciar sesión para modificar canciones o ajustes.
7. Ejecuta de nuevo el workflow de GitHub Pages o sube un nuevo commit.
8. En la web abre **Control → Firebase**, inicia sesión con el administrador y modifica las canciones desde **Bingo → Biblioteca**.

La configuración web de Firebase identifica el proyecto, pero no concede por sí sola acceso de escritura. No guardes la contraseña del administrador en GitHub ni en archivos `.env`.

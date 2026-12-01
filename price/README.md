# El Precio Justo Navideño — versión sencilla

Juego presencial para proyectar productos, introducir las apuestas de los equipos y revelar el precio con una cuenta atrás. No hay usuarios, QR, red móvil ni backend.

## Arrancar

Requiere Node.js 18 o posterior.

```powershell
npm install
npm run dev
```

Abre:

- Juego: `http://localhost:4173/game`
- Administración: `http://localhost:4173/admin`

## Uso

1. En `/admin`, configura los equipos y añade, edita, elimina y ordena los productos.
2. Las imágenes se comprimen y los datos se guardan en `localStorage` del navegador.
3. Abre `/game` en el mismo navegador y activa pantalla completa.
4. Escribe el precio propuesto por cada equipo.
5. Pulsa **Revelar precio** para iniciar la cuenta atrás 3–2–1. La aplicación calcula automáticamente las diferencias, el ganador de la ronda y los puntos.
6. El marcador acumulado se actualiza tras cada revelación. Al finalizar aparece el podio.

La puntuación es: 5 puntos al más cercano, 3 al segundo y 1 al tercero. En caso de empate, los equipos empatados reciben los puntos de la misma posición. Se utiliza la diferencia absoluta respecto al precio real.

Atajos en la pantalla del juego:

- `←` / `→`: producto anterior/siguiente.
- `Intro` o `Espacio`: revelar precio.
- `F`: pantalla completa.

## Persistencia

Los equipos, productos, apuestas, puntos e imágenes permanecen en ese navegador. Si se borran los datos del navegador o se cambia de navegador/perfil, se perderán. Las tres imágenes demo están incluidas como archivos del proyecto.

## Pruebas

```powershell
npm test
```

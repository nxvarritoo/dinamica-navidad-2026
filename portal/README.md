# Portal de juegos de Navidad

Este portal añade una portada común sin modificar los dos proyectos originales.

## Arranque

En Windows, haz doble clic en `INICIAR.bat`. También puedes abrir una terminal en esta carpeta y ejecutar:

```bash
npm start
```

Después abre <http://localhost:8080>. El portal inicia automáticamente:

- Bingo navideño en el puerto `3001`.
- El precio justo en el puerto `3002`.
- La portada común en el puerto `8080`.

La primera ejecución puede tardar un poco porque instala las dependencias del Bingo. Los puertos pueden cambiarse con las variables `PORT`, `BINGO_PORT` y `PRICE_PORT`.

# Novena de Aguinaldos

Presentación web de los nueve días de la novena. Usa Vite, TypeScript y las API multimedia del navegador. El paquete de producción contiene las imágenes, los clips, la canción y las fuentes. Durante la presentación no requiere servicios externos.

## Ejecutar y desplegar

Usa Node.js 22 o posterior.

```sh
npm ci
npm run dev
```

Abre la dirección que imprime Vite. Para probar desde un televisor conectado a la misma red, abre en el televisor la dirección «Network» que muestra Vite.

```sh
npm run build
npm run preview
```

Publica **todo el contenido de `dist/`** en un servidor HTTP o HTTPS estático. Si utilizas una subcarpeta, abre su URL con la barra final. El servidor debe enviar los tipos MIME adecuados para MP4, MP3 y WOFF2 y permitir solicitudes por rangos para los medios. Para producción usa el servidor estático de tu elección. `npm run preview` sirve para verificar la compilación local.

## Publicar gratis en GitHub Pages

1. Crea un repositorio público en GitHub, por ejemplo `novena`.
2. Descomprime `novena-github-pages.zip` y sube su contenido a la raíz de la rama `main`. Deben quedar juntos `index.html`, `.nojekyll` y las carpetas `assets/` y `media/`.
3. En el repositorio, abre **Settings → Pages**. En **Source**, selecciona **Deploy from a branch**. Elige `main` y `/(root)`, y pulsa **Save**.
4. Cuando termine la publicación, abre en el televisor el enlace que muestra **Settings → Pages**, por ejemplo `https://TU-USUARIO.github.io/novena/`.

El ZIP contiene el sitio compilado. Para actualizarlo después de editar el proyecto, ejecuta `npm run build` y publica todo el contenido de `dist/` en la misma rama. La compilación incluye las fuentes y los medios de la presentación. Los enlaces de cierre abren YouTube.

[Guía oficial de publicación desde una rama](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Uso

Entre el 16 y el 24 de diciembre, la primera apertura de cada fecha selecciona el día correspondiente en Bogotá. Puedes cambiarlo. Fuera de esas fechas se selecciona el último día guardado o el primero si es tu primera visita. La selección manual del mismo día, la música y el volumen se recuerdan en este navegador.

**Comenzar** abre la portada. **Reanudar** recupera la última posición guardada para el día seleccionado en la fecha actual. Al terminar de recitar un gozo, pulsa Siguiente para cantar el estribillo en la misma diapositiva. Pulsa Siguiente de nuevo para avanzar en cualquier momento, incluso mientras suena la pista. Con la música desactivada, Siguiente avanza directamente y el texto del estribillo sigue visible. En un teléfono, gira a horizontal para ver la presentación. Volver a vertical pausa la música y el video.

| Acción | Teclado y control remoto |
| --- | --- |
| Configurar | Flechas o D-Pad para mover el foco. OK o Enter para seleccionar. En Volumen, izquierda y derecha ajustan el nivel. Tab también recorre los controles. |
| Siguiente | Derecha, Abajo, Espacio, Page Down o botón › |
| Anterior | Izquierda, Arriba, Page Up o botón ‹ |
| Portada / última | Home / End |
| Pantalla completa | F o el botón de pantalla completa |
| Regresar al menú | Esc o Atrás del control remoto. Si hay pantalla completa, la primera pulsación sale de ella y la siguiente regresa al menú. También está disponible el botón Menú. |
| Activar música bloqueada | OK o Enter ante el aviso de reproducción, o el botón Reproducir música |
| Navegación táctil | Flechas o deslizamiento horizontal sobre la diapositiva |

Al avanzar desde la oración de la familia aparece **Música para compartir**. Puedes elegir un mix con el cursor o con las flechas y OK. Los enlaces abren YouTube en el navegador y requieren Internet. Usa Atrás del navegador para regresar, o **Volver al menú** desde la pantalla de música.

## Contenido y recursos

- `material/` contiene las fuentes originales. La aplicación no las modifica ni las sirve.
- `src/deck.json` conserva los párrafos, las posiciones, los estilos y las referencias de las 29 diapositivas. `content.ts` construye la secuencia con las oraciones comunes y únicamente la meditación del día. El día IX utiliza las dos meditaciones consecutivas del original. Se paginan las meditaciones largas. El estribillo se reproduce en la misma diapositiva de cada gozo. No hay villancicos adicionales en el PowerPoint.
- Las ilustraciones de `public/assets/` provienen del PPTX. Se mantienen las composiciones 16:9 como referencia, la portada del pesebre, las bandas de ilustración, Noto Serif y la paleta crema, verde y dorada. El ancho disponible y el tamaño del texto se ajustan al dispositivo.
- Los clips 01 a 13 siguen el orden de los gozos. El clip 14 acompaña la oración para todos los días, el 16 la oración a la Virgen, el 17 la de san José y el 15 la de la familia y las meditaciones de los nueve días, que usan esa misma ilustración. Se reproducen en silencio dentro de su banda de ilustración con recorte proporcional central. La ilustración del PowerPoint funciona como respaldo. Los 17 derivados MP4 usan H.264 Main, 720 × 1080, 24 fps y carga progresiva.
- El estribillo usa la grabación completa de 18,7 segundos de `Ven-a-nuestras-almas.mp3`, copiada sin recodificación. La diapositiva se mantiene hasta que pulses Siguiente. Si avanzas durante el estribillo, la pista se detiene.
- `main.ts` coordina el estado. `view.ts` construye la diapositiva y `style.css` define la composición y el movimiento. `media.ts`, `display.ts`, `navigation.ts` y `settings.ts` controlan la reproducción, la pantalla, las entradas y la persistencia.

Si cambian los archivos fuente, puedes volver a generar los recursos en PowerShell desde la raíz. Para los videos debes tener FFmpeg disponible, incluido el binario opcional de npm para Windows x64.

```powershell
./scripts/extract-deck.ps1
./scripts/prepare-media.ps1
# Con otro binario de FFmpeg
./scripts/prepare-media.ps1 -FFmpeg ffmpeg
```

## Pruebas

```sh
npx playwright install chromium firefox webkit
npm run build
npm test
```

La suite sirve la compilación de producción y guarda las capturas en [qa/capturas](qa/capturas). Para consultar la matriz, los resultados y la validación pendiente en dispositivos físicos, abre [qa/validacion.md](qa/validacion.md).







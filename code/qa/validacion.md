# Validación

La suite Playwright se ejecuta contra `dist/` con Vite Preview. Las 22 pruebas pasaron. Las resoluciones de televisión se simularon en el navegador.

## Resultados funcionales

| Área | Verificación |
| --- | --- |
| Calendario y selección | Los nueve días se detectan con la hora de Bogotá, incluido el desfase cerca de medianoche. La selección manual funciona para cada día, incluyendo fuera del periodo. La fecha nueva vuelve a priorizar el día detectado. |
| Integridad y orden | La suite recorre los nueve días y compara el texto de cada sección, concatenando sus páginas cuando corresponde, con el contenido extraído del PPTX. Solo están las meditaciones elegidas. |
| Navegación | Flechas, Espacio, Page Up/Down, Home, End, botones y gestos. Configuración sin ratón, ajuste de volumen, códigos TV de OK/Atrás, teclas sostenidas y cambios rápidos. El cierre vuelve a mostrar el cursor, permite seleccionar los enlaces de YouTube y regresa al menú. |
| Pantalla y orientación | Entrada y salida de pantalla completa en Chromium, funcionamiento sin API de pantalla completa, pausa del clip en vertical y restauración de la diapositiva en horizontal. |
| Persistencia | Volumen y música tras recargar, reanudación y nuevo comienzo. |
| Medios | Estribillo en el mismo gozo, avance durante la pista con detención del audio, avance manual tras finalizar, un solo audio, opción de música desactivada, recuperación con OK tras bloqueo de reproducción, los 17 clips en sus diapositivas y respaldo por imagen si falla el video. FFmpeg decodificó los 18 derivados completos sin errores. |
| Motores | Suite principal en Chromium. Pruebas de navegación, foco y movimiento reducido en Firefox y WebKit. |

## Capturas y comprobaciones visuales

Cada carpeta contiene ocho capturas a la resolución indicada. Las comprobaciones recorren el día VII y miden los límites de texto, el tamaño mínimo de lectura, la proporción de las imágenes, el espacio respecto a los controles y la ausencia de scroll. Se inspeccionaron los dos [resúmenes visuales](resumen-1.jpg) [de la matriz](resumen-2.jpg), además de capturas individuales de las composiciones compactas, el [video de la oración](video-reproduciendo.jpg), el [video de la meditación](meditacion-video.jpg) y el [aviso de orientación](orientacion-390x844.jpg).

| Dispositivo | Resolución | Evidencia |
| --- | --- | --- |
| Smart TV 4K | 3840 × 2160 | [Capturas](capturas/tv-4k/) |
| Smart TV Full HD | 1920 × 1080 | [Capturas](capturas/tv-full-hd/) |
| Smart TV HD | 1280 × 720 | [Capturas](capturas/tv-hd/) |
| Monitor QHD | 2560 × 1440 | [Capturas](capturas/qhd/) |
| Computador Full HD | 1920 × 1080 | [Capturas](capturas/pc-full-hd/) |
| Portátil | 1366 × 768 | [Capturas](capturas/portatil/) |
| Tablet | 1024 × 768 | [Capturas](capturas/tablet/) |
| Celular horizontal | 844 × 390 | [Capturas](capturas/movil/) |
| Celular horizontal pequeño | 667 × 375 | [Capturas](capturas/movil-pequeno/) |
| Monitor ultrawide | 3440 × 1440 | [Capturas](capturas/ultrawide/) |

## Verificación pendiente en equipos físicos

- En Samsung Tizen, LG webOS, Android TV y Google TV, completar una novena con el control incluido. La captura de Atrás, la reproducción automática, la decodificación H.264 y la API de pantalla completa dependen del navegador y firmware del modelo.
- Validar por HDMI y en el navegador incorporado el recorte por overscan, la legibilidad a distancia, el audio y la fluidez de los clips. No se midió la tasa de cuadros en televisores físicos.
- En Safari de iPhone, comprobar el bloqueo de orientación, las políticas de reproducción y el volumen. Cuando el navegador reserva el volumen para el sistema, se ajusta con los botones de volumen del dispositivo. El aviso para girar funciona sin bloquear la orientación.





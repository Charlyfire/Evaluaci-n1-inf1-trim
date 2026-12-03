# Evaluación infantil para PDI · 3 años

Aplicación en español y autocontenida: abre `index.html` con Chrome o Edge. Incluye las imágenes de los objetos y los paisajes de día y noche. No requiere servidor ni conexión para las actividades. La lectura en voz alta depende de las voces disponibles en el dispositivo.

## Uso en el aula

1. Añade el alumnado (puedes usar códigos o iniciales) y selecciona un alumno.
2. Inicia la evaluación completa. Primero hay una actividad de familiarización sin nota.
3. Se proponen 36 actividades: cuatro por cada uno de nueve ítems. Las variantes mantienen cantidades, proporciones y número de opciones equivalentes por tipo de tarea; se aleatorizan dibujos, colores, orden y posición de respuesta.
4. Al acertar se avanza automáticamente. Un error produce un sonido suave. Tras dos errores se señala la solución como apoyo, se registra la necesidad de ayuda y se continúa.
5. Usa **Guardar y continuar otro día** para conservar la sesión. Al volver, pulsa **Retomar**: mantiene las mismas actividades, orden, respuestas, ayudas y estado de las cartas del memory.
6. En **Registro docente** se consultan notas, resúmenes de dificultades e historial de intentos. Se puede revisar la nota y añadir una observación docente. Los comentarios quedan vacíos cuando no se observan dificultades.
7. Descarga CSV para Excel, documento compatible con Word o copia JSON de seguridad. La copia JSON incluye una sesión pendiente y permite trasladarla al mismo juego en otro equipo.

### Guardar los resultados en una memoria USB

Conecta la memoria al equipo que ejecuta la aplicación (por ejemplo, el módulo OPS). En **Registro docente → Exportar resultados**, elige una tabla de notas o el CSV de evidencias:

- **Descargar** usa la descarga habitual del navegador.
- **Guardar como…** permite poner otro nombre y elegir el USB en el selector del sistema, si la unidad está montada y el navegador permite escribir en ella. Chrome y Edge de escritorio ofrecen esta opción en una página HTTPS compatible, salvo restricciones del equipo.
- Si no se puede abrir el selector, se inicia una descarga convencional. Busca el archivo en **Descargas** (o en la ubicación configurada en el navegador) y cópialo al USB.

Cancelar no inicia una descarga. La confirmación de guardado directo aparece después de que termine la escritura. Los informes se crean y guardan en el dispositivo, sin enviar los datos del alumnado. Las opciones de copia JSON, importación e impresión no cambian.

Las notas y controles docentes son visibles si la pantalla sigue proyectando. Guarda periódicamente una copia JSON: el almacenamiento del navegador puede borrarse. El archivo descargado con imágenes no incluye los registros del alumnado; usa el JSON para trasladarlos.

Para eliminar un alumno, selecciónalo en el inicio y pulsa **Eliminar alumno seleccionado**. La confirmación indica cuántos registros se eliminarán y si hay una sesión pendiente. Solo se borran ese alumno y sus datos; puedes cancelar y descargar antes una copia JSON.

## Ítems

- Grande y pequeño.
- Figuras geométricas.
- Muchos y pocos.
- Número 1: grafía y cantidad.
- Arriba/abajo y dentro/fuera.
- Cabe/no cabe.
- Día y noche.
- Imágenes iguales/diferentes.
- Memory y relaciones visuales.

## Cálculo de la nota

- Elección: **4** al acertar a la primera sin ayuda dirigida, **2** al acertar a la segunda, **1** cuando tras dos errores se ofrece la solución con apoyo.
- La repetición de la consigna o una adaptación de acceso no reduce los puntos. La ayuda dirigida limita la actividad a 2.
- Memory: todas las cartas empiezan **boca abajo** y se descubren al tocarlas. Se registran por separado la exploración, las oportunidades de recordar una pareja ya vista y los errores de recuerdo. Solo estos últimos penalizan: 0 errores → 4; 1 → 3; 2–3 → 2; 4 o más → 1. Tras 5 errores de recuerdo se muestran las parejas con apoyo y se continúa. Los registros antiguos conservan su cálculo basado en intentos, porque no contienen datos sobre qué cartas se habían visto.
- La nota del ítem es la media redondeada de cuatro actividades. Si alguna actividad obtiene menos de 4, la nota máxima es 3. Si se acierta a la primera en una o ninguna de las tareas de elección (con al menos dos tareas), la máxima es 2.
- Si faltan evidencias, queda **Pendiente**. El docente puede revisar la nota, conservando la nota automática y las evidencias.

Son notas orientativas de estas tareas; las variantes no constituyen una prueba psicométrica validada. Reconocer una posición no demuestra por sí solo situarse con el cuerpo; elegir día/noche no demuestra nombrar acciones. Hay tres complementos opcionales que se registran aparte de la nota PDI: posiciones con el propio cuerpo, comprobar un recipiente real y nombrar acciones de día/noche.

## Datos

Los nombres y resultados se guardan en el navegador, sin cuentas, analítica ni envío a servidores. No hay datos del alumnado en este repositorio. Usa códigos si compartes un dispositivo. Las exportaciones JSON contienen datos personales si has escrito nombres: guárdalas como documentación de aula.

## Comprobaciones automáticas

Requiere Node.js y Chromium:

```sh
npm ci
npx playwright install chromium
npm test
```

Para usar un Chromium ya instalado, define `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` con su ruta. Las pruebas usan alumnado ficticio y comprueban familiarización, límite de intentos, continuación tras recargar, las 36 tareas, puntuación del memory, comentarios y exportaciones.

Las pruebas de exportación cubren el flujo de guardado local y la descarga de respaldo. Para incluir Firefox sin selector, instala su navegador de Playwright y usa `PDI_TEST_FIREFOX=1`.

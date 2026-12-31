# Reglas de negocio

71 reglas en 26 grupos. El código las cita por su número (RN-xx): cualquier cambio de comportamiento empieza por cambiar la regla aquí.

## A. Rutina

- **RN-01** La rutina es un ciclo de días ordenados (Día 1 … Día N). Cada día tiene un nombre corto (Push, Pull, Legs…) que es lo que se ve en el calendario. "Día 4: Pull" es posición + nombre.
- **RN-02** Cada día tiene una lista ordenada de ejercicios con su configuración: series objetivo (1–10), rango de reps objetivo (mínimo–máximo, entre 1 y 100) peso base (0–1000 kg o su equivalente en lb; 0 = peso corporal) y unidad preferida (kg o lb; lb por defecto, que es como vienen los implementos del gym).
- **RN-03** Un ejercicio es único por nombre, sin distinguir mayúsculas ni espacios extra. El mismo ejercicio puede estar en varios días con configuración distinta, y su historial se lleva por separado en cada día (RN-12).
- **RN-04** Renombrar un ejercicio lo renombra en todos los días y en el historial (sirve para corregir errores de escritura). Quitar un ejercicio de un día no borra su historial.
- **RN-05** Eliminar un día sin sesiones lo borra. Un día con sesiones se archiva: sale del ciclo, pero sus sesiones siguen en el calendario.
- **RN-06** Si no hay rutina, la app ofrece una plantilla Push/Pull/Legs de 6 días (3 series de 8–12, peso base 0, en libras) para ajustarla.

## B. Inicio y calendario

- **RN-07** El día sugerido es el siguiente en el ciclo al día de la última sesión terminada. Si nunca has entrenado, es el Día 1. Si el día de la última sesión fue archivado, se toma el siguiente por posición.
- **RN-08** Puedes cambiar el día sugerido antes de empezar. Tocar "Iniciar" confirma el día.
- **RN-09** Solo hay una sesión en curso a la vez. Si al abrir la app hay una sin terminar, el botón dice "Continuar sesión".
- **RN-10** El calendario mensual muestra el nombre del día de rutina en cada fecha con sesión terminada y "Descanso" en cada fecha pasada sin sesión, contando desde la primera sesión. Antes de esa fecha y en el futuro no muestra nada.
- **RN-11** Tocar una fecha entrenada abre el resumen de esa sesión con la comparación de cada ejercicio.

## C. Sesión anterior y referencia

- **RN-12** La sesión anterior de un ejercicio es la última sesión terminada **del mismo día de rutina** en la que se hizo ese ejercicio. Si se saltó la última vez, se busca más atrás. Las fechas se muestran como día/mes (3/10).
- **RN-13** En el listado, cada ejercicio muestra su sesión anterior así: "26/11 · 3 series · 12–15 reps · 40 kg". Las reps van como rango mínimo–máximo; si el peso varió entre series, también va como rango. Sin historial se muestra "–".
- **RN-14** Las series planeadas de hoy son las de la sesión anterior, incluidas sus adicionales. Sin sesión anterior, son las series objetivo del día.
- **RN-15** En la serie n manda la meta de hoy para esa serie (RN-66), en grande y con el color del día de rutina, y debajo, más pequeño, la serie n de la sesión anterior: peso, reps y descanso. Sin meta, se muestra en grande la serie anterior; la primera vez, el rango objetivo. Si no existe (serie de más), se muestra "Sin datos para esta serie" y, en pequeño, la última serie de la sesión anterior.

## D. Registro de series

- **RN-16** El peso viene precargado, en la unidad preferida (RN-71), con el de la serie n anterior (con un disco más si toca subir, RN-66, o 10 % menos en descarga, RN-67); si no existe, con el de la última serie de hoy en ese ejercicio; si no, con la última serie de la sesión anterior; y si no, con el peso base. Los botones lo mueven de a 2.5 kg o de a 5 lb, y también se puede escribir.
- **RN-17** Las reps empiezan vacías y muestran como guía la meta de hoy para esa serie (RN-66). Con el campo vacío, "+" pone la meta y "−" la meta − 1. Sin sesión anterior, parten del mínimo del rango objetivo.
- **RN-18** Validación: peso entre 0 y 1000 kg (2204 lb); reps enteras entre 1 y 200.
- **RN-19** "Terminar serie" guarda la serie y arranca el descanso en un solo toque. En la última serie planeada, en vez de descanso abre la evaluación de sobrecarga (RN-28).
- **RN-20** Cualquier serie de hoy se puede corregir o borrar tocándola en la lista del ejercicio. Al borrar, las siguientes se renumeran.

## E. Descanso

- **RN-21** El cronómetro guarda el instante en que empezó y calcula la diferencia: sigue siendo exacto aunque se bloquee el teléfono o se cierre la app.
- **RN-22** Al tocar "Empezar serie n", el cronómetro para y el descanso se guarda, en segundos, en la serie que lo precedió.
- **RN-23** No se registra descanso entre series después de la última serie; lo que pasa entre ese momento y el siguiente ejercicio es el descanso entre ejercicios (RN-64). Si se termina un ejercicio durante un descanso entre series, ese descanso se descarta.
- **RN-24** Un descanso de más de 30 minutos se considera un olvido y se guarda sin dato.

## F. Sobrecarga progresiva

- **RN-25** Volumen de un ejercicio en una sesión = Σ peso × reps de todas sus series, calculado siempre en kg (RN-42).
- **RN-26** Hubo sobrecarga si el peso máximo de hoy supera al de la sesión anterior **o** si el volumen de hoy supera al anterior. Igualar no cuenta. Si en ambas sesiones todo fue a peso corporal (volumen 0), se comparan las reps totales.
- **RN-27** Sin sesión anterior no se evalúa: es la primera vez y queda como referencia.
- **RN-28** Al terminar la última serie planeada y después de cada serie adicional aparece un pop-up. Si hubo sobrecarga, dice qué criterio se cumplió. Si no, alerta y muestra cuánto volumen falta y cuántas reps se necesitan en una serie adicional. En ambos casos ofrece "Serie adicional" o "Siguiente ejercicio".
- **RN-29** Reps necesarias en la serie adicional = ⌊(volumen anterior − volumen de hoy) ÷ peso⌋ + 1, con el peso de la última serie. Con 180 kg faltantes y 40 kg salen 5 reps; con 160 kg también 5, porque 4 solo igualarían. A peso corporal: reps anteriores − reps de hoy + 1.
- **RN-30** "Serie adicional" arranca primero el descanso de la última serie y luego la serie adicional, que queda marcada como adicional.
- **RN-31** En el listado, un ejercicio terminado aparece en verde ("Completado") si hubo sobrecarga o fue la primera vez, y en ámbar ("Sin sobrecarga") si no. Con menos series de las planeadas lleva además la etiqueta "incompleto".
- **RN-32** "Ver sobrecarga" despliega la comparación serie a serie (anterior contra hoy, con la diferencia de peso y reps) y los totales de volumen y peso máximo.

## G. Cierres

- **RN-33** "Terminar ejercicio" con series pendientes pide confirmación ("te faltan N series"). Sin ninguna serie, el ejercicio vuelve a pendiente. Un ejercicio terminado se puede reabrir para agregarle series.
- **RN-34** "Terminar sesión" con ejercicios sin hacer pide confirmación indicando cuántos faltan. Una sesión sin ninguna serie se descarta: no aparece en el calendario ni avanza el ciclo.
- **RN-35** Al terminar la sesión, la app vuelve al inicio y la fecha de hoy aparece en el calendario con una animación.

## H. Datos y sincronización

- **RN-36** Todo cambio durante la sesión se guarda primero en el teléfono y se envía al servidor en orden. Si falla por red, se reintenta al recuperar conexión, al volver a la app y con espera creciente. El inicio muestra cuántos cambios faltan por sincronizar. Si el servidor rechaza un cambio por inválido, se descarta y queda anotado en Ajustes.
- **RN-37** El inicio, la rutina y los datos de la sesión anterior se guardan en el teléfono: la app abre y deja entrenar aunque no haya red o el servidor esté despertando.
- **RN-38** La fecha de una sesión es la fecha local del teléfono al empezarla. Si el servidor recibe una sesión nueva habiendo otra en curso, cierra la anterior: la finaliza si tiene series y la borra si está vacía. Desde Ajustes se exporta todo a JSON y se importa; importar reemplaza todo y pide confirmación. Además, cada lunes un proceso de GitHub guarda un respaldo en la rama `respaldos` del repositorio (ver el README).

## I. Unidades (kg y lb)

- **RN-39** Cada peso se registra en kg o en lb con un deslizador **kg | lb** junto al campo. Internamente se guarda en kg con precisión completa, junto con la unidad en que se registró (1 lb = 0.45359237 kg exactos), así nunca se pierde lo que se escribió.
- **RN-40** Al registrar, debajo del campo se ve la equivalencia en la otra unidad ("Son 43.1 kg"). Mover el deslizador convierte el número escrito (95 lb → 43.1 kg) y volver a la unidad original lo devuelve exacto (95 lb), sin errores de redondeo. Cada serie guarda su propia unidad, así que se puede cambiar de una serie a otra.
- **RN-41** Un desplegable ("Como se registró", "En kg", "En lb") decide cómo se ven todos los pesos: sesión anterior, referencia, series de hoy, listado, comparación, pop-up y resumen del calendario. La elección se recuerda y aplica en toda la app. En su unidad original el peso se muestra exacto; convertido, con un decimal. Un peso sumado en kg y lb (RN-69) no tiene una sola unidad de registro: "Como se registró" lo muestra como total en la unidad preferida (RN-71). Si un grupo de series mezcla unidades y se ve "como se registró", el resumen va en kg.
- **RN-42** La regla de sobrecarga (RN-25 a RN-29) compara siempre en kg, así que cambiar de unidad entre sesiones no altera el resultado: 45 lb (20.4 kg) supera a 20 kg. Los valores del pop-up (volumen, faltante y peso de la serie adicional) se muestran en la unidad elegida.

## J. Días con el mismo nombre

- **RN-43** Los días activos con el mismo nombre normalizado (por ejemplo, Día 1 "Push" y Día 4 "Push") son gemelos y se mantienen idénticos: agregar, quitar, reordenar o cambiar la configuración de un ejercicio (nombre, series, rango de reps o tiempo, peso base, formato) en uno se aplica a todos. El historial sigue siendo de cada día (RN-12). Para que dos días sean distintos, ponles nombres distintos ("Push A" y "Push B").

## K. Ejercicios por tiempo

- **RN-44** Cada ejercicio tiene un formato: Repeticiones (por defecto) o Tiempo, para plancha, cardio o cualquier ejercicio que se mida en segundos. El formato es del ejercicio en todo el catálogo, no solo de un día, y solo se puede cambiar mientras no tenga series registradas; si ya tiene historial, crea un ejercicio con otro nombre.
- **RN-45** En formato Tiempo, el objetivo (mínimo y máximo) y cada serie se registran en segundos, de 1 s a 10 h. Se escriben como 45 (segundos), 1:30 o 1,30 (minutos y segundos), y se muestran como "45 s" o "1:30". Al registrar hay un cronómetro opcional que llena el campo al detenerlo. El peso es opcional; sin peso, la serie se muestra como "sin peso".
- **RN-46** La regla de sobrecarga (RN-25 a RN-29) aplica igual, cambiando reps por segundos: sin peso se compara el tiempo total; con peso, el peso máximo o el volumen (peso × segundos). La serie adicional sugiere los segundos que faltan.

## L. Dropsets

- **RN-47** En una serie de un ejercicio por repeticiones, debajo de las reps está "+ Añadir dropset": agrega una bajada con su propio peso (con el deslizador kg | lb) y las reps que salieron, hecha justo después de la serie y sin descanso. Se pueden encadenar hasta 5 bajadas, y cada una debe llevar menos peso que la anterior (o que la serie, si es la primera); si no, la app lo marca y no deja guardar. Sin peso (peso corporal) no se ofrece. Las bajadas son parte de la serie: no cuentan como serie adicional, el descanso empieza después de la última bajada, y al tocar la serie se pueden corregir, agregar o quitar.
- **RN-48** Las bajadas suman al volumen (peso × reps) y a las reps totales de la serie, pero no al peso máximo. La serie adicional del pop-up se calcula con el peso de la serie, no el de la bajada. En los textos van seguidas de la serie, en la misma unidad: "100 lb × 10 → 80 × 8 → 60 × 6". El resumen dice cuántas series llevaron dropset ("· 1 dropset") y la comparación serie a serie muestra el cambio en reps de dropset ("−14 drop").
- **RN-49** Al añadir la bajada k de la serie n, el peso viene precargado con la bajada k de la serie n de la sesión anterior, y sus reps se muestran como guía. Si no existe (o no es menor que el peso previo), se sugiere un 20 % menos que el peso previo, redondeado hacia abajo al paso (2.5 kg o 5 lb): 100 lb → 80 lb, 40 kg → 30 kg.

## M. Ejercicios unilaterales

- **RN-50** Un ejercicio se puede marcar como Unilateral en Rutina (interruptor debajo del formato). Es del ejercicio en todo el catálogo, así que va igual en los días gemelos (RN-43). Cada serie se registra con dos lados, Izquierda y Derecha, cada uno con su peso (con el deslizador kg | lb) y sus reps o su tiempo; los dos son obligatorios. Una serie unilateral no lleva dropset. Se puede activar o desactivar en cualquier momento: las series ya guardadas quedan como se registraron, y una serie guardada con dos lados se corrige con dos lados.
- **RN-51** En la regla de sobrecarga, el volumen y las reps totales suman los dos lados, y el peso máximo es el mayor de los dos. La serie adicional del pop-up se calcula por lado: reps por lado = ⌊faltante ÷ (peso izquierdo + peso derecho)⌋ + 1, con los pesos de la última serie ("Con 20 lb en cada lado necesitas 8 reps por lado"). Sin peso, las reps que faltan se reparten entre los dos lados, redondeando hacia arriba. La comparación serie a serie compara el peso mayor y las reps de los dos lados juntos.
- **RN-52** Cada lado se precarga con el peso de ese mismo lado en la serie n de la sesión anterior (si esa serie fue de un solo lado, con su peso), y sus reps se muestran como guía. Al registrar, el peso de la derecha copia el de la izquierda hasta que lo cambies. Con el mismo peso en los dos lados la serie se muestra "20 lb × I 12 · D 10"; con pesos distintos, "I 20 lb × 12 · D 25 lb × 8". El resumen dice "reps por lado".

## N. Tiempo de entreno

- **RN-53** El tiempo de entreno va desde que tocas "Empezar" en el primer ejercicio hasta que terminas el último ejercicio ("Siguiente ejercicio" o "Terminar"). Si reabres un ejercicio, el final se mueve a cuando lo vuelvas a terminar; si terminas la sesión con un ejercicio en marcha, el final es ese momento. La lista de la sesión muestra el cronómetro, que corre mientras haya un ejercicio en marcha. Al terminar la sesión aparece "Sesión guardada · 1 h 05 min de entreno" y el resumen del calendario muestra "Entreno: 1 h 05 min". Las sesiones anteriores a esta función no tienen el dato.

## O. Peso corporal

- **RN-54** Se registra un peso corporal por fecha (la del teléfono), entre 20 y 400 kg, en kg o lb con el deslizador; −/+ mueven 0.1 kg o 0.2 lb. Guardar otra vez el mismo día lo reemplaza. Se registra desde el recordatorio (RN-58) o tocando cualquier día, hasta hoy, en el calendario del Perfil (RN-56), donde también se corrige o se borra (con dos toques). En el calendario del inicio, cada día con peso lleva un punto blanco, y al pie la franja "Tu peso" muestra el último peso del mes que se ve, una línea con sus registros y el cambio entre el primero y el último (en la unidad de la vista); tocarla abre el Perfil. El cambio frente al registro anterior va en color neutro. Se guarda primero en el teléfono, se envía con la cola (RN-36) y va en el respaldo.
- **RN-55** El recordatorio de los domingos pasó a ser configurable: ver RN-58.

## P. Perfil

- **RN-56** El ícono del brazo, arriba en el inicio, abre el Perfil. Tiene: altura (en cm, entre 100 y 250), peso actual con su cambio frente al anterior, IMC (RN-57), gráfica del peso, calendario de pesos y fotos, fotos de progreso (RN-59 a RN-60) y almacenamiento (RN-61). En el calendario del Perfil, cada día muestra su peso en pequeño y un punto ámbar si tiene fotos (con el número si son varias). Se puede tocar cualquier día hasta hoy para registrar, corregir o borrar el peso y para ver o agregar fotos de ese día.
- **RN-57** IMC = peso ÷ altura² (en metros), con el último peso registrado. Categorías de la OMS: bajo peso (menos de 18.5), normal (menos de 25), sobrepeso (menos de 30) y obesidad. Siempre va con la advertencia: el IMC solo usa peso y altura y no distingue músculo de grasa, así que con mucha masa muscular puede salir alto sin que signifique exceso de grasa. La gráfica muestra el peso en el tiempo (3 meses, 6 meses, 1 año o todo) en la unidad de la vista, con el cambio en el periodo, el mínimo y el máximo.

## Q. Recordatorios

- **RN-58** En Ajustes se configuran dos recordatorios, peso corporal y fotos de progreso, cada uno con frecuencia (Nunca, Cada semana, Cada 2 semanas o Cada mes) y día de la semana; por defecto, cada semana el domingo. Al abrir el inicio, el día elegido, toca si el último registro tiene al menos el periodo menos 2 días (un registro hecho un par de días antes cuenta para ese ciclo). Cualquier otro día toca solo si ya se pasó del periodo, es decir, si se perdió el día elegido. Sin ningún registro, toca el día elegido. Primero sale el del peso y luego el de las fotos. No aparecen con una sesión en curso, y "Ahora no" los pospone hasta el siguiente día elegido. El de fotos muestra tus últimas fotos de cada etiqueta para repetir la pose.

## R. Fotos de progreso

- **RN-59** "Agregar foto" abre el menú del iPhone (tomar foto, fototeca o archivos). Se pueden agregar varias a la vez, cada una con etiqueta opcional (Frente, Perfil, Espalda u Otra; se sugieren en ese orden) y una fecha (hoy, o el día tocado en el calendario). Antes de subirla, el teléfono la reduce a 1600 px por el lado mayor en JPEG (unos 120–400 KB) y hace una miniatura de 360 px. Se guardan en la base de datos. Subir necesita conexión: si falla, las fotos que faltan se quedan en pantalla para reintentar.
- **RN-60** Las fotos se agrupan por mes; tocar una la abre en grande para cambiarle la fecha o la etiqueta, guardarla en el teléfono o borrarla. "Comparar" pone dos fechas lado a lado con la misma etiqueta (por defecto, la primera y la última fecha y la etiqueta más usada), con el peso de cada fecha si se registró y el tiempo entre ambas. Las fotos solo se descargan con la API key (no hay enlaces públicos) y el teléfono las guarda en caché.
- **RN-61** El Perfil muestra cuánto ocupa la base de datos frente al límite del plan gratis de Neon (1 GB; se ajusta con APP_ALMACENAMIENTO_LIMITE_MB) y cuánto de eso son fotos. Desde el 95 %, el inicio y el Perfil muestran un aviso con "Liberar espacio".
- **RN-62** "Liberar espacio" lista las fotos por mes, marcando las primeras y las más recientes. Eliges meses; "Guardar en el teléfono" las pasa por el menú de compartir (Guardar en Fotos, Archivos, WhatsApp…) y después las borras de la app. Si intentas borrarlas sin haberlas guardado, la app lo advierte. Las fotos no van en el respaldo JSON, porque lo harían enorme, así que importar un respaldo no las toca.

## S. Vista general

- **RN-63** Debajo del calendario del inicio hay una vista general de 3 meses, 6 meses o 1 año: una columna por semana y un cuadro por día, pintado con el color del día de rutina que entrenaste. Dice cuántos entrenos hubo, cuántos por semana y cuántos de cada día de rutina. La elección del periodo se recuerda.

## T. Descanso entre ejercicios

- **RN-64** El descanso entre ejercicios se mide desde la última serie de un ejercicio hasta que tocas "Empezar" en otro, y se guarda con la primera serie que registres después (columna `serie.transicion_seg`). Más de 30 minutos cuenta como olvido y se guarda sin dato (como RN-24). Si vuelves a abrir el mismo ejercicio, ese descanso se descarta; si terminas un ejercicio sin registrar series, el reloj sigue corriendo. Se ve en cuatro sitios: en la lista de la sesión, una tarjeta con un anillo que se llena hasta lo que descansaste la vez pasada (3:00 si no hay dato) y se pone ámbar al pasarte, con el botón "Siguiente: X"; en la previa del siguiente ejercicio, una tarjeta compacta que avisa que se detiene al tocar "Empezar"; en cada ejercicio, "m:ss de descanso antes de empezarlo"; y en el resumen, el total y el promedio, comparados con la vez pasada.

## U. Widget del iPhone

- **RN-65** El widget de la pantalla de inicio muestra qué día de rutina toca (RN-07) y qué días de la semana entrenaste. Lee `GET /api/widget`, que es público porque un widget no puede guardar la API key de forma segura: cualquiera con el enlace puede verlo. Por eso solo devuelve los nombres de los días del ciclo, la posición del sugerido y, de las últimas 5 semanas, la fecha, el nombre y la posición de cada sesión terminada. Nunca pesos, reps, ejercicios, fotos, peso corporal ni identificadores. Todo lo demás de la API sigue pidiendo la clave.

## V. Progresión

- **RN-66** Antes de empezar un ejercicio, la app dice qué toca hoy usando doble progresión con la sesión anterior y el rango objetivo. El peso de trabajo es el mayor de la sesión anterior, y solo cuentan las series que fueron con él. Si en todas esas series llegaste al tope del rango (los dos lados, si es unilateral), toca subir un disco (2.5 kg o 5 lb, en la unidad en que se registró) y la meta vuelve al mínimo del rango: "105 lb × 8–12". Si no, mismo peso y una rep más por serie (5 s más por tiempo) sin pasar del tope: "40 lb × 11 · 11 · 10". A peso corporal (o sin peso) en el tope ya no se progresa con reps y la app sugiere agregar peso o subir el rango. Se ve en la pantalla previa (con el porqué), en la lista de la sesión ("Sube" o "Meta") y en cada serie ("Meta: 105 lb × 8"); el peso viene precargado con lo sugerido (RN-16) y la meta es la guía de reps (RN-17). Sin sesión anterior no hay sugerencia (RN-27).
- **RN-67** Si un ejercicio lleva 3 o más sesiones seguidas sin sobrecarga (contando hacia atrás desde la más reciente, hasta la primera que sí la tuvo o la primera vez), la lista lo marca en ámbar y la previa muestra un aviso con tres salidas: "Bajar 10 % hoy" (descarga: 10 % menos redondeado hacia abajo al paso, siempre al menos un paso menos, y la meta es el tope del rango; se puede quitar), "Cambiar ejercicio" (RN-68) o cambiar el rango de reps en Rutina.

## W. Cambiar un ejercicio en la sesión

- **RN-68** Antes de registrar series, un ejercicio de la sesión se puede hacer con otro solo por hoy (p. ej. si la máquina está ocupada): se elige del catálogo (menos los que ya están en la sesión) o se crea uno nuevo con su formato y si es unilateral. El sustituto usa las series objetivo, el rango y el peso base del original, y su sesión anterior es la del mismo día de rutina o, si nunca se hizo ahí, la más reciente en cualquier día (la previa dice en cuál). Las series quedan con el sustituto; la rutina no cambia y el historial del original sigue intacto (su próxima sesión anterior es la de antes). En la lista y en el resumen el sustituto va en el lugar del original con "en lugar de X". Mientras no tenga series se puede volver al original. Va en el respaldo.

## X. Pesos sumados en kg y lb

- **RN-69** Al registrar una serie (no unilateral), "+ Sumar otro peso" agrega otra parte al peso, cada una con su deslizador kg | lb (hasta 6 partes; p. ej. barra de 20 kg + discos de 25 lb). Debajo se ve el total en kg y en lb. La serie guarda el total en kg (para la regla de sobrecarga, RN-42) y el desglose tal como se escribió; la serie siempre se muestra como un solo total: "Como se registró", en la unidad preferida (RN-71: "69.1 lb × 10"), y en kg o lb, convertido. La serie siguiente y la próxima sesión vienen precargadas con ese total en una sola parte, en la unidad preferida y con un decimal, igual que la meta (66 lb + 5 kg = 77.02 lb se precarga como "77", y eso es lo que se guarda si no se toca; se pueden volver a sumar partes); al subir (RN-66) el disco de más va en la unidad de la primera parte. Al corregir una serie ya guardada se ven sus partes como se escribieron. Las bajadas del dropset se comparan con el total.

## Y. Pantalla

- **RN-70** Mientras haya una sesión en curso, la pantalla del teléfono no se apaga (Screen Wake Lock), en cualquier pantalla de la app. Se puede desactivar en Ajustes. En el iPhone necesita iOS 18.4 o más reciente para la app instalada en la pantalla de inicio; si iOS suelta el bloqueo al salir de la app, se vuelve a pedir al regresar o con el siguiente toque.

## Z. Unidad preferida

- **RN-71** En Ajustes se elige la unidad de peso preferida: libras (por defecto, porque en el gym los implementos casi siempre vienen en lb) o kilos. Se guarda en el teléfono. Todo campo de peso arranca en esa unidad: el peso de cada serie (los dos lados en unilaterales), las bajadas del dropset, el peso corporal y el peso base de un ejercicio nuevo. Si el peso precargado se registró en la otra unidad, se convierte como lo haría el deslizador (con un decimal, conservando el valor exacto: sin tocarlo, el peso es el mismo, y volver a su unidad lo muestra tal cual). En cada campo se puede cambiar la unidad para ese peso con el deslizador kg | lb (RN-39). El disco de más al subir (RN-66) va en la unidad en que se registró la vez pasada, que es la de los discos del gym. Las series ya guardadas no cambian y se siguen mostrando como se registraron (RN-41), salvo los pesos sumados (RN-69).

## AA. Modo demo

- **RN-72** Hay una demo pública para que alguien pruebe la app sin la API key: un segundo servidor con la misma imagen y el perfil `demo`. Usa una base H2 en memoria con datos de ejemplo inventados (rutina Push/Pull/Legs con unas 8 semanas de entrenos que siguen la doble progresión, pesos en kg y lb, un dropset, un ejercicio unilateral, uno por tiempo y el peso corporal de cada domingo), con fechas calculadas desde el día en que arranca: el último entreno fue ayer y hoy toca Push. En la demo no se pide clave y arriba de cada pantalla se avisa que los datos son de ejemplo. Lo que se registre se borra al reiniciarse el servidor. Para que la demo nunca toque datos reales, se niega a arrancar si su base no es H2 en memoria. El servidor real sigue pidiendo la clave; si tiene `APP_DEMO_URL`, la pantalla de la clave muestra "Probar la demo", que lleva a ese servidor. `GET /api/config` es público y solo dice si el servidor es la demo y esa dirección.

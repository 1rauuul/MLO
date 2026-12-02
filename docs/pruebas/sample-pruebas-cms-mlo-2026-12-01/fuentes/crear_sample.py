from pathlib import Path
import csv, hashlib, html, json, re, shutil, zipfile
from collections import Counter
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
CMS = Path('D:/devvv/MLO-content/mlo-teachers')
MLO = Path('D:/devvv/MLO/MLO-Ingenieria-software')
MEDIA = CMS/'evidencias/prueba-2026-11-30/media'
TYPES = {'order':'Ordenar','fill':'Completar','match':'Relacionar','crossword':'Crucigrama','mcq':'Opción múltiple'}
CMS_URL = 'https://mlo.1siete.tech'
APK_OLD = 'https://expo.dev/artifacts/eas/YrgMB5lVRkY8S0pQLmB4bPtAHpiwYMudcJpH7k7QGBQ.apk'

def save(rel, text):
    p=ROOT/rel; p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(text.rstrip()+'\n',encoding='utf-8-sig')

def jsonfile(rel, obj): save(rel,json.dumps(obj,ensure_ascii=False,indent=2))

def csvfile(rel, headers, rows):
    p=ROOT/rel; p.parent.mkdir(parents=True,exist_ok=True)
    with p.open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f); w.writerow(headers); w.writerows(rows)

def order(prompt, values, explanation):
    return {'type':'order','prompt':prompt,'instructions':'Coloca los elementos en el orden indicado por la consigna.','correct_order':values,'config':{},'explanation':explanation}

def fill(sentences, distractors, explanation):
    return {'type':'fill','prompt':'Completa las oraciones con los conceptos correctos.','instructions':'Marca en el editor como respuestas las palabras indicadas entre llaves dobles.','correct_order':[],'config':{'sentences':sentences,'bank':distractors},'explanation':explanation}

def match(pairs, explanation):
    return {'type':'match','prompt':'Relaciona cada concepto con su definición.','instructions':'Une cada elemento con una sola correspondencia correcta.','correct_order':[],'config':{'pairs':[{'left':a,'right':b} for a,b in pairs]},'explanation':explanation}

def cross(a,ca,b,cb, explanation):
    # Intersección real con una letra compartida y posiciones desde cero.
    common=next((i,j) for i,x in enumerate(a) for j,y in enumerate(b) if x==y)
    i,j=common
    entries=[{'word':a,'clue':ca,'row':j,'col':0,'direction':'across'}, {'word':b,'clue':cb,'row':0,'col':i,'direction':'down'}]
    return {'type':'crossword','prompt':'Resuelve el crucigrama de conceptos.','instructions':'Escribe las palabras en mayúsculas, sin espacios ni acentos.','correct_order':[],'config':{'crossword':{'rows':max(j+1,len(b),5),'cols':max(len(a),i+1,5),'entries':entries}},'explanation':explanation}

BD1=[
 order('Ordena el diseño de una tabla desde los requisitos hasta su registro de prueba.', ['Identificar los datos del libro','Definir columnas y tipos','Elegir la clave primaria','Crear la tabla','Insertar un libro de prueba'], 'Primero se identifica la información; después se estructura, se identifica y se prueba.'),
 order('Ordena la creación de tablas cuando Prestamo depende de Ejemplar y Ejemplar depende de Libro.', ['Crear Libro','Crear Ejemplar con referencia a Libro','Crear Prestamo con referencia a Ejemplar'], 'Una clave foránea requiere que la tabla referenciada exista primero.'),
 order('Ordena la eliminación de registros para respetar las referencias de este ejemplo.', ['Eliminar el préstamo del ejemplar','Eliminar el ejemplar del libro','Eliminar el libro'], 'Los registros dependientes se retiran antes que sus referencias cuando no hay borrado en cascada.'),
 fill(['Una {{fila}} representa un registro.','Una {{columna}} representa un atributo.'], ['pantalla','carpeta'], 'Fila es un registro y columna es un dato del mismo tipo.'),
 fill(['La clave {{primaria}} identifica de forma única un registro.','La clave {{foranea}} referencia una clave de otra tabla.'], ['visual','temporal'], 'Las claves permiten identificar y relacionar registros; se utiliza foranea sin acento como palabra de la actividad.'),
 fill(['Separar datos repetidos ayuda a la {{normalizacion}}.','La integridad {{referencial}} evita referencias inexistentes.'], ['animacion','decorativa'], 'La normalización reduce redundancia; la integridad referencial mantiene relaciones válidas.'),
 match([('Libro','Obra descrita por título e ISBN'),('Ejemplar','Copia física de un libro'),('Prestamo','Registro de entrega y devolución')], 'Una obra puede tener varias copias y cada préstamo corresponde a una copia.'),
 match([('Clave primaria','Identificador único del registro'),('Clave foránea','Referencia a otra tabla'),('Restricción NOT NULL','Obliga a proporcionar un valor')], 'Cada restricción cumple una función diferente de integridad.'),
 cross('TABLA','Estructura que agrupa registros','FILA','Registro horizontal de una tabla','TABLA y FILA comparten una letra en la cuadrícula.'),
 cross('CLAVE','Atributo identificador o de referencia','VALOR','Dato guardado en una celda','Una clave usa valores para identificar o relacionar registros.'),
]
BD2=[
 order('Ordena estas cláusulas según su posición en una consulta SELECT.', ['SELECT','FROM','WHERE','ORDER BY'], 'Esta es la sintaxis escrita de la consulta, no el orden lógico de procesamiento.'),
 order('Ordena la consulta que obtiene títulos con préstamos pendientes.', ['SELECT l.titulo','FROM Libro l','JOIN Ejemplar e ON e.libro_id = l.id','JOIN Prestamo p ON p.ejemplar_id = e.id','WHERE p.fecha_devolucion IS NULL'], 'Los JOIN conectan las claves y WHERE filtra los préstamos pendientes.'),
 order('Ordena una operación de préstamo confirmada correctamente.', ['BEGIN','INSERT INTO Prestamo','UPDATE Ejemplar SET disponible = 0','COMMIT'], 'La transacción agrupa los cambios y COMMIT los confirma juntos.'),
 fill(['{{SELECT}} indica las columnas que se recuperan.','{{FROM}} indica la tabla de origen.'], ['COMMIT','ROLLBACK'], 'SELECT define la proyección y FROM el origen de los registros.'),
 fill(['{{WHERE}} filtra los registros.','{{JOIN}} combina tablas relacionadas.'], ['BEGIN','DELETE'], 'WHERE aplica condiciones y JOIN combina filas según una relación.'),
 fill(['{{COMMIT}} confirma una transacción.','{{ROLLBACK}} revierte los cambios sin confirmar.'], ['ORDER','GROUP'], 'La confirmación y la reversión son salidas distintas de la transacción.'),
 match([('SELECT','Elegir columnas'),('WHERE','Aplicar una condición'),('ORDER BY','Ordenar el resultado')], 'Elegir, filtrar y ordenar son operaciones diferentes.'),
 match([('BEGIN','Iniciar una transacción'),('COMMIT','Confirmar sus cambios'),('ROLLBACK','Deshacer sus cambios pendientes')], 'Una operación completa termina confirmada o revertida.'),
 cross('JOIN','Operación que combina tablas','ORDEN','Secuencia aplicada al resultado','JOIN combina registros y ORDER BY permite darles un orden.'),
 cross('DATO','Unidad de información almacenada','TABLA','Conjunto organizado de registros','Los datos se organizan en tablas relacionadas.'),
]
UI1=[
 order('Ordena una jerarquía de lectura de lo general a lo particular.', ['Título del catálogo','Instrucción principal','Filtros de búsqueda','Lista de libros','Detalle de un libro'], 'La tarea comienza por el contexto y termina en información específica.'),
 order('Ordena la construcción de una pantalla desde los requisitos hasta su revisión.', ['Identificar la tarea del usuario','Esbozar la distribución','Aplicar tipografía y espaciado','Revisar la pantalla con una tarea'], 'El diseño parte de una tarea y se comprueba al terminar.'),
 order('Ordena la escala de encabezados de mayor a menor jerarquía.', ['Título de página','Título de sección','Título de tarjeta','Texto de apoyo'], 'La jerarquía visual debe reflejar la relación entre los contenidos.'),
 fill(['La {{jerarquia}} muestra qué información tiene prioridad.','El {{contraste}} ayuda a distinguir elementos.'], ['redundancia','azar'], 'Jerarquía y contraste ayudan a recorrer la pantalla.'),
 fill(['La {{alineacion}} conecta visualmente elementos relacionados.','El {{espaciado}} separa o agrupa contenido.'], ['duplicacion','ruido'], 'Alineación y distancia comunican relaciones sin añadir explicaciones.'),
 fill(['Un {{componente}} se puede reutilizar con reglas comunes.','Un {{estado}} muestra una situación del componente.'], ['archivo','servidor'], 'Un botón es un componente y puede tener estados normal, deshabilitado o de carga.'),
 match([('Título de página','Identifica el propósito de la pantalla'),('Texto de ayuda','Aclara una acción o campo'),('Botón principal','Permite realizar la tarea prioritaria')], 'El tamaño visual y la función deben apoyar la misma tarea.'),
 match([('Consistencia','Mismas reglas para elementos equivalentes'),('Proximidad','Agrupar elementos relacionados'),('Contraste','Distinguir información importante')], 'Las reglas visuales permiten reconocer relaciones y acciones.'),
 cross('COLOR','Recurso visual que distingue estados','ICONO','Símbolo que representa una acción','Un icono y un color deben tener significado comprensible.'),
 cross('TEXTO','Contenido escrito que comunica instrucciones','TITULO','Encabezado que identifica una sección','El título introduce y el texto desarrolla la información.'),
]
UI2=[
 order('Ordena el registro de un préstamo desde la entrada hasta la confirmación.', ['Seleccionar usuario','Seleccionar ejemplar disponible','Revisar los datos','Confirmar préstamo','Mostrar resultado'], 'La confirmación debe ocurrir después de revisar datos válidos.'),
 order('Ordena la corrección de un error de formulario.', ['Identificar el campo con error','Leer cómo corregirlo','Cambiar el dato','Volver a enviar'], 'Un mensaje útil indica dónde y cómo corregir el problema.'),
 order('Ordena una revisión de uso con teclado.', ['Entrar al formulario','Recorrer controles con Tab','Activar la acción con teclado','Comprobar el resultado'], 'La revisión comprueba navegación, activación y respuesta.'),
 fill(['El {{foco}} indica el control que recibe el teclado.','La tecla {{Tab}} recorre los controles.'], ['raton','brillo'], 'El foco visible permite saber dónde se ejecutará una acción.'),
 fill(['Una {{etiqueta}} identifica el dato solicitado.','Un mensaje de {{error}} explica un problema.'], ['imagen','adorno'], 'Las etiquetas permanecen visibles y los errores ayudan a corregir.'),
 fill(['El estado de {{carga}} indica una operación pendiente.','El estado de {{exito}} confirma que la tarea terminó.'], ['decoracion','silencio'], 'La interfaz debe informar tanto la espera como el resultado.'),
 match([('Campo vacío obligatorio','Solicitar el dato que falta'),('Ejemplar no disponible','Pedir seleccionar otro ejemplar'),('Envío correcto','Mostrar confirmación de préstamo')], 'El mensaje debe corresponder al problema o resultado concreto.'),
 match([('Foco visible','Saber qué control está activo'),('Etiqueta persistente','Reconocer qué dato se solicita'),('Mensaje junto al campo','Ubicar y corregir el error')], 'Cada recurso reduce una dificultad distinta durante la captura.'),
 cross('FOCO','Indicador del control activo','ERROR','Estado de un dato inválido','El foco debe seguir visible cuando se corrige un error.'),
 cross('CAMPO','Control donde se introduce un dato','CARGA','Estado mientras se procesa una operación','Campo y carga describen partes diferentes del formulario.'),
]

def mcq(prompt, answer, a,b,c, explanation):
    return {'type':'mcq','prompt':prompt,'options':[answer,a,b,c],'answer':0,'config':{},'explanation':explanation}

BDQ1=[
 ('¿Qué representa una fila?','Un registro','Una aplicación','Un archivo de video','Un servidor','Cada fila contiene los valores de un registro.'),
 ('¿Qué representa una columna?','Un atributo','Una pantalla completa','Un préstamo completo','Una base de datos','La columna almacena el mismo atributo en distintos registros.'),
 ('¿Para qué sirve una clave primaria?','Identificar un registro de forma única','Cambiar el color','Ordenar ventanas','Reproducir videos','La clave primaria distingue cada registro.'),
 ('¿Qué representa una clave foránea?','Una referencia a una clave de otra tabla','El nombre de una imagen','Un botón de salida','Un texto sin relación','La clave foránea conecta tablas.'),
 ('¿Cuál es la relación entre Libro y Ejemplar?','Un libro puede tener varios ejemplares','Cada ejemplar contiene muchos libros','Son la misma entidad','No pueden relacionarse','Libro describe la obra y Ejemplar una copia física.'),
 ('¿Qué evita la integridad referencial?','Referencias a registros inexistentes','Textos largos','Títulos repetidos en pantalla','El uso de imágenes','Las referencias deben apuntar a registros válidos.'),
 ('¿Qué mejora la normalización?','La organización de datos para reducir redundancia','El brillo de pantalla','El tamaño del APK','La velocidad del teclado','Separar entidades reduce duplicaciones y anomalías.'),
 ('¿Qué restricción exige proporcionar un valor?','NOT NULL','ORDER BY','JOIN','COMMIT','NOT NULL impide dejar el campo sin valor.'),
]
BDQ2=[
 ('¿Qué cláusula indica las columnas del resultado?','SELECT','WHERE','COMMIT','ROLLBACK','SELECT elige la proyección.'),
 ('¿Qué cláusula indica el origen de los datos?','FROM','ORDER BY','BEGIN','COMMIT','FROM indica la tabla de origen.'),
 ('¿Qué cláusula filtra registros?','WHERE','COMMIT','SELECT','BEGIN','WHERE aplica una condición.'),
 ('¿Qué operación combina tablas relacionadas?','JOIN','ROLLBACK','COMMIT','NOT NULL','JOIN conecta filas mediante condiciones.'),
 ('¿Qué cláusula ordena el resultado?','ORDER BY','FROM','BEGIN','ROLLBACK','ORDER BY especifica el orden de salida.'),
 ('¿Qué instrucción inicia una transacción?','BEGIN','COMMIT','SELECT','WHERE','BEGIN delimita el inicio de la transacción.'),
 ('¿Qué instrucción confirma cambios?','COMMIT','ROLLBACK','FROM','WHERE','COMMIT confirma la transacción.'),
 ('¿Qué instrucción revierte cambios pendientes?','ROLLBACK','COMMIT','JOIN','ORDER BY','ROLLBACK deshace cambios no confirmados.'),
]
UIQ1=[
 ('¿Qué debe comunicar el título de la pantalla?','El propósito principal','La contraseña','El ID interno del servidor','Un mensaje aleatorio','El título orienta la tarea.'),
 ('¿Qué permite la jerarquía visual?','Reconocer prioridades','Crear tablas SQL','Guardar contraseñas','Descargar el APK','La jerarquía guía la lectura.'),
 ('¿Qué logra la proximidad?','Agrupar elementos relacionados','Eliminar todos los espacios','Cambiar de cuenta','Reproducir un video','La distancia comunica relaciones.'),
 ('¿Qué recurso distingue información importante?','Contraste','Duplicación arbitraria','Texto invisible','Desorden','El contraste establece diferencias perceptibles.'),
 ('¿Qué significa consistencia?','Aplicar las mismas reglas a elementos equivalentes','Dar un color diferente a cada botón','Ocultar etiquetas','Cambiar la ubicación en cada pantalla','Los patrones comunes ayudan a reconocer funciones.'),
 ('¿Qué es un componente?','Un elemento reutilizable con reglas comunes','Una contraseña','Una tabla de préstamos','Un archivo del servidor','Un botón o campo puede reutilizarse.'),
 ('¿Qué debe destacar el botón principal?','La acción prioritaria de la tarea','Una acción secundaria aleatoria','El número de versión interno','Una decoración','La jerarquía apoya el objetivo del usuario.'),
 ('¿Qué ayuda a relacionar visualmente controles?','Alineación y espaciado coherentes','Etiquetas ocultas','Orden aleatorio','Contraste nulo','Las posiciones y distancias comunican agrupación.'),
]
UIQ2=[
 ('¿Qué indica el foco visible?','El control que recibe el teclado','El nivel de batería','El curso publicado','La velocidad de red','El foco localiza la interacción activa.'),
 ('¿Para qué sirve la etiqueta de un campo?','Identificar el dato solicitado','Sustituir toda validación','Ocultar los errores','Cambiar el idioma','Una etiqueta clara permanece asociada al campo.'),
 ('¿Qué mensaje ayuda a corregir un error?','Selecciona un ejemplar disponible','Error','Algo pasó','No funciona','El mensaje indica una acción concreta.'),
 ('¿Qué informa el estado de carga?','Una operación pendiente','Que terminó correctamente','Que el usuario salió','Que el curso no existe','La carga comunica espera.'),
 ('¿Qué debe ocurrir tras un envío correcto?','Mostrar una confirmación comprensible','Borrar la pantalla sin explicación','Repetir el error anterior','Desactivar la cuenta','El usuario debe reconocer el resultado.'),
 ('¿Qué tecla suele recorrer controles?','Tab','Bloq Mayús','Impr Pant','Esc siempre','Tab recorre el orden de foco.'),
 ('¿Qué conviene conservar tras una validación fallida?','Los datos válidos ya capturados','Solo el título','Nada','El código interno del servidor','Conservar datos reduce trabajo repetido.'),
 ('¿Qué se revisa al probar un formulario con teclado?','Navegación y activación de controles','Solo la fotografía de fondo','Solo la batería','El tamaño del escritorio','La tarea debe completarse con los controles disponibles.'),
]

BD_LESSONS=[
 ('1.1','De la biblioteca a las tablas', '''Una biblioteca necesita distinguir las obras de sus copias físicas. Libro describe una obra mediante título e ISBN; Ejemplar identifica cada copia con un código de inventario. Dos ejemplares del mismo libro comparten la obra, pero pueden tener disponibilidades diferentes.

Una tabla organiza registros en filas y atributos en columnas. En Libro, cada fila describe una obra y cada columna guarda un dato del mismo tipo. La clave primaria identifica cada registro sin depender de su posición.

Caso de trabajo: Libro 1 tiene el título Introducción a las bases de datos. Los ejemplares E001 y E002 apuntan al mismo libro. Registrar el título en cada préstamo repetiría información: conviene guardar la referencia al ejemplar y recuperar la obra a través de sus relaciones.

Tabla para insertar: Entidad | Identificador | Referencia. Libro | id | ninguna. Ejemplar | id | libro_id. Prestamo | id | ejemplar_id.

Síntesis: una fila es un registro, una columna es un atributo y una referencia conecta entidades distintas.''', 'BD-IMG01-modelo.png', None),
 ('1.2','Evitar duplicaciones y anomalías', '''Cuando los datos del libro se repiten en cada préstamo, corregir un título exige cambiar muchas filas. Si una queda sin actualizar, la biblioteca presenta información contradictoria. Esto es una anomalía de actualización.

Separar Libro, Ejemplar y Prestamo permite modificar los datos de una obra en un solo lugar. La clave primaria distingue cada registro. La clave foránea conserva la referencia al registro relacionado y la integridad referencial evita apuntar a un libro o ejemplar inexistente.

En un préstamo nuevo no se copia toda la ficha del libro: se registra el ejemplar y la información propia de la operación. Antes de eliminar una obra hay que revisar sus ejemplares y préstamos, respetando las restricciones definidas.

Comprobación: si cambia el título de Libro 1, sus dos ejemplares conservan la relación y muestran el título actualizado. La identificación de los ejemplares no cambia.

Síntesis: identifica entidades, separa sus atributos y utiliza referencias válidas.''', 'BD-IMG02-normalizacion.png','lr9p3YHVfJI'),
 ('2.1','Consultar préstamos con SELECT y JOIN', '''SELECT indica qué columnas queremos recuperar y FROM define la tabla de origen. WHERE filtra los registros; ORDER BY organiza la salida. El orden escrito de estas cláusulas no debe confundirse con el orden lógico con que el motor procesa la consulta.

Para mostrar el título de un préstamo se conectan Prestamo, Ejemplar y Libro. El primer JOIN relaciona el ejemplar con el préstamo; el segundo recupera los datos de la obra.

Consulta para insertar como código:
SELECT l.titulo, p.fecha_prestamo
FROM Prestamo p
JOIN Ejemplar e ON e.id = p.ejemplar_id
JOIN Libro l ON l.id = e.libro_id
WHERE p.fecha_devolucion IS NULL
ORDER BY p.fecha_prestamo;

Con los datos del archivo biblioteca.csv, la consulta debe mostrar Introducción a las bases de datos para el préstamo pendiente. Un préstamo con fecha de devolución queda fuera del filtro.

Síntesis: selecciona columnas, conecta claves y aplica una condición que corresponda a la pregunta.''',None,'0BstRqp6Svg'),
 ('2.2','Registrar operaciones completas y seguras', '''Registrar un préstamo implica guardar la operación y cambiar la disponibilidad del ejemplar. Si solo se guarda una de esas acciones, los datos quedan inconsistentes: puede aparecer un préstamo sin que el ejemplar deje de estar disponible.

Una transacción agrupa cambios que deben confirmarse juntos. BEGIN inicia el conjunto, COMMIT confirma y ROLLBACK revierte lo que aún no se ha confirmado. La aplicación debe comprobar primero que el ejemplar esté disponible.

Secuencia conceptual: iniciar la transacción, insertar el préstamo, actualizar el ejemplar y confirmar. Si una validación o escritura falla, se revierte el conjunto y se informa al usuario. Este paquete no requiere instalar un servidor SQL; la consulta y los datos se usan como contenido didáctico del CMS.

Comprobación: tras confirmar, el préstamo existe y el ejemplar está ocupado. Tras revertir una operación fallida, el ejemplar conserva su disponibilidad anterior.

Síntesis: una operación de negocio completa debe dejar un estado coherente.''',None,None),
]
UI_LESSONS=[
 ('1.1','Organizar una pantalla de catálogo', '''La tarea principal del catálogo de biblioteca es encontrar un libro y consultar si existen ejemplares disponibles. La pantalla debe mostrar primero su propósito, después las herramientas de búsqueda y finalmente los resultados.

El título Catálogo de libros orienta al usuario. Los filtros deben estar próximos entre sí y separados de las tarjetas de resultado. Cada tarjeta debe conservar un orden común: título, autor, disponibilidad y acción para ver el detalle.

Una acción principal debe distinguirse de las opciones secundarias. Si todas tienen el mismo peso, resulta difícil reconocer por dónde empezar. El espaciado, la alineación y el contraste permiten organizar la lectura sin añadir instrucciones extensas.

Caso de trabajo: un alumno busca bases de datos. Escribe la búsqueda, revisa los resultados y abre un libro disponible. Si no hay coincidencias, el estado vacío explica la situación y ofrece limpiar filtros.

Síntesis: prioriza la tarea, agrupa controles relacionados y mantén una estructura reconocible en los resultados.''','UI-IMG01-catalogo.png',None),
 ('1.2','Tipografía color y componentes consistentes', '''La jerarquía tipográfica expresa la relación entre página, sección y detalle. El título de página debe ser reconocible; los títulos de tarjeta deben compartir tamaño y peso; el texto de apoyo no debe competir con la información principal.

El color puede comunicar disponibilidad o estado, pero debe acompañarse de palabras o símbolos comprensibles. Una etiqueta Disponible evita depender únicamente de un punto verde. Los mensajes de error deben explicar qué ocurrió y cómo continuar.

Un componente reúne reglas reutilizables: un campo mantiene etiqueta, control y mensaje; una tarjeta conserva estructura y espaciado; un botón muestra sus estados normal, de carga o deshabilitado.

Comprobación: compara dos tarjetas del catálogo. Ambas deben colocar el título, la disponibilidad y la acción en posiciones coherentes. Los controles equivalentes deben responder de la misma manera.

Síntesis: reutilizar patrones ayuda a predecir cómo funciona cada pantalla.''',None,'_F4MTXXydWA'),
 ('2.1','Diseñar el formulario de préstamo', '''El formulario debe solicitar los datos que permiten registrar un préstamo: usuario y ejemplar disponible. Cada campo necesita una etiqueta clara. El marcador de posición puede ayudar con un ejemplo, pero no sustituye la etiqueta.

La validación debe conservar los datos válidos y señalar el campo que requiere corrección. Selecciona un ejemplar disponible comunica una acción concreta; Error no explica qué debe cambiar el usuario.

Al enviar, el estado de carga indica que la operación sigue pendiente. La interfaz debe evitar envíos duplicados y mostrar una confirmación cuando termine. Si ocurre un error de conexión, el usuario necesita saber que la operación no se completó o que debe comprobar su estado.

Recorrido: seleccionar usuario, seleccionar ejemplar, revisar la información y confirmar. El resultado esperado es una confirmación con los datos del préstamo.

Síntesis: etiquetas visibles, validación concreta y confirmación forman parte de la tarea.''','UI-IMG02-formulario.png','9KkbQIkJOu0'),
 ('2.2','Revisar interacción y accesibilidad', '''Una pantalla debe permitir localizar controles, entender sus nombres y completar la tarea con los medios disponibles. Al revisar con teclado, comprueba que el foco sea visible y siga un recorrido comprensible.

En el formulario de préstamo, Tab debe recorrer usuario, ejemplar y acción de confirmación. Los controles deben poder activarse con teclado cuando corresponda. Si falta un dato obligatorio, el mensaje debe identificar el campo y la corrección necesaria.

Prueba también el estado vacío del catálogo: busca un título inexistente y comprueba que la interfaz explique que no hay resultados. Después limpia los filtros y verifica que vuelva la lista.

En PC, revisa que el aumento de zoom no oculte acciones ni mensajes. En el teléfono, comprueba que el contenido pueda desplazarse y que el teclado no impida completar los campos.

Síntesis: evalúa tareas observables y registra el paso exacto donde aparece una dificultad.''',None,None),
]

COURSES=[
 {'key':'BD','folder':'03_curso_bases_de_datos','title':'SAMPLE Bases de datos relacionales aplicadas','description':'Modela una biblioteca, relaciona sus datos y practica consultas SQL con actividades guiadas.','units':[('Modelado e integridad de datos','Azul',['Modelo relacional y claves','Normalización']),('Consultas y operaciones SQL','Verde',['Consultas SQL','Transacciones'])],'banks':[BD1,BD2],'mcqs':[BDQ1,BDQ2],'lessons':BD_LESSONS,'new_questions':[
 [('¿Dónde conviene guardar el título de una obra?','En Libro','En cada préstamo','En la contraseña','En cada mensaje','El título pertenece a la obra.'),('¿Qué identifica una copia física?','El registro de Ejemplar','El color del botón','La posición de la tarjeta','El correo del maestro','Ejemplar representa cada copia.')],
 [('¿Qué condición selecciona préstamos pendientes?','fecha_devolucion IS NULL','fecha_devolucion = 0 siempre','titulo IS NULL','COMMIT IS NULL','La ausencia de fecha de devolución indica un préstamo pendiente en este ejemplo.'),('¿Qué hacer si falla la actualización del ejemplar?','Revertir la transacción','Confirmar solo el préstamo','Eliminar todo el catálogo','Ignorar el error','La reversión conserva la coherencia del conjunto.')]]},
 {'key':'UI','folder':'04_curso_diseno_ui','title':'SAMPLE Diseño de interfaces de usuario para escritorio','description':'Diseña el catálogo y el formulario de una biblioteca con jerarquía visual, componentes y criterios de accesibilidad.','units':[('Fundamentos visuales','Violeta',['Jerarquía y composición','Componentes y consistencia']),('Interacción y accesibilidad','Ámbar',['Formularios y estados','Evaluación de interfaces'])],'banks':[UI1,UI2],'mcqs':[UIQ1,UIQ2],'lessons':UI_LESSONS,'new_questions':[
 [('¿Qué debe conservar una tarjeta equivalente a otra?','La misma estructura visual','Una ubicación aleatoria para cada dato','Todos los colores distintos','La ausencia de título','La estructura común permite comparar resultados.'),('¿Qué ofrecer cuando no hay resultados?','Explicación y opción de limpiar filtros','Una pantalla vacía','Un botón sin nombre','Un error de contraseña','El estado vacío debe ayudar a continuar.')],
 [('¿Qué debe conservar el usuario al corregir un campo?','Los otros datos válidos','Solo el fondo de pantalla','Una sesión nueva','Un formulario vacío','La corrección no debe obligar a repetir trabajo válido.'),('¿Qué evidencia sirve para un problema de foco?','Una secuencia que muestre el recorrido con teclado','Solo el APK','Una lista de contraseñas','La imagen de un libro','La evidencia debe mostrar el comportamiento que falla.')]]},
]

def solution(x):
    if x['type']=='mcq': return x['options'][x['answer']]
    if x['type']=='order': return ' → '.join(x['correct_order'])
    if x['type']=='fill': return '; '.join(re.findall(r'\{\{(.*?)\}\}', ' '.join(x['config']['sentences'])))
    if x['type']=='match': return '; '.join(f"{a['left']} = {a['right']}" for a in x['config']['pairs'])
    return '; '.join(e['word'] for e in x['config']['crossword']['entries'])

def activity_text(x):
    out=[f"{x['id']} | {TYPES[x['type']]}",f"Enunciado: {x['prompt']}",f"Instrucciones: {x['instructions']}"]
    if x['type']=='order': out+=['Elementos en orden correcto:']+[f'{i}. {v}' for i,v in enumerate(x['correct_order'],1)]
    elif x['type']=='fill': out+=['Oraciones (las llaves dobles indican las palabras que debes marcar; no se pegan como llaves en el editor):']+x['config']['sentences']+['Palabras adicionales: '+', '.join(x['config']['bank'])]
    elif x['type']=='match': out+=['Pares correctos:']+[f"{z['left']} | {z['right']}" for z in x['config']['pairs']]
    elif x['type']=='crossword':
        c=x['config']['crossword']; out+=[f"Cuadrícula: {c['rows']} filas x {c['cols']} columnas. Posiciones del CMS desde 1."]
        out += [f"{z['word']} | Pista: {z['clue']} | Fila {z['row']+1} | Columna {z['col']+1} | {'Horizontal' if z['direction']=='across' else 'Vertical'}" for z in c['entries']]
    out += [f"Solución: {solution(x)}",f"Explicación final: {x['explanation']}"]
    return '\n'.join(out)

all_courses=[]; solution_rows=[]; video_rows=[]; image_rows=[]
for course in COURSES:
    folder=course['folder']; key=course['key']; lessons=[]; exercises=[]; examples=[]; questions=[]; evaluations=[]
    units=[]
    for ui,(name,color,topics) in enumerate(course['units'],1):
        units.append({'number':ui,'title':name,'color':color,'topics':[{'number':f'{ui}.{j}','title':t} for j,t in enumerate(topics,1)]})
    structure=[course['title'],'Descripción: '+course['description'],'Nivel: Fundamental','Cargar contenido base: DESACTIVADO','Grupos nuevos: '+key+' SAMPLE A y '+key+' SAMPLE B','Sustituye SAMPLE por la fecha o identificador de la ejecución para no mezclar pruebas.','']
    for u in units:
        structure += [f"Unidad {u['number']}: {u['title']} | Color {u['color']}"]+[f"Subtema {t['number']}: {t['title']}" for t in u['topics']]
    structure+=['','Destino: todas las lecciones principales, ejemplos, ejercicios y evaluaciones van al grupo A.','Bienvenida compartida: crear una lección adicional de bienvenida para A y B; B solo recibe esa bienvenida.','No copiar bancos ni evaluaciones a B. Esto permite comprobar el aislamiento.','Las actividades se concentran en 1.1 y 2.1. Los subtemas 1.2 y 2.2 tienen lección y no requieren un recorrido de diez actividades.']
    save(folder+'/01_estructura.txt','\n'.join(structure))
    for li,(topic,title,text,img,vid) in enumerate(course['lessons'],1):
        obj={'id':f'{key}-L{li:02}','topic':topic,'title':title,'text':text,'image':img,'video':f'https://www.youtube.com/watch?v={vid}' if vid else None}
        lessons.append(obj)
        content=[obj['id']+' | '+title,'Destino: grupo A, subtema '+topic,'','CONTENIDO PARA COPIAR','',text]
        if img:
            alt={'BD-IMG01-modelo.png':'Diagrama de relaciones entre Libro, Ejemplar y Prestamo.','BD-IMG02-normalizacion.png':'Comparación de datos repetidos y entidades separadas.','UI-IMG01-catalogo.png':'Catálogo de biblioteca con búsqueda y tarjetas de libros.','UI-IMG02-formulario.png':'Formulario de préstamo con validación junto al campo.'}[img]
            content += ['',f'Imagen: recursos/{img}','Texto alternativo: '+alt,'Pie de imagen: '+alt]
            image_rows.append([key,obj['id'],topic,img,alt,alt])
            (ROOT/folder/'recursos').mkdir(parents=True,exist_ok=True)
            shutil.copy2(MEDIA/img,ROOT/folder/'recursos'/img)
        if vid:
            content += ['', 'Video: '+obj['video'],'Título del bloque: '+title,'Después del video: escribe qué concepto del recurso se aplica al caso de la biblioteca.']
            video_rows.append([key,obj['id'],topic,title,obj['video'],'Comprobar reproducción y acceso desde MLO durante la prueba'])
        save(folder+f'/lecciones/{obj["id"]}.txt','\n'.join(content))
    welcome=f'Bienvenida al laboratorio de {"datos" if key=="BD" else "interfaces"}'
    save(folder+'/lecciones/BIENVENIDA_COMPARTIDA.txt',f'Título: {welcome}\nDestino: grupos A y B, subtema 1.1\n\nEn este laboratorio trabajarás con el caso de una biblioteca. Primero revisa las lecciones; después recorre los ejemplos y practica. Si encuentras una dificultad, anota el paso y consulta con tu docente. Antes de comenzar comprueba que estás en el curso y grupo correctos.\n\nControl de aislamiento: edita después una frase de una lección exclusiva de A. Esa frase no debe aparecer en B.')
    for bi,bank in enumerate(course['banks'],1):
        topic=f'{bi}.1'; prefix=f'{key}-{bi}'
        exercise_doc=[]; example_doc=[]
        for ai,base in enumerate(bank,1):
            x={**base,'id':f'{prefix}-E{ai:02}','topic':topic}
            exercises.append(x)
            ex={**base,'id':f'{prefix}-X{ai:02}','topic':topic,'title':f"{TYPES[base['type']]} en la biblioteca {bi}-{ai}",'steps':[
                {'text':'Identifica los datos de la consigna: '+base['prompt'],'why':'La solución debe responder a la tarea concreta.'},
                {'text':'Aplica la solución: '+solution(x),'why':base['explanation']},
                {'text':'Comprueba el resultado y explica la relación con la lección.','why':'Revisar cada elemento permite detectar respuestas intercambiadas o incompletas.'}], 'hints':['Revisa el concepto en la lección del mismo subtema.','Comprueba cada elemento antes de finalizar.']}
            examples.append(ex)
            guided='\nPasos de solución:\n'+'\n'.join(f"{i}. Qué debe hacer: {s['text']}\n   Por qué: {s['why']}" for i,s in enumerate(ex['steps'],1))+'\nAyudas: '+' | '.join(ex['hints'])
            if x['type']=='order':
                x['example']={'title':ex['title'],'steps':ex['steps'],'hints':ex['hints']}
                exercise_doc.append(activity_text(x)+'\nAñadir también un ejemplo resuelto: ACTIVADO\nTítulo del ejemplo: '+ex['title']+guided)
                example_doc.append('Título: '+ex['title']+'\nEste ejemplo de ordenar se crea VINCULADO al ejercicio '+x['id']+'. No crear una segunda actividad independiente. Usa el archivo de ejercicios, activa Añadir también un ejemplo resuelto y captura los siguientes pasos.\n'+activity_text(ex)+guided)
            else:
                exercise_doc.append(activity_text(x))
                example_doc.append('Título: '+ex['title']+'\nPublicación: SOLO COMO EJEMPLO\n'+activity_text(ex)+guided)
            solution_rows += [[key,topic,x['id'],'Ejercicio',TYPES[x['type']],solution(x)],[key,topic,ex['id'],'Ejemplo',TYPES[ex['type']],solution(ex)]]
        save(folder+f'/actividades/{prefix}_ejercicios.txt','\n\n'+'\n\n' .join(exercise_doc))
        save(folder+f'/actividades/{prefix}_ejemplos.txt','\n\n'.join(example_doc))
        qs=[]
        for qi,values in enumerate(course['mcqs'][bi-1],1):
            q=mcq(*values); q.update(id=f'{prefix}-P{qi:02}',topic=topic,origin='Solo agregar preguntas al banco')
            # Alternar posición de la respuesta correcta para comprobar selección y calificación.
            shift=(qi-1)%4; q['options']=q['options'][-shift:]+q['options'][:-shift] if shift else q['options']; q['answer']=shift
            qs.append(q)
        for qi,index in enumerate([0,3,6,8],9):
            q={**bank[index],'id':f'{prefix}-P{qi:02}','topic':topic,'origin':'Solo agregar preguntas al banco','options':bank[index]['correct_order'] if bank[index]['type']=='order' else [],'answer':0}
            qs.append(q)
        questions+=qs
        new=[]
        for ni,values in enumerate(course['new_questions'][bi-1],13):
            q=mcq(*values); q.update(id=f'{prefix}-P{ni:02}',topic=topic,origin='Crear desde evaluación y guardar también en banco'); new.append(q)
        questions+=new
        qtext=[]
        for q in qs+new:
            lines=[q['id']+' | '+TYPES[q['type']], 'Modo: '+q['origin'],'Enunciado: '+q['prompt']]
            if q['type']=='mcq': lines += [f"{chr(65+i)}. {v}" for i,v in enumerate(q['options'])]+['Marcar respuesta correcta: '+chr(65+q['answer'])]
            else: lines += [activity_text({**q,'instructions':q.get('instructions','Configura la actividad como se indica.')})]
            lines += ['Explicación: '+q['explanation']]
            qtext.append('\n'.join(lines)); solution_rows.append([key,topic,q['id'],'Pregunta',TYPES[q['type']],solution(q)])
        save(folder+f'/preguntas/{prefix}_banco_y_nuevas.txt','\n\n'.join(qtext))
        selected=[exercises[-10+i]['id'] for i in [0,1,3,4,6,7,8,9]]
        ev={'id':f'{prefix}-EV','topic':topic,'title':f"Evaluación de {course['units'][bi-1][0].lower()}",'description':'Resuelve preguntas y ejercicios sobre el caso de biblioteca. Revisa la retroalimentación al terminar.','bank_question_ids':[q['id'] for q in qs],'new_question_ids':[q['id'] for q in new],'exercise_ids':selected,'save_new_questions_to_bank':True}
        evaluations.append(ev)
        save(folder+f'/evaluaciones/{prefix}_evaluacion.txt',f"Título: {ev['title']}\nDescripción: {ev['description']}\nDestino: grupo A, subtema {topic}\nModo: Construir evaluación completa\n1. Seleccionar del banco: {', '.join(ev['bank_question_ids'])}\n2. Crear las dos preguntas nuevas: {', '.join(ev['new_question_ids'])}\n3. Activar Guardar también las nuevas preguntas en el banco.\n4. Seleccionar estos ocho ejercicios: {', '.join(selected)}\n5. Revisar y guardar.\n\nConjunto preparado: 14 preguntas y 8 ejercicios (dos de cada formato). La política del intento puede seleccionar 10 preguntas y 5 ejercicios; no confundir ese mínimo con el total preparado.\nResultado: evaluación completa creada y las dos preguntas nuevas aparecen también en el banco.\nComprobar la calificación con el archivo 05_soluciones/solucionario.csv. Los conjuntos aleatorios deben comprobarse con los reactivos efectivamente mostrados.")
    obj={k:v for k,v in course.items() if k not in ['banks','mcqs','lessons','new_questions']}
    obj.update(units=units,lessons=lessons,exercises=exercises,examples=examples,questions=questions,evaluations=evaluations)
    jsonfile(folder+'/contenido_referencia.json',obj); all_courses.append(obj)
csvfile('05_soluciones/solucionario.csv',['Curso','Subtema','ID','Clase','Formato','Respuesta correcta'],solution_rows)
csvfile('02_enlaces_y_recursos/videos.csv',['Curso','Leccion','Subtema','Titulo para el bloque','URL','Comprobacion'],video_rows)
csvfile('02_enlaces_y_recursos/imagenes.csv',['Curso','Leccion','Subtema','Archivo','Texto alternativo','Pie'],image_rows)
csvfile('03_curso_bases_de_datos/recursos/biblioteca.csv',['Entidad','ID','Dato principal','Referencia','Fecha prestamo','Fecha devolucion'],[
 ['Libro','1','Introducción a las bases de datos','','',''],['Libro','2','Diseño de interfaces','','',''],['Ejemplar','E001','Disponible: no','Libro 1','',''],['Ejemplar','E002','Disponible: sí','Libro 1','',''],['Ejemplar','E003','Disponible: sí','Libro 2','',''],['Prestamo','P001','Pendiente','Ejemplar E001','2026-12-01',''],['Prestamo','P002','Devuelto','Ejemplar E003','2026-11-20','2026-11-28']])

save('01_accesos/CREDENCIALES_PARA_COMPLETAR.txt', '''ACCESOS PARA LA RONDA DE PRUEBAS
Fecha de ejecución: ______________________________
Responsable: ____________________________________
URL del entorno confirmado: https://mlo.1siete.tech
Versión del CMS o identificador del despliegue: __________________________
URL de descarga del APK autorizado: ___________________________________
Versión del APK o identificador de compilación: _________________________

ADMINISTRADOR DEL CMS
Correo: _______________________________________________________________
Contraseña: ___________________________________________________________
Responsable del acceso y recuperación: _________________________________

MAESTRO DE PRUEBA
Nombre: _______________________________________________________________
Correo donde recibirá la invitación: ___________________________________
Contraseña creada por el maestro: ______________________________________

ALUMNO A
Nombre: ______________________ Usuario: ________________________________
Correo: _______________________________________________________________
Contraseña: ___________________________________________________________

ALUMNO B
Nombre: ______________________ Usuario: ________________________________
Correo: _______________________________________________________________
Contraseña: ___________________________________________________________

GRUPOS CREADOS DURANTE LA RONDA
BD A: _______________________ Código: _________________________________
BD B: _______________________ Código: _________________________________
UI A: _______________________ Código: _________________________________
UI B: _______________________ Código: _________________________________

El paquete se entrega con estos campos vacíos. Completa el acceso del administrador antes de la sesión. El administrador invita al maestro y el maestro crea su contraseña. Los alumnos se registran desde MLO. Los códigos de clase y enlaces de invitación se generan durante la prueba.
''')
save('02_enlaces_y_recursos/ENLACES.txt',f'''ENLACES DEL PAQUETE

CMS utilizado en las capturas: {CMS_URL}
Inicio de sesión: {CMS_URL}/login
Cursos: {CMS_URL}/mis-cursos
Grupos: {CMS_URL}/grupos
Contenido adicional: {CMS_URL}/contenido-extra
Administración de maestros: {CMS_URL}/admin/maestros

APK AUTORIZADO PARA ESTA RONDA
Pegar enlace confirmado: _______________________________________________
Versión o build confirmado: ____________________________________________

Referencia histórica del informe de migración, 27 de octubre de 2026:
APK: {APK_OLD}
Build: https://expo.dev/accounts/1raul/projects/MLO-Ingenieria-software/builds/200f1e6d-4b58-423c-b1fd-ff9a56a4fd2a
Estado comprobado el 30 de noviembre: este enlace histórico devuelve HTTP 404. No utilizarlo para instalar. Completa el enlace autorizado antes de entregar el paquete.

Videos:
BD claves y relaciones: https://www.youtube.com/watch?v=lr9p3YHVfJI
BD consultas JOIN: https://www.youtube.com/watch?v=0BstRqp6Svg
UI jerarquía visual: https://www.youtube.com/watch?v=_F4MTXXydWA
UI formularios: https://www.youtube.com/watch?v=9KkbQIkJOu0

Las guías están incluidas en 07_guias. Las imágenes originales se encuentran en recursos dentro de cada curso. videos.csv e imagenes.csv relacionan cada recurso con su lección.
''')

cases=[
 ('ACC-01','CMS','Administrador','Crear maestro y abrir invitación','Completar administrador y correo del maestro','La cuenta se registra; el maestro crea su contraseña e inicia sesión.'),
 ('ACC-02','CMS','Maestro','Recuperar contraseña y cerrar sesión','Acceso al correo','La recuperación permite entrar con la nueva contraseña y salir.'),
 ('CUR-01','CMS','Maestro','Crear ambos cursos y sus dos unidades','Archivos 01_estructura.txt','Cursos sin contenido base, dos unidades y cuatro subtemas por curso.'),
 ('GRP-01','CMS','Maestro','Crear grupos A y B por curso','Cursos creados','Cada grupo corresponde a su curso; registrar los códigos generados.'),
 ('LES-01','CMS','Maestro','Cargar las lecciones y bienvenida compartida','Archivos de lecciones','Cuatro lecciones principales en A y una bienvenida en A y B por curso.'),
 ('MED-01','CMS y MLO','Maestro y alumno','Insertar y abrir imágenes y videos','imagenes.csv y videos.csv','Imágenes con texto alternativo y pie; videos con título y reproducción comprobada.'),
 ('ACT-01','CMS','Maestro','Crear ejemplos y ejercicios de todos los formatos','Archivos de actividades','En 1.1 y 2.1 hay diez ejemplos y diez ejercicios, con al menos dos por formato.'),
 ('BAN-01','CMS','Maestro','Guardar preguntas sin evaluación','P01 a P12 de cada subtema activo','Doce preguntas en el banco sin crear una evaluación por esa operación.'),
 ('EVA-01','CMS','Maestro','Crear evaluación completa y guardar nuevas preguntas','Archivo de evaluación','Catorce preguntas y ocho ejercicios preparados; dos preguntas nuevas añadidas al banco.'),
 ('PUB-01','CMS','Maestro','Publicar grupos y registrar versión','Contenido guardado','Versión publicada disponible para el grupo; registrar errores si bloquea.'),
 ('ALU-01','MLO','Alumno A y B','Registrar cuentas y recuperar acceso','Correos disponibles y APK autorizado','Registro, acceso, recuperación y cierre de sesión funcionan.'),
 ('UNI-01','CMS y MLO','Alumno A','Unirse por invitación al grupo A de BD y por código al A de UI','Grupos publicados','Alumno y curso correctos en MLO; pertenencia visible en CMS.'),
 ('UNI-02','CMS y MLO','Alumno B','Unirse a los grupos B','Códigos de B','Solo recibe el contenido destinado a B. No mezclar cuentas.'),
 ('MLO-01','MLO','Alumno A','Abrir unidades, subtemas y lecciones','Incorporación y descarga','Contenido de la lección coincide con lo publicado.'),
 ('MLO-02','MLO','Alumno A','Recorrer diez ejemplos y diez ejercicios en cada subtema activo','Banco completo','Resolver con aciertos y errores; comprobar todos los formatos, reintento y explicación.'),
 ('MLO-03','MLO','Alumno A','Completar evaluaciones','Evaluaciones publicadas y solucionario','Resultados corresponden a los reactivos mostrados. Registrar calificación y avance.'),
 ('AIS-01','CMS y MLO','Maestro y alumnos','Editar una lección exclusiva de A y volver a publicar','Dos grupos por curso','A recibe el cambio; B conserva solo su bienvenida. Registrar versión y aviso de actualización.'),
 ('SYN-01','MLO','Alumno A','Cerrar y abrir; desconectar y volver a conectar','Contenido previamente descargado','Revisar persistencia y sincronización del avance; video de YouTube requiere internet.'),
 ('SYN-02','MLO','Alumno A','Entrar con la misma cuenta en otro equipo','Segundo dispositivo con versión autorizada','Verificar recuperación del avance sincronizado y pertenencias.'),
 ('NEG-01','CMS y MLO','Todos','Ejecutar los datos inválidos del archivo de negativos','Recursos negativos','Mensajes claros; no guardar contenido inválido ni perder datos válidos.'),
 ('UX-01','CMS y MLO','Todos','Usar teclado y zoom en PC; desplazamiento y teclado móvil','Dispositivos de la ronda','Acciones y mensajes accesibles; registrar cualquier bloqueo.'),
 ('ARC-01','CMS','Maestro','Archivar y restaurar recursos de la ronda','Contenido de prueba al finalizar','Comprobar estado y publicación necesarios sin afectar otros cursos.'),
]
csvfile('06_pruebas/casos.csv',['ID','Sistema','Rol','Accion','Precondicion','Resultado esperado'],cases)
csvfile('08_resultados/resultados.csv',['Caso','Ejecutor','Fecha','Version CMS','Version APK','Dispositivo o navegador','Obtenido','Estado','Evidencia','Incidencia'],[[x[0],'','','','','','','No ejecutado','',''] for x in cases])
csvfile('08_resultados/incidencias.csv',['ID','Caso','Titulo','Pasos','Esperado','Obtenido','Frecuencia','Impacto','Version','Dispositivo','Evidencia','Estado'],[])
save('06_pruebas/NEGATIVOS.txt','''PRUEBAS NEGATIVAS
1. Curso sin título: guardar debe mostrar el campo obligatorio.
2. Ejercicio sin solución o con relaciones incompletas: no debe publicarse como válido.
3. Completar sin palabras marcadas: corregir antes de guardar.
4. Crucigrama con letras distintas en una intersección: corregir la configuración.
5. Evaluación con 9 preguntas o 4 ejercicios: comprobar validación de mínimos.
6. Seleccionar recursos_negativos/formato-no-admitido.txt como imagen: debe rechazarse.
7. Pegar https://example.invalid/video en el bloque YouTube: debe rechazarse.
8. Usar un código de clase de 5 caracteres: debe indicarse que requiere 6.
9. Utilizar una invitación revocada de esta misma ronda: comprobar el mensaje.
10. Intentar unir al alumno a un segundo grupo del mismo curso: comprobar la restricción; sí debe poder pertenecer a cursos distintos.
11. Dejar campos de registro vacíos, repetir mal la contraseña y usar credenciales incorrectas.
12. Cortar internet durante la incorporación o actualización: registrar la respuesta y recuperación.

Para obtener la invitación revocada, créala y revócala dentro de esta ronda. No se distribuyen tokens antiguos como datos fijos.
''')
save('06_pruebas/recursos_negativos/formato-no-admitido.txt','Este archivo de texto no es una imagen. Se utiliza para comprobar el rechazo de un formato no admitido.')
save('08_resultados/evidencias/LEEME.txt','Guardar capturas o videos con el nombre CASO_CURSO_PASO_FECHA. Ejemplo: PUB-01_BD_confirmacion_2026-12-01.png. Registrar el nombre en resultados.csv. No capturar contraseñas ni códigos de recuperación.')

(ROOT/'07_guias').mkdir(parents=True,exist_ok=True)
for src,name in [(CMS/'evidencias/prueba-2026-11-30/guia-usuario-cms/guiaCMS.docx','guiaCMS.docx'),(MLO/'docs/pruebas/guia-usuario-mlo/guiaMLO.docx','guiaMLO.docx')]:
    shutil.copy2(src,ROOT/'07_guias'/name)

intro='''PAQUETE DE CONTENIDO PARA PRUEBAS CMS Y MLO
Ronda prevista: 1 de diciembre de 2026

INICIO
1. Completar 01_accesos/CREDENCIALES_PARA_COMPLETAR.txt, especialmente el administrador y el APK autorizado.
2. Abrir 02_enlaces_y_recursos/ENLACES.txt y comprobar el entorno y el APK.
3. Crear el maestro desde el administrador; el maestro crea su propia contraseña.
4. Cargar manualmente ambos cursos desde sus carpetas, sin incluir contenido base.
5. Ejecutar 06_pruebas/casos.csv y registrar resultados en 08_resultados.

CONTENIDO POR CURSO
- Dos unidades y cuatro subtemas.
- Cuatro lecciones principales para A y una bienvenida compartida para A y B.
- Dos imágenes y dos videos.
- Diez ejemplos y diez ejercicios en 1.1, y otros diez de cada clase en 2.1.
- Los ejemplos de ordenar se vinculan a su ejercicio mediante Añadir también un ejemplo resuelto. No se crean como ejemplos independientes. Por curso son 14 ejemplos independientes y 6 vinculados: 20 ejemplos en total.
- Cada banco de diez actividades tiene 3 ordenar, 3 completar, 2 relacionar y 2 crucigramas.
- Doce preguntas iniciales por subtema activo, con los cinco formatos de pregunta del editor.
- Dos evaluaciones, cada una con doce preguntas del banco y dos nuevas, más ocho ejercicios.
- Tras guardar las dos evaluaciones con sus preguntas nuevas, hay 28 preguntas de banco por curso.

Los archivos TXT se utilizan para copiar los campos en el CMS. Carga las actividades desde el archivo de ejercicios y después crea los ejemplos independientes del archivo de ejemplos; los seis ejemplos de ordenar ya quedaron vinculados a sus ejercicios. contenido_referencia.json es una referencia de datos para revisar el paquete; no es un formato de importación del CMS. No ejecutar consultas ni insertar filas directamente para completar el recorrido.

Los IDs BD-1-E01, por ejemplo, son etiquetas de este paquete. Anotar el título o enunciado correspondiente y los identificadores reales si se necesitan como evidencia.

En completar, las llaves dobles indican las palabras que deben marcarse como respuestas en el editor; no se pegan como llaves literales. En los crucigramas, los TXT muestran filas y columnas desde 1; el JSON utiliza índices desde 0.

Los videos son enlaces de YouTube; no se adjuntan archivos MP4. Sus metadatos respondieron correctamente en oEmbed el 30 de noviembre; debe comprobarse su reproducción durante la ronda. El login del CMS respondió HTTP 200. El enlace de APK histórico devuelve HTTP 404: sustituir por la compilación autorizada para la prueba.

Las guías explican operación del CMS y acceso inicial de MLO. Para ejercicios, evaluaciones, sincronización y aislamiento, seguir los casos y el solucionario.
'''
save('LEEME.txt',intro)

# Documento breve de entrega con espacios editables y enlaces clicables.
doc=Document(); sec=doc.sections[0]
sec.page_width=Inches(8.5); sec.page_height=Inches(11)
sec.top_margin=Inches(.65); sec.bottom_margin=Inches(.65); sec.left_margin=Inches(.75); sec.right_margin=Inches(.75)
for name in ['Normal','Title','Subtitle','Heading 1','Heading 2']:
    s=doc.styles[name]; s.font.name='Arial'; s.font.color.rgb=RGBColor(0,0,0)
    for b in list(s._element.iter(qn('w:pBdr'))): b.getparent().remove(b)
doc.styles['Normal'].font.size=Pt(11); doc.styles['Normal'].paragraph_format.space_after=Pt(8)
doc.styles['Title'].font.size=Pt(28); doc.styles['Title'].font.bold=True
doc.styles['Heading 1'].font.size=Pt(19); doc.styles['Heading 2'].font.size=Pt(13)
doc.core_properties.title='Paquete de contenido para pruebas de CMS y MLO'; doc.core_properties.author='MLO'
header=sec.header.paragraphs[0]; header.text='MLO  /  Recursos para el equipo de pruebas'; header.runs[0].font.size=Pt(8)
footer=sec.footer.paragraphs[0]; footer.alignment=WD_ALIGN_PARAGRAPH.RIGHT
footer.add_run('Pruebas del 1 de diciembre de 2026  |  ').font.size=Pt(8)
f=OxmlElement('w:fldSimple'); f.set(qn('w:instr'),'PAGE'); footer._p.append(f)
def dp(text): return doc.add_paragraph(text)
def dh(text): return doc.add_paragraph(text,'Heading 2')
def link(label,url):
    p=doc.add_paragraph(); p.add_run(label+' ')
    hyper=OxmlElement('w:hyperlink'); hyper.set(qn('r:id'),doc.part.relate_to(url,'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',is_external=True))
    r=OxmlElement('w:r'); pr=OxmlElement('w:rPr'); color=OxmlElement('w:color'); color.set(qn('w:val'),'1757A6'); pr.append(color); r.append(pr)
    t=OxmlElement('w:t'); t.text=url; r.append(t); hyper.append(r); p._p.append(hyper)

doc.add_paragraph('Contenido de ejemplo\npara probar CMS y MLO','Title')
dp('Ronda del 1 de diciembre de 2026')
dp('Este paquete contiene recursos para recrear dos cursos desde el CMS y comprobarlos en MLO. Incluye textos, imágenes, videos, actividades, preguntas, evaluaciones y soluciones. Completa los accesos antes de entregarlo al equipo.')
dh('Credenciales del administrador del CMS')
dp('Correo: _________________________________________________________')
dp('Contraseña: _____________________________________________________')
dp('Responsable del acceso: __________________________________________')
dh('Entorno y aplicación')
dp('URL confirmada del CMS: _________________________________________')
dp('Versión o despliegue del CMS: _____________________________________')
dp('Enlace del APK autorizado: ________________________________________')
dp('Versión o build del APK: __________________________________________')
dp('Los mismos campos y espacios para maestro, alumnos y grupos están en 01_accesos/CREDENCIALES_PARA_COMPLETAR.txt. Se entregan vacíos para que el responsable los complete.')
dh('Primeros pasos')
for i,t in enumerate(['Completa el administrador y confirma la versión del CMS y del APK.','El administrador invita al maestro; el maestro crea su contraseña.','Carga los dos cursos sin contenido base usando los archivos de cada carpeta.','Publica, registra alumnos y prueba la incorporación por enlace y por código.','Ejecuta casos.csv y registra resultados, incidencias y evidencias.'],1): dp(f'{i}. {t}')

doc.add_page_break(); doc.add_paragraph('Enlaces de acceso y multimedia','Heading 1')
link('CMS utilizado en las capturas',CMS_URL+'/login')
link('Administración de maestros',CMS_URL+'/admin/maestros')
link('Cursos',CMS_URL+'/mis-cursos')
link('Grupos',CMS_URL+'/grupos')
link('Contenido adicional',CMS_URL+'/contenido-extra')
dh('Videos para insertar en las lecciones')
for row in video_rows: link(row[0]+' '+row[3],row[4])
dh('Referencia histórica de descarga de MLO')
dp('El informe de migración del 27 de octubre registra el siguiente APK. La comprobación del 30 de noviembre devuelve HTTP 404: no utilizarlo para instalar. Pega el enlace autorizado en la primera página.')
link('APK histórico',APK_OLD)
dp('Las imágenes se adjuntan como PNG en recursos dentro de cada curso. imagenes.csv contiene su texto alternativo, pie y destino. Los videos se incorporan mediante URL de YouTube.')

doc.add_page_break(); doc.add_paragraph('Contenido incluido en cada curso','Heading 1')
for c in COURSES:
    dh(c['title'])
    for i,u in enumerate(c['units'],1): dp(f'Unidad {i}: {u[0]}. Subtemas: '+', '.join(u[2])+'.')
dh('Volumen de contenido por curso')
for t in ['Cuatro lecciones principales y una bienvenida compartida entre dos grupos.','Dos imágenes y dos videos, con su ubicación indicada.','Veinte ejemplos y veinte ejercicios: diez de cada clase en 1.1 y diez en 2.1.','En cada conjunto de diez hay tres ordenar, tres completar, dos relacionar y dos crucigramas.','Veinticuatro preguntas iniciales de banco y cuatro nuevas creadas desde las evaluaciones.','Dos evaluaciones completas, cada una con catorce preguntas y ocho ejercicios preparados.']:
    dp('• '+t)
dh('Cómo cargar las actividades')
dp('Los TXT indican cada campo, solución y explicación. Carga primero los ejercicios. En ordenar, activa Añadir también un ejemplo resuelto y utiliza los pasos adjuntos: son seis ejemplos vinculados por curso. Crea después los otros catorce con Solo como ejemplo, sin duplicar los ejercicios.')
dp('En completar, marca como respuesta las palabras entre llaves dobles. No pegues las llaves literalmente. Los crucigramas muestran coordenadas desde 1 en los TXT; el JSON usa índices desde 0.')
dp('Las preguntas P01 a P12 se guardan solo en el banco. P13 y P14 se crean al construir cada evaluación y se guardan también en el banco. El archivo de evaluación enumera la selección exacta.')
dp('El JSON sirve como referencia de datos; no es un archivo importable por el CMS. La carga de esta ronda se realiza desde la interfaz.')

doc.add_page_break(); doc.add_paragraph('Ejecución y resultados esperados','Heading 1')
dh('Comprobar distribución y aislamiento')
dp('Crea A y B para cada curso. A recibe las cuatro lecciones y todos los bancos; B recibe solo la bienvenida compartida. El alumno A se incorpora a A de ambos cursos y el alumno B a B de ambos cursos.')
dp('Publica una edición exclusiva de A. Comprueba que A la recibe y B no la muestra. Anota la versión y los avisos de actualización.')
dh('Comprobar la experiencia de MLO')
dp('Revisa lecciones y multimedia; recorre los diez ejemplos y los diez ejercicios de cada subtema activo, incluyendo aciertos y errores. Completa las evaluaciones y contrasta los reactivos mostrados con el solucionario.')
dp('El conjunto preparado de cada evaluación tiene catorce preguntas y ocho ejercicios. La política del intento puede seleccionar diez y cinco. Registra los reactivos que aparecieron; una selección aleatoria no garantiza mostrar todos los formatos en un solo intento.')
dp('Comprueba cierre y reapertura, pérdida y recuperación de internet, sincronización y acceso en otro dispositivo. Los videos de YouTube requieren conexión.')
dh('Registrar resultados')
dp('06_pruebas/casos.csv contiene los pasos generales y el resultado esperado. Completa 08_resultados/resultados.csv con Aprobado, Falló, Bloqueado o No ejecutado. Usa incidencias.csv para cada problema reproducible.')
dp('Guarda capturas y videos en evidencias con el ID del caso, curso y paso. Ejemplo: PUB-01_BD_confirmacion_2026-12-01.png. Anota el nombre del archivo en resultados.csv.')
dh('Comprobación antes de entregar')
for t in ['Administrador y correos de prueba disponibles.','URL del entorno y APK autorizado confirmados.','Paquete extraído y recursos accesibles.','Publicación comprobada en el entorno seleccionado.','Responsable y dispositivos asignados para cada caso.']:
    dp('☐ '+t)
doc.save(ROOT/'Entrega_sample_CMS_MLO.docx')

# Índice HTML local para leer el paquete sin instalar herramientas.
items=[]
for p in sorted(ROOT.rglob('*')):
    if p.is_file() and not any(x in p.parts for x in ('fuentes','revision')) and p.name!='ABRIR_PRIMERO.html':
        rel=p.relative_to(ROOT).as_posix(); items.append(f'<li><a href="{html.escape(rel)}">{html.escape(rel)}</a></li>')
save('ABRIR_PRIMERO.html','<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Recursos de pruebas CMS y MLO</title><style>body{font:17px/1.55 system-ui;max-width:1000px;margin:50px auto;padding:0 24px;color:#142538}h1,h2{line-height:1.2}a{color:#1757a6}li{margin:8px 0}pre{white-space:pre-wrap;background:#f2f5f8;padding:22px}</style><h1>Recursos para probar CMS y MLO</h1><p>Ronda del 1 de diciembre de 2026. Completa los accesos y confirma el APK antes de iniciar.</p><p><a href="Entrega_sample_CMS_MLO.docx">Documento de entrega con apartado para el administrador</a> · <a href="01_accesos/CREDENCIALES_PARA_COMPLETAR.txt">Completar accesos</a> · <a href="02_enlaces_y_recursos/ENLACES.txt">Enlaces</a></p><h2>Instrucciones</h2><pre>'+html.escape(intro)+'</pre><h2>Archivos del paquete</h2><ul>'+'\n'.join(items)+'</ul></html>')
jsonfile('fuentes/resumen.json',{'courses':[{ 'key':c['key'],'lessons':len(c['lessons'])+1,'examples':len(c['examples']),'exercises':len(c['exercises']),'questions':len(c['questions']),'evaluations':len(c['evaluations'])} for c in all_courses],'images':len(image_rows),'videos':len(video_rows),'cases':len(cases)})
print(json.dumps({'output':str(ROOT),'courses':2,'images':len(image_rows),'videos':len(video_rows),'cases':len(cases)},ensure_ascii=False))

from pathlib import Path
import hashlib
import json
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image

OUT = Path(__file__).resolve().parents[1]
EVID = OUT.parent
REF = Path('D:/devvv/MLO-content/mlo-teachers/evidencias/prueba-2026-11-30/guia-usuario-cms/guiaCMS.docx')
EXPECTED = '4b25cfd8b3b63390247e523c20419bd9745bf169301b928b7d843c1c01616b50'
assert hashlib.sha256(REF.read_bytes()).hexdigest() == EXPECTED
doc = Document(REF)
body = doc._element.body
for element in list(body):
    if element.tag != qn('w:sectPr'):
        body.remove(element)
for rid, rel in list(doc.part.rels.items()):
    if rel.reltype.endswith('/image') or rel.reltype.endswith('/hyperlink'):
        doc.part.drop_rel(rid)
for name in ('Normal','Title','Subtitle','Heading 1','Heading 2','Caption'):
    style = doc.styles[name]
    style.font.name = 'Arial'
    style.font.color.rgb = RGBColor(0,0,0)
doc.styles['Normal'].font.size = Pt(11)
sec = doc.sections[0]
sec.header.paragraphs[0].text = 'MLO  /  Guía de usuario para estudiantes'
sec.header.paragraphs[0].runs[0].font.size = Pt(8)
foot = sec.footer.paragraphs[0]
foot.clear()
foot.alignment = WD_ALIGN_PARAGRAPH.RIGHT
foot.add_run('Edición para pruebas  |  ').font.size = Pt(8)
for code, tail in [('PAGE',' de '),('NUMPAGES','')]:
    f = OxmlElement('w:fldSimple'); f.set(qn('w:instr'),code)
    r = OxmlElement('w:r'); t = OxmlElement('w:t'); t.text = '1'; r.append(t); f.append(r)
    foot._p.append(f)
    if tail: foot.add_run(tail).font.size = Pt(8)
doc.core_properties.title = 'Guía de usuario de MLO'
doc.core_properties.subject = 'Acceso de estudiantes e incorporación a un curso'
doc.core_properties.author = 'MLO'
doc.core_properties.keywords = 'MLO, estudiantes, registro, acceso, cursos, invitación'
figures = []
chapters = []

def p(text, lead=None):
    a = doc.add_paragraph()
    if lead: a.add_run(lead).bold = True
    a.add_run(text)
    return a

def h(text): return doc.add_paragraph(text,'Heading 2')

def steps(items):
    for i,item in enumerate(items,1):
        a = p(item, f'{i}. ')
        a.paragraph_format.space_after = Pt(5)

def result(text): p(text,'Resultado esperado. ')

def chapter(title):
    doc.add_page_break()
    n=len(chapters)+1
    a=doc.add_paragraph(f'{n}  {title}','Heading 1')
    b=OxmlElement('w:bookmarkStart'); b.set(qn('w:id'),str(n)); b.set(qn('w:name'),f'mlo_cap_{n}')
    e=OxmlElement('w:bookmarkEnd'); e.set(qn('w:id'),str(n)); a._p.insert(0,b); a._p.append(e)
    chapters.append(title)

def pictures(specs, caption, height=4.6):
    a=doc.add_paragraph(); a.alignment=WD_ALIGN_PARAGRAPH.CENTER
    a.paragraph_format.keep_with_next=True; a.paragraph_format.space_after=Pt(4)
    for i,(filename,crop) in enumerate(specs):
        if i: a.add_run('     ')
        path=EVID/filename
        with Image.open(path) as im: iw,ih=im.size
        l,t,r,b=crop or (0,0,iw,ih)
        w=min(3.15 if len(specs)>1 else 5.6,height*(r-l)/(b-t)); ht=w*(b-t)/(r-l)
        inline=a.add_run().add_picture(str(path),width=Inches(w),height=Inches(ht))
        fill=inline._inline.graphic.graphicData.pic.blipFill
        rect=OxmlElement('a:srcRect')
        for key,val in [('l',l/iw),('t',t/ih),('r',(iw-r)/iw),('b',(ih-b)/ih)]: rect.set(key,str(round(val*100000)))
        fill.insert(1,rect)
        inline._inline.docPr.set('descr',caption)
        inline._inline.docPr.set('title',caption)
        figures.append({'archivo':filename,'recorte':crop,'descripcion':caption})
    doc.add_paragraph(f'Figura {pictures.number}. {caption}','Caption')
    pictures.number+=1
pictures.number=1

def table(headers, rows, widths):
    t=doc.add_table(rows=1, cols=len(headers)); t.alignment=WD_TABLE_ALIGNMENT.CENTER; t.autofit=False
    for i,w in enumerate(widths): t.columns[i].width=Inches(w)
    for i,txt in enumerate(headers): t.rows[0].cells[i].text=txt
    for row in rows:
        for c,txt in zip(t.add_row().cells,row): c.text=txt
    for ri,row in enumerate(t.rows):
        pr=row._tr.get_or_add_trPr(); pr.append(OxmlElement('w:cantSplit'))
        if ri==0: pr.append(OxmlElement('w:tblHeader'))
        for ci,cell in enumerate(row.cells):
            cell.width=Inches(widths[ci])
            shade=OxmlElement('w:shd'); shade.set(qn('w:fill'),'203849' if ri==0 else ('F1F5F8' if ri%2 else 'FFFFFF')); cell._tc.get_or_add_tcPr().append(shade)
            for a in cell.paragraphs:
                a.paragraph_format.space_before=Pt(5); a.paragraph_format.space_after=Pt(5)
                for run in a.runs:
                    run.font.size=Pt(10); run.bold=ri==0
                    run.font.color.rgb=RGBColor(255,255,255) if ri==0 else RGBColor(0,0,0)
    return t

p('GUÍA PARA ESTUDIANTES').runs[0].font.size=Pt(10)
doc.add_paragraph('Guía de usuario\nde MLO','Title')
doc.add_paragraph('Primer acceso e incorporación a un curso','Subtitle')
p('Versión 1.0 para pruebas  |  30 de noviembre de 2026')
p('Esta guía te acompaña desde la creación de tu cuenta hasta comprobar que el curso de tu docente aparece en MLO. También explica cómo volver a entrar, recuperar tu contraseña y resolver los problemas más comunes al unirte.')
h('Recorrido recomendado')
steps(['Abre MLO con conexión a internet.','Crea tu cuenta o inicia sesión con tu usuario.','Comprueba tus datos en Perfil.','Abre la invitación del docente o escribe el código de su clase.','Confirma la incorporación y revisa el curso en Mis cursos.'])
h('Antes de comenzar')
p('Ten instalada la versión de MLO proporcionada por el responsable de las pruebas, acceso a tu correo y la invitación o el código enviado por tu docente. Realiza el registro, la recuperación y la incorporación con conexión a internet.')
p('Las pantallas ilustran los cursos de Bases de datos y Diseño UI de las pruebas. Usa tus propios datos y la invitación o el código que te corresponda; los que aparecen en las capturas son ejemplos del recorrido.')
p('El recorrido termina al comprobar la incorporación al curso. La lectura de lecciones, los ejemplos, los ejercicios y las evaluaciones se consultan en una siguiente parte de la guía.')

doc.add_page_break()
a=doc.add_paragraph('Índice'); a.runs[0].font.size=Pt(19); a.runs[0].bold=True
toc=doc.add_paragraph(); f=OxmlElement('w:fldSimple'); f.set(qn('w:instr'),'TOC \\o "1-1" \\h \\z \\u')
r=OxmlElement('w:r'); tt=OxmlElement('w:t'); tt.text='Actualizar índice'; r.append(tt); f.append(r); toc._p.append(f)

chapter('Preparar el acceso')
p('MLO es la aplicación del estudiante. Tu docente prepara los cursos y administra los grupos en el CMS. Para recibir su contenido debes incorporarte a la clase que te indique.')
table(['Concepto','Qué significa'],[
    ['Curso','La materia o contenido que estudiarás; aparece como una tarjeta en Mis cursos.'],
    ['Clase o grupo','El grupo del docente asociado a un curso. La aplicación usa el botón Unirme a una clase.'],
    ['Invitación','Enlace personal que permite aceptar la incorporación desde MLO.'],
    ['Código de clase','Código de seis caracteres que permite buscar y confirmar la clase.'],
],[1.45,5.55])
steps(['Abre MLO en tu teléfono.','Si aparece Iniciar sesión y no tienes cuenta, selecciona Crear cuenta. Si ya la tienes, sigue el capítulo 3.','Después de entrar, abre Cursos en la barra inferior.'])
pictures([('2026-11-30-registro-07-cursos.png',(0,100,1080,1700))], 'Mis cursos antes de incorporarse a una clase.',height=3.8)
p('El mensaje Aún no tienes cursos puede aparecer al entrar por primera vez. Solicita la invitación o el código a tu docente para continuar.')

chapter('Crear tu cuenta')
steps(['En Iniciar sesión, selecciona Crear cuenta.','Completa Nombre, Apellidos y Correo. Usa un correo al que puedas acceder.','Elige tu Usuario: entre 3 y 32 caracteres, con letras sin acentos, números, punto, guion o guion bajo, sin espacios. Guárdalo para iniciar sesión.','Escribe una Contraseña de entre 8 y 128 caracteres, con al menos una mayúscula, una minúscula, un número y un carácter especial.','Repite la contraseña en Confirmar contraseña. Revisa que todos los requisitos estén marcados.','Desplázate hacia abajo y pulsa Crear cuenta. Espera a que termine el registro.'])
pictures([('2026-11-30-registro-02-datos-correctos.png',(0,100,1080,1550)),('2026-11-30-registro-04-resultado.png',(0,1050,1080,2330))], 'Registro de datos personales a la izquierda y confirmación de contraseña a la derecha.',height=3.7)
result('MLO abre la sesión y muestra tu nombre. Puedes revisar tu usuario y correo en Perfil; la lista de cursos puede estar todavía vacía.')
p('Si el correo o el usuario ya está registrado, inicia sesión con esa cuenta. Si un campo tiene error, corrígelo y vuelve a seleccionar Crear cuenta.')

chapter('Iniciar y cerrar sesión')
steps(['Abre MLO y localiza Iniciar sesión. Si estás en el registro, toca Iniciar sesión en la parte superior.','Escribe el Usuario que elegiste al registrarte y tu Contraseña. El campo de acceso solicita el usuario.','Pulsa Entrar y espera a que se muestre Cursos con tu nombre.'])
pictures([('2026-11-30-sesion-02-login-tras-salir.png',(0,350,1080,2150))], 'Formulario de acceso con usuario y contraseña.',height=4.3)
h('Cerrar la sesión')
p('Entra en Perfil desde la barra inferior, desplázate hasta el final y pulsa Cerrar sesión. MLO volverá al formulario de acceso. Para regresar, utiliza el mismo usuario y contraseña.')
result('Puedes entrar con tu cuenta y salir desde Perfil. Si has cambiado la contraseña, utiliza la nueva en el siguiente acceso.')

chapter('Recuperar tu contraseña')
steps(['En Iniciar sesión, pulsa ¿Olvidaste tu contraseña?','Escribe el correo que registraste en tu cuenta y toca Enviar código.','Abre tu correo y revisa también Spam o Correo no deseado. Localiza el código de seis dígitos enviado por MLO.','Vuelve a MLO e introduce el código antes de que venza; la pantalla indica una vigencia de 15 minutos.','Escribe una Nueva contraseña que cumpla los requisitos y repítela en Confirmar contraseña. Pulsa Cambiar contraseña.','Cuando aparezca la confirmación, selecciona Iniciar sesión y entra con tu usuario y la nueva contraseña.'])
pictures([('2026-11-30-recuperacion-01-correo.png',(0,600,1080,2040)),('2026-11-30-recuperacion-03-codigo.png',(0,100,1080,2080))], 'Solicitud del código por correo y formulario para cambiar la contraseña.',height=3.65)
p('Si el correo no está registrado, no recibirás un código. Revisa la dirección; usa Usar otro correo para corregirla. Si el código venció, solicita uno nuevo. El código de recuperación no es el código de la clase.')
result('La contraseña cambia y puedes iniciar sesión con la nueva.')

chapter('Revisar tu perfil')
steps(['Pulsa Perfil en la barra inferior.','Comprueba tu nombre y el Usuario que aparece con el símbolo @.','Revisa Correo de recuperación y confirma que tienes acceso a ese buzón.','Si necesitas corregir el correo, pulsa Cambiar correo y sigue las instrucciones de esa pantalla.','Regresa a Cursos para incorporarte a la clase.'])
pictures([('2026-11-30-registro-06-perfil.png',(0,100,1080,2160))], 'Perfil con usuario, ajustes de lectura y correo de recuperación.',height=4.7)
p('En Ajustes de lectura puedes activar o desactivar Apariencia oscura. Al comenzar, los indicadores de lecciones completadas y promedio pueden estar en cero.')
result('Identificas la cuenta que usarás para unirte al curso y el correo donde recibirás los códigos de recuperación.')

chapter('Unirte mediante una invitación')
p('Realiza este recorrido si tu docente te envió un enlace de invitación. Ten MLO instalada y tu sesión iniciada antes de abrirlo.')
steps(['Abre en tu teléfono el enlace recibido por correo o compartido por el docente. Si llegó por correo, revisa también Correo no deseado.','En la página de invitación, comprueba el curso, el grupo y el nombre del docente. Abrir esta página todavía no te incorpora.','Pulsa Abrir MLO y unirme. Si el teléfono pide elegir una aplicación, selecciona MLO.','Espera la pantalla Invitación aceptada y comprueba sus datos. Pulsa Ir a módulos para volver a tus cursos.'])
pictures([('2026-11-30-union-14-pagina-bd.png',(0,560,1080,2070)),('2026-11-30-union-15-abrir-mlo.png',(0,100,1080,1050))], 'Página de invitación a la izquierda y aceptación dentro de MLO a la derecha.',height=3.8)
p('Si el botón no abre MLO, copia el enlace completo y pégalo en Unirme a una clase dentro de la aplicación; toca Continuar. También puedes utilizar el código de la clase siguiendo el capítulo 7.')
result('La aplicación confirma Invitación aceptada y registra tu incorporación. Si el enlace venció, se usó o fue revocado, solicita uno nuevo al docente.')

chapter('Unirte con el código de la clase')
steps(['Pide a tu docente el código de seis caracteres de la clase.','En Cursos, pulsa Unirme a una clase. Si ya tienes cursos, desplázate debajo de las tarjetas para encontrarlo.','Escribe el código completo y pulsa Continuar.','Revisa el nombre del curso, el grupo, el maestro y la versión publicada. Si no corresponden, pulsa Cambiar código.','Si los datos son correctos, pulsa Unirme a esta clase y espera a que termine.'])
pictures([('2026-11-30-union-08-pantalla-codigo.png',(0,100,1080,850)),('2026-11-30-union-10-preview.png',(0,100,1080,1120))], 'Entrada del código a la izquierda y revisión de la clase antes de confirmar a la derecha.',height=3.45)
result('MLO vuelve a la pantalla anterior y el curso aparece en Mis cursos. Buscar el código y ver la ficha de la clase no completa la inscripción: debes pulsar Unirme a esta clase.')
p('Usa el código enviado por tu docente. El código de clase y el enlace personal son opciones de incorporación diferentes; el vencimiento indicado en la invitación corresponde al enlace.')

chapter('Comprobar tu incorporación al curso')
steps(['Abre Cursos en la barra inferior. Si llegaste desde la aceptación de una invitación, pulsa primero Ir a módulos.','Localiza la tarjeta del curso y comprueba el nombre de la clase que aparece debajo del título.','Si también te incorporarás a otro curso, repite el recorrido con su propia invitación o código.','Pulsa la tarjeta o Comenzar curso para abrirlo. Mantén la conexión mientras se prepara el contenido y sigue los avisos de actualización que aparezcan.'])
pictures([('2026-11-30-union-16-dos-cursos.png',(0,100,1080,2170))], 'Mis cursos con las incorporaciones a Bases de datos y Diseño UI.',height=4.45)
p('La tarjeta confirma que el curso está registrado en tu cuenta. Que aparezca con 0 unidades todavía no confirma que el contenido haya terminado de descargarse. Si no se muestra contenido, revisa la conexión y solicita al docente que compruebe su publicación.')
result('Reconoces el curso y la clase que te corresponden. Puedes estar en cursos distintos; si aparece Ya perteneces a un grupo de este curso, revisa la clase existente antes de intentar incorporarte a otra.')

chapter('Resolver problemas de acceso e incorporación')
table(['Situación','Qué hacer'],[
    ['Usuario o contraseña incorrectos','Revisa tu usuario y la contraseña. Si la olvidaste, sigue la recuperación del capítulo 4.'],
    ['Correo o usuario ya registrado','Inicia sesión con tu cuenta existente. Recupera la contraseña si es necesario.'],
    ['No llega el correo de recuperación','Revisa la dirección registrada y la carpeta de correo no deseado. Si venció el código, solicita uno nuevo.'],
    ['El código debe tener 6 caracteres','Copia el código completo, sin espacios adicionales. Usa el código de clase, no el de recuperación de contraseña.'],
    ['No encontramos una clase con ese código','Confirma el código con el docente y vuelve a intentarlo.'],
    ['Invitación vencida usada o revocada','Revisa primero si el curso ya está en Mis cursos. Si no está, pide una invitación nueva al docente.'],
    ['El enlace no abre MLO','Inicia sesión en MLO. Pega el enlace completo en Unirme a una clase o utiliza el código de clase.'],
    ['El grupo todavía no está disponible','Solicita al docente que publique el grupo. Si indica que está lleno, consulta con él la incorporación.'],
    ['Ya perteneces a un grupo de este curso','Busca la tarjeta del curso y revisa el grupo actual. Consulta al docente si necesitas cambiar de grupo.'],
    ['No hay conexión o demasiados intentos','Revisa internet. Si hay un límite de intentos, espera el tiempo indicado antes de volver a probar.'],
    ['No aparece Unirme a una clase','Solicita al responsable de pruebas la versión de MLO habilitada para conectarse al CMS.'],
    ['El curso aparece sin unidades','Comprueba la conexión y espera a que se prepare el contenido. Si persiste, pide revisar la publicación del curso y del grupo.'],
],[2.05,4.95])
h('Si necesitas ayuda')
p('Anota el paso en el que ocurrió el problema, el nombre del curso y el mensaje exacto. Comparte una captura con el docente o con el responsable de pruebas. No incluyas tu contraseña ni códigos de recuperación.')

doc.settings.element.append(OxmlElement('w:updateFields'))
doc.settings.element[-1].set(qn('w:val'),'true')
OUT.mkdir(parents=True,exist_ok=True)
dest=OUT/'guiaMLO.docx'
doc.save(dest)
(OUT/'fuentes'/'manifest.json').write_text(json.dumps({'referencia_sha256':EXPECTED,'capitulos':chapters,'imagenes':figures},ensure_ascii=False,indent=2),encoding='utf-8')
assert hashlib.sha256(REF.read_bytes()).hexdigest()==EXPECTED
print(dest)
print(f'{len(chapters)} capítulos; {len(figures)} imágenes')

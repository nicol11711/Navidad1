# Christmas Village — The Night of a Thousand Lights

Navidad 2026 · Documento vivo del proyecto · Versión 1.0

*A thousand lights. A thousand wishes.*

Una noche. Un pueblo mágico. Mil luces por descubrir.

## Visión

Experiencia web de fantasía navideña 3D para computadora, tableta y celular.
La estrella del árbol ha perdido su energía. El visitante explora el valle sin
controlar un personaje y recupera Alegría, Esperanza y Unión en cualquier orden.
El mensaje central es compartir, recordar, agradecer y mantener viva la esperanza.

La dirección artística busca realismo cinematográfico, luz cálida sobre azul
noche y petróleo, pinos verdes, nieve plateada, rojo vino y magia dorada.
Tipografías objetivo Cinzel o Playfair Display e Inter o Montserrat.

## Ejecución y estructura

GitHub Pages publica la raíz de main en https://nicol11711.github.io/Navidad1/
El archivo index.html redirige a https://nicol11711.github.io/Navidad1/navidad.html
Tras modificar los módulos, ejecutar npm run build y subir también dist/ a main.

Abrir navidad.html en un navegador con WebGL. No requiere servidor ni internet.
Three.js r160 se distribuye localmente con three.LICENSE.txt.
navidad.html contiene el lienzo y los controles. css/navidad.css adapta la interfaz.
src/navidad.js coordina las escenas y actualiza los módulos con requestAnimationFrame.
El audio usa Web Audio tras la primera interacción. El progreso vive en memoria.

## Recorrido implementado en el prototipo

1. El despertar. Fundido, entrada entre abetos, título y botón de acceso.
2. La llegada. Vuelo sobre el valle y opción de explorar.
3. El pueblo. Cuatro destinos con cámara interpolada, nieve, humo y aurora.
   Se retiraron la torre del reloj, la estación, el tren y los rieles.
4. Exploración. El regalo del taller revela Alegría. Cerrar la carta del
   buzón de la calle principal revela Esperanza. Tocar el lago revela Unión.
   El buzón permite volver a leer la carta tras recoger el fragmento.
5. Árbol mágico. Volver a la plaza con los tres fragmentos inicia su órbita
   y enciende la estrella. Al terminar el encendido, la celebración comienza sola.
6. Celebración. Cámara panorámica, nieve acelerada, fuegos de colores y saludo.
7. Último regalo. Caja flotante con tapa animada, luz y estrella. Aparece
   «Que esta estrella ilumine tu camino y te acompañe todo el año.»
   El único botón del cierre es REPLAY EXPERIENCE, que reinicia la partida.

## Controles e interacciones

src/navidad.js importa src/interacciones.js, que usa Raycaster para detectar
el objeto del destino actual y proyecta sobre él un aro dorado pulsable.
Los botones permiten completar el mismo recorrido con teclado. Tras activar
el regalo, el buzón o el hielo, seleccionar la estrella para recogerla.
Al cambiar de zona antes de recogerla hay que activar de nuevo el objeto.

- Ratón y pantalla táctil permiten arrastrar para girar, usar la rueda o
  pellizcar para acercar y alejar. También funcionan flechas, +, − e Inicio.
- En la calle, seleccionar el buzón inicia un acercamiento. La puerta baja,
  sale un sobre, gira, abre la solapa y despliega el papel. La carta se lee
  en un diálogo con borde decorativo. Cerrar con el botón o Escape.
- Hay estrella fugaz periódica, desenfoque en vuelos, partículas que se
  reúnen en la estrella, iluminación móvil, onda dorada y lluvia de luces.

## Arquitectura modular y desarrollo

El HTML local usa dist/village.js, compilado con Vite y con Three.js y GSAP
incluidos. Con Node.js 22.16 y npm, ejecutar npm ci para restaurar dependencias,
npm run dev para desarrollar y npm run build para regenerar dist/village.js.
Editar los archivos fuente. Para distribuir la experiencia conservar navidad.html,
css/navidad.css, src/inicio.js, audio/navidad.mp3 y dist/village.js en sus rutas relativas, junto con las licencias.
Three.js se obtiene desde npm. Se retiró la copia duplicada de la raíz.

- src/navidad.js gestiona la historia, el progreso y el ciclo de actualización.
- src/motor.js mantiene el estado, el renderizador y los perfiles de calidad.
  Alta aplica UnrealBloomPass y OutputPass. Ligera limita la resolución,
  reduce nieve y chispas y omite Bloom. Se inicia en Ligera si el ancho es
  inferior a 850 píxeles o falta soporte de renderizado en coma flotante.
- src/camera.js interpola posición y mirada con la curva power2.inOut de GSAP.
- src/mundo.js construye pueblo, árbol, cielo, nieve y humo. Las piezas
  estáticas usan InstancedMesh. src/animaciones.js coordina luces y efectos.
- src/recursos.js carga los modelos decorativos opcionales de modelos/ antes
  de retirar la pantalla de carga. Ver modelos/README.md para Blender.
- src/interacciones.js controla selección, gestos, regalos y buzón. src/interfaz.js
  gestiona los paneles. src/audio.js sintetiza las campanillas.

## Iluminación y fuegos artificiales

src/luces.js dibuja en una pasada las guirnaldas multicolor de las fachadas
y la avenida. Proyecta reflejos cálidos sobre paredes y nieve con geometría
instanciada. Dos luces puntuales iluminan la calle y una tercera ilumina el
árbol desde la portada. Su intensidad aumenta durante el ritual.

Desde la portada, la secuencia valley de src/fuegos.js lanza cinco fuegos
lejanos y silenciosos cada 11 segundos. Usa el mismo búfer que la celebración
y estelas más cortas. El sonido de explosiones se reserva para el final.

src/fuegos.js coordina 30 lanzamientos y un fuego adicional que dibuja
«Feliz Navidad» sobre el árbol. src/saludo.js convierte las letras en
partículas doradas que se expanden, centellean y caen. En vertical el texto
ocupa dos líneas. El regalo aparece a los 15,5 segundos del inicio de la
celebración. Durante el ritual se despeja el cielo
y al aparecer el último regalo vuelven los fuegos ambientales. La tabla score
define tiempo, destino tridimensional, patrón y color. Hay esfera, estrella,
lluvia dorada, anillos y pequeñas chispas. Cada partícula tiene velocidad,
duración y tamaño propios. Ascenso, estelas, destello y caída se dibujan
en un único búfer dinámico con mezcla aditiva. En vertical se acercan los
orígenes al centro para mantener el espectáculo dentro del encuadre.

Ejecutar node --test tests/fuegos.test.js para comprobar dos ciclos,
límites del búfer y valores de posición, tamaño y opacidad.

## Versión web y experiencia responsiva · 13 de diciembre de 2026

[Abrir Christmas Village](https://christmas-village-mil-luces-2026.awake-mink-2032.chatgpt.site)

La versión publicada en Sites permite acceso público mediante enlace.
El directorio sitio-web contiene la copia para despliegue. Editar siempre los
fuentes del proyecto principal. npm run build genera dist/index.html y sus
recursos, y sincroniza sitio-web y sitio-web/dist si existe el manifiesto de Sites.
La publicación en internet sigue siendo un paso independiente. Para una
copia autónoma basta con distribuir el contenido de dist/.

- navidad.html contiene la estructura y los diálogos. css/navidad.css gestiona
  controles táctiles, áreas seguras y disposiciones vertical y horizontal.
  src/inicio.js ofrece pantalla completa cuando el navegador la admite, ajustes,
  reinicio y una postal Canvas 2D animada si WebGL no está disponible.
- La cámara ajusta su campo visual al ancho. Los ajustes permiten seleccionar
  Auto, Ligera o Alta en equipos compatibles. Auto reduce la calidad por debajo
  de 24 fps durante cuatro segundos. Bloom queda reservado al ritual y al final.
- El valle comparte geometrías y sombras de contacto. El letrero del taller
  usa una textura JPEG en modelos/letreros.glb. Los modelos
  se decodifican sucesivamente mientras se muestra el mundo procedural.
  Se liberan los pases de Bloom al dejar de usarlos y los recursos compartidos
  al abandonar la página, salvo si el navegador la conserva para volver atrás.
- src/audio.js inicia la pista vocal y los efectos tras pulsar Entrar o Sonido.
  Incluye viento, nieve, chimenea, hielo, campanas, papel, regalos,
  fragmentos y efectos sincronizados con la celebración. Se suspende al ocultar
  la pestaña o silenciar. Al volver se reanuda en el mismo punto.
- Verificación en Edge con toques simulados a 390 × 844, cambio a 1024 × 670,
  ajustes, carta, fragmentos, final, regalo y alternativa sin WebGL.
  Se probó la lógica de partículas con node --test tests/fuegos.test.js.

## Música y carta de Navidad

- La cabecera y el saludo final ya no muestran el año. La semilla interna
  en src/mundo.js se conserva para mantener la distribución del paisaje.
- El menú muestra Plaza central, Taller, Lago y Calle principal. En móvil,
  Calle principal queda a la derecha de Lago. El orden visual es independiente
  de los identificadores de cámara y de los fragmentos.
- audio/navidad.mp3 es la pista proporcionada por el usuario de 4 min 3 s.
  El archivo MPEG original contiene audio MP3 estéreo a 128 kb/s. Se copia
  sin recortes ni recompresión y se repite completo al terminar.
  La nueva clave de reproducción evita retomar la posición de la mezcla anterior.
  src/audio.js guarda el segundo de escucha en localStorage cuando está
  disponible. La reproducción se reanuda tras una acción del visitante.
  Vite copia la pista como navidad.mp3 en el paquete de distribución.
- La carta del buzón en navidad.html es una dedicatoria personal para
  familiares, amistades y otras personas queridas, sin firma del pueblo.

## Alcance pendiente del documento maestro

La escena usa modelos geométricos estilizados y fuentes del sistema. Faltan
materiales y sombras realistas, puentes, reflejos del hielo,
interiores, juguetes y música orquestal grabada. Ampliar el final con el lazo
que se desata y partículas del regalo.
Validar rendimiento y disposición en tabletas y celulares físicos.

Mantener este archivo actualizado con cada funcionalidad nueva.

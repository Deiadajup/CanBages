"""Genera las páginas de la web de Can Bages.

Uso:  python3 _fuente/build.py   (desde la carpeta raíz del repositorio)
Cada página es un bloque de HTML de abajo; la cabecera, el menú y el pie son comunes.
"""
import re, time
from pathlib import Path

VER = time.strftime("%Y%m%d%H%M")  # evita que el navegador use versiones antiguas

ROOT = Path(__file__).resolve().parent.parent

NAV = [
    ("residencia.html", "Residencia"),
    ("requisitos.html", "Requisitos"),
    ("tarifas.html", "Tarifas"),
    ("peluqueria.html", "Peluquería"),
    ("educacion.html", "Educación"),
    ("preguntas.html", "Preguntas"),
    ("contacto.html", "Contacto"),
]

TEL = '<a class="btn" href="tel:+34937145448">Llamar al 93 714 54 48</a>'


def head(title, desc, extra=""):
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#1d3328">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://canbages.com/img/portada-perro-cesped.jpg">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231d3328'/%3E%3Ctext x='32' y='44' font-family='Arial Black,Arial' font-weight='900' font-size='30' text-anchor='middle' fill='%23dcc68e'%3ECB%3C/text%3E%3C/svg%3E">
<link rel="preload" href="fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css?v=__VER__">
<script>document.documentElement.classList.add('js')</script>
{extra}</head>
"""


def header(current, label):
    cur = ' aria-current="page"'
    items = "\n".join(
        f'      <li><a href="{href}" data-label="{name}"{cur if href == current else ""}><span>{name}</span></a></li>'
        for href, name in NAV)
    drawer = "\n".join(
        f'      <li><a class="big" href="{href}" data-label="{name}">{name}</a></li>' for href, name in NAV)
    return f"""<body data-page="{label}">
<a class="skip" href="#main">Saltar al contenido</a>
<div class="progress" aria-hidden="true"></div>
<div class="cursor" aria-hidden="true"><span></span></div>
<div id="curtain" aria-hidden="true"><div class="label"><span>{label}</span></div><div class="count"></div><div class="bar"></div></div>

<header class="top">
  <a class="logo" href="index.html" data-label="Inicio">Can Bages</a>
  <ul class="menu">
{items}
  </ul>
  <a class="btn btn-fill" href="reservar.html" data-label="Reservar">Reservar plaza</a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="drawer">Menú</button>
</header>

<nav class="drawer" id="drawer" aria-label="Menú">
  <button class="close" type="button">Cerrar</button>
  <ul>
      <li><a class="big" href="index.html" data-label="Inicio">Inicio</a></li>
{drawer}
      <li><a class="big straw" href="reservar.html" data-label="Reservar">Reservar plaza</a></li>
  </ul>
  <p>93 714 54 48 · 610 210 824<br>info@canbages.com</p>
</nav>
"""


FOOT = """
<footer class="foot">
  <div class="foot-grid">
    <div><h3>La residencia</h3><ul>
      <li><a href="residencia.html" data-label="Residencia">Instalaciones</a></li>
      <li><a href="requisitos.html" data-label="Requisitos">Requisitos y horarios</a></li>
      <li><a href="preguntas.html" data-label="Preguntas">Preguntas frecuentes</a></li>
      <li><a href="tarifas.html" data-label="Tarifas">Tarifas y formas de pago</a></li>
      <li><a href="reservar.html" data-label="Reservar">Reservar plaza</a></li></ul></div>
    <div><h3>Servicios</h3><ul>
      <li><a href="peluqueria.html" data-label="Peluquería">Peluquería canina</a></li>
      <li><a href="educacion.html" data-label="Educación">Educación canina</a></li></ul></div>
    <div><h3>Contacto</h3><ul>
      <li><a href="tel:+34937145448">93 714 54 48</a></li>
      <li><a href="tel:+34610210824">610 210 824</a></li>
      <li><a href="mailto:info@canbages.com">info@canbages.com</a></li></ul></div>
    <div><h3>Dónde estamos</h3><p>Carretera C-1415a, km 30<br>Castellar del Vallès, Barcelona</p><p>Núcleo zoológico B2300081</p></div>
  </div>
  <p class="giant" aria-hidden="true">Can Bages</p>
</footer>

<div class="dock" aria-label="Contacto rápido">
  <a class="btn" href="tel:+34937145448">Llamar</a>
  <a class="btn btn-fill" href="reservar.html" data-label="Reservar">Reservar</a>
</div>

<script src="js/vendor/gsap.min.js?v=__VER__" defer></script>
<script src="js/vendor/ScrollTrigger.min.js?v=__VER__" defer></script>
<script src="js/vendor/SplitText.min.js?v=__VER__" defer></script>
<script src="js/vendor/ScrambleTextPlugin.min.js?v=__VER__" defer></script>
<script src="js/vendor/lenis.min.js?v=__VER__" defer></script>
__MEADOW__<script src="js/site.js?v=__VER__" defer></script>
</body>
</html>
"""


def cta(title, text, primary=("reservar.html", "Reservar plaza", "Reservar")):
    href, txt, lab = primary
    return f"""
<section class="curve">
  <h2 class="mega" data-chars>{title}</h2>
  <p class="lede">{text}</p>
  <div class="actions"><a class="btn btn-fill" href="{href}" data-label="{lab}">{txt}</a>{TEL}</div>
</section>
"""


def phero(crumb, title, lede, img, alt, pos="50% 50%"):
    return f"""
<section class="phero grain">
  <div class="pmedia"><img src="img/{img}.jpg" alt="{alt}" style="object-position:{pos}" fetchpriority="high"></div>
  <div class="phero-in">
    <p class="crumb">{crumb}</p>
    <h1 class="mega" data-chars>{title}</h1>
    <p class="lede" data-lines>{lede}</p>
  </div>
</section>
"""


PAGES = {}

# ------------------------------------------------------------------ INICIO
PAGES["index.html"] = ("Inicio",
    head("Can Bages · Residencia canina familiar en Castellar del Vallès",
         "Residencia canina familiar desde 1992. 10.000 m² en plena naturaleza a 30 km de Barcelona, con vigilancia las 24 horas porque vivimos en la propia residencia.",
         '<script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness","name":"Residencia Canina Can Bages","url":"https://canbages.com/","telephone":["+34937145448","+34610210824"],"email":"info@canbages.com","foundingDate":"1992","description":"Residencia canina familiar en plena naturaleza, con peluquería y educación canina.","address":{"@type":"PostalAddress","streetAddress":"Carretera C-1415a, km 30","addressLocality":"Castellar del Vallès","addressRegion":"Barcelona","addressCountry":"ES"}}</script>\n'),
    """
<main id="main">
<section class="hero" data-cursor="Mueve la hierba">
  <canvas class="meadow" aria-label="Valle con una casa y perros corriendo. Haz clic en un perro para que se siente y ladre; con el teclado, pulsa G." role="img"></canvas>
  <div class="sound" id="sound" data-state="ask">
    <div class="sound-ask" role="group" aria-labelledby="sound-q">
      <p id="sound-q"><strong>¿Con sonido?</strong> Sonido de pradera, con brisa y pájaros, y ladridos al tocar los perros.</p>
      <div class="sound-btns"><button type="button" class="btn btn-fill" data-sound="on">Activar sonido</button><button type="button" class="btn" data-sound="off">Sin sonido</button></div>
    </div>
    <div class="sound-ctl">
      <button type="button" class="sound-toggle" aria-pressed="false" aria-label="Activar sonido">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path class="w1" d="M16 9.5a3.5 3.5 0 0 1 0 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="w2" d="M18.5 7a7 7 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="x" d="M16.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <span class="lbl">Sonido desactivado</span>
      </button>
      <input type="range" min="0" max="100" value="60" aria-label="Volumen">
    </div>
  </div>
  <div class="hero-media"><img src="img/valle.jpg" alt="Valle con una casa con chimenea y perros jugando en la hierba" fetchpriority="high"></div>
  <p class="hero-tag">Residencia canina familiar<br>Castellar del Vallès · Desde 1992</p>
  <h1 class="mega hero-title" data-chars>Can Bages</h1>
  <div class="hero-foot">
    <div>
      <p class="lede">Tu tranquilidad, su segundo hogar en plena naturaleza.</p>
      <div class="actions" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:22px"><a class="btn btn-fill" href="reservar.html" data-label="Reservar">Reservar plaza</a><a class="btn" href="residencia.html" data-label="Residencia">Ver la residencia</a></div>
    </div>
    <div class="hero-side">
      <p class="today" data-hoy></p>
      <p class="scroll-cue"><i></i>Desliza</p>
    </div>
  </div>
</section>

<section class="sec">
  <p class="scrub" data-scrub>En Can Bages sabemos que tu perro es uno más de la familia. Desde 1992 le ofrecemos un rincón tranquilo, cómodo y lleno de cariño donde se sienta como en casa cuando tú no puedes estar con él.</p>
  <div class="stats">
    <div><b><span data-count="30">30</span>+</b><span>años de experiencia en familia</span></div>
    <div><b><span data-count="10000">10.000</span> m²</b><span>de instalaciones rodeadas de naturaleza</span></div>
    <div><b><span data-count="24">24</span> h</b><span>de vigilancia, todo el año</span></div>
    <div><b><span data-count="30">30</span> km</b><span>de Barcelona, en Castellar del Vallès</span></div>
  </div>
</section>

<section class="sec mist">
  <div class="two">
    <div class="clip" style="aspect-ratio:4/5;border-radius:6px"><img src="img/toni-milia.jpg" alt="Toni Milià paseando con un perro por la finca"></div>
    <div style="align-self:center">
      <h2 class="big" data-chars>Detrás de Can Bages</h2>
      <p class="lede" style="margin-top:28px" data-lines>Toni Milià, fundador y especialista en educación y psicología canina, junto a un equipo humano y veterinario apasionado que vigila cada detalle de su salud y bienestar.</p>
      <p class="prose" data-lines>Más allá de una residencia, somos un equipo con más de 30 años de experiencia que te ayuda a entender mejor a tu perro a través de la educación canina, la sociabilidad y el juego. Queremos ser ese lugar de confianza al que siempre vuelva moviendo la cola.</p>
    </div>
  </div>
</section>

<section class="night">
  <div class="night-media"><img src="img/casa-entre-arboles.jpg" alt="Nuestra casa, dentro del recinto de la residencia"></div>
  <h2 class="big night-title" data-text="El turno de noche">El turno de noche</h2>
  <ul class="night-lines mega" aria-label="Vivimos aquí, 24 horas, todo el año">
    <li><span>Vivimos aquí.</span></li>
    <li><span>24 horas.</span></li>
    <li><span>Todo el año.</span></li>
  </ul>
  <div class="night-copy">
    <p><strong>Nuestra casa es su residencia.</strong> Literalmente vivimos aquí. Al tener nuestra vivienda en el mismo recinto, garantizamos una presencia constante para supervisar que todo esté en orden y atender cualquier imprevisto a cualquier hora de la noche.</p>
    <p class="muted">Núcleo zoológico autorizado B2300081: cumplimos todas las normativas de higiene, salud y seguridad.</p>
  </div>
</section>

<section class="hwrap" aria-labelledby="dif-t">
  <div class="hhead head-row">
    <h2 class="mega" id="dif-t" data-chars>Lo que nos hace diferentes</h2>
    <p class="lede" data-lines>Cinco razones por las que las familias vuelven a confiarnos a su perro año tras año.</p>
  </div>
  <div class="htrack">
    <article class="panel grain"><img src="img/finca-edificios.jpg" alt="Edificios de la finca entre árboles"><div class="panel-in"><p class="pos">1 / 5</p><div><h3 class="mega">Nuestra casa es su residencia</h3><p style="margin-top:16px">Tener nuestra vivienda en el mismo recinto nos permite estar siempre presentes y actuar de inmediato ante cualquier necesidad nocturna o emergencia.</p><p class="say">Siempre presentes.</p></div></div></article>
    <article class="panel grain"><img src="img/paseo-grupo.jpg" alt="Grupo de perros paseando con sus guías"><div class="panel-in"><p class="pos">2 / 5</p><div><h3 class="mega">Un educador en cada paseo</h3><p style="margin-top:16px">No soltamos a los perros sin más. Analizamos el carácter de tu compañero y lo emparejamos solo con amigos totalmente compatibles, para que disfrute de paseos divertidos y sin estrés.</p><p class="say">Solo amigos compatibles.</p></div></div></article>
    <article class="panel grain"><img src="img/finca-nieve.jpg" alt="La finca nevada en invierno"><div class="panel-in"><p class="pos">3 / 5</p><div><h3 class="mega">El cuidado de toda una vida</h3><p style="margin-top:16px">Llevamos desde 1992 dedicándonos en cuerpo y alma a los perros. Esa experiencia nos permite saber exactamente qué necesita cada uno para estar feliz.</p><p class="say">Desde 1992.</p></div></div></article>
    <article class="panel grain"><img src="img/finca-patio-agility.jpg" alt="Campo de la finca con árboles al fondo"><div class="panel-in"><p class="pos">4 / 5</p><div><h3 class="mega">Un entorno libre de estrés</h3><p style="margin-top:16px">10.000 m² rodeados de naturaleza en Castellar del Vallès. El aire puro y la tranquilidad del campo son la mejor medicina contra la ansiedad de la separación.</p><p class="say">Aire puro y campo.</p></div></div></article>
    <article class="panel grain"><img src="img/peluqueria-corte.jpg" alt="Peluquera cortando el pelo a un perro"><div class="panel-in"><p class="pos">5 / 5</p><div><h3 class="mega">Estancia y peluquería</h3><p style="margin-top:16px">Aprovecha sus días con nosotros para que vuelva a casa impecable: nos encargamos de su baño, cepillado y corte según su raza.</p><p class="say">Vuelve impecable.</p></div></div></article>
  </div>
  <div class="hprogress" aria-hidden="true"><i></i></div>
</section>

<section class="reviews" id="opiniones" aria-labelledby="op-t">
  <div class="sec-tight head-row" style="padding-bottom:0">
    <h2 class="mega" id="op-t" data-chars>Lo que dicen las familias</h2>
    <div>
      <p class="lede" data-lines>La voz de nuestra comunidad: opiniones reales de quienes nos confían a su perro.</p>
      <div class="rv-ctl"><button class="btn" type="button" data-rv="-1" aria-label="Opinión anterior">Anterior</button><button class="btn" type="button" data-rv="1" aria-label="Opinión siguiente">Siguiente</button></div>
    </div>
  </div>
  <div class="rv-track" id="rv" tabindex="0" data-cursor="Arrastra" aria-label="Opiniones de clientes">
      <article class="rv"><h3>Confianza absoluta desde hace años</h3><blockquote><p>No hay mejor tranquilidad cuando te vas de viaje que saber que tu perro está en manos de personas que aman de verdad su trabajo. Llevamos años confiando en Can Bages y el trato familiar es insuperable.</p></blockquote><p class="who">Carlos M.</p></article>
      <article class="rv"><h3>El hecho de que vivan allí te da la vida</h3><blockquote><p>Me daba pánico dejar a mi perra sola por las noches en un polígono o un sitio vacío. Saber que ellos tienen su casa allí mismo y que están pendientes ante cualquier ruido o emergencia nocturna no tiene precio.</p></blockquote><p class="who">Laura S.</p></article>
      <article class="rv"><h3>Un cambio radical gracias a la educación</h3><blockquote><p>Dejamos a nuestro perro para una estancia combinada con obediencia porque tenía problemas de conducta con otros perros. El trabajo de Toni ha sido espectacular; ahora los paseos en casa son una gozada.</p></blockquote><p class="who">Marta y Javi</p></article>
      <article class="rv"><h3>El entorno es un paraíso para ellos</h3><blockquote><p>Instalaciones enormes en plena naturaleza. Mi perro es muy activo y vuelve a casa feliz y relajado de haber estado corriendo y oliendo en un ambiente tan tranquilo.</p></blockquote><p class="who">David G.</p></article>
      <article class="rv"><h3>Atención veterinaria impecable</h3><blockquote><p>Mi perro es mayor y necesita medicación diaria estricta por un problema de corazón. Siguieron las pautas al pie de la letra y el seguimiento veterinario me dio una seguridad tremenda durante mis vacaciones.</p></blockquote><p class="who">Elena R.</p></article>
      <article class="rv"><h3>Saben perfectamente cómo emparejarlos</h3><blockquote><p>Mi perra es un poco miedosa y me preocupaba que se estresara con los paseos en grupo. Toni usó su ojo de educador para juntarla solo con perros tranquilos y compatibles. Volvió feliz y con el rabo alto.</p></blockquote><p class="who">Sonia T.</p></article>
      <article class="rv"><h3>Nos mantienen informados con fotos</h3><blockquote><p>Es genial estar fuera y recibir fotos de tu compañero jugando y pasándoselo bien en el parque. Te permite disfrutar de tus vacaciones sin remordimientos ni preocupaciones.</p></blockquote><p class="who">Daniel P.</p></article>
      <article class="rv"><h3>Higiene de diez y vuelve impecable</h3><blockquote><p>Las instalaciones se ven superlimpias y el suelo de azulejo se nota que lo desinfectan a diario. Además, aproveché el servicio de peluquería y me lo entregaron bañado, cepillado y oliendo de maravilla.</p></blockquote><p class="who">Nuria B.</p></article>
      <article class="rv"><h3>Ideal para familias con varios perros</h3><blockquote><p>Dejamos a nuestros dos labradores juntos en una de las caneras dobles. El espacio es perfecto para que no pierdan sus rutinas de estar juntos y el descuento por el segundo perro nos vino genial.</p></blockquote><p class="who">Familia Roca</p></article>
      <article class="rv"><h3>Un trato humano que marca la diferencia</h3><blockquote><p>Se nota cuando un negocio es familiar y no una franquicia fría. El trato de Toni y todo el equipo es supercercano, te escuchan y se adaptan a las manías que pueda tener tu perro.</p></blockquote><p class="who">Albert F.</p></article>
      <article class="rv"><h3>Perfecto para perros con mucha energía</h3><blockquote><p>Tengo un pastor alemán joven que necesita quemar mucha energía. El sistema de tres paseos diarios en esos parques tan grandes rodeados de bosque le vino de lujo. Volvió cansado y muy equilibrado.</p></blockquote><p class="who">Jordi L.</p></article>
      <article class="rv"><h3>La mejor garantía legal y sanitaria</h3><blockquote><p>Buscaba un centro totalmente legal y que cumpliera las normativas de núcleo zoológico. Can Bages lo cumple todo de manera impecable, lo que te da una tranquilidad administrativa y sanitaria total.</p></blockquote><p class="who">Miguel A.</p></article>
      <article class="rv"><h3>Mi perro entra moviendo la cola</h3><blockquote><p>El mejor indicador de que un sitio es bueno es la reacción de tu mascota. El mío ve a Toni y se vuelve loco de alegría, entra corriendo sin mirar atrás. Esa es mi mejor reseña.</p></blockquote><p class="who">Paula V.</p></article>
      <article class="rv"><h3>Profesionales con criterio y honestidad</h3><blockquote><p>Te explican las cosas claras, desde los horarios hasta los requisitos de las vacunas. Se agradece la honestidad de un centro con tanta experiencia que no te vende humo, sino cuidado real.</p></blockquote><p class="who">Ramón J.</p></article>
  </div>
</section>

<section class="sec-tight">
  <div class="marquee" aria-hidden="true"><div class="marquee-in">
    <span>Residencia</span><span class="dot">●</span><span>Peluquería</span><span class="dot">●</span><span>Educación canina</span><span class="dot">●</span><span>Castellar del Vallès</span><span class="dot">●</span>
  </div></div>
</section>

<section class="sec" style="padding-top:20px">
  <div class="head-row">
    <h2 class="big" data-chars>Todo lo que necesitas</h2>
    <p class="lede" data-lines>Cada servicio tiene su página con todos los detalles.</p>
  </div>
  <ul class="explore">
    <li><a href="residencia.html" data-label="Residencia"><span class="big">Residencia</span><p>Instalaciones y lo que incluye cada día.</p></a></li>
    <li><a href="requisitos.html" data-label="Requisitos"><span class="big">Requisitos</span><p>Vacunas, horarios, medicación y consejos.</p></a></li>
    <li><a href="tarifas.html" data-label="Tarifas"><span class="big">Tarifas</span><p>Precios por día, descuentos y formas de pago.</p></a></li>
    <li><a href="peluqueria.html" data-label="Peluquería"><span class="big">Peluquería</span><p>Baño, cepillado y corte según su raza.</p></a></li>
    <li><a href="educacion.html" data-label="Educación"><span class="big">Educación</span><p>Cachorros, obediencia y corrección de conductas.</p></a></li>
    <li><a href="preguntas.html" data-label="Preguntas"><span class="big">Preguntas</span><p>Las dudas más habituales, resueltas.</p></a></li>
    <li><a href="contacto.html" data-label="Contacto"><span class="big">Contacto</span><p>Teléfonos, correo y cómo llegar.</p></a></li>
  </ul>
  <div class="peek" aria-hidden="true">
    <img src="img/nave-habitaciones.jpg" alt=""><img src="img/patio-vallado.jpg" alt=""><img src="img/dos-huskies.jpg" alt=""><img src="img/peluqueria-secado.jpg" alt=""><img src="img/educacion-agility-salto.jpg" alt=""><img src="img/perros-tumbados.jpg" alt=""><img src="img/furgoneta-recogida.jpg" alt="">
  </div>
</section>
""" + cta("Su plaza le espera", "Rellena el formulario o llámanos. En temporada alta, reserva con antelación.") + "</main>")

# ------------------------------------------------------------------ RESIDENCIA
PAGES["residencia.html"] = ("Residencia",
    head("La residencia · Can Bages", "Instalaciones, requisitos de vacunación, horarios de entrada y salida y consejos para la estancia de tu perro en Can Bages."),
    "<main id=\"main\">" + phero("Residencia canina", "La residencia",
        "Tu perro recibe atención personalizada y tiene todas sus necesidades cubiertas en nuestras instalaciones.",
        "finca-patio-agility", "Campo de la finca de Can Bages con árboles al fondo") + """
<section class="sec">
  <h2 class="big" data-chars>Instalaciones</h2>
  <div class="stats">
    <div><b data-count="24">24</b><span>habitaciones de 4 × 2 m, en la nave a cubierto</span></div>
    <div><b data-count="16">16</b><span>habitaciones dobles de 4 × 3 m, en la nave a cubierto</span></div>
    <div><b data-count="11">11</b><span>patios para sus paseos diarios, individuales o en grupo</span></div>
    <div><b data-count="2">2</b><span>limpiezas y desinfecciones al día</span></div>
  </div>
</section>

<section class="sec" style="padding-top:0" data-stick>
  <div class="stick">
    <div class="stick-media grain">
      <img src="img/nave-habitaciones.jpg" alt="La nave cubierta con las habitaciones">
      <img src="img/patio-vallado.jpg" alt="Uno de los patios para los paseos">
      <img src="img/perros-tumbados.jpg" alt="Dos perros descansando en el campo">
      <img src="img/recepcion-interior.jpg" alt="La recepción de la residencia">
      <img src="img/furgoneta-recogida.jpg" alt="Furgoneta de recogida y entrega a domicilio">
      <p class="cap">La nave cubierta con las habitaciones</p>
    </div>
    <ol class="steps" aria-label="Lo que incluye la estancia">
      <li><h3>Habitaciones a cubierto</h3><p class="lede" data-lines>Todas tienen luz, agua potable y suelo de azulejo antideslizante. Se limpian y desinfectan dos veces al día.</p></li>
      <li><h3>Paseos diarios</h3><p class="lede" data-lines>11 patios para sus paseos, individuales o en grupo. Emparejamos a cada perro solo con compañeros compatibles.</p></li>
      <li><h3>Alimentación</h3><p class="lede" data-lines>Alimentación de primera calidad, o la que tú nos indiques.</p></li>
      <li><h3>Seguimiento veterinario</h3><p class="lede" data-lines>Un equipo veterinario supervisa su salud durante toda la estancia.</p></li>
      <li><h3>Recogida y entrega</h3><p class="lede" data-lines>Vamos a buscarlo y te lo llevamos a domicilio de lunes a viernes. El precio es a valorar.</p></li>
    </ol>
  </div>
</section>

<section class="sec mist">
  <div class="head-row">
    <h2 class="mega" data-chars>Antes de venir</h2>
    <div>
      <p class="lede" data-lines>Vacunas, horarios de entrada y salida, medicación, dieta y consejos para su primera estancia.</p>
      <a class="btn btn-forest" href="requisitos.html" data-label="Requisitos">Ver los requisitos</a>
    </div>
  </div>
</section>
""" + cta("Reserva su plaza", "Te confirmamos la reserva por teléfono o WhatsApp.") + "</main>")

# ------------------------------------------------------------------ TARIFAS
PAGES["tarifas.html"] = ("Tarifas",
    head("Tarifas · Can Bages", "Precio por día de estancia en la residencia canina Can Bages, descuentos por estancias largas y formas de pago."),
    "<main id=\"main\">" + phero("Tarifas 2026", "Tarifas",
        "Un precio claro por día, con descuento para el segundo perro de la familia y para las estancias largas.",
        "dos-huskies", "Dos huskies tumbados juntos en el césped", "50% 40%") + """
<!-- Para cambiar los precios, edita los números de data-count y el texto de dentro. -->
<section class="sec">
  <h2 class="big" data-chars>Estancia por día</h2>
  <div class="prices">
    <div class="price"><b><span data-count="26">26</span><small> €</small></b><p class="what">Primer perro</p><p class="muted">Por día de estancia.</p></div>
    <div class="price"><b><span data-count="18">18</span><small> €</small></b><p class="what">Segundo perro y siguientes</p><p class="muted">Por día, de la misma familia y si pueden compartir habitación.</p></div>
    <div class="price"><b class="mid" style="font-size:clamp(2.6rem,5vw,4.6rem);line-height:.95;padding-top:.5em" data-scramble>A valorar</b><p class="what">Recogida y entrega a domicilio</p><p class="muted">De lunes a viernes.</p></div>
  </div>
  <div class="notes3" data-stagger>
    <div><h3>Cómo se cuentan los días</h3><p>De 12:00 del mediodía a 12:00 del día siguiente, sea cual sea la hora de entrada y de salida.</p></div>
    <div><h3>Estancias largas</h3><p>Descuento en estancias de más de 30 días, que puede llegar al 50 % en estancias de más de 3 meses.</p></div>
    <div><h3>Temporada alta</h3><p>En julio, agosto, septiembre, Semana Santa y Navidad hay que reservar con antelación y dejar una paga y señal.</p></div>
  </div>
</section>

<section class="sec forest">
  <div class="head-row">
    <h2 class="mega" data-chars>Formas de pago</h2>
    <p class="lede" data-lines>Para identificar el pago, indica siempre tu nombre, el nombre del perro y la fecha del primer día de la reserva.</p>
  </div>
  <ul class="explore" style="border-color:#fff" data-stagger>
    <li style="border-color:rgba(255,255,255,.4)"><span class="big" style="display:block;padding:22px 0">Efectivo</span></li>
    <li style="border-color:rgba(255,255,255,.4)"><span class="big" style="display:block;padding:22px 0">Tarjeta</span></li>
    <li style="border-color:rgba(255,255,255,.4)"><span class="big straw" style="display:block;padding:22px 0">Bizum</span></li>
  </ul>
  <p class="muted" style="margin-top:24px">En efectivo, el día que lo dejas o el día que lo recoges.</p>
</section>
""" + cta("Reserva su plaza", "Rellena el formulario y te confirmamos la plaza.") + "</main>")

# ------------------------------------------------------------------ PELUQUERÍA
PAGES["peluqueria.html"] = ("Peluquería",
    head("Peluquería canina · Can Bages", "Peluquería canina en Castellar del Vallès: baño, cepillado y corte según la raza, aunque tu perro no se aloje en la residencia."),
    "<main id=\"main\">" + phero("Peluquería canina", "Guapo y limpio",
        "Baño, cepillado y corte según su raza, para que vuelva a casa impecable.",
        "peluqueria-albornoz", "Perro pequeño envuelto en un albornoz después del baño", "50% 35%") + """
<section class="sec">
  <p class="scrub" data-scrub>La higiene y la estética de tu perro no son un lujo: son una necesidad para su salud y su vitalidad.</p>
  <div class="gallery">
    <div class="clip g1"><img src="img/peluqueria-corte.jpg" alt="Peluquera cortando el pelo a un perro"></div>
    <div class="clip g2"><img src="img/peluqueria-secado.jpg" alt="Secado de un perro con secador"></div>
    <div class="clip g3"><img src="img/peluqueria-bano.jpg" alt="Perro en la bañera de la peluquería"></div>
    <div class="clip g4"><img src="img/yorkshire.jpg" alt="Yorkshire peinado y arreglado"></div>
  </div>
</section>

<section class="sec mist">
  <div class="two">
    <div>
      <h2 class="big" data-chars>Lo que cuidamos</h2>
      <ul class="dots lede" style="margin-top:28px" data-stagger>
        <li>Que vaya limpio, sin nudos y sin dejar pelo por el suelo.</li>
        <li>Ojos, lagrimales y conductos auditivos.</li>
        <li>Glándulas anales.</li>
        <li>Uñas: las revisamos y las cortamos si hace falta.</li>
      </ul>
    </div>
    <div>
      <h2 class="big" data-chars>Cómo funciona</h2>
      <p class="lede" style="margin-top:28px" data-lines>Cortamos cada raza según el estándar o a tu gusto. Puedes pedir cita aunque tu perro no se aloje en la residencia, o aprovechar su estancia para que lo recojas bañado, cepillado y perfecto.</p>
      <p data-lines>El precio depende de la raza, el tamaño y el estado del pelo. Llámanos y te lo decimos.</p>
    </div>
  </div>
</section>
""" + cta("Pide cita", "Te damos hora y precio por teléfono o WhatsApp.", ("contacto.html", "Ver contacto", "Contacto")) + "</main>")

# ------------------------------------------------------------------ EDUCACIÓN
PAGES["educacion.html"] = ("Educación",
    head("Educación canina · Can Bages", "Educación canina en Can Bages: baby-can para cachorros, obediencia en grupo, personalizada, en residencia o a domicilio, y corrección de conductas."),
    "<main id=\"main\">" + phero("Educación canina", "Educación canina",
        "Para disfrutar de tu perro y que esté bien integrado en la familia y en la sociedad.",
        "educacion-agility-salto", "Perro saltando un obstáculo junto a su guía", "50% 40%") + """
<section class="sec">
  <p class="scrub" data-scrub>Un perro que sabe lo que puede y no puede hacer, y cuál es su papel en la familia, es un perro sereno, seguro de sí mismo y equilibrado.</p>
  <div class="two" style="margin-top:clamp(40px,6vw,80px)">
    <p class="lede" data-lines>La educación de un perro de casa no es adiestramiento. El adiestramiento busca el máximo rendimiento en una disciplina, como el deporte o el rescate.</p>
    <p class="lede" data-lines>La educación busca que convivas a gusto con tu perro. Te ayudamos a entenderlo a través de la sociabilidad, el juego y la obediencia.</p>
  </div>
</section>

<section class="sec mist" style="padding-top:clamp(70px,9vw,120px)">
  <h2 class="mega" data-chars>Modalidades</h2>
  <div class="stack">
    <article class="card"><div><h3 class="mega">Baby-can</h3><p class="meta">Para cachorros</p><p>Socialización y normas básicas desde el primer día: dónde dormir, el collar y la correa, qué puede morder y dónde hacer sus necesidades. Así evitamos fobias, miedos y ansiedad en el futuro.</p></div><div class="clip"><img src="img/cachorro-nina.jpg" alt="Niña con un cachorro de pastor"></div></article>
    <article class="card"><div><h3 class="mega">Obediencia en grupo</h3><p class="meta">De 4 a 6 meses · dos días por semana</p><p>Varios propietarios con sus perros trabajan a la vez con el educador. Es la opción más económica y la que más trabaja la sociabilidad. Todo el año, salvo del 15 de julio al 15 de septiembre.</p></div><div class="clip"><img src="img/educacion-grupo-campo.jpg" alt="Clase de obediencia en grupo en el campo"></div></article>
    <article class="card"><div><h3 class="mega">Personalizada</h3><p class="meta">En el horario que acordemos</p><p>En el centro, con el educador dedicado solo a ti y a tu perro. Para quien no puede venir a los grupos o quiere un proceso más rápido.</p></div><div class="clip"><img src="img/educacion-adiestramiento.jpg" alt="Educador trabajando con un perro"></div></article>
    <article class="card"><div><h3 class="mega">En residencia</h3><p class="meta">De 6 a 8 semanas</p><p>Tu perro vive en el centro y un instructor se encarga de su cuidado y su educación. Después recomendamos al menos un mes en el grupo de obediencia antes de volver a casa.</p></div><div class="clip"><img src="img/educacion-paseo-guia.jpg" alt="Guía paseando con un perro junto a un obstáculo"></div></article>
    <article class="card"><div><h3 class="mega">A domicilio</h3><p class="meta">4 o 5 semanas</p><p>La opción más rápida e intensiva: el educador va a tu casa y te enseña a controlar a tu perro en casa y en los paseos.</p></div><div class="clip"><img src="img/agility-cono.jpg" alt="Perro corriendo en el campo de entrenamiento"></div></article>
    <article class="card"><div><h3 class="mega">Corrección de conductas</h3><p class="meta">Programa a medida</p><p>Para desobediencia, miedos, inseguridad, dominancia, ansiedad o conductas destructivas. Un especialista en comportamiento canino adapta el programa a tu perro.</p></div><div class="clip"><img src="img/rottweiler.jpg" alt="Rottweiler atento en el campo"></div></article>
  </div>
</section>

<section class="sec-tight">
  <div class="marquee" aria-hidden="true"><div class="marquee-in">
    <span>Sociabilidad</span><span class="dot">●</span><span>Juego</span><span class="dot">●</span><span>Obediencia</span><span class="dot">●</span><span>Agility</span><span class="dot">●</span>
  </div></div>
</section>
""" + cta("Empieza el curso", "Llámanos para conocer los horarios y las fechas de inicio.", ("contacto.html", "Ver contacto", "Contacto")) + "</main>")

# ------------------------------------------------------------------ RESERVAR
PAGES["reservar.html"] = ("Reservar",
    head("Reservar plaza · Can Bages", "Reserva plaza para tu perro en la residencia canina Can Bages."),
    "<main id=\"main\">" + phero("Reservar plaza", "Reserva su plaza",
        "Rellena el formulario y te confirmamos la plaza. El mensaje se prepara en tu correo o en WhatsApp y lo envías tú.",
        "perro-negro-lengua", "Perro negro con la lengua fuera mirando a cámara", "50% 25%") + """
<!-- Precios de la calculadora: cámbialos en data-p1 (primer perro) y data-p2 (siguientes) -->
<section class="sec forest calc" id="calcula" data-p1="26" data-p2="18">
  <div class="head-row">
    <h2 class="mega" data-chars>Calcula el precio</h2>
    <p class="lede" data-lines>Una aproximación según los días y los perros. Te confirmamos el precio final al reservar.</p>
  </div>
  <div class="calc-grid">
    <div class="calc-ctl">
      <div class="calc-row"><label for="cdias-n" class="calc-l">Días de estancia</label>
        <div class="numbox"><input type="number" id="cdias-n" min="1" max="365" value="7" inputmode="numeric" aria-describedby="ctotal-desc"><span>días</span></div></div>
      <input type="range" id="cdias" min="1" max="120" value="7" step="1" aria-label="Días de estancia (deslizar)">
      <div class="calc-scale" aria-hidden="true"><span>1</span><span>30</span><span>60</span><span>90</span><span>120</span></div>
      <div class="calc-row" style="margin-top:34px"><span class="calc-l" id="cperros-l">Perros</span>
        <div class="stepper" role="group" aria-labelledby="cperros-l"><button type="button" id="cmenos" aria-label="Un perro menos">−</button><input type="number" id="cperros" min="1" max="10" value="1" inputmode="numeric" aria-label="Número de perros"><button type="button" id="cmas" aria-label="Un perro más">+</button></div>
      </div>
      <div class="chk" style="margin-top:26px"><input id="crec" type="checkbox"><label for="crec">Recogida y entrega a domicilio</label></div>
    </div>
    <div class="calc-out" id="ctotal-desc" aria-live="polite">
      <p class="calc-l">Total aproximado</p>
      <p class="calc-total"><span id="ctotal">182</span><small> €</small></p>
      <p id="cdesglose">7 días × 26 € (primer perro)</p>
      <p id="cnota" class="calc-note"></p>
    </div>
  </div>
</section>
<section class="sec on-dark">
  <div class="two" style="grid-template-columns:minmax(0,7fr) minmax(0,4fr)">
    <form class="form" id="form" novalidate>
      <fieldset>
        <legend>Propietario</legend>
        <div class="row">
          <div class="field"><label for="nombre">Nombre *</label><input id="nombre" autocomplete="given-name" required></div>
          <div class="field"><label for="apellidos">Apellidos *</label><input id="apellidos" autocomplete="family-name" required></div>
        </div>
        <div class="row">
          <div class="field"><label for="dni">DNI o NIE *</label><input id="dni" autocomplete="off" required pattern="^([XYZxyz]\\d{7}|\\d{8})[A-Za-z]$" title="8 números y una letra, o X/Y/Z, 7 números y una letra"></div>
          <div class="field"><label for="tel">Teléfono *</label><input id="tel" type="tel" autocomplete="tel" required></div>
        </div>
        <div class="field"><label for="domicilio">Domicilio</label><input id="domicilio" autocomplete="street-address"></div>
        <div class="row3">
          <div class="field"><label for="localidad">Localidad</label><input id="localidad" autocomplete="address-level2"></div>
          <div class="field"><label for="provincia">Provincia</label><input id="provincia" autocomplete="address-level1"></div>
          <div class="field"><label for="cp">Código postal</label><input id="cp" inputmode="numeric" autocomplete="postal-code" pattern="\\d{5}" title="5 números"></div>
        </div>
        <div class="field"><label for="email">Correo electrónico</label><input id="email" type="email" autocomplete="email"></div>
      </fieldset>
      <div id="dogs" style="display:grid;gap:22px"></div>
      <button class="add" type="button" id="adddog">Añadir otro perro</button>
      <fieldset>
        <legend>Fechas</legend>
        <div class="row">
          <div class="field"><label for="entrada">Entrada *</label><input id="entrada" type="date" required></div>
          <div class="field"><label for="salida">Salida *</label><input id="salida" type="date" required></div>
        </div>
        <div class="chk"><input id="recogida" type="checkbox"><label for="recogida">Necesito recogida y entrega a domicilio</label></div>
      </fieldset>
      <div class="chk"><input id="rgpd" type="checkbox" required><label for="rgpd">He leído la información sobre protección de datos y acepto que Can Bages use mis datos para gestionar la reserva. *</label></div>
      <details class="legal">
        <summary>Información sobre protección de datos</summary>
        <p style="margin-top:10px"><strong>Responsable:</strong> Residencia Canina Can Bages. <strong>Finalidad:</strong> gestionar tu reserva y la estancia de tu perro. <strong>Legitimación:</strong> tu consentimiento y la prestación del servicio. <strong>Destinatarios:</strong> no se ceden datos a terceros salvo obligación legal. <strong>Derechos:</strong> puedes acceder, rectificar y suprimir tus datos escribiendo a info@canbages.com.</p>
      </details>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <button class="btn btn-fill" type="submit" value="email">Enviar por correo</button>
        <button class="btn" type="submit" value="whatsapp">Enviar por WhatsApp</button>
      </div>
      <p id="msg" role="status"></p>
      <p class="legal" style="margin:0">Los campos con * son obligatorios.</p>
    </form>
    <aside style="align-self:start;position:sticky;top:100px">
      <div class="block"><h3 class="mid straw">Temporada alta</h3><p>En julio, agosto, septiembre, Semana Santa y Navidad reserva con antelación: hay que dejar una paga y señal.</p></div>
      <div class="block"><h3 class="mid straw">Antes de venir</h3><p>Revisa las vacunas que pedimos y los horarios de entrada y salida.</p><a class="btn" href="requisitos.html" data-label="Requisitos">Ver requisitos</a></div>
      <div class="block"><h3 class="mid straw">Prefieres llamar</h3><p><a href="tel:+34937145448">93 714 54 48</a><br><a href="tel:+34610210824">610 210 824</a></p></div>
    </aside>
  </div>
</section>
</main>""")

# ------------------------------------------------------------------ CONTACTO
PAGES["contacto.html"] = ("Contacto",
    head("Contacto · Can Bages", "Teléfonos, correo y cómo llegar a la residencia canina Can Bages, en la C-1415a entre Castellar del Vallès y Sentmenat."),
    "<main id=\"main\">" + phero("Contacto", "Ven a vernos",
        "Estamos en plena naturaleza, entre Castellar del Vallès y Sentmenat.",
        "naturaleza-colina", "Grupo de perros y propietarios en una colina del Vallès", "50% 60%") + """
<section class="sec">
  <div class="two">
    <div>
      <p class="muted" style="font-weight:700">Teléfono y WhatsApp</p>
      <a class="tel" href="tel:+34937145448" data-scramble>93 714 54 48</a>
      <a class="tel" href="tel:+34610210824" data-scramble>610 210 824</a>
    </div>
    <div data-stagger>
      <div class="block"><h3>Hoy</h3><p class="today today-light" data-hoy></p></div>
      <div class="block" style="margin-top:36px"><h3>Correo</h3><p><a href="mailto:info@canbages.com">info@canbages.com</a></p></div>
      <div class="block" style="margin-top:36px"><h3>Dirección</h3><p>Carretera C-1415a, km 30, entre Castellar del Vallès (a 2,5 km) y Sentmenat (a 1,8 km). Barcelona.</p></div>
      <div class="block" style="margin-top:36px"><h3>Síguenos</h3><p><a href="https://www.facebook.com/profile.php?id=100001734379564" target="_blank" rel="noopener">Residencia Canina Can Bages en Facebook</a></p></div>
    </div>
  </div>
  <div class="map" id="map" style="margin-top:clamp(50px,7vw,90px)">
    <div>
      <p class="muted">El mapa lo carga Google cuando lo pides.</p>
      <button class="btn" type="button" id="mapbtn">Ver el mapa</button>
      <p style="margin-top:16px"><a href="https://www.google.com/maps/search/?api=1&query=Residencia+Canina+Can+Bages+Castellar+del+Vall%C3%A8s" target="_blank" rel="noopener">Abrir en Google Maps</a></p>
    </div>
  </div>
</section>
""" + cta("Reserva su plaza", "Rellena el formulario y te confirmamos la plaza.") + "</main>")

# ------------------------------------------------------------------ REQUISITOS
PAGES["requisitos.html"] = ("Requisitos",
    head("Requisitos y horarios · Can Bages", "Vacunas que necesita tu perro, horarios de entrada y salida, medicación, dieta y consejos para su estancia en Can Bages."),
    "<main id=\"main\">" + phero("Antes de venir", "Requisitos",
        "Todo lo que necesita tu perro para alojarse con nosotros.",
        "nave-habitaciones", "La nave cubierta con las habitaciones", "50% 50%") + """
<section class="sec" id="requisitos">
  <div class="two">
    <div>
      <h2 class="big" data-chars>Requisitos</h2>
      <p class="lede" style="margin-top:28px"><strong>Cartilla con vacunas anuales al día con las siguientes vacunas:</strong></p>
    </div>
    <ul class="req" data-stagger>
      <li>Vacuna hexavalente (parvovirus, hepatitis, Brom, leptospirosis, etc.).</li>
      <li>Vacuna de la rabia.</li>
      <li>Vacuna de la <em>Bordetella bronchiseptica</em> (tos de las perreras, neumonía). <strong class="hl">Esta vacuna ha de ser pinchada; si es intranasal u oral, se tiene que poner 6 semanas antes de su estancia.</strong></li>
      <li>Desparasitación interna y externa al día.</li>
      <li>No se admiten perros con enfermedades víricas.</li>
      <li>Perras en celo en temporada (consultar).</li>
    </ul>
  </div>
</section>

<section class="sec mist" id="horarios">
  <div class="head-row">
    <h2 class="mega" data-chars>Horarios</h2>
    <p class="today today-light" data-hoy></p>
  </div>
  <div class="hours" data-stagger>
    <div class="hcard">
      <p class="hseason">Horario de verano · del 1 de abril al 31 de octubre</p>
      <h3 class="mid">Entradas</h3>
      <p>De lunes a viernes de 12:00 a 14:00 y de 17:00 a 19:00.</p>
      <p>Sábado de 12:00 a 14:00.</p>
      <h3 class="mid" style="margin-top:26px">Salidas</h3>
      <p>De lunes a sábado de 10:00 a 12:00.</p>
    </div>
    <div class="hcard dark">
      <p class="hseason">Horario de invierno · del 1 de noviembre al 31 de marzo</p>
      <h3 class="mid">Por las tardes</h3>
      <p>En invierno el horario por las tardes será de 16:00 a 18:00.</p>
      <p class="muted">El resto del horario es igual que en verano.</p>
    </div>
  </div>
  <p class="morning" data-lines>(Si es la primera vez que se queda, se recomienda que sea en horario de la mañana para hacer una buena socialización con el entorno y los perros).</p>
</section>

<section class="sec forest" id="medicacion">
  <div class="two">
    <div>
      <h2 class="big" data-chars>Medicación y dieta</h2>
      <p class="lede" style="margin-top:28px" data-lines>Si tu mascota sigue un tratamiento, indícalo por escrito con las dosis. Para dietas especiales, tráenos el alimento y la cantidad diaria.</p>
    </div>
    <div id="consejos">
      <h2 class="big" data-chars>Consejos</h2>
      <ul class="dots lede" style="margin-top:28px" data-stagger>
        <li>Para estancias largas, primera vez, perros con ansiedad, prueba antes unos días.</li>
        <li>Avísanos del carácter de tu mascota: si pasea con otros perros, si obedece, si es juguetón o si está en celo.</li>
      </ul>
    </div>
  </div>
</section>
""" + cta("¿Tienes dudas?", "Mira las preguntas frecuentes o llámanos.", ("preguntas.html", "Preguntas frecuentes", "Preguntas")) + "</main>")

# ------------------------------------------------------------------ PREGUNTAS
PAGES["preguntas.html"] = ("Preguntas",
    head("Preguntas frecuentes · Can Bages", "Respuestas a las dudas más habituales sobre la residencia canina Can Bages: vacunas, horarios, precios, paseos, medicación y reservas."),
    "<main id=\"main\">" + phero("Preguntas frecuentes", "Preguntas",
        "Lo que más nos preguntan antes de dejarnos a su perro.",
        "perros-tumbados", "Dos perros descansando juntos en el campo", "50% 55%") + """
<section class="sec">
  <div class="faq" data-stagger>
    <details class="faq-item"><summary><span>¿Qué vacunas necesita mi perro para quedarse?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Cartilla con las vacunas anuales al día: hexavalente, rabia y Bordetella bronchiseptica (tos de las perreras), además de la desparasitación interna y externa al día. La vacuna de la Bordetella ha de ser pinchada; si es intranasal u oral, se tiene que poner 6 semanas antes de su estancia. <a href="requisitos.html" data-label="Requisitos">Ver todos los requisitos</a>.</p></div></details>
    <details class="faq-item"><summary><span>¿En qué horario puedo traerlo y recogerlo?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Entradas de lunes a viernes de 12:00 a 14:00 y de 17:00 a 19:00 (en invierno, de 16:00 a 18:00 por la tarde), y sábados de 12:00 a 14:00. Salidas de lunes a sábado de 10:00 a 12:00. Domingos y festivos, cerrado al público.</p></div></details>
    <details class="faq-item"><summary><span>Es su primera vez, ¿cuándo es mejor traerlo?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Por la mañana. Así hace una buena socialización con el entorno y los perros. Para estancias largas, si es su primera vez o si tiene ansiedad, te recomendamos probar antes unos días.</p></div></details>
    <details class="faq-item"><summary><span>¿Hay alguien por la noche?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Sí. Nuestra casa está en el mismo recinto de la residencia, así que estamos presentes las 24 horas para supervisar que todo esté en orden y atender cualquier imprevisto.</p></div></details>
    <details class="faq-item"><summary><span>¿Pasea con otros perros?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Tiene paseos diarios en nuestros 11 patios, individuales o en grupo. Analizamos su carácter y solo lo juntamos con perros compatibles.</p></div></details>
    <details class="faq-item"><summary><span>¿Puede seguir su medicación o su dieta?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Sí. Si sigue un tratamiento, indícalo por escrito con las dosis. Para dietas especiales, tráenos el alimento y la cantidad diaria.</p></div></details>
    <details class="faq-item"><summary><span>¿Cuánto cuesta la estancia?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>26 € por día el primer perro y 18 € por día a partir del segundo de la misma familia. Hay descuento en estancias de más de 30 días. Puedes calcular el precio aproximado en la página de <a href="reservar.html" data-label="Reservar">reservar</a>.</p></div></details>
    <details class="faq-item"><summary><span>¿Pueden estar juntos mis dos perros?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Sí, si se llevan bien pueden compartir una de nuestras 16 habitaciones dobles de 4 × 3 m, y el segundo perro tiene precio reducido.</p></div></details>
    <details class="faq-item"><summary><span>¿Podéis recogerlo en casa?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Sí, tenemos recogida y entrega a domicilio de lunes a viernes. El precio es a valorar según la distancia.</p></div></details>
    <details class="faq-item"><summary><span>¿Admitís perras en celo?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Consúltanos antes de reservar. Tampoco se admiten perros con enfermedades víricas.</p></div></details>
    <details class="faq-item"><summary><span>¿Cómo reservo y cómo pago?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Con el formulario de reserva, por teléfono o por WhatsApp. En julio, agosto, septiembre, Semana Santa y Navidad hay que reservar con antelación y dejar una paga y señal. Puedes pagar en efectivo, con tarjeta o por Bizum.</p></div></details>
    <details class="faq-item"><summary><span>¿Puedo aprovechar para que le hagan peluquería?</span><i aria-hidden="true"></i></summary><div class="faq-a"><p>Sí. En nuestra peluquería lo bañamos, cepillamos y cortamos según su raza para que lo recojas impecable.</p></div></details>
  </div>
</section>
""" + cta("¿Algo más?", "Llámanos o escríbenos por WhatsApp y te lo contamos.", ("contacto.html", "Ver contacto", "Contacto")) + "</main>")


def build():
    for name, (label, h, body) in PAGES.items():
        foot = FOOT.replace("__MEADOW__", '<script src="js/sound.js?v=__VER__" defer></script>\n<script type="module" src="js/valley.js?v=__VER__"></script>\n' if name == "index.html" else "")
        html = h + header(name, label) + body + foot
        # Carga diferida de todas las fotos menos las de cabecera
        html = re.sub(r'<img (?![^>]*fetchpriority)', '<img loading="lazy" decoding="async" ', html)
        html = html.replace("__VER__", VER)
        (ROOT / name).write_text(html, encoding="utf-8")
        print("ok", name)


if __name__ == "__main__":
    build()

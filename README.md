# 🐾 Can Bages — Web de la Residencia Canina

[![Web en producción](https://img.shields.io/badge/demo-prueba.canbages.com-2f6b4f?style=flat-square)](https://prueba.canbages.com)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?style=flat-square&logo=githubpages&logoColor=white)

Nueva web para **Can Bages**, una residencia canina y felina familiar fundada en 1992 en Castellar del Vallès (Barcelona). Está desplegada en un **subdominio de pruebas con dominio propio y HTTPS**, mientras la web actual sigue funcionando en su hosting de siempre.

> 🇬🇧 *Website for a family-run dog boarding business. Static single-page site with no dependencies, deployed on GitHub Pages behind a custom subdomain (DNS CNAME + enforced HTTPS).*

![Captura de la página de inicio](docs/captura-inicio.png)

---

## 📋 Índice

- [Qué es](#-qué-es)
- [Infraestructura y despliegue](#-infraestructura-y-despliegue)
- [Características técnicas](#-características-técnicas)
- [Estructura del repositorio](#-estructura-del-repositorio)
- [Ejecutarlo en local](#-ejecutarlo-en-local)
- [Próximos pasos](#-próximos-pasos)

---

## 🐕 Qué es

Una web informativa de varias páginas, con animaciones al hacer scroll inspiradas en plantillas de Scrolltide:

| Página | Archivo | Contenido |
|---|---|---|
| **Inicio** | `index.html` | Valle 3D interactivo con música, opiniones de clientes, presentación, «El turno de noche», lo que nos hace diferentes (scroll horizontal) y accesos al resto |
| **Residencia** | `residencia.html` | Instalaciones, requisitos de vacunación, horarios, medicación, dieta y consejos |
| **Tarifas** | `tarifas.html` | Precio por día, descuentos, temporada alta y formas de pago |
| **Peluquería** | `peluqueria.html` | Servicio de peluquería canina |
| **Educación** | `educacion.html` | Baby-can, modalidades de obediencia y corrección de conductas |
| **Requisitos** | `requisitos.html` | Vacunas, horarios (con la recomendación de venir por la mañana la primera vez), medicación, dieta y consejos |
| **Preguntas** | `preguntas.html` | Preguntas frecuentes desplegables |
| **Reservar** | `reservar.html` | Calculadora de precio (días con barra deslizante y número de perros) y formulario de reserva (correo o WhatsApp) |
| **Contacto** | `contacto.html` | Teléfonos, correo, dirección y mapa bajo demanda |

## 🌐 Infraestructura y despliegue

La web se sirve con **GitHub Pages** desde la rama `main`. El dominio de la empresa ya existía y tenía su propio hosting, así que la versión nueva se publicó en un **subdominio de pruebas**. Así se puede revisar en un entorno real sin tocar la web en producción.

```mermaid
flowchart LR
    V([Visitante]) -->|prueba.canbages.com| DNS[(DNS de canbages.com)]
    DNS -->|registro CNAME| GH[deiadajup.github.io]
    GH --> P[GitHub Pages<br/>rama main · raíz /]
    P -->|HTTPS forzado<br/>certificado Let's Encrypt| V
    DNS -.->|registro A| H[Hosting actual<br/>canbages.com]
```

**Lo que se configuró:**

1. **DNS:** un registro `CNAME` de `prueba.canbages.com` a `deiadajup.github.io`. El dominio principal mantiene su registro `A` hacia el hosting actual, así que la web antigua no deja de funcionar en ningún momento.
2. **GitHub Pages:** publicación desde `main` (carpeta raíz), con el archivo [`CNAME`](CNAME) que indica el dominio personalizado.
3. **HTTPS:** GitHub emite y renueva automáticamente el certificado TLS (Let's Encrypt) y la opción *Enforce HTTPS* redirige todo el tráfico HTTP a HTTPS.

Puedes comprobarlo tú mismo:

```powershell
Resolve-DnsName prueba.canbages.com   # Windows
```

```bash
dig prueba.canbages.com +short        # Linux / macOS
```

**Pasar a producción** consistiría en apuntar el dominio principal a GitHub Pages (registros `A`/`AAAA` del apex) y actualizar el archivo `CNAME`, sin cambiar nada del código.

## ⚙️ Características técnicas

- **Animaciones con [GSAP](https://gsap.com) 3.13** (ScrollTrigger, SplitText y ScrambleText) y **scroll suave con [Lenis](https://lenis.darkroom.engineering)**. Las librerías están copiadas en `js/vendor/`, así que la web no depende de ningún CDN.
- **Valle 3D en la portada** (`js/valley.js`, con [three.js](https://threejs.org) en `js/vendor/`): colinas, árboles, casa con chimenea y humo, hierba que se mueve con el viento y se aparta bajo el cursor, y perros que corren. Al hacer clic en un perro (o pulsar G) se sienta, mira a la cámara y ladra. Ajusta la calidad sola según el ordenador.
- **Sonido** (`js/sound.js`, Web Audio): ambiente de pradera (brisa que pasa, susurro de la hierba, varios cantos de pájaro y un cuco lejano) y ladridos generados en el navegador, sin archivos de audio. No suena nada hasta que la persona lo activa; tiene botón de silencio y volumen, recuerda la elección y baja la música al salir de la portada.
- **Efectos:** cortina animada entre páginas, cursor propio, botones magnéticos, horario de hoy en vivo, barras de progreso, imagen que se expande a pantalla completa, titulares letra a letra, texto que se ilumina palabra a palabra, texto que se descifra, contadores, fotos que se destapan con parallax, escena fijada que encoge la foto, scroll horizontal, tarjetas que se apilan, cinta de palabras que acelera con el scroll, foto que sigue al cursor y borde curvo que se aplana.
- **Accesible:** si el sistema pide reducir el movimiento (`prefers-reduced-motion`, por ejemplo con «Efectos de animación» desactivado en Windows), se mantienen las animaciones suaves y se quitan el scroll suave, los efectos fijados y el parallax. Si el JavaScript no carga, la web se muestra completa y estática.
- **Sin cachés viejas:** los enlaces a CSS y JS llevan `?v=` con la fecha de generación.
- **Tipografía variable** Archivo alojada en `fonts/`; algunas animaciones juegan con su eje de anchura.
- **Formulario de reserva sin servidor:** valida los campos y prepara el mensaje para enviarlo por correo (`mailto:`) o por WhatsApp.
- **Páginas generadas** con `_fuente/build.py`: la cabecera, el menú y el pie se escriben una sola vez. GitHub Pages no publica la carpeta `_fuente`.

## 📁 Estructura del repositorio

```
CanBages/
├── index.html, residencia.html, tarifas.html, peluqueria.html,
│   educacion.html, reservar.html, contacto.html   # Páginas (generadas)
├── css/site.css         # Estilos comunes
├── js/site.js           # Navegación, animaciones y formulario
├── js/valley.js         # Valle 3D de la portada
├── js/sound.js          # Música y ladridos
├── js/vendor/           # GSAP y Lenis
├── fonts/archivo.woff2  # Tipografía
├── img/                 # Fotos
├── _fuente/build.py     # Generador de las páginas
├── CNAME                # Dominio personalizado para GitHub Pages
└── README.md
```

## 💻 Ejecutarlo en local

Levanta un servidor local (abrir el archivo directamente no carga la tipografía). Para cambiar textos, edita `_fuente/build.py` y ejecuta `python3 _fuente/build.py`:

```bash
git clone https://github.com/Deiadajup/CanBages.git
cd CanBages
python -m http.server 8000
# Abre http://localhost:8000
```

## 🚀 Próximos pasos

- [ ] Sustituir las fotos antiguas (500 px) por fotos y vídeos actuales del centro.
- [ ] Convertir las imágenes a WebP para que pesen menos.
- [ ] Enviar el formulario de reservas a un servicio (por ejemplo Formspree) en lugar de abrir el correo.
- [ ] Añadir un *workflow* de GitHub Actions que valide el HTML y pase una auditoría de Lighthouse en cada *push*.
- [ ] Migrar el dominio principal `canbages.com` a la nueva web.

---

Hecho por [@Deiadajup](https://github.com/Deiadajup) para el negocio familiar.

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

Una web informativa para clientes de la residencia, con estas secciones:

| Sección | Contenido |
|---|---|
| **Inicio** | Presentación rápida, llamada a la acción para reservar o llamar |
| **Presentación** | Historia del centro, equipo veterinario, licencias |
| **Residencia** | Instalaciones, peluquería, tarifas, reservas y formas de pago |
| **Educación** | Cursos de educación canina |
| **Álbum** | Galería de fotos |
| **Contacto** | Teléfonos, correo y cómo llegar (Google Maps) |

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

- **Sin frameworks ni dependencias.** Todo está en un único `index.html` de unos 20 KB (HTML, CSS y JavaScript). No carga fuentes ni librerías externas, así que es muy rápida.
- **Navegación de una sola página (SPA)** con *routing* por hash (`#inicio`, `#res-tarifas`…) hecho con JavaScript puro; todo el script ocupa unas 30 líneas. Los enlaces se pueden compartir y los botones atrás/adelante del navegador funcionan.
- **Diseño adaptable (responsive)** con CSS Grid, `auto-fit` y `clamp()` para que se vea bien en móvil, tablet y escritorio.
- **Modo oscuro automático** según la preferencia del sistema (`prefers-color-scheme`), usando variables CSS.
- **Formulario de reserva sin servidor.** Comprueba los campos obligatorios y prepara un correo con todos los datos, listo para enviar al centro (`mailto:`).
- **Galería tolerante a fallos.** Las imágenes se cargan en diferido (`loading="lazy"`) y, si una foto no existe, se oculta sin romper el diseño.
- **SEO y accesibilidad básicos:** `lang="es"`, meta descripción, textos alternativos en imágenes y enlaces `tel:` para llamar desde el móvil.

## 📁 Estructura del repositorio

```
CanBages/
├── index.html      # La web completa (HTML + CSS + JS)
├── CNAME           # Dominio personalizado para GitHub Pages
├── docs/
│   └── captura-inicio.png
└── README.md
```

## 💻 Ejecutarlo en local

No hace falta instalar nada. Clona el repositorio y abre `index.html` en el navegador, o levanta un servidor local:

```bash
git clone https://github.com/Deiadajup/CanBages.git
cd CanBages
python -m http.server 8000
# Abre http://localhost:8000
```

## 🚀 Próximos pasos

- [ ] Subir las fotos reales del centro a la carpeta `img/` (la web ya está preparada para cargarlas).
- [ ] Convertir las imágenes a WebP para que pesen menos.
- [ ] Enviar el formulario de reservas a un servicio (por ejemplo Formspree) en lugar de abrir el correo.
- [ ] Añadir un *workflow* de GitHub Actions que valide el HTML y pase una auditoría de Lighthouse en cada *push*.
- [ ] Migrar el dominio principal `canbages.com` a la nueva web.

---

Hecho por [@Deiadajup](https://github.com/Deiadajup) para el negocio familiar.

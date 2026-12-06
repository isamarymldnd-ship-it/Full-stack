# Astro Barbería

**Proyecto final de Desarrollo Full Stack**

Universidad Interamericana de Puerto Rico, Recinto de Fajardo

**Estudiante:** Isamary Maldonado

**Profesora:** Milagros Donato

**Año:** 2026

**Página web:** https://astro-barberia.netlify.app

**Código:** https://github.com/isamarymldnd-ship-it/Full-stack

## Sobre el proyecto

Astro Barbería es una página web que desarrollé para reunir los servicios de una barbería en un solo lugar. La idea fue que el cliente pudiera ver los servicios, sacar una cita, solicitar una membresía y comprar productos sin tener que hacer todo por separado.

Para realizarlo trabajé la parte visual con HTML, CSS y JavaScript. Después conecté los formularios con un servidor hecho en Node.js y Express, y utilicé MongoDB Atlas para guardar la información. También incluí funciones para los administradores.

## Funciones principales

- Crear una cuenta, iniciar sesión y consultar Mi Perfil.
- Reservar y cancelar citas en las sucursales de Fajardo, Ponce y Mayagüez.
- Solicitar las membresías Basic ($15), Pro ($30) y Premium ($50).
- Revisar y aprobar o rechazar membresías desde una cuenta de administrador.
- Ver productos, añadirlos al carrito y registrar órdenes.
- Controlar el inventario desde el servidor.
- Probar pagos con Stripe Checkout, sin utilizar dinero real.
- Consultar la galería y enviar mensajes de contacto.

Las cuentas están protegidas con JWT y contraseñas protegidas con bcryptjs. Para los administradores también se configuró la verificación en dos pasos con Google Authenticator.

## Tecnologías que utilicé

| Parte del proyecto | Tecnologías |
|---|---|
| Página web | HTML5, CSS3 y JavaScript |
| Servidor | Node.js y Express |
| Base de datos | MongoDB Atlas y Mongoose |
| Inicio de sesión | JWT, bcryptjs y Google Authenticator |
| Pagos de prueba | Stripe Checkout y webhooks |
| Publicación | GitHub, Netlify y Tailscale Funnel |
| Protección adicional | Cloudflare Turnstile |

## Cómo funciona

La página está publicada en Netlify. Cuando una persona inicia sesión, reserva una cita o hace un pedido, el navegador envía la solicitud a la API. Esas solicitudes pasan por Tailscale Funnel hasta llegar al servidor Express, que trabaja con MongoDB Atlas.

```text
Navegador → Netlify → Tailscale Funnel → Express → MongoDB Atlas
```

En esta versión, el backend funciona desde una computadora local. Por eso, para que la API pública responda, la computadora debe estar encendida y tener funcionando Node.js, Tailscale y la conexión a internet. Netlify publica la página, pero no ejecuta este backend mediante Netlify Functions.

## Organización de archivos

```text
backend/       Servidor, rutas, modelos y conexión a MongoDB
html/          Páginas y JavaScript del sitio
css/           Estilos de la página
imagen/        Imágenes utilizadas en el proyecto
netlify.toml   Configuración y redirección de la API
README.md      Información general del proyecto
```

La documentación académica está guardada aparte, en la carpeta `Astro_Documentacion_Final`.

## Cómo ejecutarlo en la computadora

Primero hay que tener Node.js instalado y configurar las credenciales del proyecto en `backend/.env`. Ese archivo contiene datos privados de conexión, autenticación y servicios externos, por lo que **no debe subirse a GitHub**.

Desde la carpeta principal del proyecto, se puede iniciar el servidor con PowerShell:

```powershell
cd backend
npm ci
npm start
```

Después se abre la página en:

`http://localhost:3000/html/Home.html`

Para revisar si el backend está funcionando:

`http://localhost:3000/api/test`

Si todo está bien, debe responder `Backend funcionando correctamente`.

## Pruebas realizadas

Durante el desarrollo probé el registro y el inicio de sesión, las citas, las solicitudes de membresías, el carrito y las órdenes. También revisé las restricciones de acceso para clientes y administradores y la conexión con MongoDB Atlas.

En las últimas comprobaciones, la ruta `/api/test` respondió correctamente desde la computadora local, Tailscale Funnel y el dominio de Netlify. El código quedó sincronizado en la rama `main` de GitHub.

Stripe se utiliza en **modo de prueba**. Se comprobaron pagos y cambios de inventario en el entorno local, pero no quedó confirmada una entrega firmada del webhook desde Stripe Dashboard al servidor público. La comprobación final de una membresía desde el formulario hasta Mi Perfil y el panel de administración también se deja identificada como pendiente.

## Para la entrega

El proyecto se acompaña de un informe final, manual de usuario, documentación técnica, registro de pruebas y video de demostración. Los archivos de código no incluyen contraseñas, el archivo `.env` ni las carpetas de dependencias.

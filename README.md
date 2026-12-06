# Astro Barbería

Proyecto académico de Desarrollo Full Stack — Universidad Interamericana de Puerto Rico, Recinto de Fajardo.

**Estudiante:** Isamary Maldonado
**Profesora:** Milagros Donato
**Entrega:** 5 de diciembre de 2026
**Sitio:** https://astro-barberia.netlify.app

## Descripción

Astro Barbería integra cuentas de clientes, citas, membresías, catálogo de productos, carrito, órdenes y pagos de prueba. El sistema usa HTML, CSS y JavaScript para el frontend; Node.js y Express para la API REST; y MongoDB Atlas para la persistencia.

## Tecnologías

- **Frontend:** HTML5, CSS3, JavaScript, Fetch API y JSON.
- **Backend:** Node.js, Express, Mongoose, JWT, bcryptjs y dotenv.
- **Protección:** roles de cliente/administrador, Cloudflare Turnstile y TOTP mediante Google Authenticator para administradores.
- **Pagos:** Stripe Checkout y webhooks **en modo sandbox**.
- **Publicación:** Netlify, GitHub y Tailscale Funnel.

## Arquitectura real comprobada

```text
Navegador
   |
   v
Netlify (frontend)
   | /api/*
   v
Tailscale Funnel (HTTPS)
   |
   v
Express en una computadora local (puerto 3000)
   |
   v
MongoDB Atlas
```

**Importante:** Netlify no mantiene por sí solo el servidor Express en funcionamiento en esta configuración. La API pública depende de que el equipo local, Node.js, Tailscale y la red estén disponibles. Una publicación del frontend no prueba que los cambios recientes ya estén desplegados.

## Funciones

- Registro, inicio/cierre de sesión y acceso a Mi Perfil.
- JWT, control de roles y doble factor para administradores.
- Citas: crear, consultar, reprogramar y cancelar; sucursales Fajardo, Ponce y Mayagüez.
- Membresías Basic ($15), Pro ($30) y Premium ($50), con solicitudes pendientes y revisión administrativa.
- Tienda, carrito, órdenes y control de inventario en el servidor. La tienda no muestra cantidades exactas de stock.
- Stripe Checkout en prueba, recepción de los eventos `checkout.session.completed` y `checkout.session.expired`.
- Contacto, galería y páginas informativas.

## Carpetas principales

```text
backend/             API, modelos, autenticación y pagos
html/                páginas y JavaScript del cliente
css/                 estilos
imagen/              recursos visuales
netlify.toml         configuración de publicación y redirecciones
README.md            información general
```

La documentación académica se conserva **fuera** de la carpeta del proyecto, en `Astro_Documentacion_Final`.

## Instalación local

Desde la raíz del repositorio:

```powershell
cd backend
npm ci
```

Crea `backend/.env` con los valores autorizados para tu entorno. Variables utilizadas en el proyecto:

```dotenv
PORT=3000
MONGODB_URI=
MONGODB_DB_NAME=
JWT_SECRET=
TOTP_ENCRYPTION_KEY=
TURNSTILE_ENABLED=
TURNSTILE_SECRET_KEY=
TURNSTILE_ALLOWED_HOSTNAMES=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

**No copies secretos reales al repositorio.** Luego:

```powershell
npm start
```

Abre `http://localhost:3000/html/Home.html` y verifica `http://localhost:3000/api/test`.

## API destacada

| Ruta | Uso |
|---|---|
| `GET /api/test` | Verificación del servidor |
| `POST /api/auth/register` y `POST /api/auth/login` | Autenticación |
| `/api/citas` | Gestión de citas bajo JWT |
| `GET /api/productos` | Catálogo |
| `/api/ordenes` | Gestión de órdenes protegidas |
| `POST /api/auth/cuenta/membresia` | Solicitud vinculada al usuario autenticado |
| `POST /api/membresias` | Ruta anterior deshabilitada (410 para sesión válida) |
| `/api/membresias/admin/*` | Revisión administrativa |
| `POST /api/pagos/checkout/:id` | Iniciar Stripe Checkout |
| `POST /api/pagos/webhook` | Eventos Stripe firmados |

La ruta vinculada almacena `usuario` como ObjectId en la colección nativa. El script de cierre comprueba y, si coincide con el código esperado, alinea el modelo Mongoose con este campo y maneja conflictos `E11000` con HTTP 409. MongoDB Atlas cuenta con el índice único parcial `usuario_membresia_vigente_unica`, creado manualmente para bloquear dos documentos pendientes o activos para un mismo ObjectId. No se crea automáticamente al clonar el proyecto.

## Pruebas realizadas

- Registro/login (6/6), citas (7/7) y carrito/tienda (9/9) en las pruebas informadas.
- JWT sin token, JWT falso y panel de administración sin sesión: HTTP 401.
- `/api/test` accesible desde localhost, Tailscale Funnel y Netlify en las verificaciones efectuadas.
- Las rutas HTML de Home, Membresías y Sign In respondieron HTTP 200.
- Pago de prueba y recepción de webhook local con actualización de orden e inventario.
- Solicitudes a `/api/pagos/webhook` sin firma: HTTP 400 en los tres accesos.
- Stripe Dashboard: endpoint público habilitado para los eventos de Checkout en **modo prueba**.
- Índice único parcial de membresías confirmado. Dos registros de prueba sin usuario fueron respaldados y eliminados.
- `node --check` ejecutado sin errores en los archivos principales revisados.

## Pendientes y limitaciones

- No hay confirmación aportada de **entrega firmada HTTP 200 desde el webhook público de Stripe Dashboard**. El rechazo HTTP 400 de solicitudes sin firma no demuestra esa entrega.
- La prueba final del formulario de membresía autenticado, reflejada simultáneamente en Mi Perfil y el panel admin, debe comprobarse o documentarse como pendiente.
- Los cambios locales deben revisarse y subirse a GitHub antes de afirmar que están publicados. El push puede activar un deploy de Netlify, sujeto a créditos.
- Una membresía con estado `activa` y fecha vencida puede seguir ocupando el índice único hasta que cambie de estado. El script de cierre intenta aplicar manejo HTTP 409 para el error `E11000`; la expiración de membresías sigue siendo una limitación.
- Se necesita alojamiento independiente y una auditoría más amplia antes de una operación comercial permanente.

## Entrega

Los documentos actualizados (`Informe Final`, `Manual de Usuario`, `Documentación Técnica` y `Pruebas y Checklist`) se entregan por separado. La carpeta de código no debe contener `.env`, `node_modules` ni respaldos de MongoDB.

## Cierre de entrega

El script `00_FINALIZAR_ASTRO.ps1` deja una copia de código y documentos en una carpeta hermana de `Full stack`, genera un reporte y prepara un ZIP sin `.env`, `.git` ni `node_modules`. La publicación GitHub/Netlify es opcional y requiere confirmación. Para el video, usar el entorno local con backend y MongoDB activos y no exhibir credenciales ni códigos de segundo factor.

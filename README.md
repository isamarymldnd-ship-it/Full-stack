# Astro Barbería

## Descripción del proyecto

Astro Barbería es un sistema web desarrollado como proyecto final del curso de Desarrollo Full Stack. Su propósito es facilitar la administración de servicios y productos de una barbería mediante una plataforma que integra distintas funciones para clientes y administradores.

El sistema permite realizar registros de usuarios, gestionar citas, consultar productos, procesar órdenes y enviar solicitudes de membresías y mensajes de contacto. Para su desarrollo se implementó una arquitectura que conecta el frontend con un servidor backend y una base de datos MongoDB Atlas.

La aplicación se encuentra publicada en Netlify y puede accederse mediante el siguiente enlace: https://astro-barberia.netlify.app. El frontend se comunica con una API REST desarrollada con Node.js y Express, mientras que MongoDB Atlas permite almacenar la información del sistema. El acceso a la base de datos se configura mediante variables de entorno para evitar publicar credenciales privadas.

## Objetivo

Desarrollar una aplicación web funcional que integre tecnologías de frontend y backend, utilizando una API REST y una base de datos para almacenar y administrar información.

## Tecnologías utilizadas

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Node.js
- Express.js
- Mongoose
- JWT
- bcrypt

**Base de datos**
- MongoDB Atlas

**Herramientas**
- Visual Studio Code
- Git
- GitHub
- Validadores W3C
- Netlify (alojamiento del frontend y funciones del backend)

## Funcionalidades del sistema

El proyecto incluye las siguientes funcionalidades:

- Registro e inicio de sesión de usuarios.
- Autenticación mediante JWT.
- Control de acceso para clientes y administradores.
- Creación, consulta y eliminación de citas.
- Visualización y administración de productos.
- Carrito de compras y registro de órdenes.
- Solicitudes de membresías Basic, Gold y Premium.
- Formulario de contacto.
- Galería e información general de la barbería.

## Estructura del proyecto

El código fuente está organizado en cuatro carpetas principales:

- `backend/`: servidor, rutas, modelos, autenticación y conexión con la base de datos.
- `html/`: páginas web y JavaScript del frontend.
- `css/`: hoja de estilos.
- `imagen/`: recursos gráficos utilizados en la aplicación.

## Instalación y ejecución

### Acceso a la aplicación publicada

Astro Barbería está disponible en:

https://astro-barberia.netlify.app

La aplicación utiliza Netlify para publicar el frontend y ejecutar el backend mediante Netlify Functions. MongoDB Atlas se utiliza como base de datos.

### Instalación local

**1. Clonar el repositorio**

```bash
git clone https://github.com/isamarymldnd-ship-it/Full-stack.git
```

**2. Acceder al proyecto**

```bash
cd Full-stack
```

**3. Instalar las dependencias**

```bash
npm install
cd backend
npm install
```

**4. Configurar las variables de entorno**

Crear un archivo `.env` dentro de la carpeta `backend` con las siguientes variables:

```dotenv
MONGODB_URI=tu_cadena_de_conexion
JWT_SECRET=tu_clave_secreta
PORT=3000
```

Las credenciales reales no se incluyen en GitHub por razones de seguridad.

**5. Ejecutar el backend localmente**

Desde la carpeta `backend`:

```bash
npm start
```

**6. Ejecutar la aplicación completa**

Para reproducir el entorno de Netlify y utilizar las rutas `/api`, regresar a la carpeta principal y ejecutar:

```bash
npx netlify dev
```

La terminal mostrará la dirección local donde estará disponible la aplicación.

**Nota:** Para utilizar la base de datos, MongoDB Atlas debe permitir la conexión desde el entorno correspondiente. El repositorio es privado y requiere autorización para clonarlo.

## Pruebas realizadas

Durante el desarrollo se realizaron pruebas para comprobar el funcionamiento de la aplicación, incluyendo:

- Conexión del servidor con MongoDB Atlas.
- Registro e inicio de sesión.
- Validación de autenticación y permisos.
- Operaciones relacionadas con citas, productos y órdenes.
- Registro de solicitudes de membresías.
- Almacenamiento de mensajes de contacto.
- Validación de los archivos HTML y CSS mediante W3C.

Las pruebas permitieron identificar y corregir errores durante el proceso de implementación.

## Conclusión

El desarrollo de Astro Barbería permitió integrar los conocimientos adquiridos sobre programación web, manejo de bases de datos, autenticación y desarrollo de API REST.

El proyecto representa una aplicación práctica de las tecnologías Full Stack y demuestra la comunicación entre una interfaz web, un servidor y una base de datos.

## Información del proyecto

**Institución:** Universidad Interamericana de Puerto Rico

**Curso:** Desarrollo Full Stack

**Proyecto:** Astro Barbería

**Tipo:** Proyecto final académico

## Tienda, inventario y pago de demostración

- La tienda consulta el catálogo mediante GET /api/productos y permite reintentar si la consulta falla.
- El 16 de noviembre de 2026 se verificaron 30 unidades de Feather Razor, Wax Bowl y Tijeras de barbero en MongoDB Atlas.
- Probar pago usa el total del carrito en una simulación sin cargos. Enviar orden registra el pedido mediante la API.
- Para probar en Windows, entra a backend, ejecuta `npm start` y abre `/html/tienda.html` en el puerto que indique la terminal.
- Valida los archivos fuente con el [Nu HTML Checker de W3C](https://validator.w3.org/nu/).

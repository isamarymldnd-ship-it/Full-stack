# Astro Barbería

## Descripción del proyecto

Astro Barbería es un sistema web desarrollado como proyecto final del curso de Desarrollo Full Stack. Su propósito es facilitar la administración de servicios y productos de una barbería mediante una plataforma que integra distintas funciones para clientes y administradores.

El sistema permite realizar registros de usuarios, gestionar citas, consultar productos, procesar órdenes y enviar solicitudes de membresías y mensajes de contacto. Para su desarrollo se implementó una arquitectura que conecta el frontend con un servidor backend y una base de datos MongoDB Atlas.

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

**1. Clonar el repositorio**

```bash
git clone https://github.com/isamarymldnd-ship-it/Full-stack.git
```

**2. Acceder al backend**

```bash
cd Full-stack/backend
```

**3. Instalar las dependencias**

```bash
npm install
```

**4. Configurar las variables de entorno**

Crear un archivo `.env` dentro de la carpeta `backend` con la siguiente configuración:

```env
MONGODB_URI=tu_cadena_de_conexion
JWT_SECRET=tu_clave_secreta
PORT=3000
```

Por razones de seguridad, las credenciales reales no se incluyen en el repositorio.

**5. Ejecutar el servidor**

```bash
npm start
```

**6. Acceder a la aplicación**

Abrir `html/Home.html` en el navegador. Para utilizar las funciones conectadas a MongoDB Atlas, el backend debe permanecer en ejecución.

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
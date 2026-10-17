# Astro Barbería

## Descripción del proyecto

Astro Barbería es una aplicación web Full Stack desarrollada para una barbería. Su objetivo es facilitar la interacción entre los clientes y el negocio mediante una plataforma que permite consultar información, explorar productos, gestionar citas, solicitar membresías y enviar mensajes de contacto.

El proyecto integra una interfaz web con un servidor backend y una base de datos MongoDB Atlas.

## Tecnologías utilizadas

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JSON Web Token (JWT)
- bcrypt

**Herramientas de desarrollo**
- Visual Studio Code
- Git y GitHub
- Validadores W3C de HTML y CSS

## Funcionalidades principales

### Registro e inicio de sesión
- Registro de nuevos usuarios.
- Inicio de sesión con correo electrónico y contraseña.
- Contraseñas protegidas mediante bcrypt.
- Autenticación mediante JWT.
- Roles de usuario: cliente y administrador.

### Gestión de citas
- Creación de citas.
- Consulta de citas.
- Eliminación de citas.
- Protección de rutas mediante autenticación.

### Tienda
- Visualización de productos.
- Carrito de compras.
- Creación de órdenes.
- Consulta de órdenes.
- Administración de productos mediante rutas protegidas.

### Membresías
- Formulario de solicitud de membresías.
- Opciones Basic, Gold y Premium.
- Almacenamiento de solicitudes en MongoDB Atlas.

### Contacto
- Formulario de contacto.
- Almacenamiento de mensajes en la base de datos.

### Otras secciones
- Página de inicio.
- Información de la barbería.
- Galería de imágenes.

## Estructura del proyecto

```text
Full stack/
├── backend/
│   ├── config/
│   ├── midleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
├── css/
│   └── stile.css
├── html/
│   ├── Home.html
│   ├── about.html
│   ├── app.js
│   ├── cita.html
│   ├── contacto.html
│   ├── galeria.html
│   ├── membresia.html
│   ├── signin.html
│   └── tienda.html
├── imagen/
├── .gitignore
└── README.md
```

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/isamarymlnd-ship-it/Full-stack.git
cd Full-stack
```

### 2. Instalar las dependencias del backend

```bash
cd backend
npm install
```

### 3. Configurar las variables de entorno

Crear un archivo `.env` dentro de `backend` y configurar las siguientes variables:

```env
MONGODB_URI=tu_cadena_de_conexion_mongodb
JWT_SECRET=tu_clave_secreta_segura
PORT=3000
```

**Importante:** El archivo `.env` contiene información confidencial y no debe publicarse en GitHub.

### 4. Iniciar el servidor

```bash
npm start
```

El backend utiliza el puerto 3000 cuando se configura `PORT=3000`.

### 5. Abrir el frontend

Abrir el archivo `html/Home.html` en un navegador web.

Para utilizar las funciones que dependen del backend, el servidor debe estar ejecutándose y la configuración de conexión del frontend debe coincidir con su dirección.

## API REST

El backend incluye rutas para las siguientes operaciones:

| Módulo | Función |
|---|---|
| Autenticación | Registro e inicio de sesión |
| Citas | Crear, consultar y eliminar citas |
| Productos | Consultar y administrar productos |
| Órdenes | Crear y consultar órdenes |
| Membresías | Registrar solicitudes de membresía |
| Contacto | Recibir mensajes de contacto |

Algunas operaciones requieren un token JWT y permisos de administrador.

## Seguridad

El proyecto implementa las siguientes medidas:

- Protección de contraseñas mediante bcrypt.
- Autenticación mediante JWT.
- Control de acceso basado en roles.
- Variables de entorno para información confidencial.
- Exclusión de archivos sensibles mediante `.gitignore`.

Estas medidas forman parte de la implementación académica y no representan una certificación de seguridad para producción.

## Validación y pruebas

Durante el desarrollo se realizaron pruebas de:

- Validación de las ocho páginas HTML mediante W3C.
- Validación de la hoja de estilos CSS mediante W3C.
- Conexión del backend con MongoDB Atlas.
- Registro e inicio de sesión.
- Protección de rutas.
- Operaciones de citas.
- Registro de membresías y mensajes de contacto.
- Operaciones relacionadas con productos y órdenes.

## Propósito académico

Proyecto desarrollado como parte del aprendizaje de desarrollo web Full Stack, integrando frontend, backend, autenticación, API REST y base de datos NoSQL.

## Estado del proyecto

Proyecto académico desarrollado y sometido a pruebas funcionales. Su publicación en GitHub forma parte de la preparación de la entrega final.
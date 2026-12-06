
require("dotenv").config({
    path: __dirname + "/.env"
});

const express = require("express");
const cors = require("cors");
const path = require("path");

// ======================================
// IMPORTAR RUTAS
// ======================================

const authRoutes = require("./routes/auth");
const citasRoutes = require("./routes/citas");
const productosRoutes = require("./routes/productos");
const ordenesRoutes = require("./routes/ordenes");
const membresiasRoutes = require("./routes/membresias");
const contactoRoutes = require("./routes/contacto");
const { router: pagosRoutes, webhookStripe } = require("./routes/pagos");

// ======================================
// CONEXIÓN A MONGODB
// ======================================

const { connectToMongoDB } = require("./mongoConnection");

// ======================================
// CONFIGURAR SERVIDOR
// ======================================

const app = express();
const PORT = process.env.PORT || 3000;

// ======================================
// MIDDLEWARES
// ======================================

app.use(cors());
app.post("/api/pagos/webhook", express.raw({ type: "application/json" }), webhookStripe);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ======================================
// RUTAS DE LA API
// ======================================

// Autenticación
app.use("/api/auth", authRoutes);

// Citas
app.use("/api/citas", citasRoutes);

// Productos
app.use("/api/productos", productosRoutes);

// Órdenes / Pedidos
app.use("/api/ordenes", ordenesRoutes);
app.use("/api/pagos", pagosRoutes);

// Membresías
app.use("/api/membresias", membresiasRoutes);

// Contacto
app.use("/api/contacto", contactoRoutes);

// ======================================
// ARCHIVOS ESTÁTICOS
// ======================================

app.use(
    "/css",
    express.static(path.join(__dirname, "../css"))
);

app.use(
    "/imagen",
    express.static(path.join(__dirname, "../imagen"))
);

app.use(
    "/html",
    express.static(path.join(__dirname, "../html"))
);

// ======================================
// PÁGINA PRINCIPAL
// ======================================

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "../html/Home.html")
    );
});

// ======================================
// PRUEBAS DE LA API
// ======================================

app.get("/api", (req, res) => {
    res.json({
        mensaje: "API de Astro Barberia funcionando",
        version: "1.0.0"
    });
});

app.get("/api/test", (req, res) => {
    res.json({
        mensaje: "Backend funcionando correctamente"
    });
});

// ======================================
// RUTA NO ENCONTRADA
// ======================================

app.use((req, res) => {
    res.status(404).json({
        mensaje: "Ruta no encontrada"
    });
});

// ======================================
// CONECTAR MONGODB E INICIAR SERVIDOR
// ======================================

async function startServer() {
    try {
        await connectToMongoDB();

        app.listen(PORT, () => {
            console.log(
                `Servidor corriendo en http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error("No se pudo iniciar el servidor.");
        console.error(error);
        process.exit(1);
    }
}

// Iniciar el servidor solamente cuando se ejecuta directamente con Node.js
if (require.main === module) {
    startServer();
}

// Exportar Express para utilizarlo en Netlify Functions
module.exports = app;
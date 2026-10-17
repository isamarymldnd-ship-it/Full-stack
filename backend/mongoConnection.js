
const dns = require("dns");

// ======================================
// ASTRO BARBERÍA
// CONEXIÓN A MONGODB ATLAS
// ======================================

// Configuración de servidores DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Importar Mongoose
const mongoose = require("mongoose");

// Obtener URI desde el archivo .env
const uri = process.env.MONGODB_URI;

// ======================================
// FUNCIÓN PARA CONECTAR MONGODB
// ======================================

async function connectToMongoDB() {
    try {

        // Verificar que existe la URI
        if (!uri) {
            throw new Error(
                "No se encontró MONGODB_URI en el archivo .env"
            );
        }

        // Conectar con MongoDB Atlas
        await mongoose.connect(uri, {
            family: 4,
            autoSelectFamily: false,
            serverSelectionTimeoutMS: 20000
        });

        // ======================================
        // VERIFICAR CONEXIÓN
        // ======================================

        await mongoose.connection.db.admin().command({
            ping: 1
        });

        console.log("MongoDB conectado correctamente");
        console.log("Prueba de ping completada");

        // Mostrar la base de datos utilizada
        console.log(
            "Base de datos activa:",
            mongoose.connection.name
        );

        // Mostrar estado de conexión
        console.log(
            "Estado de conexión:",
            mongoose.connection.readyState === 1
                ? "Conectado"
                : "Desconectado"
        );

        return mongoose.connection;

    } catch (error) {

        // ======================================
        // MANEJO DE ERRORES
        // ======================================

        console.error("ERROR COMPLETO DE MONGODB:");
        console.error(error);
        console.error("CAUSA:", error.cause);

        throw error;
    }
}

// ======================================
// EXPORTAR FUNCIONES
// ======================================

module.exports = {
    connectToMongoDB,
    mongoose
};

const dns = require("dns");
const mongoose = require("mongoose");

// ======================================
// ASTRO BARBERIA - MONGODB ATLAS
// ======================================

// Configuracion DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Guardar una conexion en proceso para reutilizarla
let conexionPendiente = null;

// ======================================
// CONECTAR A MONGODB
// ======================================

async function connectToMongoDB() {

    const uri = process.env.MONGODB_URI;

    if (!uri) {
        throw new Error("Falta configurar MONGODB_URI");
    }

    // Reutilizar conexion existente
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    // Evitar conexiones simultaneas
    if (!conexionPendiente) {
        conexionPendiente = mongoose.connect(uri, {
            family: 4,
            autoSelectFamily: false,
            serverSelectionTimeoutMS: 20000
        }).catch(error => {
            conexionPendiente = null;
            throw error;
        });
    }

    await conexionPendiente;

    console.log("MongoDB conectado correctamente");

    return mongoose.connection;
}

// ======================================
// EXPORTAR FUNCIONES
// ======================================

module.exports = {
    connectToMongoDB,
    mongoose
};
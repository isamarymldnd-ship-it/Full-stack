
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
// SELECCIONAR BASE DE DATOS
// ======================================

function obtenerNombreBaseDatos() {

    // Base de datos indicada en el .env
    const dbName = (
        process.env.MONGODB_DB_NAME || ""
    ).trim();

    if (dbName) {
        return dbName;
    }

    // Produccion: conservar base de datos actual
    if (
        process.env.NODE_ENV === "production"
    ) {
        return "test";
    }

    // Evitar conectar localhost accidentalmente
    // a la base de datos de produccion
    throw new Error(
        "Falta MONGODB_DB_NAME en el .env local. " +
        "Configura MONGODB_DB_NAME=astro_2fa_test"
    );
}

// ======================================
// CONECTAR A MONGODB
// ======================================

async function connectToMongoDB() {

    const uri = process.env.MONGODB_URI;

    if (!uri) {
        throw new Error(
            "Falta configurar MONGODB_URI"
        );
    }

    const nombreBaseDatos = obtenerNombreBaseDatos();

    // Reutilizar conexion existente
    if (mongoose.connection.readyState === 1) {

        if (
            mongoose.connection.name !== nombreBaseDatos
        ) {
            throw new Error(
                "La conexion activa usa otra base de datos. " +
                "Reinicia el servidor."
            );
        }

        return mongoose.connection;
    }

    // Evitar conexiones simultaneas
    if (!conexionPendiente) {

        conexionPendiente = mongoose.connect(uri, {

            // Seleccionar base de datos
            dbName: nombreBaseDatos,

            // Configuracion original
            family: 4,
            autoSelectFamily: false,
            serverSelectionTimeoutMS: 20000

        }).catch(error => {

            conexionPendiente = null;

            throw error;
        });
    }

    await conexionPendiente;

    console.log(
        "MongoDB conectado correctamente"
    );

    console.log(
        "Base de datos:",
        mongoose.connection.name
    );

    return mongoose.connection;
}

// ======================================
// EXPORTAR FUNCIONES
// ======================================

module.exports = {
    connectToMongoDB,
    mongoose
};

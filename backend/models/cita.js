const mongoose = require("mongoose");

const citaSchema = new mongoose.Schema(
    {
        usuario: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        nombre: {
            type: String,
            required: true,
            trim: true
        },

        telefono: {
            type: String,
            required: true,
            trim: true
        },

        servicio: {
            type: String,
            required: true,
            trim: true
        },

        fecha: {
            type: String,
            required: true
        },

        hora: {
            type: String,
            required: true
        },

        estado: {
            type: String,
            enum: [
                "pendiente",
                "confirmada",
                "cancelada",
                "completada"
            ],
            default: "pendiente"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Cita", citaSchema);
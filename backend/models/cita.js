
const mongoose = require("mongoose");

// ======================================
// ASTRO BARBERÍA - MODELO DE CITAS
// ======================================

const citaSchema = new mongoose.Schema(
    {
        usuario: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        sucursal: {
            type: String,
            enum: [
                "Fajardo",
                "Ponce",
                "Mayagüez"
            ],
            required: false,
            trim: true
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

        // MÁXIMO TRES CUPOS POR HORARIO

        cupo: {
            type: Number,
            enum: [1, 2, 3],
            required: false
        },

        // ESTADO DE LA CITA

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

// ÍNDICE PARA EVITAR CUPOS DUPLICADOS

citaSchema.index(
    {
        sucursal: 1,
        fecha: 1,
        hora: 1,
        cupo: 1
    },
    {
        unique: true,
        name: "cupo_unico_por_sucursal",
        partialFilterExpression: {
            cupo: {
                $type: "number"
            }
        }
    }
);

module.exports = mongoose.model("Cita", citaSchema);


const mongoose = require("mongoose");

// ======================================
// ASTRO BARBERÍA - MODELO DE MEMBRESÍAS
// ======================================

const membresiaSchema = new mongoose.Schema(
    {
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

        plan: {
            type: String,
            enum: ["Basic", "Gold", "Premium"],
            required: true
        },

        precio: {
            type: Number,
            required: true,
            min: 0
        },

        estado: {
            type: String,
            enum: ["pendiente", "activa", "cancelada"],
            default: "pendiente"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Membresia", membresiaSchema);

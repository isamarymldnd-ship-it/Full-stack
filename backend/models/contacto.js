
const mongoose = require("mongoose");

// ======================================
// ASTRO BARBERÍA - MODELO DE CONTACTO
// ======================================

const contactoSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 254
        },

        asunto: {
            type: String,
            required: true,
            enum: [
                "Reservas / Citas",
                "Productos",
                "Membresías",
                "Otros"
            ]
        },

        mensaje: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000
        },

        estado: {
            type: String,
            enum: ["pendiente", "respondido"],
            default: "pendiente"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Contacto", contactoSchema);

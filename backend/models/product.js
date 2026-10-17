
const mongoose = require("mongoose");

// ======================================
// MODELO DE PRODUCTOS - ASTRO BARBERÍA
// ======================================

const productoSchema = new mongoose.Schema(
    {
        // Nombre del producto
        nombre: {
            type: String,
            required: true,
            trim: true
        },

        // Descripción del producto
        descripcion: {
            type: String,
            default: ""
        },

        // Precio del producto
        precio: {
            type: Number,
            required: true,
            min: 0
        },

        // Cantidad disponible
        stock: {
            type: Number,
            required: true,
            min: 0,
            default: 0
        },

        // Imagen del producto
        imagen: {
            type: String,
            default: ""
        },

        // Indica si el producto está activo
        activo: {
            type: Boolean,
            default: true
        }
    },
    {
        // Fecha de creación y actualización
        timestamps: true
    }
);

// Exportar modelo
module.exports = mongoose.model("Producto", productoSchema);

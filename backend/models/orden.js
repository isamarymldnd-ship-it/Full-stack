
const mongoose = require("mongoose");

// ======================================
// ASTRO BARBERÍA - MODELO DE ÓRDENES
// ======================================

// Productos incluidos en cada pedido
const detalleOrdenSchema = new mongoose.Schema(
    {
        producto: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Producto",
            required: true
        },

        nombre: {
            type: String,
            required: true
        },

        cantidad: {
            type: Number,
            required: true,
            min: 1
        },

        precio: {
            type: Number,
            required: true,
            min: 0
        }
    },
    {
        _id: false
    }
);

// Datos generales del pedido
const ordenSchema = new mongoose.Schema(
    {
        usuario: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        productos: {
            type: [detalleOrdenSchema],
            required: true,
            validate: {
                validator: function (productos) {
                    return productos.length > 0;
                },
                message: "La orden debe tener al menos un producto."
            }
        },

        total: {
            type: Number,
            required: true,
            min: 0
        },

        estado: {
            type: String,
            enum: [
                "pendiente",
                "procesando",
                "completada",
                "cancelada"
            ],
            default: "pendiente"
        }
    },
    {
        timestamps: true
    }
);

// Exportar el modelo correctamente
module.exports = mongoose.model("Orden", ordenSchema);


const express = require("express");
const mongoose = require("mongoose");

// ======================================
// ASTRO BARBERÍA - RUTAS DE PRODUCTOS
// ======================================

// Importar modelo de productos
// El archivo se llama product.js
const Producto = require("../models/product");

// Importar autenticación y permisos
// La carpeta se llama midleware
const { protegerRuta, soloAdmin } = require("../midleware/auth");

const router = express.Router();

// ======================================
// 1. CONSULTAR TODOS LOS PRODUCTOS
// GET /api/productos
// Acceso: Público
// ======================================

router.get("/", async (req, res) => {
    try {

        // Buscar solamente productos activos
        const productos = await Producto.find({
            activo: true
        }).sort({ createdAt: -1 });

        return res.status(200).json(productos);

    } catch (error) {

        console.error("Error al consultar productos:", error);

        return res.status(500).json({
            mensaje: "Error al consultar productos"
        });
    }
});

// ======================================
// 2. CONSULTAR UN PRODUCTO POR ID
// GET /api/productos/:id
// Acceso: Público
// ======================================

router.get("/:id", async (req, res) => {
    try {

        const { id } = req.params;

        // Verificar que el ID sea válido
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de producto inválido"
            });
        }

        // Buscar producto activo
        const producto = await Producto.findOne({
            _id: id,
            activo: true
        });

        // Verificar si existe
        if (!producto) {
            return res.status(404).json({
                mensaje: "Producto no encontrado"
            });
        }

        return res.status(200).json(producto);

    } catch (error) {

        console.error("Error al consultar producto:", error);

        return res.status(500).json({
            mensaje: "Error al consultar producto"
        });
    }
});

// ======================================
// PROTEGER OPERACIONES ADMINISTRATIVAS
// ======================================

// Verificar que el usuario tenga un token válido
router.use(protegerRuta);

// Verificar que el usuario sea administrador
router.use(soloAdmin);

// Las rutas que aparecen debajo solamente
// pueden utilizarlas usuarios con rol "admin".

// ======================================
// 3. CREAR PRODUCTO
// POST /api/productos
// Acceso: Administrador
// ======================================

router.post("/", async (req, res) => {
    try {

        // Obtener datos enviados
        const {
            nombre,
            descripcion,
            precio,
            stock,
            imagen,
            activo
        } = req.body;

        // Crear producto en MongoDB
        const producto = await Producto.create({
            nombre,
            descripcion,
            precio,
            stock,
            imagen,
            activo
        });

        return res.status(201).json({
            mensaje: "Producto creado correctamente",
            producto
        });

    } catch (error) {

        console.error("Error al crear producto:", error);

        // Error de validación
        if (error.name === "ValidationError" ||
            error.name === "CastError") {

            return res.status(400).json({
                mensaje: "Datos del producto inválidos"
            });
        }

        return res.status(500).json({
            mensaje: "Error al crear producto"
        });
    }
});

// ======================================
// 4. ACTUALIZAR PRODUCTO
// PUT /api/productos/:id
// Acceso: Administrador
// ======================================

router.put("/:id", async (req, res) => {
    try {

        const { id } = req.params;

        // Validar ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de producto inválido"
            });
        }

        // Campos que se pueden modificar
        const camposPermitidos = [
            "nombre",
            "descripcion",
            "precio",
            "stock",
            "imagen",
            "activo"
        ];

        const cambios = {};

        // Aceptar solamente campos permitidos
        for (const campo of camposPermitidos) {
            if (req.body[campo] !== undefined) {
                cambios[campo] = req.body[campo];
            }
        }

        // Verificar que se enviaron cambios
        if (Object.keys(cambios).length === 0) {
            return res.status(400).json({
                mensaje: "No se enviaron cambios"
            });
        }

        // Actualizar producto en MongoDB
        const producto = await Producto.findByIdAndUpdate(
            id,
            { $set: cambios },
            {
                new: true,
                runValidators: true
            }
        );

        if (!producto) {
            return res.status(404).json({
                mensaje: "Producto no encontrado"
            });
        }

        return res.status(200).json({
            mensaje: "Producto actualizado correctamente",
            producto
        });

    } catch (error) {

        console.error("Error al actualizar producto:", error);

        if (error.name === "ValidationError" ||
            error.name === "CastError") {

            return res.status(400).json({
                mensaje: "Datos del producto inválidos"
            });
        }

        return res.status(500).json({
            mensaje: "Error al actualizar producto"
        });
    }
});

// ======================================
// 5. ELIMINAR PRODUCTO
// DELETE /api/productos/:id
// Acceso: Administrador
// ======================================

router.delete("/:id", async (req, res) => {
    try {

        const { id } = req.params;

        // Validar ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de producto inválido"
            });
        }

        // Eliminación lógica:
        // El producto permanece en MongoDB,
        // pero deja de aparecer en el catálogo.
        const producto = await Producto.findByIdAndUpdate(
            id,
            { $set: { activo: false } },
            {
                new: true,
                runValidators: true
            }
        );

        if (!producto) {
            return res.status(404).json({
                mensaje: "Producto no encontrado"
            });
        }

        return res.status(200).json({
            mensaje: "Producto desactivado correctamente",
            producto
        });

    } catch (error) {

        console.error("Error al desactivar producto:", error);

        return res.status(500).json({
            mensaje: "Error al desactivar producto"
        });
    }
});

// ======================================
// EXPORTAR RUTAS
// ======================================

module.exports = router;

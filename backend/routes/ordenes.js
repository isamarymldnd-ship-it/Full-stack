
const express = require("express");
const mongoose = require("mongoose");

// ======================================
// ASTRO BARBERÍA - RUTAS DE ÓRDENES
// ======================================

// Importar modelos
const Orden = require("../models/orden");
const Producto = require("../models/product");

// Importar autenticación y permisos
const { protegerRuta, soloAdmin } = require("../midleware/auth");

const router = express.Router();

// Todas las rutas requieren iniciar sesión
router.use(protegerRuta);

// ======================================
// 1. CREAR ORDEN
// POST /api/ordenes
// Acceso: Usuario autenticado
// ======================================

router.post("/", async (req, res) => {
    let session;

    try {
        const { productos } = req.body;

        // Validar que exista al menos un producto
        if (!Array.isArray(productos) || productos.length === 0) {
            return res.status(400).json({
                mensaje: "Debes incluir al menos un producto."
            });
        }

        // Agrupar cantidades de productos repetidos
        const cantidades = new Map();

        for (const item of productos) {
            if (
                !item ||
                !mongoose.isValidObjectId(item.producto) ||
                !Number.isInteger(item.cantidad) ||
                item.cantidad < 1
            ) {
                return res.status(400).json({
                    mensaje: "Producto o cantidad inválida."
                });
            }

            const id = item.producto.toString();

            cantidades.set(
                id,
                (cantidades.get(id) || 0) + item.cantidad
            );
        }

        // Crear sesión para una transacción
        session = await mongoose.startSession();

        let ordenCreada;

        await session.withTransaction(async () => {
            const detalles = [];
            let total = 0;

            for (const [id, cantidad] of cantidades) {

                // Descontar inventario si hay stock suficiente
                const producto = await Producto.findOneAndUpdate(
                    {
                        _id: id,
                        activo: true,
                        stock: { $gte: cantidad }
                    },
                    {
                        $inc: { stock: -cantidad }
                    },
                    {
                        new: false,
                        session
                    }
                );

                if (!producto) {
                    const error = new Error(
                        "Producto no disponible o stock insuficiente."
                    );
                    error.statusCode = 400;
                    throw error;
                }

                detalles.push({
                    producto: producto._id,
                    nombre: producto.nombre,
                    cantidad,
                    precio: producto.precio
                });

                total += producto.precio * cantidad;
            }

            total = Math.round(total * 100) / 100;

            // Crear orden en MongoDB
            const nuevasOrdenes = await Orden.create(
                [{
                    usuario: req.usuario.id,
                    productos: detalles,
                    total,
                    estado: "pendiente"
                }],
                { session }
            );

            ordenCreada = nuevasOrdenes[0];
        });

        return res.status(201).json({
            mensaje: "Orden creada correctamente",
            orden: ordenCreada
        });

    } catch (error) {
        console.error("Error al crear orden:", error);

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                mensaje: error.message
            });
        }

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                mensaje: "Datos de la orden inválidos."
            });
        }

        return res.status(500).json({
            mensaje: "Error al crear la orden."
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
});

// ======================================
// 2. CONSULTAR MIS ÓRDENES
// GET /api/ordenes/mis-ordenes
// Acceso: Usuario autenticado
// ======================================

router.get("/mis-ordenes", async (req, res) => {
    try {
        const ordenes = await Orden.find({
            usuario: req.usuario.id
        }).sort({ createdAt: -1 });

        return res.status(200).json(ordenes);

    } catch (error) {
        console.error("Error al consultar mis órdenes:", error);

        return res.status(500).json({
            mensaje: "Error al consultar tus órdenes."
        });
    }
});

// ======================================
// 3. CONSULTAR TODAS LAS ÓRDENES
// GET /api/ordenes
// Acceso: Administrador
// ======================================

router.get("/", soloAdmin, async (req, res) => {
    try {
        const ordenes = await Orden.find()
            .populate("usuario", "nombre email rol")
            .sort({ createdAt: -1 });

        return res.status(200).json(ordenes);

    } catch (error) {
        console.error("Error al consultar órdenes:", error);

        return res.status(500).json({
            mensaje: "Error al consultar las órdenes."
        });
    }
});

// ======================================
// 4. CONSULTAR ORDEN POR ID
// GET /api/ordenes/:id
// Acceso: Propietario o administrador
// ======================================

router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de orden inválido."
            });
        }

        const orden = await Orden.findById(id);

        if (!orden) {
            return res.status(404).json({
                mensaje: "Orden no encontrada."
            });
        }

        const esPropietario =
            orden.usuario.toString() === req.usuario.id.toString();

        if (!esPropietario && req.usuario.rol !== "admin") {
            return res.status(403).json({
                mensaje: "No tienes permiso para consultar esta orden."
            });
        }

        return res.status(200).json(orden);

    } catch (error) {
        console.error("Error al consultar orden:", error);

        return res.status(500).json({
            mensaje: "Error al consultar la orden."
        });
    }
});

// ======================================
// 5. ACTUALIZAR ESTADO
// PUT /api/ordenes/:id
// Acceso: Administrador
// ======================================

router.put("/:id", soloAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de orden inválido."
            });
        }

        const estadosPermitidos = [
            "pendiente",
            "procesando",
            "completada"
        ];

        if (!estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                mensaje: "Estado de orden inválido."
            });
        }

        const orden = await Orden.findById(id);

        if (!orden) {
            return res.status(404).json({
                mensaje: "Orden no encontrada."
            });
        }

        if (orden.estado === "cancelada") {
            return res.status(400).json({
                mensaje: "No se puede modificar una orden cancelada."
            });
        }

        if (orden.estado === "completada" && estado !== "completada") {
            return res.status(400).json({
                mensaje: "No se puede reabrir una orden completada."
            });
        }

        if (estado === "completada" && orden.estadoPago !== "pagado") {
            return res.status(409).json({
                mensaje: "No se puede completar una orden sin pago confirmado."
            });
        }

        orden.estado = estado;
        await orden.save();

        return res.status(200).json({
            mensaje: "Estado actualizado correctamente",
            orden
        });

    } catch (error) {
        console.error("Error al actualizar orden:", error);

        return res.status(500).json({
            mensaje: "Error al actualizar la orden."
        });
    }
});

// ======================================
// 6. CANCELAR ORDEN
// PATCH /api/ordenes/:id/cancelar
// Acceso: Propietario o administrador
// ======================================

router.patch("/:id/cancelar", async (req, res) => {
    let session;

    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de orden inválido."
            });
        }

        session = await mongoose.startSession();

        let ordenCancelada;

        await session.withTransaction(async () => {
            const orden = await Orden.findById(id).session(session);

            if (!orden) {
                const error = new Error("Orden no encontrada.");
                error.statusCode = 404;
                throw error;
            }

            const esPropietario =
                orden.usuario.toString() === req.usuario.id.toString();

            if (!esPropietario && req.usuario.rol !== "admin") {
                const error = new Error(
                    "No tienes permiso para cancelar esta orden."
                );
                error.statusCode = 403;
                throw error;
            }

            if (orden.stripeSessionId) {
                const error = new Error(
                    "Esta orden tiene un proceso de pago iniciado."
                );
                error.statusCode = 409;
                throw error;
            }

            if (orden.estado !== "pendiente") {
                const error = new Error(
                    "Solo se pueden cancelar órdenes pendientes."
                );
                error.statusCode = 400;
                throw error;
            }

            // Cambiar el estado
            const actualizada = await Orden.findOneAndUpdate(
                {
                    _id: id,
                    estado: "pendiente"
                },
                {
                    $set: { estado: "cancelada" }
                },
                {
                    new: true,
                    session
                }
            );

            if (!actualizada) {
                const error = new Error(
                    "La orden ya fue modificada."
                );
                error.statusCode = 409;
                throw error;
            }

            // Devolver stock de cada producto
            for (const item of orden.productos) {
                await Producto.updateOne(
                    { _id: item.producto },
                    { $inc: { stock: item.cantidad } },
                    { session }
                );
            }

            ordenCancelada = actualizada;
        });

        return res.status(200).json({
            mensaje: "Orden cancelada correctamente",
            orden: ordenCancelada
        });

    } catch (error) {
        console.error("Error al cancelar orden:", error);

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                mensaje: error.message
            });
        }

        return res.status(500).json({
            mensaje: "Error al cancelar la orden."
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
});

// ======================================
// EXPORTAR RUTAS
// ======================================

module.exports = router;

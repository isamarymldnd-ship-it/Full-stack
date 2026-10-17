
const express = require("express");
const mongoose = require("mongoose");
const Cita = require("../models/cita");
const { protegerRuta } = require("../midleware/auth");

const router = express.Router();

// ======================================
// ASTRO BARBERÍA - CRUD DE CITAS
// ======================================

// Todas las rutas requieren autenticación.
router.use(protegerRuta);

// ======================================
// 1. CREAR UNA CITA
// POST /api/citas
// ======================================

router.post("/", async (req, res) => {
    try {
        const { nombre, telefono, servicio, fecha, hora } = req.body;

        // Validar campos obligatorios
        if (!nombre || !telefono || !servicio || !fecha || !hora) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios."
            });
        }

        // Guardar cita en MongoDB
        const nuevaCita = await Cita.create({
            usuario: req.usuario.id,
            nombre,
            telefono,
            servicio,
            fecha,
            hora
        });

        return res.status(201).json({
            mensaje: "Cita registrada correctamente.",
            cita: nuevaCita
        });

    } catch (error) {
        console.error("Error creando cita:", error);

        if (error.name === "ValidationError" ||
            error.name === "CastError") {
            return res.status(400).json({
                mensaje: "Datos de cita inválidos."
            });
        }

        return res.status(500).json({
            mensaje: "No se pudo registrar la cita."
        });
    }
});

// ======================================
// 2. CONSULTAR MIS CITAS
// GET /api/citas
// ======================================

router.get("/", async (req, res) => {
    try {
        const citas = await Cita.find({
            usuario: req.usuario.id
        }).sort({ createdAt: -1 });

        return res.status(200).json(citas);

    } catch (error) {
        console.error("Error consultando citas:", error);

        return res.status(500).json({
            mensaje: "No se pudieron consultar las citas."
        });
    }
});

// ======================================
// 3. ACTUALIZAR UNA CITA
// PUT /api/citas/:id
// ======================================

router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        // Validar ID de MongoDB
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de cita inválido."
            });
        }

        const camposPermitidos = [
            "nombre",
            "telefono",
            "servicio",
            "fecha",
            "hora"
        ];

        const cambios = {};

        // Solo permitir actualizar campos autorizados
        for (const campo of camposPermitidos) {
            if (req.body[campo] !== undefined) {
                cambios[campo] = req.body[campo];
            }
        }

        if (Object.keys(cambios).length === 0) {
            return res.status(400).json({
                mensaje: "No se enviaron campos para actualizar."
            });
        }

        // Buscar y actualizar únicamente citas del usuario
        const citaActualizada = await Cita.findOneAndUpdate(
            {
                _id: id,
                usuario: req.usuario.id
            },
            { $set: cambios },
            {
                new: true,
                runValidators: true
            }
        );

        if (!citaActualizada) {
            return res.status(404).json({
                mensaje: "Cita no encontrada."
            });
        }

        return res.status(200).json({
            mensaje: "Cita actualizada correctamente.",
            cita: citaActualizada
        });

    } catch (error) {
        console.error("Error actualizando cita:", error);

        if (error.name === "ValidationError" ||
            error.name === "CastError") {
            return res.status(400).json({
                mensaje: "Datos de cita inválidos."
            });
        }

        return res.status(500).json({
            mensaje: "No se pudo actualizar la cita."
        });
    }
});

// ======================================
// 4. ELIMINAR UNA CITA
// DELETE /api/citas/:id
// ======================================

router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        // Validar ID de MongoDB
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de cita inválido."
            });
        }

        // Eliminar únicamente citas del usuario
        const citaEliminada = await Cita.findOneAndDelete({
            _id: id,
            usuario: req.usuario.id
        });

        if (!citaEliminada) {
            return res.status(404).json({
                mensaje: "Cita no encontrada."
            });
        }

        return res.status(200).json({
            mensaje: "Cita eliminada correctamente.",
            cita: citaEliminada
        });

    } catch (error) {
        console.error("Error eliminando cita:", error);

        return res.status(500).json({
            mensaje: "No se pudo eliminar la cita."
        });
    }
});

// ======================================
// EXPORTAR RUTAS
// ======================================

module.exports = router;

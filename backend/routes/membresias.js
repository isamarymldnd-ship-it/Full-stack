
const express = require("express");
const mongoose = require("mongoose");
const Membresia = require("../models/membresia");
const { protegerRuta, soloAdmin } = require("../midleware/auth");

const router = express.Router();

// ======================================
// PRECIOS DE LOS PLANES
// ======================================

const precios = {
    Basic: 15,
    Gold: 30,
    Premium: 50
};

// ======================================
// REGISTRAR MEMBRESÍA
// POST /api/membresias
// ======================================

router.post("/", async (req, res) => {
    try {
        const { nombre, telefono, plan } = req.body;

        if (
            typeof nombre !== "string" ||
            !nombre.trim() ||
            typeof telefono !== "string" ||
            !telefono.trim() ||
            typeof plan !== "string"
        ) {
            return res.status(400).json({
                mensaje: "Nombre, teléfono y plan son obligatorios."
            });
        }

        if (!Object.hasOwn(precios, plan)) {
            return res.status(400).json({
                mensaje: "Selecciona un plan válido."
            });
        }

        const membresia = await Membresia.create({
            nombre: nombre.trim(),
            telefono: telefono.trim(),
            plan,
            precio: precios[plan],
            estado: "pendiente"
        });

        return res.status(201).json({
            mensaje: "Solicitud de membresía registrada correctamente.",
            membresia
        });

    } catch (error) {
        console.error("Error al registrar membresía:", error);

        return res.status(500).json({
            mensaje: "Error al registrar la membresía."
        });
    }
});

// ======================================
// CONSULTAR UNA MEMBRESÍA POR ID
// GET /api/membresias/:id
// ======================================

router.get("/:id", protegerRuta, soloAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "ID de membresía inválido."
            });
        }

        const membresia = await Membresia.findById(id);

        if (!membresia) {
            return res.status(404).json({
                mensaje: "Membresía no encontrada."
            });
        }

        return res.status(200).json(membresia);

    } catch (error) {
        console.error("Error al consultar membresía:", error);

        return res.status(500).json({
            mensaje: "Error al consultar la membresía."
        });
    }
});

module.exports = router;

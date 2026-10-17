
const express = require("express");
const Contacto = require("../models/contacto");
const { protegerRuta, soloAdmin } = require("../midleware/auth");

const router = express.Router();

// ======================================
// ENVIAR MENSAJE DE CONTACTO
// POST /api/contacto
// ======================================

router.post("/", async (req, res) => {
    try {
        const { nombre, email, asunto, mensaje } = req.body;

        // Validar que los campos sean textos
        if (
            typeof nombre !== "string" ||
            typeof email !== "string" ||
            typeof asunto !== "string" ||
            typeof mensaje !== "string"
        ) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios."
            });
        }

        // Eliminar espacios innecesarios
        const nombreLimpio = nombre.trim();
        const emailLimpio = email.trim().toLowerCase();
        const mensajeLimpio = mensaje.trim();

        if (!nombreLimpio || !emailLimpio || !asunto || !mensajeLimpio) {
            return res.status(400).json({
                mensaje: "Completa todos los campos."
            });
        }

        // Validar correo electrónico
        const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!formatoEmail.test(emailLimpio)) {
            return res.status(400).json({
                mensaje: "Correo electrónico inválido."
            });
        }

        // Validar asunto
        const asuntosValidos = [
            "Reservas / Citas",
            "Productos",
            "Membresías",
            "Otros"
        ];

        if (!asuntosValidos.includes(asunto)) {
            return res.status(400).json({
                mensaje: "Selecciona un asunto válido."
            });
        }

        // Validar longitud de los campos
        if (
            nombreLimpio.length > 100 ||
            emailLimpio.length > 254 ||
            mensajeLimpio.length > 2000
        ) {
            return res.status(400).json({
                mensaje: "Uno de los campos supera el límite permitido."
            });
        }

        // Guardar mensaje en MongoDB Atlas
        await Contacto.create({
            nombre: nombreLimpio,
            email: emailLimpio,
            asunto,
            mensaje: mensajeLimpio,
            estado: "pendiente"
        });

        return res.status(201).json({
            mensaje: "Mensaje enviado correctamente."
        });

    } catch (error) {
        console.error("Error al guardar contacto:", error);

        return res.status(500).json({
            mensaje: "No se pudo enviar el mensaje."
        });
    }
});

// ======================================
// CONSULTAR MENSAJES - SOLO ADMIN
// GET /api/contacto
// ======================================

router.get("/", protegerRuta, soloAdmin, async (req, res) => {
    try {
        const mensajes = await Contacto.find()
            .sort({ createdAt: -1 });

        return res.status(200).json(mensajes);

    } catch (error) {
        console.error("Error al consultar contactos:", error);

        return res.status(500).json({
            mensaje: "No se pudieron consultar los mensajes."
        });
    }
});

module.exports = router;

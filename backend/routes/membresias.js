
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
    Pro: 30,
    Premium: 50
};

// ======================================
// REGISTRAR MEMBRESÍA
// POST /api/membresias
// ======================================

router.post("/", protegerRuta, (req, res) => {
    return res.status(410).json({
        mensaje: "Utiliza /api/auth/cuenta/membresia para registrar solicitudes."
    });
});

// ======================================
// ADMINISTRADOR: SOLICITUDES PENDIENTES
// GET /api/membresias/admin/pendientes
// ======================================
router.get("/admin/pendientes", protegerRuta, soloAdmin, async (req, res) => {
    try {
        const solicitudes = await mongoose.connection.db.collection("membresias")
            .find(
                { estado: "pendiente", usuario: { $type: "objectId" } },
                { projection: { usuario: 1, nombre: 1, telefono: 1, plan: 1, precio: 1, estado: 1, createdAt: 1 } }
            )
            .sort({ createdAt: 1 })
            .limit(100)
            .toArray();

        res.set("Cache-Control", "no-store");
        return res.status(200).json({ solicitudes });
    } catch (error) {
        console.error("Error consultando solicitudes:", error);
        return res.status(500).json({ mensaje: "No se pudieron consultar las solicitudes." });
    }
});

// ======================================
// ADMINISTRADOR: APROBAR O RECHAZAR
// PATCH /api/membresias/admin/:id/estado
// ======================================
router.patch("/admin/:id/estado", protegerRuta, soloAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { accion } = req.body || {};
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ mensaje: "ID de solicitud inválido." });
        }
        if (accion !== "aprobar" && accion !== "rechazar") {
            return res.status(400).json({ mensaje: "Acción inválida." });
        }
        const nuevoEstado = accion === "aprobar" ? "activa" : "rechazada";
        const ahora = new Date();
        const resultado = await mongoose.connection.db.collection("membresias").findOneAndUpdate(
            { _id: new mongoose.Types.ObjectId(id), estado: "pendiente", usuario: { $type: "objectId" } },
            { $set: { estado: nuevoEstado, updatedAt: ahora, revisadoPor: new mongoose.Types.ObjectId(String(req.usuario._id)), revisadoAt: ahora } },
            { returnDocument: "after", projection: { usuario: 1, plan: 1, estado: 1, updatedAt: 1 } }
        );
        // Mongoose/MongoDB driver actuales devuelven directamente el documento.
        const actualizada = resultado?.value || resultado;
        if (!actualizada || !actualizada._id) {
            return res.status(409).json({ mensaje: "La solicitud ya fue procesada o no existe." });
        }
        res.set("Cache-Control", "no-store");
        return res.status(200).json({
            mensaje: accion === "aprobar" ? "Membresía aprobada." : "Solicitud rechazada.",
            membresia: actualizada
        });
    } catch (error) {
        console.error("Error procesando solicitud:", error);
        return res.status(500).json({ mensaje: "No se pudo procesar la solicitud." });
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

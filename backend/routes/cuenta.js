
"use strict";

// Astro Barbería
// Datos personales y membresía vinculados al usuario autenticado.

const express = require("express");
const mongoose = require("mongoose");
const { protegerRuta } = require("../midleware/auth");

const router = express.Router();

// Todas las rutas requieren un JWT válido.
router.use(protegerRuta);

const PRECIOS = Object.freeze({
    Basic: 15,
    Pro: 30,
    Premium: 50
});

const TEL_FORMATO = /^[+()\d.\-\s]{7,30}$/;

// IDENTIFICAR AL USUARIO DESDE SU SESIÓN
function idDeSesion(req) {
    const id = req.usuario?._id || req.usuario?.id;

    if (!id || !mongoose.isValidObjectId(id)) {
        return null;
    }

    return new mongoose.Types.ObjectId(String(id));
}

// VALIDAR TELÉFONO
function telefonoValido(valor) {
    const tel = typeof valor === "string"
        ? valor.trim()
        : "";

    const digitos = tel.replace(/\D/g, "");

    return TEL_FORMATO.test(tel) &&
        digitos.length >= 7 &&
        digitos.length <= 15;
}

// CONSULTAR MEMBRESÍA VINCULADA A LA CUENTA
async function consultarMembresia(db, id) {

    // Nunca asociar membresías solo por nombre o teléfono.
    const registros = await db.collection("membresias")
        .find(
            { usuario: id },
            {
                projection: {
                    plan: 1,
                    estado: 1,
                    fechaExpiracion: 1,
                    createdAt: 1
                }
            }
        )
        .sort({ createdAt: -1 })
        .limit(30)
        .toArray();

    const ahora = new Date();

    const activa = registros.find(m =>
        m.estado === "activa" &&
        (
            !m.fechaExpiracion ||
            new Date(m.fechaExpiracion) > ahora
        )
    );

    const pendiente = registros.find(
        m => m.estado === "pendiente"
    );

    const m = activa || pendiente;

    if (!m) return null;

    return {
        plan: m.plan,
        estado: m.estado,
        fechaExpiracion: m.fechaExpiracion || null
    };
}

// GET /api/auth/cuenta
// OBTENER DATOS PARA AUTOCOMPLETAR
router.get("/", async (req, res) => {
    try {
        const id = idDeSesion(req);

        if (!id) {
            return res.status(401).json({
                mensaje: "Sesión no válida."
            });
        }

        const db = mongoose.connection.db;

        const user = await db.collection("users").findOne(
            { _id: id },
            {
                projection: {
                    nombre: 1,
                    email: 1,
                    telefono: 1
                }
            }
        );

        if (!user) {
            return res.status(404).json({
                mensaje: "Cuenta no encontrada."
            });
        }

        const membresia = await consultarMembresia(db, id);

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            usuario: {
                nombre: user.nombre || "",
                email: user.email || "",
                telefono: user.telefono || ""
            },
            membresia
        });

    } catch (error) {
        console.error(
            "Error consultando cuenta:",
            error.message
        );

        return res.status(500).json({
            mensaje: "No se pudo consultar la cuenta."
        });
    }
});

// PATCH /api/auth/cuenta/telefono
// GUARDAR TELÉFONO EN EL USUARIO
router.patch("/telefono", async (req, res) => {
    try {
        const id = idDeSesion(req);

        if (!id) {
            return res.status(401).json({
                mensaje: "Sesión no válida."
            });
        }

        if (!telefonoValido(req.body?.telefono)) {
            return res.status(400).json({
                mensaje: "Teléfono inválido (7 a 15 dígitos)."
            });
        }

        const telefono = req.body.telefono.trim();

        const resultado = await mongoose.connection.db
            .collection("users")
            .updateOne(
                { _id: id },
                {
                    $set: {
                        telefono,
                        updatedAt: new Date()
                    }
                }
            );

        if (!resultado.matchedCount) {
            return res.status(404).json({
                mensaje: "Cuenta no encontrada."
            });
        }

        res.set("Cache-Control", "no-store");

        return res.json({
            mensaje: "Teléfono guardado.",
            telefono
        });

    } catch (error) {
        console.error(
            "Error guardando teléfono:",
            error.message
        );

        return res.status(500).json({
            mensaje: "No se pudo guardar el teléfono."
        });
    }
});

// POST /api/auth/cuenta/membresia
// REGISTRAR MEMBRESÍA VINCULADA AL USUARIO
router.post("/membresia", async (req, res) => {
    try {
        const id = idDeSesion(req);

        if (!id) {
            return res.status(401).json({
                mensaje: "Sesión no válida."
            });
        }

        const plan = String(
            req.body?.plan || ""
        ).trim();

        if (
            !Object.prototype.hasOwnProperty.call(
                PRECIOS,
                plan
            )
        ) {
            return res.status(400).json({
                mensaje: "Selecciona un plan válido."
            });
        }

        const db = mongoose.connection.db;

        const user = await db.collection("users").findOne(
            { _id: id },
            {
                projection: {
                    nombre: 1,
                    telefono: 1
                }
            }
        );

        if (!user) {
            return res.status(404).json({
                mensaje: "Cuenta no encontrada."
            });
        }

        const telefono = String(
            req.body?.telefono ||
            user.telefono ||
            ""
        ).trim();

        if (!telefonoValido(telefono)) {
            return res.status(400).json({
                mensaje: "Escribe un teléfono válido."
            });
        }

        const actual = await consultarMembresia(db, id);

        if (actual) {
            return res.status(409).json({
                mensaje: actual.estado === "activa"
                    ? "Ya tienes una membresía activa."
                    : "Ya tienes una solicitud pendiente de aprobación."
            });
        }

        const ahora = new Date();

        const nueva = {
            usuario: id,
            nombre: user.nombre || "",
            telefono,
            plan,
            precio: PRECIOS[plan],
            estado: "pendiente",
            createdAt: ahora,
            updatedAt: ahora
        };

        await db.collection("membresias").insertOne(nueva);

        await db.collection("users").updateOne(
            { _id: id },
            {
                $set: {
                    telefono,
                    updatedAt: ahora
                }
            }
        );

        res.set("Cache-Control", "no-store");

        return res.status(201).json({
            mensaje:
                "Solicitud de membresía registrada correctamente.",
            membresia: {
                plan,
                estado: "pendiente"
            }
        });

    } catch (error) {
        if (error && error.code === 11000) {
            return res.status(409).json({
                mensaje: "Ya tienes una membresia pendiente o activa."
            });
        }
        console.error(
            "Error registrando membresía:",
            error.message
        );

        return res.status(500).json({
            mensaje: "No se pudo registrar la solicitud."
        });
    }
});

module.exports = router;

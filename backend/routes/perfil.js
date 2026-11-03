
const express = require("express");
const User = require("../models/User");
const { protegerRuta } = require("../midleware/auth");

const router = express.Router();

// ======================================
// ASTRO BARBERÍA - PERFIL DEL USUARIO
// GET /api/auth/perfil
// ======================================

router.get("/", protegerRuta, async (req, res) => {
    try {
        const userId = req.usuario?._id || req.usuario?.id;

        if (!userId) {
            return res.status(401).json({
                mensaje: "Sesión no válida."
            });
        }

        const usuario = await User.findById(userId)
            .select(
                "nombre email rol twoFactorEnabled createdAt"
            );

        if (!usuario) {
            return res.status(404).json({
                mensaje: "Cuenta no encontrada."
            });
        }

        // Evitar que el navegador guarde datos privados
        res.set("Cache-Control", "no-store");

        // No devolver contraseñas ni secretos 2FA
        return res.status(200).json({
            usuario: {
                id: String(usuario._id),
                nombre: usuario.nombre || "Usuario",
                email: usuario.email,
                rol: usuario.rol,
                twoFactorEnabled:
                    usuario.twoFactorEnabled === true,
                createdAt: usuario.createdAt || null
            }
        });

    } catch (error) {
        console.error(
            "Error consultando perfil:",
            error.message
        );

        return res.status(500).json({
            mensaje: "No se pudo consultar el perfil."
        });
    }
});

module.exports = router;

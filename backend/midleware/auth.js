
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ======================================
// ASTRO BARBERÍA - PROTEGER RUTAS
// ======================================

async function protegerRuta(req, res, next) {
    try {
        const autorizacion =
            req.headers.authorization || "";

        if (!autorizacion.startsWith("Bearer ")) {
            return res.status(401).json({
                mensaje:
                    "Debes iniciar sesión."
            });
        }

        const token = autorizacion.slice(7);

        const datos = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // RECHAZAR TOKENS TEMPORALES 2FA

        if (
            datos.purpose ||
            !datos.id
        ) {
            return res.status(401).json({
                mensaje:
                    "Debes completar la autenticación."
            });
        }

        // BUSCAR USUARIO ACTUAL

        const usuario = await User.findById(
            datos.id
        );

        if (!usuario) {
            return res.status(401).json({
                mensaje:
                    "Usuario no encontrado."
            });
        }

        // RECHAZAR TOKENS CON ROL ANTIGUO

        if (datos.rol !== usuario.rol) {
            return res.status(401).json({
                mensaje:
                    "Tu sesión ya no es válida."
            });
        }

        // COMPROBAR VERSIÓN DEL TOKEN

        if (
            (datos.av ?? 0) !==
            (usuario.tokenVersion ?? 0)
        ) {
            return res.status(401).json({
                mensaje:
                    "Sesión expirada. Inicia sesión nuevamente."
            });
        }

        // ADMINISTRADORES NECESITAN 2FA

        if (
            usuario.rol === "admin" &&
            (
                usuario.twoFactorEnabled !== true ||
                datos.mfa !== true
            )
        ) {
            return res.status(403).json({
                mensaje:
                    "Debes completar Google Authenticator."
            });
        }

        // USUARIO AUTENTICADO

        req.usuario = {
            id: usuario._id.toString(),
            _id: usuario._id,
            nombre: usuario.nombre,
            email: usuario.email,
            rol: usuario.rol
        };

        return next();

    } catch (error) {
        return res.status(401).json({
            mensaje:
                "Token inválido o sesión expirada."
        });
    }
}

// ======================================
// EXCLUSIVO PARA ADMINISTRADORES
// ======================================

function soloAdmin(req, res, next) {
    if (
        !req.usuario ||
        req.usuario.rol !== "admin"
    ) {
        return res.status(403).json({
            mensaje:
                "Acceso exclusivo para administradores."
        });
    }

    return next();
}

// ======================================
// EXPORTAR
// ======================================

module.exports = {
    protegerRuta,
    soloAdmin
};

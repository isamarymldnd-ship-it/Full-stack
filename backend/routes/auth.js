
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const router = express.Router();

// ======================================
// ASTRO BARBERÍA - AUTENTICACIÓN
// ======================================

const TURNSTILE_URL =
    "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const TEST_SECRET =
    "1x0000000000000000000000000000000AA";

// ======================================
// DATOS DEL USUARIO
// ======================================

function datosUsuario(usuario) {
    return {
        id: usuario._id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol
    };
}

// ======================================
// GENERAR JWT
// ======================================

function generarToken(usuario) {
    return jwt.sign(
        {
            id: usuario._id,
            email: usuario.email,
            rol: usuario.rol
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    );
}

// ======================================
// VERIFICAR CLOUDFLARE TURNSTILE
// ======================================

async function verificarTurnstile(req, res, next) {

    if (process.env.TURNSTILE_ENABLED !== "true") {
        return next();
    }

    const secret =
        process.env.TURNSTILE_SECRET_KEY;

    const token =
        req.body?.turnstileToken;

    if (!secret) {
        return res.status(503).json({
            mensaje:
                "Cloudflare Turnstile no está configurado."
        });
    }

    if (
        typeof token !== "string" ||
        !token ||
        token.length > 2048
    ) {
        return res.status(400).json({
            mensaje:
                "Completa la verificación de seguridad."
        });
    }

    const usandoPrueba = secret === TEST_SECRET;

    if (
        usandoPrueba &&
        process.env.NODE_ENV === "production"
    ) {
        return res.status(503).json({
            mensaje:
                "No se permiten claves de prueba en producción."
        });
    }

    try {

        const respuesta = await fetch(
            TURNSTILE_URL,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/x-www-form-urlencoded"
                },

                body: new URLSearchParams({
                    secret,
                    response: token
                }),

                signal: AbortSignal.timeout(8000)
            }
        );

        if (!respuesta.ok) {
            return res.status(503).json({
                mensaje:
                    "No se pudo verificar Cloudflare."
            });
        }

        const resultado = await respuesta.json();

        if (resultado.success !== true) {

            console.warn(
                "Turnstile rechazado:",
                resultado["error-codes"]
            );

            return res.status(403).json({
                mensaje:
                    "Verificación inválida o expirada."
            });
        }

        // VERIFICAR DOMINIO CON CLAVES REALES

        if (!usandoPrueba) {

            const permitidos = (
                process.env.TURNSTILE_ALLOWED_HOSTNAMES ||
                "astro-barberia.netlify.app"
            )
                .split(",")
                .map(x => x.trim().toLowerCase())
                .filter(Boolean);

            const hostname = String(
                resultado.hostname || ""
            ).toLowerCase();

            if (
                !permitidos.includes(hostname) ||
                resultado.action !== "auth"
            ) {
                return res.status(403).json({
                    mensaje:
                        "La verificación no corresponde a Astro Barbería."
                });
            }
        }

        return next();

    } catch (error) {

        console.error(
            "Error Cloudflare:",
            error.message
        );

        return res.status(503).json({
            mensaje:
                "No se pudo completar la verificación."
        });
    }
}

// ======================================
// REGISTRO
// POST /api/auth/register
// ======================================

router.post(
    "/register",
    verificarTurnstile,
    async (req, res) => {

        try {

            const {
                nombre,
                email,
                password
            } = req.body || {};

            // VALIDAR DATOS

            if (
                typeof nombre !== "string" ||
                !nombre.trim() ||
                typeof email !== "string" ||
                !email.trim() ||
                typeof password !== "string"
            ) {
                return res.status(400).json({
                    mensaje:
                        "Nombre, email y contraseña son obligatorios."
                });
            }

            // VALIDAR CONTRASEÑA

            if (
                password.length < 8 ||
                !/[a-z]/.test(password) ||
                !/[A-Z]/.test(password) ||
                !/\d/.test(password) ||
                !/[!@#$%^&*]/.test(password)
            ) {
                return res.status(400).json({
                    mensaje:
                        "La contraseña necesita 8 caracteres, mayúscula, minúscula, número y símbolo."
                });
            }

            const emailNormalizado =
                email.trim().toLowerCase();

            // COMPROBAR USUARIO EXISTENTE

            const usuarioExistente =
                await User.findOne({
                    email: emailNormalizado
                });

            if (usuarioExistente) {
                return res.status(400).json({
                    mensaje:
                        "El correo ya está registrado."
                });
            }

            // ENCRIPTAR CONTRASEÑA

            const hash = await bcrypt.hash(
                password,
                10
            );

            // CREAR USUARIO

            const usuario = await User.create({
                nombre: nombre.trim(),
                email: emailNormalizado,
                password: hash
            });

            // GENERAR TOKEN

            const token = generarToken(usuario);

            return res.status(201).json({
                mensaje:
                    "Usuario registrado correctamente.",
                token,
                usuario: datosUsuario(usuario)
            });

        } catch (error) {

            if (error?.code === 11000) {
                return res.status(409).json({
                    mensaje:
                        "El correo ya está registrado."
                });
            }

            console.error(
                "Error registrando usuario:",
                error
            );

            return res.status(500).json({
                mensaje:
                    "Error al registrar el usuario."
            });
        }
    }
);

// ======================================
// LOGIN
// POST /api/auth/login
// ======================================

router.post(
    "/login",
    verificarTurnstile,
    async (req, res) => {

        try {

            const {
                email,
                password
            } = req.body || {};

            // VALIDAR DATOS

            if (
                typeof email !== "string" ||
                !email.trim() ||
                typeof password !== "string" ||
                !password
            ) {
                return res.status(400).json({
                    mensaje:
                        "Email y contraseña son obligatorios."
                });
            }

            // BUSCAR USUARIO

            const usuario = await User.findOne({
                email: email.trim().toLowerCase()
            });

            if (!usuario) {
                return res.status(401).json({
                    mensaje:
                        "Email o contraseña incorrectos."
                });
            }

            // COMPARAR CONTRASEÑA

            const correcta = await bcrypt.compare(
                password,
                usuario.password
            );

            if (!correcta) {
                return res.status(401).json({
                    mensaje:
                        "Email o contraseña incorrectos."
                });
            }

            // GENERAR JWT

            const token = generarToken(usuario);

            return res.status(200).json({
                mensaje:
                    "Inicio de sesión exitoso.",
                token,
                usuario: datosUsuario(usuario)
            });

        } catch (error) {

            console.error(
                "Error en login:",
                error
            );

            return res.status(500).json({
                mensaje:
                    "Error al iniciar sesión."
            });
        }
    }
);

// ======================================
// EXPORTAR
// ======================================

module.exports = router;

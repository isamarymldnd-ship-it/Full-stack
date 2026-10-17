const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const router = express.Router();


// ==============================
// REGISTRO
// POST /api/auth/register
// ==============================

router.post("/register", async (req, res) => {
    try {
        const { nombre, email, password } = req.body;

        // Validar campos
        if (!nombre || !email || !password) {
            return res.status(400).json({
                mensaje: "Nombre, email y contraseña son obligatorios."
            });
        }

        // Validar contraseña
        if (password.length < 6) {
            return res.status(400).json({
                mensaje: "La contraseña debe tener al menos 6 caracteres."
            });
        }

        // Buscar si el usuario ya existe
        const usuarioExistente = await User.findOne({
            email: email.toLowerCase()
        });

        if (usuarioExistente) {
            return res.status(400).json({
                mensaje: "El email ya está registrado."
            });
        }

        // Encriptar contraseña
        const passwordEncriptada = await bcrypt.hash(password, 10);

        // Crear usuario
        const usuario = await User.create({
            nombre,
            email: email.toLowerCase(),
            password: passwordEncriptada
        });

        // Crear token
        const token = jwt.sign(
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

        res.status(201).json({
            mensaje: "Usuario registrado correctamente.",
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error("Error en registro:", error);

        res.status(500).json({
            mensaje: "Error al registrar el usuario."
        });
    }
});


// ==============================
// LOGIN
// POST /api/auth/login
// ==============================

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validar campos
        if (!email || !password) {
            return res.status(400).json({
                mensaje: "Email y contraseña son obligatorios."
            });
        }

        // Buscar usuario
        const usuario = await User.findOne({
            email: email.toLowerCase()
        });

        if (!usuario) {
            return res.status(401).json({
                mensaje: "Email o contraseña incorrectos."
            });
        }

        // Comparar contraseña
        const passwordCorrecta = await bcrypt.compare(
            password,
            usuario.password
        );

        if (!passwordCorrecta) {
            return res.status(401).json({
                mensaje: "Email o contraseña incorrectos."
            });
        }

        // Crear token
        const token = jwt.sign(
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

        res.json({
            mensaje: "Inicio de sesión exitoso.",
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error("Error en login:", error);

        res.status(500).json({
            mensaje: "Error al iniciar sesión."
        });
    }
});


module.exports = router;
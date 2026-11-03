
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const speakeasy = require("speakeasy");
const QRCode = require("qrcode");

const User = require("../models/User");
const { protegerRuta } = require("../midleware/auth");

const router = express.Router();

// ======================================
// ASTRO BARBERÍA
// AUTENTICACIÓN + CLOUDFLARE + 2FA + PERFIL
// ======================================

const TURNSTILE_URL =
    "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const TEST_SECRET =
    "1x0000000000000000000000000000000AA";

const CAMPOS_2FA = [
    "+twoFactorSecretEncrypted",
    "+twoFactorPendingEncrypted",
    "+twoFactorBackupHashes",
    "+twoFactorLoginNonceHash",
    "+twoFactorLastStep"
].join(" ");

// ======================================
// FUNCIONES GENERALES
// ======================================

function datosUsuario(usuario) {
    return {
        id: usuario._id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol
    };
}

function hashTexto(texto) {
    return crypto
        .createHash("sha256")
        .update(String(texto))
        .digest("hex");
}

function normalizarCodigo(codigo) {
    return String(codigo || "")
        .replace(/[\s-]/g, "")
        .toUpperCase();
}

// ======================================
// JWT DEFINITIVO
// ======================================

function generarToken(usuario) {
    return jwt.sign(
        {
            id: usuario._id.toString(),
            email: usuario.email,
            rol: usuario.rol,
            mfa:
                usuario.rol === "admin"
                    ? usuario.twoFactorEnabled === true
                    : false,
            av: usuario.tokenVersion || 0
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    );
}

// ======================================
// JWT TEMPORAL PARA 2FA
// ======================================

function generarTokenTemporal(usuario, nonce, modo) {
    return jwt.sign(
        {
            sub: usuario._id.toString(),
            nonce,
            purpose: modo
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "5m"
        }
    );
}

// ======================================
// CIFRADO AES-256-GCM
// ======================================

function obtenerClaveCifrado() {
    const clave = Buffer.from(
        process.env.TOTP_ENCRYPTION_KEY || "",
        "base64"
    );

    if (clave.length !== 32) {
        throw new Error(
            "TOTP_ENCRYPTION_KEY debe contener 32 bytes en Base64."
        );
    }

    return clave;
}

function cifrarSecreto(texto) {
    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
        "aes-256-gcm",
        obtenerClaveCifrado(),
        iv
    );

    const cifrado = Buffer.concat([
        cipher.update(texto, "utf8"),
        cipher.final()
    ]);

    return [
        iv.toString("base64"),
        cipher.getAuthTag().toString("base64"),
        cifrado.toString("base64")
    ].join(".");
}

function descifrarSecreto(texto) {
    const partes = String(texto || "").split(".");

    if (partes.length !== 3) {
        throw new Error("Secreto TOTP inválido.");
    }

    const [iv, tag, cifrado] = partes;

    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        obtenerClaveCifrado(),
        Buffer.from(iv, "base64")
    );

    decipher.setAuthTag(
        Buffer.from(tag, "base64")
    );

    return Buffer.concat([
        decipher.update(
            Buffer.from(cifrado, "base64")
        ),
        decipher.final()
    ]).toString("utf8");
}

// ======================================
// CLOUDFLARE TURNSTILE
// ======================================

async function verificarTurnstile(req, res, next) {
    if (process.env.TURNSTILE_ENABLED !== "true") {
        return next();
    }

    const secret = process.env.TURNSTILE_SECRET_KEY;
    const token = req.body?.turnstileToken;

    if (!secret) {
        return res.status(503).json({
            mensaje: "Cloudflare Turnstile no está configurado."
        });
    }

    if (
        typeof token !== "string" ||
        !token ||
        token.length > 2048
    ) {
        return res.status(400).json({
            mensaje: "Completa la verificación de seguridad."
        });
    }

    const usandoPrueba = secret === TEST_SECRET;

    if (
        usandoPrueba &&
        process.env.NODE_ENV === "production"
    ) {
        return res.status(503).json({
            mensaje: "No se permiten claves de prueba en producción."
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
                mensaje: "No se pudo verificar Cloudflare."
            });
        }

        const resultado = await respuesta.json();

        if (resultado.success !== true) {
            console.warn(
                "Turnstile rechazado:",
                resultado["error-codes"]
            );

            return res.status(403).json({
                mensaje: "Verificación inválida o expirada."
            });
        }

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
            mensaje: "No se pudo completar la verificación."
        });
    }
}

// ======================================
// AUTENTICAR TOKEN TEMPORAL DE 2FA
// ======================================

async function autenticarTemporal(req, res, next) {
    try {
        const autorizacion =
            req.headers.authorization || "";

        if (!autorizacion.startsWith("Bearer ")) {
            return res.status(401).json({
                mensaje: "Falta el token temporal de seguridad."
            });
        }

        const datos = jwt.verify(
            autorizacion.slice(7),
            process.env.JWT_SECRET
        );

        if (
            !datos.sub ||
            !datos.nonce ||
            !["2fa_setup", "2fa_login"].includes(
                datos.purpose
            )
        ) {
            return res.status(401).json({
                mensaje: "Token temporal inválido."
            });
        }

        const usuario = await User.findById(
            datos.sub
        ).select(CAMPOS_2FA);

        if (!usuario || usuario.rol !== "admin") {
            return res.status(401).json({
                mensaje: "Acceso no autorizado."
            });
        }

        if (
            !usuario.twoFactorLoginNonceHash ||
            usuario.twoFactorLoginNonceHash !==
                hashTexto(datos.nonce)
        ) {
            return res.status(401).json({
                mensaje: "La sesión temporal ya no es válida."
            });
        }

        req.usuario2FA = usuario;
        req.modo2FA = datos.purpose;

        return next();

    } catch (error) {
        return res.status(401).json({
            mensaje: "Sesión temporal inválida o expirada."
        });
    }
}

// ======================================
// BLOQUEO POR INTENTOS FALLIDOS
// ======================================

function estaBloqueado(usuario) {
    return Boolean(
        usuario.twoFactorLockedUntil &&
        new Date(
            usuario.twoFactorLockedUntil
        ).getTime() > Date.now()
    );
}

async function registrarFallo(usuario) {
    const actualizado = await User.findByIdAndUpdate(
        usuario._id,
        {
            $inc: {
                twoFactorFailedAttempts: 1
            }
        },
        {
            new: true
        }
    );

    if (
        actualizado &&
        actualizado.twoFactorFailedAttempts >= 5
    ) {
        await User.findByIdAndUpdate(
            usuario._id,
            {
                $set: {
                    twoFactorFailedAttempts: 0,
                    twoFactorLockedUntil:
                        new Date(
                            Date.now() + 15 * 60 * 1000
                        )
                }
            }
        );
    }
}

// ======================================
// CÓDIGOS DE RECUPERACIÓN
// ======================================

function generarCodigosRecuperacion() {
    const codigos = [];

    for (let i = 0; i < 8; i++) {
        const codigo = crypto
            .randomBytes(12)
            .toString("hex")
            .toUpperCase()
            .match(/.{1,6}/g)
            .join("-");

        codigos.push(codigo);
    }

    return codigos;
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

            const correo = email.trim().toLowerCase();

            const existente = await User.findOne({
                email: correo
            });

            if (existente) {
                return res.status(409).json({
                    mensaje: "El correo ya está registrado."
                });
            }

            const passwordHash = await bcrypt.hash(
                password,
                10
            );

            const usuario = await User.create({
                nombre: nombre.trim(),
                email: correo,
                password: passwordHash,
                rol: "cliente"
            });

            return res.status(201).json({
                mensaje: "Usuario registrado correctamente.",
                token: generarToken(usuario),
                usuario: datosUsuario(usuario)
            });

        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    mensaje: "El correo ya está registrado."
                });
            }

            console.error("Error en registro:", error);

            return res.status(500).json({
                mensaje: "Error al registrar el usuario."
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

            if (
                typeof email !== "string" ||
                !email.trim() ||
                typeof password !== "string" ||
                !password
            ) {
                return res.status(400).json({
                    mensaje: "Email y contraseña son obligatorios."
                });
            }

            const usuario = await User.findOne({
                email: email.trim().toLowerCase()
            });

            if (
                !usuario ||
                !(await bcrypt.compare(
                    password,
                    usuario.password
                ))
            ) {
                return res.status(401).json({
                    mensaje: "Email o contraseña incorrectos."
                });
            }

            // CLIENTE: LOGIN NORMAL

            if (usuario.rol !== "admin") {
                return res.json({
                    mensaje: "Inicio de sesión exitoso.",
                    token: generarToken(usuario),
                    usuario: datosUsuario(usuario)
                });
            }

            // ADMINISTRADOR: EXIGIR 2FA

            obtenerClaveCifrado();

            if (estaBloqueado(usuario)) {
                return res.status(429).json({
                    mensaje:
                        "Demasiados intentos. Inténtalo más tarde."
                });
            }

            const nonce = crypto
                .randomBytes(32)
                .toString("hex");

            const modo = usuario.twoFactorEnabled
                ? "2fa_login"
                : "2fa_setup";

            await User.updateOne(
                {
                    _id: usuario._id
                },
                {
                    $set: {
                        twoFactorLoginNonceHash:
                            hashTexto(nonce)
                    }
                }
            );

            return res.json({
                mensaje: usuario.twoFactorEnabled
                    ? "Introduce tu código de Google Authenticator."
                    : "Configura Google Authenticator.",

                requiere2FA: true,

                modo: usuario.twoFactorEnabled
                    ? "verificar"
                    : "configurar",

                tokenTemporal:
                    generarTokenTemporal(
                        usuario,
                        nonce,
                        modo
                    )
            });

        } catch (error) {
            console.error("Error en login:", error);

            return res.status(500).json({
                mensaje: "Error al iniciar sesión."
            });
        }
    }
);

// ======================================
// PREPARAR GOOGLE AUTHENTICATOR
// POST /api/auth/2fa/setup
// ======================================

router.post(
    "/2fa/setup",
    autenticarTemporal,
    async (req, res) => {
        try {
            const usuario = req.usuario2FA;

            if (
                req.modo2FA !== "2fa_setup" ||
                usuario.twoFactorEnabled
            ) {
                return res.status(403).json({
                    mensaje: "Configuración 2FA no permitida."
                });
            }

            if (estaBloqueado(usuario)) {
                return res.status(429).json({
                    mensaje: "Cuenta temporalmente bloqueada."
                });
            }

            let secreto;

            if (usuario.twoFactorPendingEncrypted) {
                secreto = descifrarSecreto(
                    usuario.twoFactorPendingEncrypted
                );

            } else {
                const generado =
                    speakeasy.generateSecret({
                        length: 20
                    });

                secreto = generado.base32;

                const cifrado = cifrarSecreto(secreto);

                const actualizado =
                    await User.findOneAndUpdate(
                        {
                            _id: usuario._id,

                            twoFactorEnabled: {
                                $ne: true
                            },

                            $or: [
                                {
                                    twoFactorPendingEncrypted: null
                                },
                                {
                                    twoFactorPendingEncrypted: {
                                        $exists: false
                                    }
                                }
                            ]
                        },
                        {
                            $set: {
                                twoFactorPendingEncrypted: cifrado
                            }
                        },
                        {
                            new: true
                        }
                    ).select(
                        "+twoFactorPendingEncrypted"
                    );

                if (
                    !actualizado &&
                    !(await User.findById(usuario._id))
                ) {
                    return res.status(401).json({
                        mensaje: "Usuario no encontrado."
                    });
                }

                if (!actualizado) {
                    const existente =
                        await User.findById(
                            usuario._id
                        ).select(
                            "+twoFactorPendingEncrypted"
                        );

                    if (
                        !existente ||
                        existente.twoFactorEnabled ||
                        !existente.twoFactorPendingEncrypted
                    ) {
                        return res.status(409).json({
                            mensaje:
                                "La configuración 2FA cambió. Inicia sesión nuevamente."
                        });
                    }

                    secreto = descifrarSecreto(
                        existente.twoFactorPendingEncrypted
                    );
                }
            }

            // GENERAR CÓDIGO QR

            const otpauthURL = speakeasy.otpauthURL({
                secret: secreto,
                label: `Astro Barberia (${usuario.email})`,
                issuer: "Astro Barberia",
                encoding: "base32"
            });

            const qr = await QRCode.toDataURL(
                otpauthURL
            );

            res.set(
                "Cache-Control",
                "no-store"
            );

            return res.json({
                mensaje:
                    "Escanea el QR con Google Authenticator.",
                qr,
                claveManual: secreto
            });

        } catch (error) {
            console.error(
                "Error preparando 2FA:",
                error.message
            );

            return res.status(500).json({
                mensaje:
                    "No se pudo configurar Google Authenticator."
            });
        }
    }
);

// ======================================
// ACTIVAR GOOGLE AUTHENTICATOR
// POST /api/auth/2fa/activate
// ======================================

router.post(
    "/2fa/activate",
    autenticarTemporal,
    async (req, res) => {
        try {
            const usuario = req.usuario2FA;

            if (
                req.modo2FA !== "2fa_setup" ||
                usuario.twoFactorEnabled ||
                !usuario.twoFactorPendingEncrypted
            ) {
                return res.status(403).json({
                    mensaje: "Activación 2FA no permitida."
                });
            }

            if (estaBloqueado(usuario)) {
                return res.status(429).json({
                    mensaje: "Demasiados intentos."
                });
            }

            const codigo = String(
                req.body?.codigo || ""
            ).trim();

            if (!/^\d{6}$/.test(codigo)) {
                await registrarFallo(usuario);

                return res.status(400).json({
                    mensaje: "Escribe los seis dígitos."
                });
            }

            const secreto = descifrarSecreto(
                usuario.twoFactorPendingEncrypted
            );

            const verificado =
                speakeasy.totp.verifyDelta({
                    secret: secreto,
                    encoding: "base32",
                    token: codigo,
                    window: 1
                });

            if (!verificado) {
                await registrarFallo(usuario);

                return res.status(401).json({
                    mensaje:
                        "Código de Google Authenticator incorrecto."
                });
            }

            const codigos =
                generarCodigosRecuperacion();

            const paso =
                Math.floor(Date.now() / 30000) +
                verificado.delta;

            const actualizado =
                await User.findOneAndUpdate(
                    {
                        _id: usuario._id,

                        twoFactorEnabled: {
                            $ne: true
                        },

                        twoFactorLoginNonceHash:
                            usuario.twoFactorLoginNonceHash,

                        twoFactorPendingEncrypted:
                            usuario.twoFactorPendingEncrypted
                    },
                    {
                        $set: {
                            twoFactorEnabled: true,

                            twoFactorSecretEncrypted:
                                usuario.twoFactorPendingEncrypted,

                            twoFactorPendingEncrypted: null,

                            twoFactorBackupHashes:
                                codigos.map(c =>
                                    hashTexto(
                                        normalizarCodigo(c)
                                    )
                                ),

                            twoFactorLastStep: paso,

                            twoFactorLoginNonceHash: null,

                            twoFactorFailedAttempts: 0,

                            twoFactorLockedUntil: null
                        },

                        $inc: {
                            tokenVersion: 1
                        }
                    },
                    {
                        new: true
                    }
                );

            if (!actualizado) {
                return res.status(409).json({
                    mensaje:
                        "La activación ya se procesó. Inicia sesión nuevamente."
                });
            }

            res.set(
                "Cache-Control",
                "no-store"
            );

            return res.json({
                mensaje:
                    "Google Authenticator activado correctamente.",

                token: generarToken(actualizado),

                usuario: datosUsuario(actualizado),

                codigosRecuperacion: codigos
            });

        } catch (error) {
            console.error(
                "Error activando 2FA:",
                error.message
            );

            return res.status(500).json({
                mensaje:
                    "No se pudo activar Google Authenticator."
            });
        }
    }
);

// ======================================
// VERIFICAR GOOGLE AUTHENTICATOR
// POST /api/auth/2fa/verify
// ======================================

router.post(
    "/2fa/verify",
    autenticarTemporal,
    async (req, res) => {
        try {
            const usuario = req.usuario2FA;

            if (
                req.modo2FA !== "2fa_login" ||
                !usuario.twoFactorEnabled ||
                !usuario.twoFactorSecretEncrypted
            ) {
                return res.status(403).json({
                    mensaje:
                        "Verificación 2FA no disponible."
                });
            }

            if (estaBloqueado(usuario)) {
                return res.status(429).json({
                    mensaje:
                        "Demasiados intentos. Inténtalo más tarde."
                });
            }

            const codigo = normalizarCodigo(
                req.body?.codigo
            );

            const filtro = {
                _id: usuario._id,
                twoFactorEnabled: true,

                twoFactorLoginNonceHash:
                    usuario.twoFactorLoginNonceHash
            };

            const cambios = {
                $set: {
                    twoFactorLoginNonceHash: null,
                    twoFactorFailedAttempts: 0,
                    twoFactorLockedUntil: null
                }
            };

            // VALIDAR CÓDIGO DE 6 DÍGITOS

            if (/^\d{6}$/.test(codigo)) {
                const secreto = descifrarSecreto(
                    usuario.twoFactorSecretEncrypted
                );

                const verificado =
                    speakeasy.totp.verifyDelta({
                        secret: secreto,
                        encoding: "base32",
                        token: codigo,
                        window: 1
                    });

                if (!verificado) {
                    await registrarFallo(usuario);

                    return res.status(401).json({
                        mensaje: "Código 2FA incorrecto."
                    });
                }

                const paso =
                    Math.floor(Date.now() / 30000) +
                    verificado.delta;

                if (
                    paso <=
                    (usuario.twoFactorLastStep ?? -1)
                ) {
                    return res.status(401).json({
                        mensaje:
                            "Código ya utilizado. Espera al siguiente."
                    });
                }

                filtro.$or = [
                    {
                        twoFactorLastStep: {
                            $lt: paso
                        }
                    },
                    {
                        twoFactorLastStep: {
                            $exists: false
                        }
                    }
                ];

                cambios.$set.twoFactorLastStep =
                    paso;

            } else {
                // VALIDAR CÓDIGO DE RECUPERACIÓN

                if (!/^[A-F0-9]{24}$/.test(codigo)) {
                    await registrarFallo(usuario);

                    return res.status(401).json({
                        mensaje:
                            "Código de seguridad incorrecto."
                    });
                }

                const hash = hashTexto(codigo);

                filtro.twoFactorBackupHashes = hash;

                cambios.$pull = {
                    twoFactorBackupHashes: hash
                };
            }

            // CONSUMIR CÓDIGO Y TOKEN TEMPORAL

            const actualizado =
                await User.findOneAndUpdate(
                    filtro,
                    cambios,
                    {
                        new: true
                    }
                );

            if (!actualizado) {
                return res.status(401).json({
                    mensaje:
                        "Código ya utilizado o sesión expirada."
                });
            }

            return res.json({
                mensaje:
                    "Verificación 2FA completada.",

                token: generarToken(actualizado),

                usuario: datosUsuario(actualizado)
            });

        } catch (error) {
            console.error(
                "Error verificando 2FA:",
                error.message
            );

            return res.status(500).json({
                mensaje:
                    "No se pudo completar la verificación."
            });
        }
    }
);

// ======================================
// PERFIL DEL USUARIO
// GET /api/auth/me
// ======================================

router.get(
    "/me",
    protegerRuta,
    async (req, res) => {
        try {
            const id =
                req.usuario?._id ||
                req.usuario?.id;

            if (!id) {
                return res.status(401).json({
                    mensaje: "Sesión no válida."
                });
            }

            const usuario = await User.findById(
                id
            ).select(
                "nombre email rol twoFactorEnabled createdAt"
            );

            if (!usuario) {
                return res.status(404).json({
                    mensaje: "Usuario no encontrado."
                });
            }

            res.set(
                "Cache-Control",
                "no-store"
            );

            return res.status(200).json({
                mensaje:
                    "Perfil consultado correctamente.",

                usuario: {
                    id: usuario._id,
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
                mensaje:
                    "No se pudo consultar el perfil."
            });
        }
    }
);

// ======================================
// CONECTAR PERFIL.JS
// GET /api/auth/perfil
// ======================================

router.use(
    "/perfil",
    require("./perfil")
);

// ======================================
// EXPORTAR RUTAS
// ======================================
router.use("/cuenta", require("./cuenta"));
module.exports = router;

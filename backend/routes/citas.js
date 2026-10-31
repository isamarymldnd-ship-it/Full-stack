
const express = require("express");
const mongoose = require("mongoose");

const Cita = require("../models/cita");
const { protegerRuta } = require("../midleware/auth");

const router = express.Router();

// ======================================
// ASTRO BARBERÍA - CRUD DE CITAS
// ======================================

const SUCURSALES = [
    "Fajardo",
    "Ponce",
    "Mayagüez"
];

const HORA_APERTURA = 9;
const HORA_CIERRE = 18;
const MAX_CITAS = 3;

// ======================================
// FECHA Y HORA DE PUERTO RICO
// ======================================

function ahoraPuertoRico() {

    const partes = new Intl.DateTimeFormat(
        "en-US",
        {
            timeZone: "America/Puerto_Rico",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }
    ).formatToParts(new Date());

    const datos = Object.fromEntries(
        partes.map(p => [p.type, p.value])
    );

    return {
        fecha:
            `${datos.year}-${datos.month}-${datos.day}`,

        hora:
            `${datos.hour}:${datos.minute}`
    };
}

// ======================================
// VALIDAR FECHA Y HORARIO
// ======================================

function validarFechaHora(fecha, hora) {

    if (
        typeof fecha !== "string" ||
        typeof hora !== "string"
    ) {
        return "Fecha u hora inválida.";
    }

    // VALIDAR FORMATO

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
        return "Formato de fecha inválido.";
    }

    // VALIDAR QUE LA FECHA EXISTA

    const fechaObjeto = new Date(
        `${fecha}T00:00:00.000Z`
    );

    if (
        Number.isNaN(fechaObjeto.getTime()) ||
        fechaObjeto.toISOString().slice(0, 10) !== fecha
    ) {
        return "La fecha seleccionada no existe.";
    }

    // SOLO HORAS COMPLETAS

    const coincide = /^(\d{2}):00$/.exec(hora);

    if (!coincide) {
        return "Selecciona una hora completa.";
    }

    const horas = Number(coincide[1]);

    // BLOQUEAR MADRUGADA Y HORAS CERRADAS

    if (
        horas < HORA_APERTURA ||
        horas >= HORA_CIERRE
    ) {
        return "Las reservas son de 9:00 AM a 5:00 PM.";
    }

    const ahora = ahoraPuertoRico();

    // BLOQUEAR FECHAS PASADAS

    if (fecha < ahora.fecha) {
        return "No puedes reservar fechas pasadas.";
    }

    // BLOQUEAR HORAS PASADAS

    if (
        fecha === ahora.fecha &&
        hora <= ahora.hora
    ) {
        return "No puedes reservar una hora que ya pasó.";
    }

    return null;
}

// ======================================
// ASEGURAR ÍNDICE DE CUPOS
// ======================================

let indicePendiente;

async function comprobarIndice() {

    if (!indicePendiente) {

        indicePendiente =
            Cita.createIndexes().catch(error => {

                indicePendiente = undefined;

                throw error;
            });
    }

    await indicePendiente;
}

// ======================================
// CONTAR CITAS ANTIGUAS SIN CUPO
// ======================================

async function contarAntiguas(
    sucursal,
    fecha,
    hora,
    excluirId = null
) {

    const filtro = {

        sucursal,
        fecha,
        hora,

        cupo: {
            $exists: false
        },

        estado: {
            $nin: [
                "cancelada",
                "completada"
            ]
        }
    };

    if (excluirId) {
        filtro._id = {
            $ne: excluirId
        };
    }

    return Cita.countDocuments(filtro);
}

// ======================================
// IDENTIFICAR CUPOS DUPLICADOS
// ======================================

function duplicadoDeCupo(error) {

    return error?.code === 11000 &&
        Boolean(error.keyPattern?.cupo);
}

// ======================================
// AUTENTICACIÓN JWT
// ======================================

router.use(protegerRuta);

// ======================================
// CREAR CITA
// POST /api/citas
// ======================================

router.post("/", async (req, res) => {

    try {

        const {
            sucursal,
            nombre,
            telefono,
            servicio,
            fecha,
            hora
        } = req.body;

        // CAMPOS OBLIGATORIOS

        if (
            !sucursal ||
            !nombre ||
            !telefono ||
            !servicio ||
            !fecha ||
            !hora
        ) {
            return res.status(400).json({
                mensaje:
                    "Todos los campos son obligatorios."
            });
        }

        // SUCURSAL VÁLIDA

        if (!SUCURSALES.includes(sucursal)) {
            return res.status(400).json({
                mensaje: "Sucursal inválida."
            });
        }

        // HORARIO VÁLIDO

        const errorHorario = validarFechaHora(
            fecha,
            hora
        );

        if (errorHorario) {
            return res.status(400).json({
                mensaje: errorHorario
            });
        }

        // ASEGURAR EL ÍNDICE ÚNICO

        await comprobarIndice();

        // CONSIDERAR CITAS ANTERIORES

        const antiguas = await contarAntiguas(
            sucursal,
            fecha,
            hora
        );

        // INTENTAR UNO DE LOS TRES CUPOS

        for (
            let cupo = 1;
            cupo <= MAX_CITAS - antiguas;
            cupo++
        ) {

            try {

                const cita = await Cita.create({

                    usuario: req.usuario.id,

                    sucursal,
                    nombre,
                    telefono,
                    servicio,
                    fecha,
                    hora,
                    cupo

                });

                return res.status(201).json({
                    mensaje:
                        "Cita registrada correctamente.",
                    cita
                });

            } catch (error) {

                // OTRO CLIENTE TOMÓ EL CUPO

                if (duplicadoDeCupo(error)) {
                    continue;
                }

                throw error;
            }
        }

        // NO QUEDAN CUPOS

        return res.status(409).json({
            mensaje:
                "Este horario está lleno. Escoge otra hora."
        });

    } catch (error) {

        console.error(
            "Error creando cita:",
            error
        );

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                mensaje:
                    "Datos de cita inválidos."
            });
        }

        return res.status(500).json({
            mensaje:
                "No se pudo registrar la cita."
        });
    }
});

// ======================================
// CONSULTAR MIS CITAS
// GET /api/citas
// ======================================

router.get("/", async (req, res) => {

    try {

        const citas = await Cita.find({
            usuario: req.usuario.id
        }).sort({
            createdAt: -1
        });

        return res.status(200).json(citas);

    } catch (error) {

        console.error(
            "Error consultando citas:",
            error
        );

        return res.status(500).json({
            mensaje:
                "No se pudieron consultar las citas."
        });
    }
});

// ======================================
// ACTUALIZAR CITA
// PUT /api/citas/:id
// ======================================

router.put("/:id", async (req, res) => {

    try {

        const { id } = req.params;

        // VALIDAR ID

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje:
                    "ID de cita inválido."
            });
        }

        // BUSCAR CITA DEL USUARIO

        const cita = await Cita.findOne({
            _id: id,
            usuario: req.usuario.id
        });

        if (!cita) {
            return res.status(404).json({
                mensaje:
                    "Cita no encontrada."
            });
        }

        // CAMPOS PERMITIDOS

        const permitidos = [
            "sucursal",
            "nombre",
            "telefono",
            "servicio",
            "fecha",
            "hora"
        ];

        const cambios = {};

        for (const campo of permitidos) {

            if (req.body[campo] !== undefined) {
                cambios[campo] = req.body[campo];
            }
        }

        if (!Object.keys(cambios).length) {
            return res.status(400).json({
                mensaje:
                    "No se enviaron cambios."
            });
        }

        // VALIDAR SUCURSAL NUEVA

        if (
            cambios.sucursal !== undefined &&
            !SUCURSALES.includes(cambios.sucursal)
        ) {
            return res.status(400).json({
                mensaje:
                    "Sucursal inválida."
            });
        }

        const sucursal =
            cambios.sucursal ?? cita.sucursal;

        const fecha =
            cambios.fecha ?? cita.fecha;

        const hora =
            cambios.hora ?? cita.hora;

        if (!SUCURSALES.includes(sucursal)) {
            return res.status(400).json({
                mensaje:
                    "Sucursal inválida."
            });
        }

        // COMPROBAR SI CAMBIA HORARIO

        const cambiaHorario =
            sucursal !== cita.sucursal ||
            fecha !== cita.fecha ||
            hora !== cita.hora;

        if (cambiaHorario) {

            const errorHorario = validarFechaHora(
                fecha,
                hora
            );

            if (errorHorario) {
                return res.status(400).json({
                    mensaje: errorHorario
                });
            }

            await comprobarIndice();

            const antiguas = await contarAntiguas(
                sucursal,
                fecha,
                hora,
                cita._id
            );

            // ASIGNAR CUPO DISPONIBLE

            for (
                let cupo = 1;
                cupo <= MAX_CITAS - antiguas;
                cupo++
            ) {

                try {

                    const actualizada =
                        await Cita.findOneAndUpdate(
                            {
                                _id: id,
                                usuario: req.usuario.id
                            },
                            {
                                $set: {
                                    ...cambios,
                                    cupo
                                }
                            },
                            {
                                new: true,
                                runValidators: true
                            }
                        );

                    if (!actualizada) {
                        return res.status(404).json({
                            mensaje:
                                "Cita no encontrada."
                        });
                    }

                    return res.status(200).json({
                        mensaje:
                            "Cita actualizada correctamente.",
                        cita: actualizada
                    });

                } catch (error) {

                    if (duplicadoDeCupo(error)) {
                        continue;
                    }

                    throw error;
                }
            }

            return res.status(409).json({
                mensaje:
                    "El nuevo horario está lleno."
            });
        }

        // ACTUALIZAR SIN CAMBIAR HORARIO

        const actualizada =
            await Cita.findOneAndUpdate(
                {
                    _id: id,
                    usuario: req.usuario.id
                },
                {
                    $set: cambios
                },
                {
                    new: true,
                    runValidators: true
                }
            );

        if (!actualizada) {
            return res.status(404).json({
                mensaje:
                    "Cita no encontrada."
            });
        }

        return res.status(200).json({
            mensaje:
                "Cita actualizada correctamente.",
            cita: actualizada
        });

    } catch (error) {

        console.error(
            "Error actualizando cita:",
            error
        );

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                mensaje:
                    "Datos de cita inválidos."
            });
        }

        return res.status(500).json({
            mensaje:
                "No se pudo actualizar la cita."
        });
    }
});

// ======================================
// ELIMINAR CITA
// DELETE /api/citas/:id
// ======================================

router.delete("/:id", async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje:
                    "ID de cita inválido."
            });
        }

        const eliminada =
            await Cita.findOneAndDelete({
                _id: id,
                usuario: req.usuario.id
            });

        if (!eliminada) {
            return res.status(404).json({
                mensaje:
                    "Cita no encontrada."
            });
        }

        return res.status(200).json({
            mensaje:
                "Cita eliminada correctamente.",
            cita: eliminada
        });

    } catch (error) {

        console.error(
            "Error eliminando cita:",
            error
        );

        return res.status(500).json({
            mensaje:
                "No se pudo eliminar la cita."
        });
    }
});

// ======================================
// EXPORTAR
// ======================================

module.exports = router;

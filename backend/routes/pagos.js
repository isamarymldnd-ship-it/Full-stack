const express = require("express");
const mongoose = require("mongoose");
const Stripe = require("stripe");

const Orden = require("../models/orden");
const Producto = require("../models/product");
const { protegerRuta } = require("../midleware/auth");

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const router = express.Router();

const SITE_URL = process.env.SITE_URL ||
    (process.env.NODE_ENV === "production"
        ? "https://astro-barberia.netlify.app"
        : "http://localhost:3000");

router.post("/checkout/:id", protegerRuta, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: "Orden invalida."
            });
        }

        const orden = await Orden.findOne({
            _id: id,
            usuario: req.usuario.id
        });

        if (!orden) {
            return res.status(404).json({
                mensaje: "Orden no encontrada."
            });
        }

        if (orden.estado !== "pendiente" ||
            orden.estadoPago !== "pendiente") {
            return res.status(409).json({
                mensaje: "Esta orden no esta disponible para pagar."
            });
        }

        if (orden.stripeSessionId) {
            const anterior = await stripe.checkout.sessions.retrieve(
                orden.stripeSessionId
            );

            if (anterior.status === "open") {
                return res.json({ url: anterior.url });
            }

            return res.status(409).json({
                mensaje: "La sesion de pago termino. Revisa tus ordenes."
            });
        }

        const lineItems = orden.productos.map(item => ({
            price_data: {
                currency: "usd",
                product_data: {
                    name: item.nombre
                },
                unit_amount: Math.round(item.precio * 100)
            },
            quantity: item.cantidad
        }));

        const checkout = await stripe.checkout.sessions.create(
            {
                mode: "payment",
                allowed_payment_method_types: ["card"],
                line_items: lineItems,
                success_url: `${SITE_URL}/html/tienda.html?pago=exitoso`,
                cancel_url: `${SITE_URL}/html/tienda.html?pago=cancelado`,
                client_reference_id: orden._id.toString(),
                metadata: {
                    ordenId: orden._id.toString()
                }
            },
            {
                idempotencyKey: `astro-checkout-v2-${orden._id}`
            }
        );

        const actualizacion = await Orden.updateOne(
            {
                _id: orden._id,
                estado: "pendiente",
                estadoPago: "pendiente",
                stripeSessionId: null
            },
            {
                $set: {
                    stripeSessionId: checkout.id
                }
            }
        );

        if (actualizacion.modifiedCount !== 1) {
            const actual = await Orden.findById(orden._id);

            if (actual?.stripeSessionId !== checkout.id) {
                await stripe.checkout.sessions.expire(checkout.id);
            }

            return res.status(409).json({
                mensaje: "La orden fue modificada. Intenta nuevamente."
            });
        }

        return res.json({ url: checkout.url });

    } catch (error) {
        console.error("Error al iniciar pago:", error.message);

        return res.status(500).json({
            mensaje: "No se pudo iniciar el pago."
        });
    }
});

async function webhookStripe(req, res) {
    const firma = req.headers["stripe-signature"];
    const secreto = process.env.STRIPE_WEBHOOK_SECRET;

    if (!firma || !secreto) {
        return res.status(400).send("Webhook sin configurar.");
    }

    let evento;

    try {
        evento = stripe.webhooks.constructEvent(
            req.body,
            firma,
            secreto
        );
    } catch (error) {
        console.error("Firma Stripe invalida:", error.message);
        return res.status(400).send("Firma invalida.");
    }

    try {
        const checkout = evento.data.object;

        if (evento.livemode) {
            return res.status(400).send("Modo no permitido.");
        }

        if (evento.type === "checkout.session.completed" &&
            checkout.payment_status === "paid") {

            await Orden.findOneAndUpdate(
                {
                    _id: checkout.metadata?.ordenId,
                    stripeSessionId: checkout.id,
                    estado: "pendiente",
                    estadoPago: "pendiente"
                },
                {
                    $set: {
                        estado: "procesando",
                        estadoPago: "pagado"
                    }
                }
            );
        }

        if (evento.type === "checkout.session.expired") {
            const session = await mongoose.startSession();

            try {
                await session.withTransaction(async () => {
                    const orden = await Orden.findOneAndUpdate(
                        {
                            _id: checkout.metadata?.ordenId,
                            stripeSessionId: checkout.id,
                            estado: "pendiente",
                            estadoPago: "pendiente"
                        },
                        {
                            $set: {
                                estado: "cancelada",
                                estadoPago: "fallido"
                            }
                        },
                        {
                            new: true,
                            session
                        }
                    );

                    if (!orden) return;

                    for (const item of orden.productos) {
                        await Producto.updateOne(
                            { _id: item.producto },
                            { $inc: { stock: item.cantidad } },
                            { session }
                        );
                    }
                });
            } finally {
                await session.endSession();
            }
        }

        return res.status(200).json({ recibido: true });

    } catch (error) {
        console.error("Error procesando webhook:", error);
        return res.status(500).send("Error procesando evento.");
    }
}

module.exports = {
    router,
    webhookStripe
};


const API_URL = "http://localhost:3000/api";

// ======================================
// ASTRO BARBERÍA - FUNCIONES GENERALES
// ======================================

function obtenerToken() {
    return sessionStorage.getItem("token");
}

async function leerRespuesta(respuesta) {
    const datos = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(
            datos.mensaje || "Ocurrió un error en el servidor."
        );
    }

    return datos;
}

// ======================================
// CITAS
// ======================================

const formCita = document.getElementById("formCita");
const listaCitas = document.getElementById("listaCitas");

// REGISTRAR CITA
if (formCita) {
    formCita.addEventListener("submit", async function (event) {
        event.preventDefault();

        const token = obtenerToken();

        if (!token) {
            alert("Debes iniciar sesión para reservar una cita.");
            return;
        }

        const nuevaCita = {
            nombre: document.getElementById("nombre").value.trim(),
            telefono: document.getElementById("telefono").value.trim(),
            servicio: document.getElementById("servicio").value,
            fecha: document.getElementById("fecha").value,
            hora: document.getElementById("hora").value
        };

        const boton = formCita.querySelector(
            'button[type="submit"]'
        );

        if (boton) boton.disabled = true;

        try {
            const respuesta = await fetch(`${API_URL}/citas`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(nuevaCita)
            });

            await leerRespuesta(respuesta);

            alert("Cita registrada correctamente.");
            formCita.reset();

            await cargarCitas();

        } catch (error) {
            console.error("Error registrando cita:", error);
            alert(error.message);

        } finally {
            if (boton) boton.disabled = false;
        }
    });

    cargarCitas();
}

// CONSULTAR CITAS
async function cargarCitas() {
    if (!listaCitas) return;

    const token = obtenerToken();

    if (!token) {
        listaCitas.textContent =
            "Inicia sesión para consultar tus citas.";
        return;
    }

    try {
        const respuesta = await fetch(`${API_URL}/citas`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const citas = await leerRespuesta(respuesta);

        listaCitas.replaceChildren();

        if (citas.length === 0) {
            listaCitas.textContent =
                "No tienes citas registradas.";
            return;
        }

        citas.forEach((cita) => {
            const item = document.createElement("div");
            item.className = "cita-item";

            const campos = [
                ["Nombre", cita.nombre],
                ["Teléfono", cita.telefono],
                ["Servicio", cita.servicio],
                ["Fecha", cita.fecha],
                ["Hora", cita.hora]
            ];

            campos.forEach(([etiqueta, valor]) => {
                const parrafo = document.createElement("p");
                const titulo = document.createElement("strong");

                titulo.textContent = `${etiqueta}: `;

                parrafo.appendChild(titulo);
                parrafo.appendChild(
                    document.createTextNode(String(valor ?? ""))
                );

                item.appendChild(parrafo);
            });

            const botonEliminar = document.createElement("button");

            botonEliminar.type = "button";
            botonEliminar.className = "btn secondary";
            botonEliminar.textContent = "Eliminar";

            botonEliminar.addEventListener("click", () => {
                eliminarCita(cita._id);
            });

            item.appendChild(botonEliminar);
            listaCitas.appendChild(item);
        });

    } catch (error) {
        console.error("Error cargando citas:", error);
        listaCitas.textContent = error.message;
    }
}

// ELIMINAR CITA
async function eliminarCita(id) {
    const token = obtenerToken();

    if (!token) {
        alert("Debes iniciar sesión.");
        return;
    }

    if (!confirm("¿Seguro que deseas eliminar esta cita?")) {
        return;
    }

    try {
        const respuesta = await fetch(
            `${API_URL}/citas/${encodeURIComponent(id)}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        await leerRespuesta(respuesta);

        alert("Cita eliminada correctamente.");
        await cargarCitas();

    } catch (error) {
        console.error("Error eliminando cita:", error);
        alert(error.message);
    }
}

// ======================================
// CONTACTO
// ======================================

const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const nombre = document.getElementById("contactNombre").value.trim();
        const email = document.getElementById("contactEmail").value.trim();
        const asunto = document.getElementById("contactAsunto").value;
        const mensaje = document.getElementById("contactMensaje").value.trim();

        if (!nombre || !email || !asunto || !mensaje) {
            alert("Completa todos los campos.");
            return;
        }

        const boton = contactForm.querySelector(
            'button[type="submit"]'
        );

        if (boton) boton.disabled = true;

        try {
            const respuesta = await fetch(`${API_URL}/contacto`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    nombre,
                    email,
                    asunto,
                    mensaje
                })
            });

            await leerRespuesta(respuesta);

            alert("Mensaje enviado correctamente.");
            contactForm.reset();

        } catch (error) {
            console.error("Error enviando contacto:", error);
            alert(error.message);

        } finally {
            if (boton) boton.disabled = false;
        }
    });
}

// ======================================
// MEMBRESÍAS
// ======================================

// SELECCIONAR PLAN
function seleccionarPlan(plan) {
    const campoPlan = document.getElementById("memPlan");

    const planesValidos = ["Basic", "Gold", "Premium"];

    if (!planesValidos.includes(plan)) {
        alert("Selecciona un plan válido.");
        return;
    }

    if (campoPlan) {
        campoPlan.value = plan;
    }
}

// REGISTRAR MEMBRESÍA
const formMembresia = document.getElementById("formMembresia");

if (formMembresia) {
    formMembresia.addEventListener("submit", async function (event) {
        event.preventDefault();

        const nombre = document.getElementById("memNombre").value.trim();
        const telefono = document.getElementById("memTelefono").value.trim();
        const plan = document.getElementById("memPlan").value;

        if (!nombre || !telefono || !plan) {
            alert("Completa todos los campos y selecciona un plan.");
            return;
        }

        const boton = formMembresia.querySelector(
            'button[type="submit"]'
        );

        if (boton) boton.disabled = true;

        try {
            const respuesta = await fetch(`${API_URL}/membresias`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    nombre,
                    telefono,
                    plan
                })
            });

            await leerRespuesta(respuesta);

            alert("Solicitud de membresía registrada correctamente.");
            formMembresia.reset();

        } catch (error) {
            console.error("Error registrando membresía:", error);
            alert(error.message);

        } finally {
            if (boton) boton.disabled = false;
        }
    });
}

// ======================================
// TIENDA Y CARRITO
// ======================================

let carrito = [];
let productosDisponibles = [];
let enviandoOrden = false;

// CARGAR PRODUCTOS DESDE MONGODB
async function cargarProductosTienda() {
    try {
        const respuesta = await fetch(`${API_URL}/productos`);

        const productos = await leerRespuesta(respuesta);

        productosDisponibles = productos;

        console.log("Productos disponibles:", productosDisponibles);

    } catch (error) {
        console.error("Error cargando productos:", error);
        productosDisponibles = [];
    }
}

// AGREGAR PRODUCTO AL CARRITO
function addToCart(nombre, precio) {
    const producto = productosDisponibles.find(
        (item) => item.nombre === nombre
    );

    if (!producto || producto.activo === false) {
        alert("Producto no disponible en la tienda.");
        return;
    }

    const cantidadEnCarrito = carrito.filter(
        (item) => item.producto === producto._id
    ).length;

    if (cantidadEnCarrito >= producto.stock) {
        alert("No hay suficiente inventario.");
        return;
    }

    carrito.push({
        producto: producto._id,
        nombre: producto.nombre,
        precio: Number(producto.precio)
    });

    actualizarCarrito();
}

// MOSTRAR CARRITO
function actualizarCarrito() {
    const cartList = document.getElementById("cartList");
    const totalSpan = document.getElementById("total");

    if (!cartList || !totalSpan) return;

    cartList.replaceChildren();

    let total = 0;

    carrito.forEach((item, index) => {
        total += item.precio;

        const li = document.createElement("li");

        li.textContent =
            `${item.nombre} - $${item.precio.toFixed(2)} `;

        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "btn secondary";
        boton.textContent = "X";

        boton.addEventListener("click", () => {
            eliminarProducto(index);
        });

        li.appendChild(boton);
        cartList.appendChild(li);
    });

    totalSpan.textContent = total.toFixed(2);
}

// ELIMINAR PRODUCTO DEL CARRITO
function eliminarProducto(index) {
    carrito.splice(index, 1);
    actualizarCarrito();
}

// VACIAR CARRITO
function vaciarCarrito() {
    carrito = [];
    actualizarCarrito();
}

// ======================================
// ENVIAR ORDEN
// ======================================

async function enviarOrden() {
    // Evitar envíos simultáneos
    if (enviandoOrden) {
        return;
    }

    const campoCliente = document.getElementById("clienteOrden");
    const campoTelefono = document.getElementById("telefonoOrden");

    const cliente = campoCliente?.value.trim() || "";
    const telefono = campoTelefono?.value.trim() || "";

    if (!cliente || !telefono || carrito.length === 0) {
        alert("Completa tu nombre, teléfono y agrega productos al carrito.");
        return;
    }

    const token = obtenerToken();

    if (!token) {
        alert("Debes iniciar sesión antes de enviar una orden.");
        return;
    }

    // Agrupar productos repetidos
    const cantidades = {};

    carrito.forEach((item) => {
        cantidades[item.producto] =
            (cantidades[item.producto] || 0) + 1;
    });

    const productosOrden = Object.entries(cantidades).map(
        ([producto, cantidad]) => ({
            producto,
            cantidad
        })
    );

    enviandoOrden = true;

    // Desactivar botón de compra mientras se procesa
    const botonOrden = document.querySelector(
        'button[onclick="enviarOrden()"]'
    );

    if (botonOrden) botonOrden.disabled = true;

    try {
        const respuesta = await fetch(`${API_URL}/ordenes`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                productos: productosOrden
            })
        });

        const resultado = await leerRespuesta(respuesta);

        alert(
            `Orden enviada correctamente. Total: $${Number(resultado.orden.total).toFixed(2)}`
        );

        campoCliente.value = "";
        campoTelefono.value = "";

        vaciarCarrito();
        await cargarProductosTienda();

    } catch (error) {
        console.error("Error enviando orden:", error);
        alert("Error: " + error.message);

    } finally {
        enviandoOrden = false;

        if (botonOrden) botonOrden.disabled = false;
    }
}

// CARGAR PRODUCTOS AL ABRIR LA TIENDA
if (document.getElementById("cartList")) {
    cargarProductosTienda();
}

// ======================================
// GALERÍA
// ======================================

function filtrarGaleria(categoria) {
    const imagenes = document.querySelectorAll(".gallery-grid img");

    imagenes.forEach((img) => {
        if (categoria === "all" || img.dataset.cat === categoria) {
            img.style.display = "block";
        } else {
            img.style.display = "none";
        }
    });
}

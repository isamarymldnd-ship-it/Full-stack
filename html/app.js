
const API_URL = "/api";

// ASTRO BARBERÍA - FUNCIONES GENERALES

// COMPROBAR EXPIRACIÓN DEL TOKEN
function tokenNoExpirado(token) {
    if (!token) return false;

    try {
        const base64 = token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const datos = JSON.parse(atob(base64));

        return typeof datos.exp === "number" &&
               datos.exp * 1000 > Date.now();
    } catch {
        return false;
    }
}

// OBTENER TOKEN DE SESIÓN
function obtenerToken() {
    const tokenSesion = sessionStorage.getItem("token");

    if (tokenNoExpirado(tokenSesion)) {
        return tokenSesion;
    }

    sessionStorage.removeItem("token");

    const tokenRecordado = localStorage.getItem("token");

    if (tokenNoExpirado(tokenRecordado)) {
        sessionStorage.setItem("token", tokenRecordado);
        return tokenRecordado;
    }

    localStorage.removeItem("token");
    return null;
}

// CERRAR SESIÓN
function cerrarSesion() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("usuario");
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");

    window.location.replace("signin.html");
}

// MENÚ DE SESIÓN - SIGN IN / MI PERFIL

function actualizarMenuSesion() {
    const token = obtenerToken();

    const enlaces = document.querySelectorAll(
        "header nav a[href]"
    );

    enlaces.forEach(enlace => {
        const href = (
            enlace.getAttribute("href") || ""
        ).trim();

        const texto = (
            enlace.textContent || ""
        ).trim();

        const esEnlaceDeCuenta =
            /(^|\/)(signin|perfil)\.html(?:[?#].*)?$/i.test(href) ||
            (
                href === "#" &&
                /^(sign in|cerrar sesi[oó]n|mi perfil)$/i.test(texto)
            );

        if (!esEnlaceDeCuenta) return;

        if (token) {
            enlace.href = "perfil.html";
            enlace.textContent = "Mi Perfil";
            enlace.setAttribute(
                "aria-label",
                "Ver mi perfil"
            );
        } else {
            enlace.href = "signin.html";
            enlace.textContent = "Sign In";
            enlace.setAttribute(
                "aria-label",
                "Iniciar sesión"
            );
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        actualizarMenuSesion
    );
} else {
    actualizarMenuSesion();
}

window.addEventListener(
    "pageshow",
    actualizarMenuSesion
);

// LEER RESPUESTAS DEL SERVIDOR

async function leerRespuesta(respuesta) {
    const tipo = respuesta.headers.get(
        "content-type"
    ) || "";

    if (!tipo.includes("application/json")) {
        throw new Error(
            `Error del servidor (HTTP ${respuesta.status}).`
        );
    }

    const datos = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(
            datos.mensaje ||
            datos.message ||
            "Ocurrió un error en el servidor."
        );
    }

    return datos;
}

// CITAS - SUCURSALES Y HORARIOS

const formCita = document.getElementById(
    "formCita"
);

const listaCitas = document.getElementById(
    "listaCitas"
);

// FECHA Y HORA DE PUERTO RICO
function obtenerHoraPR() {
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

    const valores = Object.fromEntries(
        partes.map(p => [p.type, p.value])
    );

    return {
        fecha:
            `${valores.year}-${valores.month}-${valores.day}`,
        hora:
            `${valores.hour}:${valores.minute}`
    };
}

// FORMULARIO DE CITAS

if (formCita) {
    const campoSucursal =
        document.getElementById("sucursal");

    const campoFecha =
        document.getElementById("fecha");

    const campoHora =
        document.getElementById("hora");

    const mensajeHorario =
        document.getElementById("mensajeHorario");

    const sucursalesValidas = [
        "Fajardo",
        "Ponce",
        "Mayagüez"
    ];

    const parametros = new URLSearchParams(
        window.location.search
    );

    const desdeAbout = parametros.get(
        "sucursal"
    );

    if (
        campoSucursal &&
        sucursalesValidas.includes(desdeAbout)
    ) {
        campoSucursal.value = desdeAbout;
    }

    // ACTUALIZAR HORARIOS
    function actualizarHorarios() {
        if (!campoFecha || !campoHora) return;

        const ahora = obtenerHoraPR();
        const horaAnterior = campoHora.value;

        campoFecha.min = ahora.fecha;
        campoHora.replaceChildren();

        const inicial = document.createElement(
            "option"
        );

        inicial.value = "";
        inicial.textContent = "Seleccione una hora";

        campoHora.appendChild(inicial);

        if (mensajeHorario) {
            mensajeHorario.textContent = "";
        }

        if (!campoFecha.value) return;

        if (campoFecha.value < ahora.fecha) {
            campoFecha.setCustomValidity(
                "No puedes reservar fechas pasadas."
            );

            campoFecha.reportValidity();
            return;
        }

        campoFecha.setCustomValidity("");

        // HORARIO DE 9 AM A 5 PM
        for (let h = 9; h < 18; h++) {
            const hora =
                `${String(h).padStart(2, "0")}:00`;

            if (
                campoFecha.value === ahora.fecha &&
                hora <= ahora.hora
            ) {
                continue;
            }

            const opcion = document.createElement(
                "option"
            );

            opcion.value = hora;

            const hora12 = h > 12 ? h - 12 : h;
            const etiquetaHora =
                hora12 === 0 ? 12 : hora12;

            const periodo = h < 12
                ? "AM"
                : "PM";

            opcion.textContent =
                `${etiquetaHora}:00 ${periodo}`;

            campoHora.appendChild(opcion);
        }

        const horaValida = Array.from(
            campoHora.options
        ).some(
            opcion => opcion.value === horaAnterior
        );

        if (horaValida) {
            campoHora.value = horaAnterior;
        }
    }

    if (campoFecha && campoHora) {
        campoFecha.addEventListener(
            "change",
            actualizarHorarios
        );

        campoFecha.addEventListener(
            "focus",
            actualizarHorarios
        );

        actualizarHorarios();
    }

    // REGISTRAR CITA

    formCita.addEventListener(
        "submit",
        async function(event) {
            event.preventDefault();

            actualizarHorarios();

            const token = obtenerToken();

            if (!token) {
                alert(
                    "Debes iniciar sesión para reservar una cita."
                );
                return;
            }

            const nuevaCita = {
                sucursal: campoSucursal?.value || "",

                nombre: document
                    .getElementById("nombre")
                    .value.trim(),

                telefono: document
                    .getElementById("telefono")
                    .value.trim(),

                servicio: document
                    .getElementById("servicio")
                    .value,

                fecha: campoFecha?.value || "",
                hora: campoHora?.value || ""
            };

            if (
                !nuevaCita.sucursal ||
                !nuevaCita.nombre ||
                !nuevaCita.telefono ||
                !nuevaCita.servicio ||
                !nuevaCita.fecha ||
                !nuevaCita.hora
            ) {
                alert(
                    "Completa todos los campos."
                );
                return;
            }

            const boton = formCita.querySelector(
                'button[type="submit"]'
            );

            if (boton) boton.disabled = true;

            try {
                const respuesta = await fetch(
                    `${API_URL}/citas`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json",
                            Authorization:
                                `Bearer ${token}`
                        },
                        body: JSON.stringify(
                            nuevaCita
                        )
                    }
                );

                await leerRespuesta(respuesta);

                alert(
                    "Cita registrada correctamente."
                );

                formCita.reset();

                if (
                    campoSucursal &&
                    sucursalesValidas.includes(
                        desdeAbout
                    )
                ) {
                    campoSucursal.value = desdeAbout;
                }

                actualizarHorarios();

                await cargarCitas();

            } catch (error) {
                console.error(
                    "Error registrando cita:",
                    error
                );

                alert(error.message);

            } finally {
                if (boton) {
                    boton.disabled = false;
                }
            }
        }
    );

    cargarCitas();
}

// CONSULTAR CITAS DEL USUARIO

async function cargarCitas() {
    if (!listaCitas) return;

    const token = obtenerToken();

    if (!token) {
        listaCitas.textContent =
            "Inicia sesión para consultar tus citas.";
        return;
    }

    try {
        const respuesta = await fetch(
            `${API_URL}/citas`,
            {
                method: "GET",
                headers: {
                    Authorization:
                        `Bearer ${token}`
                }
            }
        );

        const citas = await leerRespuesta(
            respuesta
        );

        listaCitas.replaceChildren();

        if (!Array.isArray(citas)) {
            throw new Error(
                "Respuesta de citas inválida."
            );
        }

        if (citas.length === 0) {
            listaCitas.textContent =
                "No tienes citas registradas.";
            return;
        }

        citas.forEach(cita => {
            const item = document.createElement(
                "div"
            );

            item.className = "cita-item";

            const campos = [
                [
                    "Sucursal",
                    cita.sucursal || "No asignada"
                ],
                ["Nombre", cita.nombre],
                ["Teléfono", cita.telefono],
                ["Servicio", cita.servicio],
                ["Fecha", cita.fecha],
                ["Hora", cita.hora],
                [
                    "Estado",
                    cita.estado || "pendiente"
                ]
            ];

            campos.forEach(
                ([etiqueta, valor]) => {
                    const parrafo =
                        document.createElement("p");

                    const titulo =
                        document.createElement("strong");

                    titulo.textContent =
                        `${etiqueta}: `;

                    parrafo.appendChild(titulo);

                    parrafo.appendChild(
                        document.createTextNode(
                            String(valor ?? "")
                        )
                    );

                    item.appendChild(parrafo);
                }
            );

            const botonEliminar =
                document.createElement("button");

            botonEliminar.type = "button";
            botonEliminar.className =
                "btn secondary";

            botonEliminar.textContent =
                "Eliminar";

            botonEliminar.addEventListener(
                "click",
                () => eliminarCita(cita._id)
            );

            const botonReprogramar = document.createElement("button");
            botonReprogramar.type = "button";
            botonReprogramar.className = "btn";
            botonReprogramar.textContent = "Reprogramar";
            botonReprogramar.addEventListener("click", () => {
                abrirEditorCita(cita, item, botonReprogramar);
            });
            item.appendChild(botonReprogramar);
            item.appendChild(botonEliminar);
            listaCitas.appendChild(item);
        });

    } catch (error) {
        console.error(
            "Error cargando citas:",
            error
        );

        listaCitas.textContent =
            error.message;
    }
}

// ELIMINAR CITA

async function eliminarCita(id) {
    const token = obtenerToken();

    if (!token) {
        alert("Debes iniciar sesión.");
        return;
    }

    if (
        !confirm(
            "¿Seguro que deseas eliminar esta cita?"
        )
    ) {
        return;
    }

    try {
        const respuesta = await fetch(
            `${API_URL}/citas/${encodeURIComponent(id)}`,
            {
                method: "DELETE",
                headers: {
                    Authorization:
                        `Bearer ${token}`
                }
            }
        );

        await leerRespuesta(respuesta);

        alert(
            "Cita eliminada correctamente."
        );

        await cargarCitas();

    } catch (error) {
        console.error(
            "Error eliminando cita:",
            error
        );

        alert(error.message);
    }
}

// CONTACTO

const contactForm = document.getElementById(
    "contactForm"
);

if (contactForm) {
    contactForm.addEventListener(
        "submit",
        async function(event) {
            event.preventDefault();

            const nombre = document
                .getElementById("contactNombre")
                .value.trim();

            const email = document
                .getElementById("contactEmail")
                .value.trim();

            const asunto = document
                .getElementById("contactAsunto")
                .value;

            const mensaje = document
                .getElementById("contactMensaje")
                .value.trim();

            if (
                !nombre ||
                !email ||
                !asunto ||
                !mensaje
            ) {
                alert(
                    "Completa todos los campos."
                );
                return;
            }

            const boton = contactForm.querySelector(
                'button[type="submit"]'
            );

            if (boton) boton.disabled = true;

            try {
                const respuesta = await fetch(
                    `${API_URL}/contacto`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json"
                        },
                        body: JSON.stringify({
                            nombre,
                            email,
                            asunto,
                            mensaje
                        })
                    }
                );

                await leerRespuesta(respuesta);

                alert(
                    "Mensaje enviado correctamente."
                );

                contactForm.reset();

            } catch (error) {
                console.error(
                    "Error enviando contacto:",
                    error
                );

                alert(error.message);

            } finally {
                if (boton) {
                    boton.disabled = false;
                }
            }
        }
    );
}

// MEMBRESÍAS

// SELECCIONAR PLAN
function seleccionarPlan(plan) {
    const campoPlan = document.getElementById(
        "memPlan"
    );

    const planesValidos = [
        "Basic",
        "Pro",
        "Premium"
    ];

    if (!planesValidos.includes(plan)) {
        alert(
            "Selecciona un plan válido."
        );
        return;
    }

    if (campoPlan) {
        campoPlan.value = plan;
    }
}

// REGISTRAR MEMBRESÍA
const formMembresia = document.getElementById(
    "formMembresia"
);

if (formMembresia) {
    formMembresia.addEventListener(
        "submit",
        async function(event) {
            event.preventDefault();

            const token = obtenerToken();

            if (!token) {
                alert("Debes iniciar sesion para solicitar una membresia.");
                return;
            }

            const nombre = document
                .getElementById("memNombre")
                .value.trim();

            const telefono = document
                .getElementById("memTelefono")
                .value.trim();

            const plan = document
                .getElementById("memPlan")
                .value;

            if (
                !nombre ||
                !telefono ||
                !plan
            ) {
                alert(
                    "Completa todos los campos y selecciona un plan."
                );
                return;
            }

            const boton = formMembresia.querySelector(
                'button[type="submit"]'
            );

            if (boton) boton.disabled = true;

            try {
                const respuesta = await fetch(
                    `${API_URL}/auth/cuenta/membresia`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json",
                            Authorization: `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            nombre,
                            telefono,
                            plan
                        })
                    }
                );

                await leerRespuesta(respuesta);

                alert(
                    "Solicitud de membresía registrada correctamente."
                );

                formMembresia.reset();

            } catch (error) {
                console.error(
                    "Error registrando membresía:",
                    error
                );

                alert(error.message);

            } finally {
                if (boton) {
                    boton.disabled = false;
                }
            }
        }
    );
}

// TIENDA Y CARRITO

let carrito = [];
let productosDisponibles = [];
let enviandoOrden = false;

// CARGAR PRODUCTOS
async function cargarProductosTienda() {
    const aviso = document.getElementById("estadoCatalogo");
    const reintentar = document.getElementById("reintentarCatalogo");
    const botones = document.querySelectorAll(".shop-grid button");

    if (aviso) aviso.textContent = "Cargando catálogo…";
    if (reintentar) reintentar.style.display = "none";
    botones.forEach(boton => { boton.disabled = true; });

    try {
        const respuesta = await fetch(`${API_URL}/productos`);
        const productos = await leerRespuesta(respuesta);
        if (!Array.isArray(productos)) {
            throw new Error("La API no devolvió una lista de productos.");
        }

        productosDisponibles = productos;

        botones.forEach(boton => {
            const nombre = boton.closest(".product-info")?.querySelector("h2")?.textContent.trim();
            const producto = productosDisponibles.find(item =>
                item.nombre === nombre && item.activo !== false
            );
            boton.disabled = !producto || Number(producto.stock) <= 0;

            if (producto) {
                const precio = boton.closest(".product-info")?.querySelector("p");
                if (precio) precio.textContent = `$${Number(producto.precio).toFixed(2)}`;
            }
        });

        if (aviso) {
            aviso.textContent = Array.from(botones).some(boton => !boton.disabled)
                ? ""
                : "No hay productos disponibles para agregar al carrito.";
        }
    } catch (error) {
        productosDisponibles = [];
        console.error("Error cargando productos:", error);
        if (aviso) aviso.textContent = "No se pudo cargar el catálogo. Pulsa Reintentar catálogo.";
        if (reintentar) reintentar.style.display = "inline-block";
    }
}

// AGREGAR PRODUCTO AL CARRITO

function addToCart(nombre, precio) {
    const producto = productosDisponibles.find(
        item => item.nombre === nombre
    );

    if (
        !producto ||
        producto.activo === false
    ) {
        alert(
            "Producto no disponible en la tienda."
        );
        return;
    }

    const cantidadEnCarrito = carrito.filter(
        item => item.producto === producto._id
    ).length;

    if (
        cantidadEnCarrito >= producto.stock
    ) {
        alert(
            "No hay suficiente inventario."
        );
        return;
    }

    carrito.push({
        producto: producto._id,
        nombre: producto.nombre,
        precio: Number(producto.precio)
    });

    actualizarCarrito();
}

// ACTUALIZAR CARRITO

function actualizarCarrito() {
    const cartList = document.getElementById(
        "cartList"
    );

    const totalSpan = document.getElementById(
        "total"
    );

    if (
        !cartList ||
        !totalSpan
    ) {
        return;
    }

    cartList.replaceChildren();

    let total = 0;

    carrito.forEach((item, index) => {
        total += item.precio;

        const li = document.createElement(
            "li"
        );

        li.textContent =
            `${item.nombre} - $${item.precio.toFixed(2)} `;

        const boton = document.createElement(
            "button"
        );

        boton.type = "button";
        boton.className = "btn secondary";
        boton.textContent = "X";

        boton.addEventListener(
            "click",
            () => eliminarProducto(index)
        );

        li.appendChild(boton);
        cartList.appendChild(li);
    });

    totalSpan.textContent =
        total.toFixed(2);
}

// ELIMINAR PRODUCTO

function eliminarProducto(index) {
    carrito.splice(index, 1);
    actualizarCarrito();
}

// VACIAR CARRITO

function vaciarCarrito() {
    carrito = [];
    actualizarCarrito();
}

// ENVIAR ORDEN

async function enviarOrden() {
    if (enviandoOrden) return;

    const campoCliente = document.getElementById(
        "clienteOrden"
    );

    const campoTelefono = document.getElementById(
        "telefonoOrden"
    );

    const cliente =
        campoCliente?.value.trim() || "";

    const telefono =
        campoTelefono?.value.trim() || "";

    if (
        !cliente ||
        !telefono ||
        carrito.length === 0
    ) {
        alert(
            "Completa tu nombre, teléfono y agrega productos al carrito."
        );
        return;
    }

    const token = obtenerToken();

    if (!token) {
        alert(
            "Debes iniciar sesión antes de enviar una orden."
        );
        return;
    }

    // AGRUPAR PRODUCTOS REPETIDOS
    const cantidades = {};

    carrito.forEach(item => {
        cantidades[item.producto] =
            (cantidades[item.producto] || 0) + 1;
    });

    const productosOrden = Object.entries(
        cantidades
    ).map(
        ([producto, cantidad]) => ({
            producto,
            cantidad
        })
    );

    enviandoOrden = true;

    const botonOrden = document.querySelector(
        'button[onclick="enviarOrden()"]'
    );

    if (botonOrden) {
        botonOrden.disabled = true;
    }

    try {
        const respuesta = await fetch(
            `${API_URL}/ordenes`,
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/json",
                    Authorization:
                        `Bearer ${token}`
                },
                body: JSON.stringify({
                    productos: productosOrden
                })
            }
        );

        const resultado = await leerRespuesta(
            respuesta
        );

        const respuestaPago = await fetch(
            `${API_URL}/pagos/checkout/${resultado.orden._id}`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const checkout = await leerRespuesta(respuestaPago);

        if (!checkout.url) {
            throw new Error("Stripe no devolvio una pagina de pago.");
        }

        campoCliente.value = "";
        campoTelefono.value = "";

        vaciarCarrito();

        window.location.assign(checkout.url);

    } catch (error) {
        console.error(
            "Error enviando orden:",
            error
        );

        alert(
            "Error: " + error.message
        );

    } finally {
        enviandoOrden = false;

        if (botonOrden) {
            botonOrden.disabled = false;
        }
    }
}

// CARGAR PRODUCTOS AL ABRIR LA TIENDA
if (document.getElementById("cartList")) {
    cargarProductosTienda();
}

// GALERÍA

function filtrarGaleria(categoria) {
    const imagenes = document.querySelectorAll(
        ".gallery-grid img"
    );

    imagenes.forEach(img => {
        if (
            categoria === "all" ||
            img.dataset.cat === categoria
        ) {
            img.style.display = "block";
        } else {
            img.style.display = "none";
        }
    });
}

// REPROGRAMAR CITA
function abrirEditorCita(cita, tarjeta, boton) {
    const formulario = document.createElement("form");
    formulario.innerHTML = `
        <label>Nueva fecha <input name="fecha" type="date" required></label>
        <label>Nueva hora <select name="hora" required></select></label>
        <button class="btn" type="submit">Guardar cambios</button>
        <button class="btn secondary" type="button">Cancelar</button>
        <p role="status"></p>
    `;

    const campoFecha = formulario.elements.namedItem("fecha");
    const campoHora = formulario.elements.namedItem("hora");
    const guardar = formulario.querySelector('[type="submit"]');
    const cancelar = formulario.querySelector('[type="button"]');
    const aviso = formulario.querySelector('[role="status"]');

    const ahora = obtenerHoraPR();
    campoFecha.min = ahora.fecha;
    campoFecha.value = cita.fecha >= ahora.fecha ? cita.fecha : ahora.fecha;

    for (let h = 9; h <= 17; h++) {
        const hora = `${String(h).padStart(2, "0")}:00`;
        campoHora.add(new Option(hora, hora));
    }
    campoHora.value = cita.hora;

    function cerrarEditor() {
        formulario.remove();
        boton.disabled = false;
        boton.focus();
    }

    cancelar.addEventListener("click", cerrarEditor);

    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();

        const token = obtenerToken();
        if (!token) {
            aviso.textContent = "Inicia sesión para reprogramar tu cita.";
            return;
        }

        const fecha = campoFecha.value;
        const hora = campoHora.value;
        const actual = obtenerHoraPR();

        if (fecha < actual.fecha || (fecha === actual.fecha && hora <= actual.hora)) {
            aviso.textContent = "Escoge una fecha y hora futuras.";
            return;
        }

        guardar.disabled = true;
        cancelar.disabled = true;
        aviso.textContent = "Guardando cambios…";

        try {
            const respuesta = await fetch(
                `${API_URL}/citas/${encodeURIComponent(cita._id)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ fecha, hora })
                }
            );
            await leerRespuesta(respuesta);
        } catch (error) {
            aviso.textContent = error.message;
            guardar.disabled = false;
            cancelar.disabled = false;
            return;
        }

        cerrarEditor();
        await cargarCitas();
        alert("Cita reprogramada correctamente.");
    });

    boton.disabled = true;
    tarjeta.appendChild(formulario);
    campoFecha.focus();
}

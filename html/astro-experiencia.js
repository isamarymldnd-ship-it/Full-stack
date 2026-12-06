
(() => {
    "use strict";

    const API = "/api/auth/cuenta";

    let cuenta = null;
    let cargando = null;

    // =====================================
    // ESTILOS VISUALES ASTRO BARBERÍA
    // =====================================

    const css = document.createElement("style");

    css.textContent = `
        .astro-popover-fondo {
            position: fixed;
            inset: 0;
            z-index: 2147483646;
            background: rgba(0,0,0,.74);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
        }

        .astro-popover {
            width: min(100%,450px);
            border: 1px solid #2563eb;
            background: #111827;
            border-radius: 18px;
            padding: 28px;
            color: #f8fafc;
            box-shadow: 0 24px 75px #000a;
            font-family: "Barlow", Arial, sans-serif;
        }

        .astro-popover h2 {
            font-family: "Barlow Condensed", Arial, sans-serif;
            font-weight: 700;
            color: #93c5fd;
            margin: 0 0 12px;
            font-size: 1.55rem;
        }

        .astro-popover p {
            line-height: 1.6;
            margin: 0 0 20px;
            white-space: pre-line;
        }

        .astro-popover strong {
            display: block;
            font-size: 2rem;
            color: white;
            margin: 0 0 20px;
        }

        .astro-popover button {
            float: right;
            background: linear-gradient(
                120deg,
                #60a5fa,
                #0077ff
            );
            color: white;
            border: 0;
            padding: 12px 24px;
            border-radius: 10px;
            cursor: pointer;
            font: inherit;
            font-weight: 700;
        }

        .astro-popover::after {
            content: "";
            display: block;
            clear: both;
        }

        .astro-estado-plan {
            margin: 16px 0;
            padding: 14px 18px;
            background: #172033;
            color: #dbeafe;
            border: 1px solid #3b82f6;
            border-radius: 12px;
            line-height: 1.55;
        }

        .astro-estado-plan strong {
            color: white;
        }

        .astro-oculto[hidden] {
            display: none !important;
        }
    `;

    document.head.appendChild(css);

    // =====================================
    // MODAL PERSONALIZADO
    // =====================================

    const alertaOriginal = window.alert.bind(window);
    let cerrarModalAnterior = null;

    window.alert = function(mensaje) {

        if (!document.body) {
            return alertaOriginal(String(mensaje ?? ""));
        }

        const texto = String(mensaje ?? "");

        const esOrden =
            /orden enviada correctamente/i.test(texto);

        const esExito =
            /correctamente|exitosa|éxito/i.test(texto) &&
            !/error/i.test(texto);

        const titulo = esOrden
            ? "Orden confirmada"
            : esExito
                ? "Operación completada"
                : "Aviso de Astro Barbería";

        const total = esOrden
            ? texto.match(/Total:\s*\$\s*([\d.,]+)/i)
            : null;

        const detalle = esOrden
            ? "Tu orden se registró correctamente."
            : texto;

        if (cerrarModalAnterior) {
            cerrarModalAnterior();
        }

        const fondo = document.createElement("div");
        fondo.className = "astro-popover-fondo";

        const modal = document.createElement("section");
        modal.className = "astro-popover";

        modal.setAttribute("role", "alertdialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute("aria-label", titulo);

        const h2 = document.createElement("h2");
        h2.textContent = titulo;

        const p = document.createElement("p");
        p.textContent = detalle;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Continuar";

        modal.append(h2, p);

        if (total) {
            const cifra = document.createElement("strong");
            cifra.textContent = `$${total[1]}`;
            modal.appendChild(cifra);
        }

        modal.appendChild(btn);
        fondo.appendChild(modal);

        document.body.appendChild(fondo);

        const anterior = document.activeElement;

        const cerrar = () => {
            fondo.remove();

            document.removeEventListener(
                "keydown",
                teclado
            );

            cerrarModalAnterior = null;

            if (
                anterior?.isConnected &&
                typeof anterior.focus === "function"
            ) {
                anterior.focus();
            }
        };

        const teclado = e => {

            if (e.key === "Escape") {
                cerrar();
            }

            if (e.key === "Tab") {
                e.preventDefault();
                btn.focus();
            }
        };

        btn.addEventListener("click", cerrar);

        fondo.addEventListener("click", e => {
            if (e.target === fondo) {
                cerrar();
            }
        });

        document.addEventListener(
            "keydown",
            teclado
        );

        cerrarModalAnterior = cerrar;
        btn.focus();

        // Reponer nombre y teléfono cuando
        // app.js limpia los campos tras enviar la orden.
        if (esOrden) {
            setTimeout(completarFormulario, 0);
        }
    };

    // =====================================
    // COMPROBAR SESIÓN
    // =====================================

    function tokenSesion() {

        const posibles = [
            sessionStorage.getItem("token"),
            localStorage.getItem("token")
        ];

        for (const token of posibles) {

            if (!token) continue;

            try {
                const base64 = token.split(".")[1]
                    .replace(/-/g, "+")
                    .replace(/_/g, "/");

                const jwt = JSON.parse(atob(base64));

                const vigente =
                    jwt.exp * 1000 > Date.now();

                const definitivo =
                    !jwt.purpose;

                const adminVerificado =
                    !(
                        jwt.rol === "admin" &&
                        jwt.mfa !== true
                    );

                if (
                    vigente &&
                    definitivo &&
                    adminVerificado
                ) {
                    return token;
                }

            } catch {
                // Ignorar tokens inválidos.
            }
        }

        return null;
    }

    // =====================================
    // AUTOCOMPLETAR FORMULARIOS
    // =====================================

    function completarCampo(id, valor) {

        const campo = document.getElementById(id);

        if (
            campo &&
            !campo.value.trim() &&
            valor
        ) {
            campo.value = valor;

            campo.dispatchEvent(
                new Event("input", {
                    bubbles: true
                })
            );
        }
    }

    function completarFormulario() {

        if (!cuenta?.usuario) return;

        const {
            nombre,
            email,
            telefono
        } = cuenta.usuario;

        const camposNombre = [
            "nombre",
            "memNombre",
            "clienteOrden",
            "contactNombre"
        ];

        const camposTelefono = [
            "telefono",
            "memTelefono",
            "telefonoOrden"
        ];

        camposNombre.forEach(id => {
            completarCampo(id, nombre);
        });

        camposTelefono.forEach(id => {
            completarCampo(id, telefono);
        });

        completarCampo("contactEmail", email);
    }

    // =====================================
    // ESTADO DE MEMBRESÍA
    // =====================================

    function mostrarEstado() {

        const m = cuenta?.membresia;

        const esActiva =
            m?.estado === "activa";

        const esPendiente =
            m?.estado === "pendiente";

        const texto = esActiva
            ? `Membresía ${m.plan} activa${
                m.fechaExpiracion
                    ? ". Vence: " +
                      new Date(
                          m.fechaExpiracion
                      ).toLocaleDateString("es-PR")
                    : ""
              }.`
            : esPendiente
                ? `Solicitud del plan ${m.plan} pendiente de aprobación. Los beneficios todavía no están activos.`
                : "No tienes una membresía activa vinculada a tu cuenta.";

        // MOSTRAR ESTADO EN LA PÁGINA MEMBRESÍA
        const form = document.getElementById(
            "formMembresia"
        );

        if (form) {

            let aviso = document.getElementById(
                "astro-membresia-estado"
            );

            if (!aviso) {

                aviso = document.createElement("div");

                aviso.id = "astro-membresia-estado";
                aviso.className = "astro-estado-plan";

                aviso.setAttribute(
                    "role",
                    "status"
                );

                form.parentNode.insertBefore(
                    aviso,
                    form
                );
            }

            aviso.textContent = texto;

            form.classList.add("astro-oculto");

            // No duplicar una solicitud pendiente
            // ni una membresía activa.
            form.hidden = Boolean(
                esActiva || esPendiente
            );

            document.querySelectorAll(
                'button[onclick^="seleccionarPlan"]'
            ).forEach(btn => {

                btn.disabled = Boolean(
                    esActiva || esPendiente
                );
            });
        }

        // MOSTRAR ESTADO EN MI PERFIL
        const perfil = document.querySelector(
            ".perfil-encabezado"
        );

        if (perfil) {

            let panel = document.getElementById(
                "astro-resumen-cuenta"
            );

            if (!panel) {

                panel = document.createElement("div");

                panel.id = "astro-resumen-cuenta";
                panel.className = "astro-estado-plan";

                perfil.appendChild(panel);
            }

            const telefono =
                cuenta?.usuario?.telefono;

            panel.textContent =
                `Teléfono registrado: ${
                    telefono || "pendiente de añadir"
                }. ${texto}`;
        }
    }

    // =====================================
    // LEER RESPUESTAS DEL SERVIDOR
    // =====================================

    async function leerJSON(respuesta) {

        let datos = {};

        try {
            datos = await respuesta.json();
        } catch {
            // Respuesta no JSON.
        }

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje ||
                `Error HTTP ${respuesta.status}`
            );
        }

        return datos;
    }

    // =====================================
    // OBTENER DATOS DE LA CUENTA
    // =====================================

    async function cargarCuenta() {

        const token = tokenSesion();

        if (!token) {
            cuenta = null;
            return;
        }

        if (cargando) {
            return cargando;
        }

        cargando = (async () => {

            try {

                const respuesta = await fetch(API, {

                    headers: {
                        Authorization: `Bearer ${token}`
                    },

                    cache: "no-store"
                });

                const datos = await leerJSON(respuesta);

                cuenta = datos;

                completarFormulario();
                mostrarEstado();

            } catch (error) {

                console.warn(
                    "Autocompletado no disponible:",
                    error.message
                );

            } finally {

                cargando = null;
            }

        })();

        return cargando;
    }

    // =====================================
    // GUARDAR TELÉFONO AUTOMÁTICAMENTE
    // =====================================

    async function guardarTelefono(campo) {

        const token = tokenSesion();

        const nuevo =
            campo?.value.trim();

        if (
            !token ||
            !nuevo ||
            nuevo === cuenta?.usuario?.telefono
        ) {
            return;
        }

        const num = nuevo.replace(/\D/g, "");

        if (
            num.length < 7 ||
            num.length > 15
        ) {
            return;
        }

        try {

            const datos = await leerJSON(
                await fetch(`${API}/telefono`, {

                    method: "PATCH",

                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        telefono: nuevo
                    })
                })
            );

            if (cuenta?.usuario) {
                cuenta.usuario.telefono =
                    datos.telefono;
            }

        } catch (error) {

            console.warn(
                "No se guardó el teléfono:",
                error.message
            );
        }
    }

    document.addEventListener(
        "change",
        e => {

            const campos = [
                "telefono",
                "memTelefono",
                "telefonoOrden"
            ];

            if (campos.includes(e.target?.id)) {
                void guardarTelefono(e.target);
            }
        }
    );

    // RESTAURAR CAMPOS TRAS REINICIAR UN FORMULARIO
    document.addEventListener(
        "reset",
        e => {

            const formularios = [
                "formCita",
                "formMembresia"
            ];

            if (formularios.includes(e.target?.id)) {
                setTimeout(completarFormulario, 0);
            }

        },
        true
    );

    // =====================================
    // SOLICITAR MEMBRESÍA CON SESIÓN
    // =====================================
    // Capturar el envío antes de app.js.
    // Esto permite mantener app.js intacto.

    document.addEventListener(
        "submit",
        async e => {

            if (
                e.target?.id !== "formMembresia" ||
                !tokenSesion()
            ) {
                return;
            }

            e.preventDefault();
            e.stopImmediatePropagation();

            const form = e.target;

            const boton = form.querySelector(
                'button[type="submit"]'
            );

            const tel = document.getElementById(
                "memTelefono"
            )?.value.trim() || "";

            const plan = document.getElementById(
                "memPlan"
            )?.value.trim() || "";

            if (!tel || !plan) {

                alert(
                    "Completa el teléfono y selecciona un plan."
                );

                return;
            }

            if (boton?.disabled) return;

            if (boton) boton.disabled = true;

            try {

                const datos = await leerJSON(
                    await fetch(
                        `${API}/membresia`,
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json",

                                Authorization:
                                    `Bearer ${tokenSesion()}`
                            },

                            body: JSON.stringify({
                                telefono: tel,
                                plan
                            })
                        }
                    )
                );

                alert(
                    datos.mensaje ||
                    "Solicitud de membresía registrada correctamente."
                );

                if (cargando) {
                    await cargando;
                }

                await cargarCuenta();

            } catch (error) {

                alert(error.message);

            } finally {

                if (boton) {
                    boton.disabled = false;
                }
            }

        },
        true
    );

    // =====================================
    // INICIALIZACIÓN
    // =====================================

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            () => {
                void cargarCuenta();
            }
        );

    } else {

        void cargarCuenta();
    }

    window.addEventListener(
        "pageshow",
        () => {
            void cargarCuenta();
        }
    );

    // DIAGNÓSTICO SEGURO:
    // no muestra contraseñas ni tokens.

    window.astroEstadoCuenta = () => ({
        autocompletado:
            Boolean(cuenta?.usuario),

        telefonoGuardado:
            Boolean(cuenta?.usuario?.telefono),

        membresia:
            cuenta?.membresia?.estado || "ninguna",

        plan:
            cuenta?.membresia?.plan || null
    });

})();

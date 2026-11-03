(() => {
    "use strict";

    // VALIDAR TOKEN JWT
    function tokenVigente(token) {
        if (!token || typeof token !== "string") {
            return false;
        }

        try {
            const partes = token.split(".");

            if (partes.length !== 3) {
                return false;
            }

            const base64 = partes[1]
                .replace(/-/g, "+")
                .replace(/_/g, "/");

            const datos = JSON.parse(atob(base64));

            return (
                typeof datos.exp === "number" &&
                datos.exp * 1000 > Date.now() &&
                !datos.purpose &&
                !(
                    datos.rol === "admin" &&
                    datos.mfa !== true
                )
            );

        } catch {
            return false;
        }
    }

    // OBTENER SESIÓN
    function obtenerSesion() {
        const sesion = sessionStorage.getItem("token");

        if (tokenVigente(sesion)) {
            return sesion;
        }

        if (sesion) {
            sessionStorage.removeItem("token");
        }

        const recordado = localStorage.getItem("token");

        if (tokenVigente(recordado)) {
            sessionStorage.setItem("token", recordado);
            return recordado;
        }

        if (recordado) {
            localStorage.removeItem("token");
        }

        return null;
    }

    // IDENTIFICAR ENLACES DE CUENTA
    function esCuenta(enlace) {
        const texto = (
            enlace.textContent || ""
        ).trim().toLowerCase();

        const href = enlace.getAttribute("href") || "";

        let ruta = "";

        try {
            ruta = new URL(
                href,
                window.location.href
            ).pathname.toLowerCase();

        } catch {
            ruta = "";
        }

        return (
            /sign\s*in|mi\s*perfil|cerrar\s+sesi[oó]n/i.test(texto) ||
            /\/(signin|perfil)(?:\.html)?\/?$/.test(ruta) ||
            enlace.dataset.astroCuenta === "1"
        );
    }

    // ACTUALIZAR MENÚ
    function actualizarMenuCuenta() {
        const menu =
            document.querySelector("header nav") ||
            document.querySelector("nav");

        if (!menu) {
            console.warn("No se encontró el menú.");
            return;
        }

        const sesionActiva = Boolean(obtenerSesion());

        const enlaces = Array.from(
            menu.querySelectorAll("a")
        ).filter(esCuenta);

        // CREAR ENLACE SI NO EXISTE
        if (enlaces.length === 0) {
            const nuevo = document.createElement("a");

            nuevo.dataset.astroCuenta = "1";
            menu.appendChild(nuevo);
            enlaces.push(nuevo);
        }

        for (let enlace of enlaces) {

            // QUITAR EVENTOS ANTIGUOS DE LOGOUT
            if (enlace.dataset.astroCuenta !== "1") {
                const limpio = enlace.cloneNode(true);

                limpio.removeAttribute("onclick");
                limpio.dataset.astroCuenta = "1";

                enlace.replaceWith(limpio);

                enlace = limpio;
            }

            enlace.textContent = sesionActiva
                ? "Mi Perfil"
                : "Sign In";

            enlace.href = sesionActiva
                ? "/html/perfil.html"
                : "/html/signin.html";

            enlace.setAttribute(
                "aria-label",
                sesionActiva
                    ? "Ver mi perfil"
                    : "Iniciar sesión"
            );
        }
    }

    // EJECUTAR AL CARGAR LA PÁGINA
    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            actualizarMenuCuenta
        );
    } else {
        actualizarMenuCuenta();
    }

    window.addEventListener(
        "pageshow",
        actualizarMenuCuenta
    );

    window.addEventListener(
        "storage",
        actualizarMenuCuenta
    );

    // DIAGNÓSTICO SIN MOSTRAR EL TOKEN
    window.astroDiagnosticoMenu = function() {
        actualizarMenuCuenta();

        return {
            sesionVigente: Boolean(obtenerSesion()),

            menu: Array.from(
                document.querySelectorAll("header nav a")
            )
                .filter(esCuenta)
                .map(a => ({
                    texto: a.textContent.trim(),
                    href: a.getAttribute("href")
                }))
        };
    };

})();
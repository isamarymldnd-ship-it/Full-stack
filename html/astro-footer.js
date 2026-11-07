
/* ==========================================
   ASTRO BARBERIA
   FOOTER COMPLETO
   COMENTARIOS + REDES SOCIALES
========================================== */

(() => {
  "use strict";

  // Evitar que el footer aparezca dos veces
  if (document.querySelector(".astro-footer-simple")) {
    return;
  }

  // CREAR FOOTER
  const footer = document.createElement("footer");
  footer.className = "astro-footer-simple";

  footer.innerHTML = `

    <div class="astro-footer-contenido">

      <!-- =================================
           COMENTARIOS
      ================================= -->

      <section class="astro-footer-comentarios">

        <h2>Tu opinión nos importa</h2>

        <p>
          Queremos ofrecerte la mejor experiencia.
          Déjanos tu comentario o sugerencia
          para seguir mejorando.
        </p>

        <form id="astroFooterCommentForm">

          <input
            type="text"
            id="astroFooterNombre"
            name="nombre"
            placeholder="Tu nombre"
            aria-label="Tu nombre"
            maxlength="100"
            autocomplete="name"
            required
          >

          <input
            type="email"
            id="astroFooterEmail"
            name="email"
            placeholder="Tu correo electrónico"
            aria-label="Tu correo electrónico"
            maxlength="200"
            autocomplete="email"
            required
          >

          <textarea
            id="astroFooterMensaje"
            name="mensaje"
            placeholder="Escribe tu comentario..."
            aria-label="Escribe tu comentario"
            maxlength="500"
            rows="4"
            required
          ></textarea>

          <button type="submit">
            Enviar comentario
          </button>

          <p
            id="astroFooterEstado"
            role="status"
            aria-live="polite"
          ></p>

        </form>

      </section>

      <!-- =================================
           REDES SOCIALES
      ================================= -->

      <section class="astro-footer-redes">

        <h2>Síguenos</h2>

        <p>
          Próximamente podrás conocer nuestras
          novedades, cortes y promociones
          a través de nuestras redes sociales.
        </p>

        <div class="astro-footer-social">

          <span class="red-social">
            <strong>Instagram</strong>
            <small>Próximamente</small>
          </span>

          <span class="red-social">
            <strong>Facebook</strong>
            <small>Próximamente</small>
          </span>

          <span class="red-social">
            <strong>YouTube</strong>
            <small>Próximamente</small>
          </span>

        </div>

        <div class="astro-footer-info">

          <h3>Astro Barbería</h3>

          <p>
            Fajardo · Ponce · Mayagüez
          </p>

          <p>
            Tu estilo, nuestra pasión.
          </p>

        </div>

      </section>

    </div>

    <!-- =================================
         COPYRIGHT
    ================================= -->

    <div class="astro-footer-copy">

      <p>
        © ${new Date().getFullYear()} Astro Barbería.
        Todos los derechos reservados.
      </p>

      <p>Proyecto académico Full Stack</p>

    </div>
  `;

  // REEMPLAZAR FOOTER ANTIGUO
  const footerAnterior = document.querySelector(
    "body > footer"
  );

  if (footerAnterior) {
    footerAnterior.replaceWith(footer);
  } else {
    document.body.appendChild(footer);
  }

  // ========================================
  // FORMULARIO DE COMENTARIOS
  // ========================================

  const formulario = document.getElementById(
    "astroFooterCommentForm"
  );

  formulario.addEventListener(
    "submit",
    async (event) => {

      event.preventDefault();

      const nombre = document.getElementById(
        "astroFooterNombre"
      ).value.trim();

      const email = document.getElementById(
        "astroFooterEmail"
      ).value.trim();

      const mensaje = document.getElementById(
        "astroFooterMensaje"
      ).value.trim();

      const estado = document.getElementById(
        "astroFooterEstado"
      );

      const boton = formulario.querySelector(
        'button[type="submit"]'
      );

      // VALIDAR DATOS
      if (!nombre || !email || !mensaje) {
        estado.textContent =
          "Completa todos los campos.";

        estado.style.color = "#f87171";
        return;
      }

      boton.disabled = true;
      estado.textContent = "Enviando comentario...";
      estado.style.color = "#c4b5fd";

      try {

        // API EXISTENTE DE ASTRO BARBERIA
        const respuesta = await fetch(
          "/api/contacto",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify({
              nombre,
              email,
              asunto: "Otros",
              mensaje
            })
          }
        );

        if (!respuesta.ok) {
          throw new Error(
            "No se pudo enviar el comentario."
          );
        }

        estado.textContent =
          "¡Comentario enviado correctamente!";

        estado.style.color = "#4ade80";

        formulario.reset();

      } catch (error) {

        console.error(
          "Error enviando comentario:",
          error
        );

        estado.textContent =
          "Error al enviar. Intenta nuevamente.";

        estado.style.color = "#f87171";

      } finally {

        boton.disabled = false;

      }

    }
  );

})();

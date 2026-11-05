
/*
 ASTRO BARBERIA
 FOOTER - COMENTARIOS Y REDES SOCIALES
*/

(() => {
  "use strict";

  if (document.querySelector(".astro-footer-simple")) return;

  const footer = document.createElement("footer");
  footer.className = "astro-footer-simple";

  footer.innerHTML = `
    <div class="astro-footer-contenido">

      <!-- COMENTARIOS -->
      <section class="astro-footer-comentarios">
        <h2>Déjanos tu comentario</h2>

        <p>
          Tu opinión es importante para nosotros.
          Cuéntanos cómo podemos mejorar.
        </p>

        <form id="astroFooterCommentForm">

          <input
            type="text"
            id="astroFooterNombre"
            placeholder="Tu nombre"
            aria-label="Tu nombre"
            maxlength="100"
            autocomplete="name"
            required
          >

          <input
            type="email"
            id="astroFooterEmail"
            placeholder="Tu correo electrónico"
            aria-label="Tu correo electrónico"
            maxlength="200"
            autocomplete="email"
            required
          >

          <textarea
            id="astroFooterMensaje"
            placeholder="Escribe tu comentario..."
            aria-label="Tu comentario"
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

      <!-- REDES SOCIALES -->
      <section class="astro-footer-redes">

        <h2>Síguenos</h2>

        <p>
          Mantente al día con nuestros cortes,
          novedades y promociones.
        </p>

        <div class="astro-footer-social">

          <a
            href="https://www.instagram.com/TU_USUARIO/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
          >
            Instagram
          </a>

          <a
            href="https://www.facebook.com/TU_PAGINA/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
          >
            Facebook
          </a>

          <a
            href="https://www.youtube.com/@TU_CANAL"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="YouTube"
          >
            YouTube
          </a>

        </div>
      </section>

    </div>

    <div class="astro-footer-copy">
      © 2026 Astro Barbería.
      Todos los derechos reservados.
    </div>
  `;

  const anterior = document.querySelector("body > footer");

  if (anterior) {
    anterior.replaceWith(footer);
  } else {
    document.body.appendChild(footer);
  }

  // ENVIAR COMENTARIO A LA API EXISTENTE
  const form = document.getElementById(
    "astroFooterCommentForm"
  );

  form.addEventListener("submit", async (event) => {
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

    const boton = form.querySelector('button[type="submit"]');

    if (!nombre || !email || !mensaje) return;

    boton.disabled = true;
    estado.textContent = "Enviando comentario...";
    estado.style.color = "#c4b5fd";

    try {
      const respuesta = await fetch("/api/contacto", {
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
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo enviar el comentario.");
      }

      estado.textContent = "¡Comentario enviado correctamente!";
      estado.style.color = "#4ade80";
      form.reset();

    } catch (error) {
      estado.textContent =
        "Error al enviar. Intenta nuevamente.";

      estado.style.color = "#f87171";

      console.error("Error en comentarios:", error);

    } finally {
      boton.disabled = false;
    }
  });

})();

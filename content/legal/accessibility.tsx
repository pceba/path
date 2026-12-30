/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 * Accessibility statement for Path (/legal/accesibilidad).
 */
import { CONTACT_EMAIL, isPlaceholder } from "./controller";

function ContactEmail() {
  return isPlaceholder(CONTACT_EMAIL) ? (
    <>{CONTACT_EMAIL}</>
  ) : (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  );
}

export function AccessibilityBody() {
  return (
    <>
      <h2>1. Compromiso de accesibilidad</h2>
      {/* [pendiente de revisión legal]: confirmar si la exención de microempresas de la Ley 11/2023 aplica cuando Path ofrezca espacios patrocinados a empresas y verificar cualquier requisito formal adicional de la declaración (ver 05 §9 y §12 pregunta 12). */}
      <p>
        En Path queremos que cualquier persona pueda leer las guías y utilizar las herramientas sin
        barreras. Nuestro objetivo de conformidad son las Pautas de Accesibilidad para el Contenido
        Web <strong>WCAG 2.2 nivel AA</strong> del W3C.
      </p>

      <h2>2. Medidas aplicadas</h2>
      <ul>
        <li>
          <strong>Navegación con teclado:</strong> todas las páginas y controles interactivos están
          diseñados para usarse únicamente con teclado y con foco visible.
        </li>
        <li>
          <strong>Contraste y lectura:</strong> buscamos un contraste mínimo de nivel AA o superior
          y una estructura semántica clara de encabezados, listas y tablas.
        </li>
        <li>
          <strong>Diseño adaptable:</strong> todas las páginas se prueban desde 375 px de ancho en
          móvil sin desplazamiento horizontal forzado.
        </li>
        <li>
          <strong>Preferencias del sistema:</strong> respetamos la preferencia{" "}
          <code>prefers-reduced-motion</code> para desactivar animaciones y movimiento automático.
        </li>
        <li>
          <strong>Control de movimiento en el muro de empresas:</strong> el carrusel de logotipos de
          la portada incluye un botón visible para pausar y reanudar el desplazamiento, se detiene
          al situar el foco del teclado o el puntero sobre él y pasa a una lista estática cuando{" "}
          <code>prefers-reduced-motion</code> está activado.
        </li>
        <li>
          <strong>Comprobación continua:</strong> ejecutamos pruebas automatizadas de accesibilidad
          (axe) en escritorio y móvil.
        </li>
      </ul>

      <h2>3. Limitación conocida</h2>
      <p>
        Queremos ser transparentes sobre una limitación conocida en la portada (decisión de diseño
        011):
      </p>
      <ul>
        <li>
          <strong>Titular rotatorio con contenido en movimiento:</strong> el titular animado de la
          portada cambia automáticamente entre frases. Se pausa al situar el puntero o el foco del
          teclado sobre el elemento y se detiene por completo si tienes activada la opción de
          reducir movimiento en tu sistema operativo (<code>prefers-reduced-motion</code>). Sin
          embargo, actualmente no cuenta con un botón visible independiente de pausa y reanudación
          (criterio WCAG 2.2.2 sobre contenido en movimiento). Tenemos previsto revisar este control
          para añadir una pausa explícita.
        </li>
      </ul>

      <h2>4. Cómo reportar una barrera o pedir ayuda</h2>
      <p>
        Si encuentras cualquier problema de accesibilidad, una página difícil de leer con lector de
        pantalla o un control que no puedas usar con teclado, escríbenos a <ContactEmail />.
      </p>
      <p>
        Indícanos, si puedes, la dirección de la página (URL), el dispositivo o navegador que usas y
        qué ocurrió. Te responderemos lo antes posible y priorizaremos su corrección.
      </p>

      <h2>5. Fecha de esta declaración</h2>
      <p>
        Esta declaración de accesibilidad fue elaborada y revisada el{" "}
        <strong>30 de diciembre de 2026</strong> mediante pruebas internas manuales con teclado y
        comprobaciones automatizadas con axe.
      </p>
    </>
  );
}

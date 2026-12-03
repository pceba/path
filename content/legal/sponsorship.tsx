/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 * Editorial Firewall and sponsorship policy (/legal/patrocinio).
 * Grounded in docs/strategy/11-monetization.md section 3 (Decision D14).
 */
import Link from "next/link";
import { CONTACT_EMAIL, isPlaceholder } from "./controller";

function ContactEmail() {
  return isPlaceholder(CONTACT_EMAIL) ? (
    <>{CONTACT_EMAIL}</>
  ) : (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  );
}

export function SponsorshipBody() {
  return (
    <>
      <h2>1. Por qué existe esta política</h2>
      <p>
        Las guías y las herramientas principales de Path son y seguirán siendo gratuitas para
        estudiantes y jóvenes. Para sostener el proyecto sin poner muros de pago en la lectura ni
        vender datos de usuarios, Path podrá aceptar patrocinios o espacios destacados de empresas y
        organizaciones.
      </p>
      <p>
        Esta página establece el <strong>muro editorial</strong> de Path: las reglas públicas e
        innegociables que separan cualquier ingreso comercial del contenido que lees.
      </p>

      <h2>2. Muro editorial: qué nunca se puede comprar</h2>
      <p>Ninguna empresa, patrocinador ni organización puede pagar para comprar ni modificar:</p>
      <ul>
        <li>
          el contenido, el tono, las fuentes citadas o la presencia de empresas en las{" "}
          <strong>guías de industria</strong>;
        </li>
        <li>
          <strong>clasificaciones, comparativas o reseñas</strong> editoriales;
        </li>
        <li>
          los resultados, las ponderaciones ni las reglas de la herramienta <strong>Encaje</strong>;
        </li>
        <li>
          el orden, la prioridad ni la selección orgánica de convocatorias en los{" "}
          <strong>avisos por correo</strong> ni en el listado de ofertas.
        </li>
      </ul>
      <p>
        Las decisiones editoriales dependen únicamente de fuentes verificables y revisión humana.
        Patrocinar un espacio en Path no otorga control sobre los textos, no garantiza una
        valoración favorable ni impide publicar datos objetivos sobre procesos de selección,
        horarios o salarios.
      </p>

      <h2>3. Etiquetado claro y separación visual</h2>
      {/* [pendiente de revisión legal]: confirmar la redacción y visibilidad exacta de la etiqueta «Patrocinado» conforme a la Ley General de Publicidad y el art. 20 de la LSSI (ver 05 §12 pregunta 8). */}
      <ul>
        <li>
          Todo evento, programa o espacio financiado por un tercero llevará siempre la etiqueta
          visible <strong>«Patrocinado»</strong>.
        </li>
        <li>
          Los elementos patrocinados estarán <strong>separados visualmente</strong> de las guías,
          los listados orgánicos y los resultados de herramientas.
        </li>
        <li>
          No publicamos anuncios encubiertos ni artículos promocionales disfrazados de guía
          editorial.
        </li>
      </ul>

      <h2>4. Solo por contexto de página, nunca por perfilado</h2>
      {/* [pendiente de revisión legal]: confirmar que mostrar un elemento patrocinado exclusivamente por contexto en una página de industria donde el usuario también puede abrir Encaje no activa obligaciones de alto riesgo del Anexo III punto 4 del Reglamento de IA (ver 05 §7 y §12 pregunta 7). */}
      <p>
        Los espacios patrocinados se muestran únicamente según el{" "}
        <strong>contexto de la página</strong> que estés consultando (por ejemplo, un programa de
        consultoría en la página de consultoría o en el calendario de eventos).
      </p>
      <ul>
        <li>
          <strong>Sin perfilado de usuarios:</strong> nunca seleccionamos ni ordenamos espacios
          patrocinados usando tu perfil, tus intereses guardados, tu historial de navegación ni
          algoritmos de perfilado.
        </li>
        <li>
          <strong>Sin segmentación por curso ni universidad:</strong> nunca segmentamos contenidos
          patrocinados por año de carrera ni por universidad de origen. Cuando una empresa publica
          sus propios requisitos oficiales de elegibilidad para una convocatoria, los mostramos
          citando su fuente como norma de esa empresa, nunca como filtro publicitario de Path.
        </li>
      </ul>

      <h2>5. Línea roja: nunca vendemos datos de estudiantes ni CVs</h2>
      <p>
        Path <strong>nunca</strong> vende, alquila ni cede datos personales de usuarios, direcciones
        de correo, perfiles ni CVs a empresas ni a terceros. Tampoco construimos herramientas de
        cribado, puntuación ni clasificación de candidatos para empleadores.
      </p>
      <p>
        A los patrocinadores solo podremos compartirles métricas estrictamente agregadas y sin
        seguimiento personal (por ejemplo, visitas totales a una página de industria o clics totales
        hacia el enlace oficial, medidos en servidor sin cookies ni perfilado). Más detalle en la{" "}
        <Link href="/legal/privacidad">política de privacidad</Link> y la{" "}
        <Link href="/legal/cookies">política de cookies</Link>.
      </p>

      <h2>6. Consultas y reportes</h2>
      <p>
        Si detectas algún espacio patrocinado que no esté claramente etiquetado o tienes dudas sobre
        cómo aplicamos esta política, escríbenos a <ContactEmail />.
      </p>
    </>
  );
}

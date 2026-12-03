/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 * Legal notice (LSSI art. 10) and DSA arts. 11-12 single point of contact.
 */
import Link from "next/link";
import {
  CONTACT_EMAIL,
  CONTROLLER_ADDRESS,
  CONTROLLER_ID,
  CONTROLLER_NAME,
  isPlaceholder,
} from "./controller";

function ContactEmail() {
  return isPlaceholder(CONTACT_EMAIL) ? (
    <>{CONTACT_EMAIL}</>
  ) : (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  );
}

export function LegalNoticeBody() {
  return (
    <>
      <h2>1. Datos identificativos del titular</h2>
      {/* [pendiente de revisión legal]: confirmar requisitos del art. 10 LSSI para persona física antes y después de iniciar actividad económica o patrocinios, incluida la dirección de contacto publicable (ver 05 §1 y §12 pregunta 1). */}
      <p>
        En cumplimiento del art. 10 de la Ley 34/2002, de servicios de la sociedad de la información
        y de comercio electrónico (LSSI), se informa de que el titular de este sitio web (Path) es:
      </p>
      <ul>
        <li>
          <strong>Titular:</strong> {CONTROLLER_NAME}
        </li>
        <li>
          <strong>NIF/DNI:</strong> {CONTROLLER_ID}
        </li>
        <li>
          <strong>Domicilio de contacto:</strong> {CONTROLLER_ADDRESS}
        </li>
        <li>
          <strong>Correo electrónico de contacto:</strong> <ContactEmail />
        </li>
      </ul>

      <h2>2. Punto de contacto único para usuarios y autoridades (DSA)</h2>
      {/* [pendiente de revisión legal]: validar la redacción del punto de contacto único bajo los arts. 11 y 12 del Reglamento de Servicios Digitales (DSA) y confirmar la autoridad coordinadora definitiva en España (ver 05 §8). */}
      <p>
        A efectos de los artículos 11 y 12 del Reglamento de Servicios Digitales de la Unión Europea
        (DSA), el correo electrónico <ContactEmail /> actúa como punto de contacto único y directo
        tanto para las personas usuarias como para la Comisión Europea, las autoridades de los
        Estados miembros y el Coordinador de Servicios Digitales en España.
      </p>
      <p>Las comunicaciones a través de este canal pueden remitirse en español o en inglés.</p>

      <h2>3. Objeto de Path</h2>
      <p>
        Path es una plataforma web gratuita para estudiantes y jóvenes en España que ofrece guías de
        orientación profesional por industria, información sobre procesos de selección, herramientas
        de preparación y avisos de convocatorias. Para sostener el proyecto, Path contempla incluir
        en el futuro espacios o eventos patrocinados claramente etiquetados y separados del
        contenido editorial (consulta nuestra{" "}
        <Link href="/legal/patrocinio">política de patrocinio e independencia editorial</Link>).
      </p>
      <p>
        El acceso y uso del sitio implican la aceptación de los{" "}
        <Link href="/legal/terminos">términos de uso</Link>.
      </p>

      <h2>4. Propiedad intelectual e industrial</h2>
      {/* [pendiente de revisión legal]: revisar el régimen definitivo de licencias y propiedad intelectual (contenido publicado anteriormente bajo CC BY-SA 4.0 y código MIT frente a nuevos contenidos y acuerdos con colaboradores; ver 05 §10). */}
      <p>
        Los textos, la estructura, el diseño y los elementos originales de Path pertenecen a su
        titular o se distribuyen conforme a la licencia indicada expresamente en cada documento o
        repositorio. No está permitida la reproducción masiva ni la reutilización comercial sin
        autorización o fuera de los términos de la licencia aplicable.
      </p>
      <p>
        Los nombres y signos distintivos de empresas y entidades terceras que aparecen en Path
        pertenecen a sus respectivos titulares y se citan únicamente con finalidad informativa y
        descriptiva, sin que ello implique vinculación, autorización ni patrocinio, salvo cuando se
        indique expresamente con la etiqueta «Patrocinado».
      </p>

      <h2>5. Responsabilidad</h2>
      <p>
        Procuramos que la información publicada sea rigurosa y esté respaldada por fuentes citadas,
        pero los procesos de selección, los plazos y las condiciones cambian con frecuencia. No
        garantizamos la ausencia total de errores ni la actualización inmediata de los datos de
        terceros, ni asumimos responsabilidad por el contenido o las políticas de sitios web
        externos enlazados.
      </p>

      <h2 id="seguridad">6. Seguridad y notificación de vulnerabilidades</h2>
      <p>
        Si detectas una vulnerabilidad de seguridad en Path, te agradecemos que nos la comuniques de
        forma responsable escribiendo a <ContactEmail /> con una descripción clara del problema y
        los pasos para reproducirlo.
      </p>
      <p>
        Mientras revisamos tu aviso, te pedimos que no accedas ni modifiques datos de otras
        personas, no realices pruebas destructivas ni interrumpas el servicio. Confirmaremos la
        recepción y atenderemos el reporte lo antes posible. También publicamos nuestros datos de
        contacto de seguridad en <code>/.well-known/security.txt</code>.
      </p>

      <h2>7. Privacidad, cookies, accesibilidad y patrocinio</h2>
      <p>
        Puedes consultar el detalle sobre cómo protegemos tus datos y cómo operamos el sitio en la{" "}
        <Link href="/legal/privacidad">política de privacidad</Link>, la{" "}
        <Link href="/legal/cookies">política de cookies</Link>, la{" "}
        <Link href="/legal/accesibilidad">declaración de accesibilidad</Link> y la{" "}
        <Link href="/legal/patrocinio">política de patrocinio</Link>.
      </p>

      <h2>8. Legislación aplicable</h2>
      <p>
        Este aviso legal y el uso del sitio se rigen por la legislación española. En caso de
        controversia, si actúas como persona consumidora, serán competentes los juzgados y
        tribunales que correspondan conforme a la normativa aplicable.
      </p>
    </>
  );
}

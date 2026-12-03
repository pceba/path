/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 * Terms of use for Path.
 */
import Link from "next/link";
import { CONTACT_EMAIL, CONTROLLER_NAME, isPlaceholder } from "./controller";

function ContactEmail() {
  return isPlaceholder(CONTACT_EMAIL) ? (
    <>{CONTACT_EMAIL}</>
  ) : (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  );
}

export function TermsBody() {
  return (
    <>
      <h2>1. Qué es Path y qué no es</h2>
      <p>
        Path es una plataforma web gratuita para estudiantes y jóvenes que empiezan su carrera
        profesional en España, gestionada por {CONTROLLER_NAME}. Al acceder o usar el sitio aceptas
        estos términos. Si creas una cuenta, los aceptas de forma expresa y guardamos registro de la
        versión aceptada.
      </p>
      <p>
        <strong>Qué es Path:</strong> un conjunto de guías informativas por industria, preparación
        de procesos de selección, avisos de convocatorias y herramientas de apoyo (como Encaje, el
        seguimiento de candidaturas y la práctica con IA con tu propia clave).
      </p>
      <p>
        <strong>Qué no es Path:</strong> el contenido es exclusivamente orientativo y educativo. No
        constituye asesoramiento profesional, laboral, jurídico, fiscal ni financiero. Path no es
        una agencia de colocación, no evalúa ni selecciona candidatos para empresas y no garantiza
        que consigas una entrevista, una oferta ni ningún resultado concreto. Citamos fuentes, pero
        las empresas, las fechas, los procesos y las retribuciones cambian: verifica siempre la
        información oficial antes de tomar decisiones.
      </p>

      <h2>2. Tu cuenta y edad mínima</h2>
      <ul>
        <li>
          Debes tener <strong>16 años o más</strong> y facilitar un año de nacimiento veraz.
        </li>
        <li>
          El acceso funciona mediante un enlace enviado a tu correo electrónico (sin contraseñas);
          eres responsable de proteger el acceso a tu buzón.
        </li>
        <li>
          Puedes descargar tus datos en formato JSON o eliminar tu cuenta en cualquier momento desde
          tu página de cuenta. Las cuentas inactivas durante 24 meses se eliminan de forma
          automática.
        </li>
        <li>
          Podemos suspender o eliminar cuentas que incumplan estos términos, vulneren la ley o no
          cumplan la edad mínima exigida.
        </li>
      </ul>
      {/* [pendiente de revisión legal]: ampliar las condiciones de moderación, notificación de contenidos ilícitos y declaraciones motivadas (DSA arts. 14 a 17) antes de lanzar cualquier función de comunidad o mentoría (ver 05 §8 y §12 pregunta 11). */}
      <p>
        Si en el futuro Path activa funciones de mentoría o interacción entre personas usuarias,
        estarán reservadas estrictamente a mayores de 18 años y se regirán por normas específicas
        que publicaremos antes de activarlas. Cómo tratamos tus datos se explica en la{" "}
        <Link href="/legal/privacidad">política de privacidad</Link>.
      </p>

      <h2>3. Uso aceptable</h2>
      <p>Al usar Path te comprometes a no realizar ninguna de las siguientes conductas:</p>
      <ul>
        <li>suplantar a otras personas ni aportar datos falsos de forma maliciosa;</li>
        <li>
          intentar acceder a cuentas o datos de terceros, ni eludir medidas técnicas de seguridad;
        </li>
        <li>
          sobrecargar el servicio o extraer su contenido de forma masiva y automatizada (scraping);
        </li>
        <li>
          utilizar la plataforma para acosar, discriminar, difamar, estafar o infringir la ley;
        </li>
        <li>enviar o difundir contenido ilícito o que vulnere derechos de terceros.</li>
      </ul>

      <h2>4. Herramientas de IA con tu propia clave (BYOK)</h2>
      {/* [pendiente de revisión legal]: validar la delimitación de responsabilidad del titular frente a herramientas de IA ejecutadas en el navegador del usuario con clave propia y el aviso de Gemini para el EEE (ver 05 §7). */}
      <p>
        Las funciones de inteligencia artificial de Path (<strong>Práctica con IA</strong> y{" "}
        <strong>Revisar CV</strong>) utilizan tu propia clave API, guardada únicamente en tu
        navegador y nunca enviada a nuestros servidores.
      </p>
      <ul>
        <li>
          Tú eliges el proveedor de IA y eres el único responsable de los costes de uso, de respetar
          las condiciones de ese proveedor (incluida la recomendación de usar clave de pago en
          Google Gemini si accedes desde el EEE) y de los textos que introduzcas.
        </li>
        <li>
          Las respuestas son generadas por un sistema de inteligencia artificial externo y pueden
          ser inexactas, desactualizadas o incompletas: revísalas siempre con criterio propio.
        </li>
        <li>
          No introduzcas datos personales de terceras personas ni información confidencial que no
          debas compartir con tu proveedor de IA.
        </li>
      </ul>

      <h2>5. Patrocinio e independencia editorial</h2>
      {/* [pendiente de revisión legal]: confirmar el etiquetado de espacios patrocinados conforme a la Ley General de Publicidad y el art. 20 LSSI (ver 05 §12 pregunta 8). */}
      <p>
        Las guías y herramientas básicas de Path son gratuitas para los usuarios. Para financiar la
        plataforma, Path podrá mostrar eventos, programas o espacios patrocinados por empresas u
        organizaciones bajo estas reglas estrictas:
      </p>
      <ul>
        <li>
          todo elemento patrocinado irá siempre claramente etiquetado como «Patrocinado» y separado
          visualmente del contenido editorial;
        </li>
        <li>
          ningún patrocinador puede comprar ni influir en el contenido de las guías, las
          clasificaciones, las reseñas, los resultados de Encaje ni el orden de las alertas;
        </li>
        <li>
          los espacios patrocinados se muestran solo por el contexto de la página, nunca por
          perfilado de usuarios ni vendiendo datos o CVs.
        </li>
      </ul>
      <p>
        Puedes leer las reglas completas en nuestra{" "}
        <Link href="/legal/patrocinio">política de patrocinio e independencia editorial</Link>.
      </p>

      <h2>6. Propiedad intelectual y enlaces a terceros</h2>
      {/* [pendiente de revisión legal]: confirmar la redacción definitiva de licencias y propiedad intelectual tras la decisión de privacidad del repositorio y los acuerdos con colaboradores (ver 05 §10). */}
      <p>
        Los contenidos y elementos originales de Path están protegidos por la normativa de propiedad
        intelectual y se rigen por la licencia indicada expresamente en cada documento o
        repositorio. Los nombres y marcas de empresas que aparecen en las guías pertenecen a sus
        titulares y se citan solo con fin informativo; su mención no implica respaldo ni patrocinio
        salvo cuando figure la etiqueta «Patrocinado».
      </p>
      <p>
        Path enlaza a páginas externas (empresas, convocatorias oficiales, estudios y fuentes). No
        controlamos ni respondemos de su disponibilidad, exactitud ni políticas.
      </p>

      <h2>7. Disponibilidad y limitación de responsabilidad</h2>
      {/* [pendiente de revisión legal]: revisar el alcance de la exclusión y limitación de responsabilidad frente a la normativa española de defensa de consumidores y usuarios (TRLGDCU). */}
      <p>
        Path se ofrece «tal cual», sin garantías de disponibilidad ininterrumpida ni de ausencia de
        errores. Podemos modificar, suspender o cerrar el servicio o cualquiera de sus funciones en
        cualquier momento.
      </p>
      <p>
        En la medida permitida por la ley, el titular no responde de los daños o perjuicios
        derivados del uso o la imposibilidad de uso del sitio, ni de decisiones profesionales o
        académicas tomadas a partir de la información publicada. Nada en estos términos limita los
        derechos imperativos que la ley te reconoce como persona consumidora ni la responsabilidad
        que no pueda excluirse legalmente.
      </p>

      <h2>8. Cambios, ley aplicable y contacto</h2>
      <p>
        Podemos actualizar estos términos; cuando lo hagamos, actualizaremos la versión y la fecha
        al principio de esta página y, si el cambio es relevante, te avisaremos en tu cuenta.
      </p>
      <p>
        Estos términos se rigen por la legislación española. Si actúas como persona consumidora,
        conservas los derechos y los juzgados competentes que te correspondan por ley. Para
        cualquier consulta, escríbenos a <ContactEmail />.
      </p>
    </>
  );
}

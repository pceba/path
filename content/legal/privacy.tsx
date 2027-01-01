/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 * Privacy policy (RGPD + LOPDGDD). Must stay accurate to supabase/migrations and active features.
 */
import Link from "next/link";
import styles from "@/app/(public)/legal/legal.module.css";
import { BACKUP_RETENTION_DAYS, CONTACT_EMAIL, CONTROLLER_NAME, isPlaceholder } from "./controller";

function ContactEmail() {
  return isPlaceholder(CONTACT_EMAIL) ? (
    <>{CONTACT_EMAIL}</>
  ) : (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  );
}

export function PrivacyBody() {
  return (
    <>
      <h2>1. Quién es el responsable</h2>
      {/* [pendiente de revisión legal]: actualizar la descripción jurídica del titular si pasa a autónomo o sociedad limitada al iniciar ingresos por patrocinio (ver 05 §1). */}
      <p>
        El responsable del tratamiento de tus datos personales en Path es {CONTROLLER_NAME} (en
        adelante, «el responsable»), persona física que gestiona esta plataforma gratuita de
        orientación profesional para jóvenes en España. Puedes escribirnos a <ContactEmail />.
        Encontrarás el resto de datos identificativos en el{" "}
        <Link href="/legal/aviso-legal">aviso legal</Link>.
      </p>

      <h2>2. Si lees la guía sin crear cuenta</h2>
      <p>
        Todas las guías de Path son públicas. Si navegas sin iniciar sesión no te pedimos ningún
        dato personal, no instalamos cookies y no cargamos scripts de publicidad.
      </p>
      <p>
        Para medir de forma agregada el tráfico general (páginas vistas y rendimiento), usamos{" "}
        <strong>Vercel Web Analytics</strong>, un servicio de analítica sin cookies que no guarda ni
        lee datos en tu navegador, no rastrea a personas entre días ni entre sitios web y genera
        informes agregados (ver <Link href="/legal/cookies">política de cookies</Link>).
      </p>
      {/* [pendiente de revisión legal]: confirmar con la guía de cookies de la AEPD que los contadores agregados en servidor sin cookies, sin IP ni acceso al dispositivo quedan exentos de consentimiento (art. 22.2 LSSI). */}
      <p>
        Para saber qué guías resultan más útiles sin rastrear a nadie, podemos registrar{" "}
        <strong>contadores agregados en servidor</strong> (por ejemplo, visitas totales a una página
        o clics totales a enlaces oficiales). Estos contadores funcionan sin cookies, sin guardar
        direcciones IP y sin leer ni almacenar nada en tu dispositivo.
      </p>
      <p>
        Como en cualquier sitio web, nuestro proveedor de alojamiento (Vercel) puede tratar de forma
        técnica y temporal datos de conexión, como la dirección IP, para entregar la página y
        proteger el servicio frente a abusos.
      </p>

      <h2>3. Qué datos tratamos si creas una cuenta</h2>
      <ul>
        <li>
          <strong>Correo electrónico:</strong> para enviarte el enlace de acceso (no usamos
          contraseñas) y, solo si lo activas, avisos de convocatorias.
        </li>
        <li>
          <strong>Año de nacimiento</strong> (solo el año, nunca la fecha completa): para comprobar
          que cumples la edad mínima de 16 años.
        </li>
        <li>
          <strong>Perfil opcional:</strong> nombre para mostrar (máximo 80 caracteres), estudios
          (máximo 120 caracteres) y hasta 12 industrias de interés.
        </li>
        <li>
          <strong>Registro de aceptaciones:</strong> qué versión de esta política y de los términos
          aceptaste, si elegiste recibir avisos por correo, y la fecha y hora de cada acción.
        </li>
        <li>
          <strong>Elementos guardados y seguimiento de candidaturas:</strong> ofertas o recursos que
          guardes, candidaturas que anotes y notas asociadas a tu cuenta.
        </li>
        <li>
          <strong>Preferencias de avisos:</strong> si te suscribes a los resúmenes de convocatorias,
          las industrias elegidas, la fecha del último envío y un código de baja.
        </li>
        <li>
          <strong>Datos técnicos de la sesión:</strong> la cookie de sesión estrictamente necesaria
          para mantenerte conectado (ver <Link href="/legal/cookies">política de cookies</Link>).
        </li>
      </ul>
      <p>
        <strong>No</strong> guardamos tu CV, ni tus claves de IA, ni tu fecha de nacimiento
        completa, ni tu curso universitario, ni datos de categorías especiales.
      </p>

      <h2>4. Actividades de tratamiento: finalidad, base legal y conservación</h2>
      <p>
        En esta tabla resumimos únicamente las actividades de tratamiento que existen hoy en Path,
        junto con las comunicaciones directas que nos envíes:
      </p>
      {/* [pendiente de revisión legal]: verificar las bases jurídicas concretas de cada actividad: (a) verificación voluntaria de 16 años frente a 14 años del art. 7 LOPDGDD; (b) plazo de conservación bloqueada de consentimientos tras supresión; (c) calificación de avisos de convocatorias como consentimiento (art. 6.1.a RGPD / art. 21 LSSI) frente a contrato (art. 6.1.b). */}
      <div
        className={styles.tableWrap}
        tabIndex={0}
        role="region"
        aria-label="Actividades de tratamiento de datos"
      >
        <table>
          <caption className="sr-only">
            Finalidad, base legal y conservación por actividad de tratamiento
          </caption>
          <thead>
            <tr>
              <th scope="col">Actividad</th>
              <th scope="col">Datos tratados</th>
              <th scope="col">Finalidad y base legal (RGPD)</th>
              <th scope="col">Conservación</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Cuenta y acceso</th>
              <td>Correo electrónico, año de nacimiento, perfil opcional</td>
              <td>
                Crear y mantener tu cuenta, enviar el enlace de acceso (ejecución del servicio, art.
                6.1.b) y comprobar la edad mínima de 16 años (obligación legal e interés legítimo en
                proteger a menores, arts. 6.1.c y 6.1.f; art. 7 LOPDGDD)
              </td>
              <td>Mientras tu cuenta exista; borrado automático tras 24 meses de inactividad</td>
            </tr>
            <tr>
              <th scope="row">Registro de aceptaciones</th>
              <td>Versiones aceptadas, preferencias de avisos, fecha y hora</td>
              <td>
                Acreditar el cumplimiento legal y el consentimiento otorgado (obligación legal y
                responsabilidad proactiva, art. 6.1.c y art. 7.1)
              </td>
              <td>
                Durante la vida de la cuenta; borrado en tablas activas al suprimirla y en copias
                cifradas en un máximo de {BACKUP_RETENTION_DAYS} días
              </td>
            </tr>
            <tr>
              <th scope="row">Elementos guardados y candidaturas</th>
              <td>Elementos guardados, empresas en seguimiento y notas que añadas</td>
              <td>
                Ofrecer tu espacio personal sincronizado en tu cuenta (ejecución del servicio, art.
                6.1.b)
              </td>
              <td>Mientras exista tu cuenta o hasta que los elimines tú mismo</td>
            </tr>
            <tr>
              <th scope="row">Avisos de convocatorias por correo</th>
              <td>
                Correo electrónico, industrias seleccionadas, fecha de último envío y token de baja
              </td>
              <td>
                Enviarte resúmenes de nuevas convocatorias de tus industrias elegidas (tu
                consentimiento, art. 6.1.a, y prestación del servicio solicitado; revocable en
                cualquier momento)
              </td>
              <td>Hasta que te des de baja, retires tu consentimiento o elimines tu cuenta</td>
            </tr>
            <tr>
              <th scope="row">Seguridad y prevención de abusos</th>
              <td>Registros técnicos de conexión y contadores de límite de peticiones</td>
              <td>
                Servir la plataforma, prevenir abusos y proteger el sistema (interés legítimo, art.
                6.1.f)
              </td>
              <td>Periodo corto (días), según las políticas técnicas de los proveedores</td>
            </tr>
            <tr>
              <th scope="row">Contadores agregados en servidor</th>
              <td>
                Sin datos personales (totales agregados sin cookies, sin IP ni acceso al equipo)
              </td>
              <td>
                Conocer el uso agregado de guías y enlaces oficiales sin perfilado ni seguimiento
                individual (no implica tratamiento de datos personales identificables)
              </td>
              <td>Datos exclusivamente agregados, sin vinculación a personas</td>
            </tr>
            <tr>
              <th scope="row">Herramientas de IA con tu clave (BYOK)</th>
              <td>Clave API y textos introducidos en tu navegador</td>
              <td>
                Permitirte usar Práctica con IA y Revisar CV directamente con el proveedor que
                elijas. Path no recibe ni trata estos datos en sus servidores
              </td>
              <td>
                Solo en el almacenamiento local de tu navegador hasta que lo borres; Path no guarda
                copia
              </td>
            </tr>
            <tr>
              <th scope="row">Comunicaciones con nosotros</th>
              <td>Nombre (si lo das), correo electrónico y contenido del mensaje</td>
              <td>
                Responder consultas, correcciones editoriales, reportes o solicitudes de derechos
                (interés legítimo en atender tu solicitud, art. 6.1.f, u obligación legal al ejercer
                derechos, art. 6.1.c)
              </td>
              <td>Hasta 12 meses tras cerrar la consulta, salvo obligación legal de bloqueo</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        No tomamos decisiones automatizadas con efectos jurídicos sobre ti ni elaboramos perfiles
        comerciales o publicitarios. Nunca vendemos ni cedemos tus datos personales ni tu CV a
        empresas.
      </p>

      <h2>5. Edad mínima y protección de menores</h2>
      {/* [pendiente de revisión legal]: confirmar si la verificación por año de nacimiento y declaración es proporcionada y si la presencia de usuarios de 16 y 17 años hace obligatoria una EIPD (DPIA) (ver 05 §3 y §6). */}
      <p>
        Para crear una cuenta en Path debes tener <strong>16 años o más</strong>. En España, el art.
        7 de la LOPDGDD permite consentir el tratamiento de datos a partir de los 14 años; fijamos
        el mínimo en 16 por prudencia, porque la plataforma aborda decisiones académicas y
        profesionales. Comprobamos la edad mediante el año de nacimiento y una declaración expresa,
        sin pedir documentos de identidad. Si detectamos una cuenta que no cumple este requisito, la
        eliminaremos.
      </p>
      <p>
        No existe contacto entre menores y personas adultas en la plataforma. Si en el futuro
        abrimos funciones de mentoría o comunidad entre usuarios, estarán reservadas estrictamente a
        mayores de 18 años. No hacemos perfilado comercial de menores ni de ningún usuario;
        cualquier futuro contenido patrocinado se mostrará solo por el contexto de la página (ver{" "}
        <Link href="/legal/patrocinio">política de patrocinio</Link>). Las guías públicas se pueden
        leer a cualquier edad sin crear cuenta.
      </p>

      <h2>6. Encargados del tratamiento y transferencias internacionales</h2>
      <p>
        Para operar Path trabajamos con proveedores tecnológicos que tratan datos por cuenta del
        responsable conforme al art. 28 del RGPD:
      </p>
      {/* [pendiente de revisión legal]: confirmar la aceptación formal de los DPA y verificar el mecanismo exacto de transferencia internacional (Marco de Privacidad UE-EE. UU. o Cláusulas Contractuales Tipo vigentes) para Supabase, Vercel, Resend y GitHub; revisar también si conviene migrar el envío de avisos desde GitHub Actions a una función programada en la UE y confirmar qué DPA de GitHub cubre una cuenta personal (ver 05 §5 y §12 pregunta 5). */}
      <ul>
        <li>
          <strong>Supabase</strong> (base de datos y autenticación): proyecto alojado en la Unión
          Europea. La matriz del proveedor está en Estados Unidos y emplea subencargados técnicos.
        </li>
        <li>
          <strong>Vercel</strong> (alojamiento web, red de entrega y funciones de servidor):
          proveedor en Estados Unidos. Las funciones se configuran en región europea cuando es
          posible, aunque la red de distribución puede enrutar tráfico técnico fuera del Espacio
          Económico Europeo.
        </li>
        <li>
          <strong>Resend</strong> (envío de correos transaccionales: enlaces de acceso y avisos de
          convocatorias): proveedor en Estados Unidos.
        </li>
        <li>
          <strong>GitHub (Microsoft)</strong> (ejecución programada de la tarea de avisos de
          convocatorias): accede temporalmente a los correos electrónicos suscritos para generar y
          despachar el resumen de ofertas. Proveedor con infraestructura en Estados Unidos.
        </li>
      </ul>
      <p>
        Algunos de estos proveedores tienen sede o infraestructura en Estados Unidos, lo que puede
        implicar transferencias internacionales de datos fuera del Espacio Económico Europeo. El
        mecanismo específico de garantía aplicable a cada proveedor y el detalle de sus
        subencargados están en proceso de verificación jurídica antes del lanzamiento público y se
        publicarán de forma individualizada en esta sección.
      </p>
      <p>
        Los proveedores de inteligencia artificial usados en modo BYOK no actúan como encargados del
        tratamiento de Path: el contrato lo mantienes directamente con el proveedor que elijas.
      </p>

      <h2>7. Herramientas de IA con tu propia clave y transparencia</h2>
      <p>
        Las herramientas <strong>Práctica con IA</strong> y <strong>Revisar CV</strong> funcionan
        exclusivamente con <strong>tu propia clave API</strong> (modelo BYOK). Tú eliges el
        proveedor de IA e introduces tu clave. Esa clave se guarda solo en el almacenamiento local
        de tu navegador y <strong>nunca se envía a los servidores de Path</strong>.
      </p>
      <p>
        Los textos que escribes o tu CV salen directamente desde tu navegador hacia el proveedor de
        IA que hayas seleccionado, bajo los términos y la política de privacidad de ese proveedor.
        Path no recibe, lee ni almacena tus consultas, respuestas ni tu CV. Evita introducir datos
        personales de terceras personas.
      </p>
      {/* [pendiente de revisión legal]: confirmar con abogado o con Google el alcance de las condiciones de la API de Gemini para usuarios en el EEE que aportan su propia clave gratuita en una app BYOK (D16; ver 05 §7 y §12 pregunta 6). */}
      <p>
        <strong>Recomendación sobre Google Gemini en el EEE:</strong> si eliges usar la API de
        Google Gemini desde el Espacio Económico Europeo, te recomendamos utilizar una clave de
        nivel de pago, conforme a las condiciones de Google para clientes de API disponibles en el
        EEE.
      </p>
      {/* [pendiente de revisión legal]: confirmar que Encaje (motor de reglas determinista ejecutado en el dispositivo) no tiene consideración de «sistema de IA» a efectos del Reglamento de IA (ver 05 §7 y §12 pregunta 7). */}
      <p>
        <strong>Transparencia (art. 50 del Reglamento de IA de la UE):</strong> cuando uses Práctica
        con IA o Revisar CV, la interfaz te indicará de forma visible que estás interactuando con un
        sistema de inteligencia artificial de tu proveedor y que sus respuestas pueden contener
        errores. Por su parte, la herramienta <strong>Encaje</strong> funciona en tu propio
        dispositivo con reglas deterministas redactadas por personas, no con un modelo de IA.
      </p>

      <h2>8. Plazos de conservación y cuentas inactivas</h2>
      <ul>
        <li>
          <strong>Cuenta activa:</strong> conservamos tu perfil, tus elementos guardados y tus
          preferencias mientras tu cuenta siga abierta.
        </li>
        <li>
          <strong>Cuentas inactivas (24 meses):</strong> como compromiso de minimización desde el
          lanzamiento, eliminaremos automáticamente las cuentas que permanezcan inactivas durante 24
          meses seguidos.
        </li>
        <li>
          <strong>Supresión voluntaria:</strong> si eliminas tu cuenta desde la página de cuenta,
          borramos tus datos de inmediato en todas las tablas activas.
        </li>
        <li>
          <strong>Copias de seguridad cifradas:</strong> las copias de seguridad cifradas se
          renuevan automáticamente y los datos eliminados desaparecen por completo en un máximo de{" "}
          {BACKUP_RETENTION_DAYS} días.
        </li>
        <li>
          <strong>Comunicaciones con nosotros:</strong> hasta 12 meses después de cerrar tu consulta
          o solicitud.
        </li>
        <li>
          <strong>Registros técnicos:</strong> periodo corto según las políticas operativas de
          Vercel y Supabase.
        </li>
      </ul>

      <h2>9. Tus derechos y reclamaciones ante la AEPD</h2>
      <p>
        Puedes ejercer en cualquier momento tus derechos de <strong>acceso</strong>,{" "}
        <strong>rectificación</strong>, <strong>supresión</strong>, <strong>portabilidad</strong>,{" "}
        <strong>oposición</strong> y <strong>limitación del tratamiento</strong>, así como retirar
        tu consentimiento sin que ello afecte a la licitud del tratamiento previo:
      </p>
      <ul>
        <li>
          <strong>Acceso y portabilidad:</strong> desde tu página de cuenta puedes descargar todos
          tus datos en formato JSON.
        </li>
        <li>
          <strong>Rectificación:</strong> puedes editar tu perfil directamente desde tu cuenta.
        </li>
        <li>
          <strong>Supresión:</strong> puedes eliminar tu cuenta por completo desde tu página de
          cuenta.
        </li>
        <li>
          <strong>Retirar avisos:</strong> usa el enlace de baja incluido en cada correo o
          desactívalos en tu cuenta.
        </li>
        <li>
          <strong>Oposición, limitación u otras solicitudes:</strong> escríbenos a <ContactEmail />.
        </li>
      </ul>
      <p>
        Si consideras que tus derechos en materia de protección de datos no han sido atendidos
        correctamente, tienes derecho a presentar una reclamación ante la{" "}
        <strong>Agencia Española de Protección de Datos (AEPD)</strong> en{" "}
        <a href="https://www.aepd.es">www.aepd.es</a>.
      </p>

      <h2>10. Seguridad</h2>
      <p>
        Aplicamos control de acceso a nivel de fila en la base de datos para que cada usuario solo
        pueda ver y modificar sus propios datos, autenticación sin contraseñas mediante enlace
        temporal y copias de seguridad cifradas. Ningún sistema es infalible; si se produjera una
        brecha de seguridad que afecte a tus derechos y libertades, notificaremos a la AEPD y,
        cuando corresponda legalmente, te informaremos sin dilación. Para comunicar una
        vulnerabilidad técnica, consulta la sección de seguridad del{" "}
        <Link href="/legal/aviso-legal#seguridad">aviso legal</Link>.
      </p>

      <h2>11. Cambios en esta política</h2>
      <p>
        Si introducimos cambios relevantes en esta política, actualizaremos el número de versión y
        la fecha indicados al inicio y te avisaremos en tu cuenta. Conservamos constancia de la
        versión que aceptaste.
      </p>
    </>
  );
}

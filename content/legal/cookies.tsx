/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 * Cookies policy. List ONLY what the code sets: the Supabase auth session cookies (@supabase/ssr),
 * set only after sign-in, plus cookieless Vercel Web Analytics and server-side aggregate counters.
 */
import Link from "next/link";
import styles from "@/app/(public)/legal/legal.module.css";

export function CookiesBody() {
  return (
    <>
      <h2>1. Qué son las cookies</h2>
      <p>
        Son pequeños archivos que un sitio web guarda en tu navegador. Algunos son imprescindibles
        para que el servicio funcione cuando inicias sesión; otros sirven para medir audiencias o
        mostrar publicidad.
      </p>

      <h2>2. Qué cookies usamos</h2>
      <p>
        En Path solo usamos cookies <strong>estrictamente necesarias</strong>. Si navegas sin
        iniciar sesión, no instalamos ninguna cookie en tu dispositivo.
      </p>
      <div
        className={styles.tableWrap}
        tabIndex={0}
        role="region"
        aria-label="Cookies y almacenamiento técnico"
      >
        <table>
          <caption className="sr-only">Cookies estrictamente necesarias</caption>
          <thead>
            <tr>
              <th scope="col">Cookie</th>
              <th scope="col">Para qué sirve</th>
              <th scope="col">Cuándo se instala</th>
              <th scope="col">Duración</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">
                <code>sb-...-auth-token</code> (puede dividirse en varias partes)
              </th>
              <td>Mantener tu sesión iniciada (Supabase Auth)</td>
              <td>Solo después de entrar con tu enlace de acceso</td>
              <td>Sesión; se renueva mientras uses la cuenta y se borra al cerrar sesión</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>3. Analítica sin cookies y contadores agregados en servidor</h2>
      {/* [pendiente de revisión legal]: confirmar con la guía de cookies de la AEPD que Vercel Web Analytics (sin cookies) y los contadores agregados en servidor sin cookies, sin IP ni acceso al almacenamiento del dispositivo quedan exentos de consentimiento bajo el art. 22.2 LSSI (ver 05 §4). */}
      <p>
        Path no utiliza cookies de analítica, cookies publicitarias ni píxeles de rastreo entre
        sitios.
      </p>
      <p>
        Para medir de forma agregada el tráfico general (páginas vistas y rendimiento), usamos{" "}
        <strong>Vercel Web Analytics</strong>, un servicio de analítica sin cookies que no guarda ni
        lee datos en tu navegador, no rastrea a personas entre días ni entre sitios web y genera
        informes agregados.
      </p>
      <p>
        Además, para medir qué guías y enlaces oficiales resultan más útiles, podemos usar{" "}
        <strong>contadores agregados en servidor</strong>. Estos contadores funcionan con cero
        cookies y cero almacenamiento o lectura en tu dispositivo, y no registran direcciones IP ni
        identifican a personas.
      </p>

      <h2>4. Por qué no hay banner de cookies</h2>
      <p>
        La normativa española (art. 22.2 de la LSSI y la guía de cookies de la AEPD) exige pedir
        consentimiento únicamente para cookies o tecnologías de almacenamiento que no sean
        estrictamente necesarias para el servicio solicitado. La cookie de sesión de autenticación
        es técnica y necesaria cuando inicias sesión, por lo que está exenta. Si en algún momento
        añadiéramos cookies o tecnologías no esenciales, pediríamos tu consentimiento antes de
        activarlas y actualizaríamos esta página.
      </p>

      <h2>5. Almacenamiento local de tu navegador</h2>
      <p>
        Las funciones de IA guardan tu propia clave API en el almacenamiento local de tu navegador,
        nunca en nuestros servidores (ver{" "}
        <Link href="/legal/privacidad">política de privacidad</Link>
        ). Solo se guarda si tú decides introducirla y puedes borrarla en cualquier momento.
      </p>
      <p>
        Las herramientas de Path también guardan en el almacenamiento local de tu navegador tu
        progreso para que no lo pierdas al volver: tu perfil y sus versiones (Encaje), tus
        candidaturas, el historial de puntuaciones de la práctica (sin el texto de tus respuestas),
        la última revisión de CV si decides guardarla (nunca el archivo ni el texto del CV) y si
        cerraste el aviso informativo superior. Todo este almacenamiento es estrictamente necesario
        para las funciones que tú solicitas y no sale de tu dispositivo salvo lo que decidas
        sincronizar en tu cuenta al iniciar sesión.
      </p>

      <h2>6. Cómo borrar cookies y datos locales</h2>
      <p>
        Puedes cerrar sesión desde tu cuenta para eliminar la cookie de sesión, o borrar las cookies
        y los datos del sitio desde los ajustes de tu navegador. También puedes limpiar los datos
        guardados desde cada herramienta. Al borrar la cookie de sesión tendrás que volver a entrar
        con un nuevo enlace de acceso.
      </p>
    </>
  );
}

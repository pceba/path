import styles from "./promises.module.css";

/** What a visitor can count on. Each line restates something the site already does or says. */
const PROMISES = [
  { title: "Gratis", text: "Una guía abierta, sin publicidad encubierta." },
  {
    title: "Sin cuenta para empezar",
    text: "Lee, practica y prueba las herramientas. La cuenta es para guardar lo tuyo.",
  },
  {
    title: "Tu CV se queda contigo",
    text: "Encaje lo lee en tu navegador y no lo sube a ningún sitio.",
  },
  {
    title: "Cada dato, con su fuente",
    text: "Verás de dónde sale cada cosa y cuándo se revisó.",
  },
] as const;

/** The four promises, on the same route as the stages (`data-stop`, see `RouteTrail`). */
export function PromisesSection() {
  return (
    <section aria-labelledby="promesas-titulo">
      <h2 id="promesas-titulo" className="sr-only">
        Lo que puedes esperar de Path
      </h2>
      <ul className={styles.list}>
        {PROMISES.map((p) => (
          <li key={p.title} className={styles.item}>
            <h3 className={styles.title}>{p.title}</h3>
            <span className={styles.stop} data-stop="promise" aria-hidden="true" />
            <p className={styles.text}>{p.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

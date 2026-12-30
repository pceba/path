import styles from "./key-step.module.css";

/** AI Act art. 50 notice: in view while a tool that calls a model is used and next to its results. */
export function AiDisclosure() {
  return (
    <p className={styles.disclosure}>
      Estás hablando con una IA: responde el modelo de tu proveedor con tu clave. Puede equivocarse;
      contrasta lo importante.
    </p>
  );
}

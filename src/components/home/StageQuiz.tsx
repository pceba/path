"use client";

import { useState } from "react";
import styles from "./stages.module.css";

const ANSWERS = [
  {
    text: "Bajar los precios",
    right: false,
    why: "Todavía no. Antes de actuar hay que saber si el problema viene de los ingresos o de los costes.",
  },
  {
    text: "Separar ingresos y costes",
    right: true,
    why: "Eso es. Primero localizas dónde se pierde el margen y después propones.",
  },
  {
    text: "Cerrar los gimnasios pequeños",
    right: false,
    why: "Es una solución sin diagnóstico. Mira antes de dónde viene la caída: ingresos o costes.",
  },
] as const;

/** One case question to try on the spot. Nothing is stored. */
export function StageQuiz() {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className={`${styles.sheet} ${styles.quiz}`} role="group" aria-labelledby="quiz-pregunta">
      <p id="quiz-pregunta" className={styles.question}>
        Una cadena de gimnasios pierde margen desde hace un año. ¿Por dónde empezarías?
      </p>
      <div className={styles.answers}>
        {ANSWERS.map((a, i) => (
          <button
            key={a.text}
            type="button"
            className={styles.answer}
            aria-pressed={picked === i}
            data-right={(picked === i && a.right) || undefined}
            onClick={() => setPicked(i)}
          >
            {a.text}
          </button>
        ))}
      </div>
      <p className={styles.feedback} aria-live="polite">
        {picked === null ? "Elige una respuesta." : ANSWERS[picked]!.why}
      </p>
    </div>
  );
}

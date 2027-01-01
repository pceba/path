import Link from "next/link";
import { Tag } from "@/components/ui/Tag";
import type { Criterion } from "@/lib/practice/mode-meta";
import { practiceHref, QUESTION_TYPES, type ClientBankQuestion } from "@/lib/question-bank/helpers";
import { QuestionRehearsal } from "./QuestionRehearsal";
import styles from "./question-bank.module.css";

/**
 * One question with what a good answer covers. On screen the rubric is a list; in print it is a
 * checklist with a 1 to 5 box per criterion, and the «Practicar con IA» link disappears.
 */
export function QuestionBlock({
  q,
  n,
  rubric,
}: {
  q: ClientBankQuestion;
  n: number;
  rubric: readonly Criterion[];
}) {
  const type = QUESTION_TYPES.find((t) => t.id === q.type);
  return (
    <li id={q.id} className={styles.block}>
      <article aria-labelledby={`${q.id}-t`} className={styles.inner}>
        <div>
          <div className={styles.meta}>
            <Tag tone="accent">{type?.label}</Tag>
            {q.fictional ? <Tag tone="muted">Ejemplo inventado</Tag> : null}
          </div>
          <h3 className={styles.topic} id={`${q.id}-t`}>
            <span className={styles.num}>{n}.</span> {q.topic}
          </h3>
          <p className={styles.question}>{q.text}</p>

          <h4 className={styles.rubricTitle} id={`${q.id}-r`}>
            Qué cubre una buena respuesta
          </h4>
          <ul className={styles.rubric} aria-labelledby={`${q.id}-r`}>
            {rubric.map((c) => (
              <li key={c.id}>
                <span className={styles.criterion}>
                  <strong>{c.label}.</strong> {c.hint}
                </span>
                <span className={styles.score} aria-hidden="true">
                  / 5
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`${styles.actions} ${styles.noPrint}`}>
          <QuestionRehearsal
            questionId={q.id}
            rubric={rubric.map(({ id, label }) => ({ id, label }))}
          >
            <Link href={practiceHref(q)} className={styles.practiceLink}>
              Practicar con IA
              <span className="sr-only"> esta pregunta: {q.topic}</span>
            </Link>
          </QuestionRehearsal>
        </div>
      </article>
    </li>
  );
}

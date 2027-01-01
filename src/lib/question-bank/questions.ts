import type { IndustrySlug } from "../../../content/catalog-meta";
import { getMode, type Criterion } from "../practice/modes";
import {
  bankHref,
  countByType as countByTypeBase,
  filterQuestions as filterQuestionsBase,
  fold,
  hasOwnQuestions as hasOwnQuestionsBase,
  parseType,
  practiceHref,
  QUESTION_TYPES,
  type BankFilter,
  type ClientBankQuestion,
  type QuestionType,
} from "./helpers";
import { findQuestion, QUESTIONS, type BankQuestion } from "./question-data";

/**
 * The question bank: the questions the Práctica con IA interviewers ask, written as a list.
 *
 * Nothing here is a new claim. A question is either the opening of a practice demo
 * (`src/lib/practice/demo.ts`) or one of the topics the interview prompts name
 * (`src/lib/practice/prompts/*`), put as a question. There are no model answers: what "a good
 * answer covers" is the rubric the practice feedback already scores, read from `modes.ts`.
 * `questions.test.ts` checks that every question still matches its source, so the bank cannot
 * drift from the practice tool.
 *
 * Server/test entry point: client components should import `./helpers` or `./question-data`
 * instead so `modes.ts` (LLM system prompts) stays out of client bundles.
 */
export {
  bankHref,
  findQuestion,
  fold,
  parseType,
  practiceHref,
  QUESTION_TYPES,
  QUESTIONS,
  type BankFilter,
  type BankQuestion,
  type ClientBankQuestion,
  type QuestionType,
};

/** The rubric criteria that score a question: the ones its practice exercise gives feedback on. */
export function rubricOf(q: Pick<ClientBankQuestion, "mode">): readonly Criterion[] {
  return getMode(q.mode).rubric;
}

/** The questions that match every given filter. A question for any industry matches every industry. */
export function filterQuestions(
  filter: BankFilter,
  questions: readonly BankQuestion[] = QUESTIONS,
): BankQuestion[] {
  return filterQuestionsBase(filter, questions);
}

/** How many questions each type has under an industry filter (for the chip counts). */
export function countByType(
  industry?: IndustrySlug,
  questions: readonly ClientBankQuestion[] = QUESTIONS,
): Record<QuestionType, number> {
  return countByTypeBase(industry, questions);
}

/** True when `industry` has at least one question of its own (not just the any-industry ones). */
export function hasOwnQuestions(
  industry: IndustrySlug,
  questions: readonly ClientBankQuestion[] = QUESTIONS,
): boolean {
  return hasOwnQuestionsBase(industry, questions);
}

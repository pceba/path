"use client";

import { createContext } from "react";

/**
 * Callback provided by `QuestionBankInteractive` so `QuestionRehearsal` can notify
 * `useListRemovalFocus` right before un-bookmarking removes a card under the `Guardadas` filter.
 */
export const QuestionListUnbookmarkContext = createContext<((questionId: string) => void) | null>(
  null,
);

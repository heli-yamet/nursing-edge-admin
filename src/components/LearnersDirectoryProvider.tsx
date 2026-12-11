"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type SelectedLearnerContextValue = {
  selectedEmail: string | null;
  selectLearner: (email: string | null) => void;
};

const SelectedLearnerContext = createContext<SelectedLearnerContextValue | null>(
  null,
);

export function LearnersDirectoryProvider({ children }: { children: ReactNode }) {
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);

  const value = useMemo(
    () => ({
      selectedEmail,
      selectLearner: setSelectedEmail,
    }),
    [selectedEmail],
  );

  return (
    <SelectedLearnerContext.Provider value={value}>
      {children}
    </SelectedLearnerContext.Provider>
  );
}

export function useSelectedLearner(): SelectedLearnerContextValue {
  const context = useContext(SelectedLearnerContext);
  if (!context) {
    throw new Error(
      "useSelectedLearner must be used within LearnersDirectoryProvider",
    );
  }
  return context;
}
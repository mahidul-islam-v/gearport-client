"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";

const Feedback = createContext<(message: string, path: string) => void>(
  () => undefined,
);
const Notice = createContext<{ message: string; path: string } | null>(null);

export function WorkspaceFeedbackProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [notice, setNotice] = useState<{
    message: string;
    path: string;
  } | null>(null);
  return (
    <Feedback.Provider
      value={(message, path) =>
        setNotice({ message, path: path.split("?")[0] })
      }
    >
      <Notice.Provider value={notice}>{children}</Notice.Provider>
    </Feedback.Provider>
  );
}

export function useWorkspaceFeedback() {
  return useContext(Feedback);
}

export function WorkspaceFeedback() {
  const path = usePathname();
  const notice = useContext(Notice);
  const message = notice?.path === path ? notice.message : "";
  return (
    <p className={message ? "workspace-notice" : "sr-only"} role="status">
      {message}
    </p>
  );
}

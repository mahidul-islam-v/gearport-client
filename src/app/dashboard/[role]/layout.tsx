import type { ReactNode } from "react";

import { WorkspaceFeedbackProvider } from "@/components/workspace/feedback";

export default function Layout({ children }: { children: ReactNode }) {
  return <WorkspaceFeedbackProvider>{children}</WorkspaceFeedbackProvider>;
}

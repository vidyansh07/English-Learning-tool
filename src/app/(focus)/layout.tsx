import type { ReactNode } from "react";
import { FocusShell } from "@/components/shell/Shell";
export default function Layout({ children }: { children: ReactNode }) { return <FocusShell>{children}</FocusShell>; }

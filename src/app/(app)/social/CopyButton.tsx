"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";

export function CopyButton({ text, label = "Copy", disabled, size }: { text: string; label?: string; disabled?: boolean; size?: "small" }) {
  const [state, setState] = useState<"" | "done" | "failed">("");
  useEffect(() => { if (!state) return; const t = setTimeout(() => setState(""), 2200); return () => clearTimeout(t); }, [state]);
  const copy = () => navigator.clipboard.writeText(text).then(() => setState("done"), () => setState("failed"));
  return <span><Button colour={state === "done" ? "gum" : "quiet"} size={size} icon={state === "done" ? "check" : "copy"} disabled={disabled} onClick={copy}>{state === "done" ? "Copied" : label}</Button><span role="status" className={state === "failed" ? "muted small" : "sr"} style={state === "failed" ? { display: "block", marginTop: 8 } : undefined}>{state === "done" ? "Copied" : state === "failed" ? "Could not copy. Select the text and copy it by hand." : ""}</span></span>;
}

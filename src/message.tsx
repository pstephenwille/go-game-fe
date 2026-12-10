import type { ReactNode } from "react";

export function Message({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="text-lg">
      {children}
    </p>
  );
}

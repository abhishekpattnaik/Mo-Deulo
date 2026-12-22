import type { ReactNode } from "react";
import { TrustNav } from "@/features/trust/TrustNav";

export default function TrustLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <TrustNav />
      {children}
    </div>
  );
}

import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="authwrap"><div className="authbox"><div className="logo">◆ AdHub</div>{children}</div></div>;
}

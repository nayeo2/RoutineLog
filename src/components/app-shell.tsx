import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";

export function AppShell({ current, title, children }: { current: string; title: string; children: React.ReactNode }) {
  return <div className="app-frame"><header className="app-header"><Link className="wordmark" href="/home">ROUTINE.LOG</Link><span aria-hidden="true">◆</span></header><main className="main-content"><h1 className="screen-title">{title}</h1>{children}</main><BottomNav current={current} /></div>;
}

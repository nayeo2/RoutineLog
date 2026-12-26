import Link from "next/link";
import { PixelIcon } from "@/components/pixel-icon";

const items = [
  { href: "/home", label: "홈", icon: "home" as const },
  { href: "/calendar", label: "캘린더", icon: "calendar" as const },
  { href: "/profile", label: "내 정보", icon: "profile" as const },
];

export function BottomNav({ current }: { current: string }) {
  return <nav className="bottom-nav" aria-label="주요 메뉴">{items.map((item) => <Link className="nav-link" href={item.href} key={item.href} aria-current={current === item.href ? "page" : undefined}><PixelIcon name={item.icon} /><span>{item.label}</span></Link>)}</nav>;
}

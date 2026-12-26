import Link from "next/link";
import { PixelIcon } from "@/components/pixel-icon";

const items = [
  { href: "/", label: "다이어리", icon: "home" as const },
  { href: "/calendar", label: "달력", icon: "calendar" as const },
  { href: "/profile", label: "내 공간", icon: "profile" as const },
];

export function BottomNav({ current }: { current: string }) {
  return <nav className="mini-tabs" aria-label="미니홈 메뉴">{items.map((item) => <Link className="mini-tab" href={item.href} key={item.href} aria-current={current === item.href ? "page" : undefined}><PixelIcon name={item.icon} /><span>{item.label}</span></Link>)}</nav>;
}

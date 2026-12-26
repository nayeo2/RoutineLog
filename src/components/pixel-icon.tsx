import type { SVGProps } from "react";

type IconName = "home" | "calendar" | "profile" | "camera" | "play" | "repeat";

const paths: Record<IconName, string> = {
  home: "M2 10 12 2l10 8v11h-7v-7H9v7H2z",
  calendar: "M3 4h18v17H3z M7 2v5 M17 2v5 M3 9h18 M7 13h2 M12 13h2 M17 13h1 M7 17h2 M12 17h2",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M3 22c0-5 4-8 9-8s9 3 9 8z",
  camera: "M3 7h4l2-3h6l2 3h4v13H3z M12 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  play: "M5 3v18l15-9z",
  repeat: "M4 7V4h8v3 M12 4l3 3-3 3 M12 9v3H4V9 M4 12l-3-3 3-3",
};

export function PixelIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return <svg aria-hidden="true" className="pixel-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" shapeRendering="crispEdges" {...props}><path d={paths[name]} /></svg>;
}

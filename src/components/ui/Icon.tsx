export type IconName =
  | "laser" | "facial" | "skin" | "prp"
  | "pin" | "clock" | "phone" | "star" | "whatsapp" | "instagram"
  | "facebook" | "tiktok" | "youtube"
  | "arrow" | "chevron" | "menu" | "close" | "check" | "grid" | "play" | "pause" | "heart" | "share";

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
}

const paths: Record<IconName, React.ReactNode> = {
  laser: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" /></>,
  facial: <><path d="M12 3c4 0 7 3 7 7 0 5-3.2 11-7 11S5 15 5 10c0-4 3-7 7-7Z" /><path d="M9.5 10.5h.01M14.5 10.5h.01M9.8 14.5c1.4 1 3 1 4.4 0" /></>,
  skin: <><path d="M12 21c4.4 0 8-3.3 8-7.4C20 8 12 3 12 3S4 8 4 13.6C4 17.7 7.6 21 12 21Z" /><path d="M12 17a3.4 3.4 0 0 0 3.4-3.4" /></>,
  prp: <><path d="M14.5 3.5 20.5 9.5M17.5 6.5 9 15l-3.5 1 1-3.5L15 4.1a1.8 1.8 0 0 1 2.5 2.4Z" /><path d="M4 20h8" /></>,
  pin: <><path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z" /><circle cx="12" cy="10" r="2.6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5.2l3.2 2" /></>,
  phone: <path d="M6.6 3h3l1.5 4-2 1.4a12 12 0 0 0 5.5 5.5l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.2 2 2 0 0 1 6.6 3Z" />,
  star: <path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8Z" />,
  whatsapp: <path d="M3.5 20.5 5 16.4A8 8 0 1 1 8 19.3l-4.5 1.2Zm6-9.6c.3 1.5 2.1 3.3 3.6 3.6.5.1 1.2.1 1.6-.4l.5-.7-2-1-.6.7a5.6 5.6 0 0 1-2-2l.7-.6-1-2-.7.5c-.5.4-.5 1.1-.4 1.6Z" />,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="3.8" /><circle cx="16.8" cy="7.2" r="1" fill="currentColor" stroke="none" /></>,
  facebook: <path d="M14 21v-8h3l.5-3H14V7.7c0-1 .5-1.7 1.7-1.7H18V3.2a18 18 0 0 0-2.5-.2C12.6 3 11 4.8 11 7.5V10H8v3h3v8" />,
  tiktok: <path d="M14 3v12.5a4.5 4.5 0 1 1-4.5-4.5H11m3-8c.6 3.7 2.8 5.5 6.2 5.5v3.1c-2.5 0-4.5-.8-6.2-2" />,
  youtube: <><rect x="3" y="5.5" width="18" height="13" rx="4"/><path d="m10 9 5 3-5 3Z"/></>,
  arrow: <path d="M4 12h15m-5.5-5.5L19 12l-5.5 5.5" />,
  chevron: <path d="m7 10 5 5 5-5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  heart: <path d="M20 9c0-2.4-1.8-4-4-4-1.6 0-3 1-4 2.2C11 6 9.6 5 8 5 5.8 5 4 6.6 4 9c0 4.2 4.7 7.7 8 10 3.3-2.3 8-5.8 8-10Z" />,
  share: <path d="M12 16V3m-4 4 4-4 4 4m-9 3H5v11h14V10h-2" />,
  play: <path d="M9 6.5v11l9-5.5Z" />,
  pause: <path d="M9 6v12m6-12v12" />,
};

export default function Icon({ name, size = 20, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

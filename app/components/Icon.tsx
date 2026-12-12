type IconProps = {
  name: IconName;
  className?: string;
};

export type IconName =
  | "user"
  | "users"
  | "kelas"
  | "guru"
  | "book"
  | "edit"
  | "trash"
  | "plus"
  | "tugas"
  | "asesmen"
  | "nilai"
  | "eye"
  | "download"
  | "check"
  | "alert"
  | "play"
  | "link"
  | "file"
  | "upload"
  | "search"
  | "close"
  | "dots-vertical"
  | "dots-horizontal"
  | "menu"
  | "sun"
  | "moon"
  | "chevron-down"
  | "logout"
  | "camera";

const paths: Record<IconName, React.ReactNode> = {
  user: (
    <>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5.5 19.5c0-3.3 2.9-5.6 6.5-5.6s6.5 2.3 6.5 5.6" />
    </>
  ),

  users: (
    <>
      <circle cx="9.5" cy="8" r="3.2" />
      <path d="M3.5 19.5c0-3.1 2.7-5.3 6-5.3s6 2.2 6 5.3" />
      <path d="M16.5 5.4a3.2 3.2 0 0 1 0 6.2" />
      <path d="M18 14.6c2 .7 3.4 2.3 3.4 4.4" />
    </>
  ),

  kelas: (
    <>
      <path d="M3.5 8.6 12 4.3l8.5 4.3L12 12.9z" />
      <path d="M7 10.7v5.1c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-5.1" />
    </>
  ),

  guru: (
    <>
      <circle cx="12" cy="7.5" r="3.2" />
      <path d="M5.5 19.5c0-3.2 2.9-5.4 6.5-5.4s6.5 2.2 6.5 5.4" />
      <path d="M17.5 4.5h3v3" />
    </>
  ),

  book: (
    <>
      <path d="M4.5 5.2h5.3c1.2 0 2.2.9 2.2 2.1v11.5c0-1.2-1-2.1-2.2-2.1H4.5z" />
      <path d="M19.5 5.2h-5.3c-1.2 0-2.2.9-2.2 2.1v11.5c0-1.2 1-2.1 2.2-2.1h5.3z" />
    </>
  ),

  edit: (
    <>
      <path d="M12 20h8" />
      <path d="M16.5 3.5a1.8 1.8 0 0 1 2.6 2.6L8.5 16.7 4 18l1.3-4.5z" />
    </>
  ),

  trash: (
    <>
      <path d="M4.5 6.5h15" />
      <path d="M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7" />
      <path d="M6.5 6.5 7.4 19c.1.8.8 1.5 1.6 1.5h6c.8 0 1.5-.7 1.6-1.5l.9-12.5" />
    </>
  ),

  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),

  tugas: (
    <>
      <path d="M6.5 3.8h11c.8 0 1.5.7 1.5 1.5v13.4c0 .8-.7 1.5-1.5 1.5h-11c-.8 0-1.5-.7-1.5-1.5V5.3c0-.8.7-1.5 1.5-1.5z" />
      <path d="M9 8.5h6" />
      <path d="M9 12h6" />
      <path d="M9 15.5h3.5" />
    </>
  ),

  asesmen: (
    <>
      <path d="M8.5 4.2H7c-.8 0-1.5.7-1.5 1.5v13.1c0 .8.7 1.5 1.5 1.5h10c.8 0 1.5-.7 1.5-1.5V5.7c0-.8-.7-1.5-1.5-1.5h-1.5" />
      <rect x="8.5" y="2.8" width="7" height="3" rx="1" />
      <path d="m9 12.6 1.9 1.9 4-4" />
    </>
  ),

  nilai: (
    <>
      <path d="M4.5 5.5h15c.8 0 1.5.7 1.5 1.5v10c0 .8-.7 1.5-1.5 1.5h-15c-.8 0-1.5-.7-1.5-1.5V7c0-.8.7-1.5 1.5-1.5z" />
      <path d="m7.5 13.5 3-3 2.2 2.2 3.8-3.8" />
      <path d="M16.5 8.9h1.5v1.5" />
    </>
  ),

  eye: (
    <>
      <path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),

  download: (
    <>
      <path d="M12 3.5v11" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M4.5 19.5h15" />
    </>
  ),

  check: (
    <>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </>
  ),

  alert: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.8v4.7" />
      <path d="M12 16.1h.01" />
    </>
  ),

  play: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M10.2 8.6 15.5 12l-5.3 3.4z" />
    </>
  ),

  link: (
    <>
      <path d="M10 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1.2 1.2" />
      <path d="M14 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1.2-1.2" />
    </>
  ),

  file: (
    <>
      <path d="M13.5 3.5H7.5c-.8 0-1.5.7-1.5 1.5v14c0 .8.7 1.5 1.5 1.5h9c.8 0 1.5-.7 1.5-1.5V8z" />
      <path d="M13.5 3.5V8h4.5" />
    </>
  ),

  upload: (
    <>
      <path d="M12 16.5v-11" />
      <path d="m7.5 9.5 4.5-4.5 4.5 4.5" />
      <path d="M4.5 19.5h15" />
    </>
  ),

  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),

  close: (
    <>
      <path d="m6.5 6.5 11 11" />
      <path d="m17.5 6.5-11 11" />
    </>
  ),

  "dots-vertical": (
    <>
      <circle cx="12" cy="5" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="19" r="1.8" fill="currentColor" stroke="none" />
    </>
  ),

  "dots-horizontal": (
    <>
      <circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none" />
    </>
  ),

  menu: (
    <>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </>
  ),

  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2" />
      <path d="M12 19.3v2.2" />
      <path d="m4.9 4.9 1.6 1.6" />
      <path d="m17.5 17.5 1.6 1.6" />
      <path d="M2.5 12h2.2" />
      <path d="M19.3 12h2.2" />
      <path d="m4.9 19.1 1.6-1.6" />
      <path d="m17.5 6.5 1.6-1.6" />
    </>
  ),

  moon: (
    <>
      <path d="M20.2 14.5A8.2 8.2 0 0 1 9.5 3.8a8.5 8.5 0 1 0 10.7 10.7z" />
    </>
  ),

  "chevron-down": (
    <>
      <path d="m6 9 6 6 6-6" />
    </>
  ),

  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </>
  ),

  camera: (
    <>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3.2" />
    </>
  ),
};

export default function Icon({
  name,
  className,
}: IconProps) {
  return (
    <svg
      className={
        className ? `icon ${className}` : "icon"
      }
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

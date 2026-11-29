// Ruko's mark: the mascot's shield, face and eyes. Plain SVG: renders on the server, no JS.

export function LogoMark({ className = "size-8", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path d="M32 4c8 0 14 1.6 18.5 4.2 1.6.9 2.6 2.6 2.4 4.4L51 36c-1 9-9 17-19 23-10-6-18-14-19-23L11.1 12.6c-.2-1.8.8-3.5 2.4-4.4C18 5.6 24 4 32 4Z" fill="#C93A44" transform="translate(0 2)" />
      <path d="M32 4c8 0 14 1.6 18.5 4.2 1.6.9 2.6 2.6 2.4 4.4L51 36c-1 9-9 17-19 23-10-6-18-14-19-23L11.1 12.6c-.2-1.8.8-3.5 2.4-4.4C18 5.6 24 4 32 4Z" fill="#F2545B" />
      <rect x="17" y="17" width="30" height="21" rx="10.5" fill="#FFF4EC" />
      <ellipse cx="25.5" cy="26.5" rx="3" ry="3.8" fill="#1C1830" />
      <ellipse cx="38.5" cy="26.5" rx="3" ry="3.8" fill="#1C1830" />
      <circle cx="26.6" cy="25.2" r="1" fill="#fff" />
      <circle cx="39.6" cy="25.2" r="1" fill="#fff" />
      <path d="M29.5 32c1.4 1.4 3.6 1.4 5 0" stroke="#1C1830" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-heading text-xl font-extrabold tracking-tight ${className}`}>
      <LogoMark className="size-8" />
      Ruko
    </span>
  );
}

import { cn } from "@/lib/utils";

const LINKS = [
  {
    label: "Facebook",
    handle: "",
    href: "https://www.facebook.com/your-page",
    path: "M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95Z",
  },
  {
    label: "Website",
    handle: "prepsatsim.vercel.app",
    href: "https://prepsatsim-prepsatsim.vercel.app",
    path: "M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1ZM8 13h8v-2H8v2Zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5Z",
  },
] as const;

export function SocialLinks({ withHandles = false, className }: { withHandles?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {LINKS.map(({ label, handle, href, path }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label}: ${handle}`}
          title={`${label}: ${handle}`}
          className={cn(
            "flex items-center gap-2 rounded-full text-ink-2 transition hover:bg-canvas hover:text-ink",
            withHandles ? "px-3 py-1.5 ring-1 ring-line" : "size-9 justify-center",
          )}
        >
          <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="currentColor" aria-hidden>
            <path d={path} />
          </svg>
          {withHandles && <span className="text-sm font-medium">{handle}</span>}
        </a>
      ))}
    </div>
  );
}
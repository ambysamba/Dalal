"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  chat: <path d="M4 5h16v11H8l-4 4z" />,
  quiz: <path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7V14M12 18h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />,
  sons: <path d="M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />,
  suivi: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  urgence: <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />,
};

const LINKS = [
  { href: "/", label: "Accueil", icon: I.home },
  { href: "/chat", label: "Parler", icon: I.chat },
  { href: "/quiz", label: "Quiz", icon: I.quiz },
  { href: "/sons", label: "Sons", icon: I.sons },
  { href: "/suivi", label: "Suivi", icon: I.suivi },
  { href: "/urgences", label: "Urgence", icon: I.urgence },
];

export default function BottomNav() {
  const path = usePathname();
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {l.icon}
            </svg>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

"use client";

import { useEffect, useState } from "react";

const links = [
  ["#como-funciona", "Cómo funciona"],
  ["#partes", "Partes"],
  ["#proceso", "Proceso"],
  ["#comparacion", "Comparación"],
  ["#equipo", "Equipo"],
];

export default function Nav() {
  const [solido, setSolido] = useState(false);
  useEffect(() => {
    const f = () => setSolido(window.scrollY > 40);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        solido ? "border-b border-tinta/15 bg-papel/85 backdrop-blur-md" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-10">
        <a href="#inicio" className="flex items-center gap-2 text-tinta">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M12 2.5C12 2.5 5 10.5 5 15.2a7 7 0 0 0 14 0c0-4.7-7-12.7-7-12.7Z" fill="#2c6e9e" />
            <path d="M8.8 15.6a3.2 3.2 0 0 0 3.2 3.1" stroke="#f3ead7" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <span className="font-mano text-2xl leading-none font-bold">filtro de emergencia</span>
        </a>
        <ul className="hidden items-center gap-7 text-sm font-medium text-tinta-2 md:flex">
          {links.map(([h, t]) => (
            <li key={h}>
              <a href={h} className="transition hover:text-rojo">
                {t}
              </a>
            </li>
          ))}
        </ul>
        <a
          href="/planos/planos-filtro-grupo4.pdf"
          target="_blank"
          className="rounded-full border-2 border-tinta bg-amarillo px-4 py-1.5 text-xs font-bold text-tinta shadow-[3px_3px_0_#211b14] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#211b14]"
        >
          Planos PDF
        </a>
      </nav>
    </header>
  );
}

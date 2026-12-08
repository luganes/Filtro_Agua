import type { ReactNode } from "react";

// Detalles "hechos a mano": flechas, subrayados, círculos y la cinta que corre.

export function Flecha({ className = "", curva = 1 }: { className?: string; curva?: number }) {
  return (
    <svg viewBox="0 0 120 60" fill="none" className={className} aria-hidden>
      <path
        d={`M4 ${30 - 18 * curva} C 40 ${4 - 10 * curva}, 80 ${10 + 30 * curva}, 112 36`}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M98 26 L113 37 L97 45" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Subrayado({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 18" preserveAspectRatio="none" fill="none" className={className} aria-hidden>
      <path d="M3 12 C 60 4, 140 3, 200 8 S 280 14, 297 6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Circulo({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 60 60" className="absolute inset-0 h-full w-full text-rojo" fill="none" aria-hidden>
        <path
          d="M30 4 C 48 3, 57 16, 56 30 C 55 47, 42 57, 28 56 C 13 55, 3 44, 4 29 C 5 15, 16 6, 33 5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}

export function Marquesina({ frases }: { frases: string[] }) {
  const fila = [...frases, ...frases];
  return (
    <div className="relative -rotate-1 overflow-hidden border-y-2 border-tinta bg-verde py-3 text-papel">
      <div className="marquesina-pista flex w-max gap-10 whitespace-nowrap">
        {[...fila, ...fila].map((f, i) => (
          <span key={i} className="font-display flex items-center gap-10 text-2xl italic md:text-3xl">
            {f}
            <span className="text-amarillo not-italic">✺</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Fecha({ texto, className = "" }: { texto: string; className?: string }) {
  return <span className={`fecha pointer-events-none text-xl md:text-2xl ${className}`}>{texto}</span>;
}

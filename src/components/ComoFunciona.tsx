"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { pasos } from "@/lib/datos";
import { Fecha, Subrayado } from "./Detalles";

const EscenaFiltro = dynamic(() => import("./three/EscenaFiltro"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-[#e7dcc6]" />,
});

export default function ComoFunciona() {
  const [activo, setActivo] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) setActivo(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const paso = pasos[activo];
  const total = String(pasos.length).padStart(2, "0");

  return (
    <section id="como-funciona" className="relative mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
      <div className="mb-14 max-w-3xl">
        <p className="font-mano mb-2 text-3xl text-rojo">cómo funciona</p>
        <h2 className="font-display text-5xl leading-[0.95] font-medium md:text-7xl">
          Dos cámaras, cinco capas y{" "}
          <span className="relative inline-block italic">
            pura gravedad
            <Subrayado className="absolute -bottom-2 left-0 h-3 w-full text-verde-2" />
          </span>
          .
        </h2>
        <p className="mt-6 max-w-xl text-lg text-tinta-2">
          Sin bomba y sin electricidad. Baja despacio: cada foto ilumina en naranja la parte que está trabajando.
        </p>
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_1.15fr] lg:gap-14">
        {/* foto fija con el filtro en corte */}
        <div className="sticky top-16 z-10 order-first mb-8 lg:top-[11vh] lg:order-last lg:mb-0 lg:self-start">
          <div className="foto foto-sm md:p-3 md:pb-11 lg:-rotate-1">
            <span className="cinta -top-3 left-1/2 -translate-x-1/2 rotate-2" />
            <div className="relative h-[42vh] w-full overflow-hidden lg:h-[70vh]">
              <EscenaFiltro foco={paso.foco} parte={paso.parte} />
              <Fecha texto={`FOTO ${String(activo + 1).padStart(2, "0")}/${total}`} className="absolute top-3 right-4" />
              <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full border-2 border-tinta bg-papel px-3 py-1 text-sm font-bold">
                {paso.num ? (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-naranja text-xs">{paso.num}</span>
                ) : null}
                {paso.titulo}
              </div>
            </div>
            <p className="font-mano absolute inset-x-4 bottom-1.5 hidden truncate text-2xl text-tinta-2 md:block">
              vista en sección A-A, como en el plano
            </p>
          </div>
        </div>

        {/* tira de película con los pasos */}
        <div className="pelicula rounded-md px-8 py-[30vh] md:px-10 lg:py-[34vh]">
          {pasos.map((p, i) => (
            <div
              key={i}
              data-i={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className="flex min-h-[50vh] items-center py-6 lg:min-h-[62vh]"
            >
              <div
                className={`w-full rounded-sm border p-6 transition-all duration-500 md:p-8 ${
                  i === activo
                    ? "border-naranja/70 bg-[#2b231b] text-papel shadow-[0_0_0_1px_rgba(255,138,31,0.3),0_0_40px_-10px_rgba(255,138,31,0.5)]"
                    : "border-papel/10 bg-[#241d16] text-papel/45"
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="fecha text-xl">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[11px] tracking-[0.25em] text-papel/50 uppercase">
                    {p.num ? `Componente ${p.num}` : "Flujo"}
                  </span>
                </div>
                <h3 className="font-display text-3xl font-medium md:text-4xl">{p.titulo}</h3>
                <p className="mt-3 text-base leading-relaxed text-papel/80">{p.texto}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative mx-auto mt-16 max-w-xl rotate-[-1.2deg] bg-amarillo/90 p-6 shadow-[0_14px_30px_-14px_rgba(60,40,20,0.5)]">
        <span className="cinta -top-3 left-6 -rotate-3" />
        <p className="font-mano text-3xl leading-tight text-tinta">ojo:</p>
        <p className="mt-1 text-tinta">
          El filtro está pensado para usos que no sean beber: limpiar, lavar, la higiene y regar las plantas. Pa&apos;
          tomarla, el agua tiene que hervirse o desinfectarse aparte.
        </p>
      </div>
    </section>
  );
}

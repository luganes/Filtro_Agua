import Image from "next/image";
import type { ReactNode } from "react";
import Reveal from "./Reveal";
import { Circulo, Fecha, Flecha, Subrayado } from "./Detalles";
import { comparacion, componentes, equipo, problema, proceso, specs } from "@/lib/datos";

function Titulo({ mano, children, className = "" }: { mano: string; children: ReactNode; className?: string }) {
  return (
    <Reveal className={`max-w-3xl ${className}`}>
      <p className="font-mano mb-2 text-3xl text-rojo">{mano}</p>
      <h2 className="font-display text-5xl leading-[0.95] font-medium md:text-7xl">{children}</h2>
    </Reveal>
  );
}

// ------------------------------------------------------------ el problema
const NOTAS = [
  { bg: "bg-[#f7e7a4]", rot: "-rotate-2" },
  { bg: "bg-rosa/80", rot: "rotate-1" },
  { bg: "bg-cielo/80", rot: "-rotate-1" },
];

export function Problema() {
  return (
    <section id="problema" className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
      <Titulo mano="el problema">
        Después del huracán, la pluma se seca.{" "}
        <span className="relative inline-block italic text-azul">
          La lluvia no.
          <Subrayado className="absolute -bottom-2 left-0 h-3 w-full text-naranja" />
        </span>
      </Titulo>
      <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
        {problema.map((p, i) => (
          <Reveal key={p.titulo} delay={i * 0.12}>
            <div
              className={`relative h-full ${NOTAS[i].bg} ${NOTAS[i].rot} p-7 shadow-[0_18px_30px_-18px_rgba(60,40,20,0.6)] transition duration-300 hover:rotate-0`}
            >
              <span className="cinta -top-3 left-1/2 -translate-x-1/2 rotate-2" />
              <span className="font-mano text-6xl leading-none text-tinta/80">{i + 1}.</span>
              <h3 className="font-display mt-3 text-2xl font-semibold">{p.titulo}</h3>
              <p className="mt-3 leading-relaxed text-tinta/80">{p.texto}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.2}>
        <p className="font-display mx-auto mt-20 max-w-4xl text-center text-3xl leading-snug md:text-4xl">
          La meta: un filtro <em className="text-verde">imprimible en 3D</em> que recoja el agua del techo y la limpie
          pa&apos; limpiar, lavar y regar, sobre todo en temporada de huracanes.
        </p>
      </Reveal>
    </section>
  );
}

// ------------------------------------------------------------ partes + ficha técnica
export function Partes() {
  return (
    <section id="partes" className="relative border-y-2 border-tinta bg-papel-2">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
        <Titulo mano="las partes">Ocho piezas, una sola unidad.</Titulo>

        <div className="mt-16 grid gap-16 lg:grid-cols-[1.1fr_1fr] lg:items-start">
          <Reveal>
            <div className="foto -rotate-1">
              <span className="cinta -top-3 left-10 -rotate-6" />
              <span className="cinta -top-3 right-10 rotate-6" />
              <Image
                src="/planos/seccion.webp"
                alt="Vista en sección A-A del filtro con sus 8 componentes numerados"
                width={1870}
                height={1445}
                className="h-auto w-full"
              />
              <p className="font-mano absolute inset-x-4 bottom-2 text-2xl text-tinta-2">
                sección A-A · los números son los mismos de acá →
              </p>
            </div>
          </Reveal>

          <ol className="space-y-5">
            {componentes.map((c, i) => (
              <li key={c.num} className="border-b border-dashed border-tinta/25 pb-5">
                <Reveal delay={(i % 4) * 0.06} className="flex items-start gap-5">
                  <Circulo className="h-12 w-12 shrink-0">
                    <span className="font-mano text-3xl font-bold text-rojo">{c.num}</span>
                  </Circulo>
                  <div>
                    <h3 className="font-display text-2xl font-semibold">{c.nombre}</h3>
                    <p className="mt-1 text-tinta-2">{c.detalle}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>

        {/* ficha técnica en forma de recibo */}
        <Reveal className="mt-24 flex justify-center">
          <div className="recibo w-full max-w-md rotate-1 px-8 pt-8 pb-12 font-mono text-sm text-tinta shadow-[0_20px_40px_-20px_rgba(60,40,20,0.5)]">
            <p className="text-center text-xs tracking-[0.3em]">*** FICHA TÉCNICA ***</p>
            <p className="mt-1 text-center text-xs text-tinta-2">FILTRO DE EMERGENCIA · GRUPO 4</p>
            <div className="my-4 border-t-2 border-dashed border-tinta/40" />
            {specs.map((s) => (
              <div key={s.label} className="flex items-baseline justify-between gap-4 py-1.5">
                <span className="uppercase">{s.label}</span>
                <span className="flex-1 translate-y-[-3px] border-b border-dotted border-tinta/40" />
                <span className="font-bold">
                  {s.valor}
                  {s.unidad ? ` ${s.unidad}` : ""}
                </span>
              </div>
            ))}
            <div className="my-4 border-t-2 border-dashed border-tinta/40" />
            <div className="flex justify-between text-base font-bold">
              <span>BOMBA / ELECTRICIDAD</span>
              <span>$0.00</span>
            </div>
            <p className="mt-6 text-center text-xs tracking-widest">¡GRACIAS POR SU LLUVIA!</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ------------------------------------------------------------ proceso de diseño
const COLORES_PROCESO = ["bg-verde", "bg-rojo", "bg-azul", "bg-naranja"];

export function Proceso() {
  return (
    <section id="proceso" className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
      <Titulo mano="el proceso">De tres bocetos a un plano acotado.</Titulo>
      <div className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {proceso.map((p, i) => (
          <Reveal key={p.fase} delay={i * 0.1}>
            <div className={`foto foto-sm ${i % 2 ? "rotate-2" : "-rotate-2"} transition duration-300 hover:rotate-0`}>
              <div className={`relative flex aspect-square flex-col justify-between ${COLORES_PROCESO[i]} p-5 text-papel`}>
                <span className="font-display text-7xl leading-none font-semibold italic opacity-90">{i + 1}</span>
                <span className="font-display text-3xl leading-tight font-medium">{p.titulo}</span>
                <Fecha texto={`FASE ${i + 1}`} className="absolute right-3 bottom-2 text-lg" />
              </div>
              <p className="font-mano absolute inset-x-2 bottom-0.5 text-center text-2xl text-tinta-2">{p.fase.toLowerCase()}</p>
            </div>
            <p className="mt-5 px-1 leading-relaxed text-tinta-2">{p.texto}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// ------------------------------------------------------------ planos
export function Planos() {
  return (
    <section id="planos" className="mx-auto max-w-7xl px-5 pb-24 md:px-10 md:pb-32">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Titulo mano="los planos">Hecho en AutoCAD, a escala 1:6.</Titulo>
        <Reveal>
          <a
            href="/planos/planos-filtro-grupo4.pdf"
            target="_blank"
            className="inline-block rounded-full border-2 border-tinta bg-amarillo px-7 py-3.5 text-sm font-bold shadow-[4px_4px_0_#211b14] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#211b14]"
          >
            Descargar planos (PDF)
          </a>
        </Reveal>
      </div>
      <Reveal delay={0.1}>
        <a href="/planos/vistas.webp" target="_blank" className="foto mt-14 block rotate-[0.6deg] transition hover:rotate-0">
          <span className="cinta -top-3 left-12 -rotate-3" />
          <span className="cinta -top-3 right-16 rotate-6" />
          <Image
            src="/planos/vistas.webp"
            alt="Vistas acotadas del filtro: superior, frontal, lateral derecha e isométricas"
            width={1870}
            height={1445}
            className="h-auto w-full"
          />
          <span className="font-mano absolute inset-x-4 bottom-2 text-2xl text-tinta-2">
            vistas superior, frontal y lateral · todo en pulgadas · toca pa&apos; verla en grande
          </span>
        </a>
      </Reveal>
    </section>
  );
}

// ------------------------------------------------------------ comparación
export function Comparacion() {
  return (
    <section id="comparacion" className="border-y-2 border-tinta bg-papel-2">
      <div className="mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32">
        <Titulo mano="la comparación">Lo que otros hacen por partes, en una sola pieza.</Titulo>
        <Reveal delay={0.1}>
          <div className="libreta relative mt-14 rotate-[-0.4deg] py-8 pr-6 pl-16 shadow-[0_20px_40px_-20px_rgba(60,40,20,0.45)] md:pr-10 md:pl-20">
            <span className="cinta -top-3 left-1/3 rotate-2" />
            <div className="hidden grid-cols-[1.1fr_1.5fr_1.5fr] gap-6 pb-3 text-xs font-bold tracking-[0.2em] text-azul uppercase md:grid">
              <span>Solución</span>
              <span>Qué hace</span>
              <span>Limitación</span>
            </div>
            {comparacion.map((c) => (
              <div
                key={c.nombre}
                className={`grid gap-1 py-[9px] md:grid-cols-[1.1fr_1.5fr_1.5fr] md:gap-6 ${c.nuestro ? "relative" : ""}`}
              >
                <span className={c.nuestro ? "font-mano text-3xl leading-none font-bold text-rojo" : "font-semibold"}>
                  {c.nombre}
                </span>
                <span className="text-tinta-2">{c.hace}</span>
                <span className="text-tinta-2">{c.limite}</span>
                {c.nuestro && (
                  <span className="pointer-events-none absolute -top-10 right-0 hidden items-center gap-1 text-rojo lg:flex">
                    <span className="font-mano rotate-3 text-2xl">¡este!</span>
                    <Flecha className="h-10 w-16 rotate-[40deg]" curva={0.4} />
                  </span>
                )}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ------------------------------------------------------------ equipo + pie
const MONO = ["bg-rosa", "bg-cielo", "bg-amarillo"];

export function Equipo() {
  return (
    <footer id="equipo" className="relative bg-verde text-papel">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
        <Reveal>
          <p className="font-mano mb-2 text-3xl text-amarillo">el equipo</p>
          <h2 className="font-display text-5xl leading-[0.95] font-medium md:text-7xl">Grupo 4.</h2>
        </Reveal>
        <div className="mt-14 grid gap-10 sm:grid-cols-3">
          {equipo.map((n, i) => (
            <Reveal key={n} delay={i * 0.1}>
              <div className={`foto foto-sm text-tinta ${["-rotate-3", "rotate-2", "-rotate-1"][i]}`}>
                <div className={`flex aspect-[4/5] items-center justify-center ${MONO[i]}`}>
                  <span className="font-display text-8xl font-semibold italic opacity-80">
                    {n
                      .split(" ")
                      .filter((w) => /^[A-ZÁÉÍÓÚÑ]/.test(w) && !w.endsWith("."))
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </span>
                </div>
                <p className="font-mano absolute inset-x-2 bottom-0.5 truncate text-center text-2xl">{n}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-24 text-center">
          <p className="font-display text-4xl italic md:text-6xl">Esta vez sí tiramos fotos.</p>
          <p className="font-mano mt-3 text-2xl text-amarillo">de cada capa, de cada plano, de cada boceto</p>
        </Reveal>

        <div className="mt-20 flex flex-col justify-between gap-3 border-t border-papel/25 pt-8 text-sm text-papel/70 md:flex-row">
          <p>INGE 3011 – Gráfica de Ingeniería 1 · Prof. Aidcer L. Vidot-Vega</p>
          <p>Puerto Rico · diciembre 2026</p>
        </div>
      </div>
    </footer>
  );
}

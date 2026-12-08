"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { motion } from "motion/react";
import type { Vista } from "./three/EscenaCasa";
import { Fecha, Flecha, Subrayado } from "./Detalles";

const EscenaCasa = dynamic(() => import("./three/EscenaCasa"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#b6c2c9]">
      <span className="font-mano animate-pulse text-2xl text-tinta/70">revelando la foto…</span>
    </div>
  ),
});

const entrar = (d: number) => ({
  initial: { opacity: 0, y: 26 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, delay: d, ease: [0.22, 1, 0.36, 1] as const },
});

export default function Hero() {
  const [vista, setVista] = useState<Vista>("casa");

  return (
    <section id="inicio" className="relative overflow-hidden pt-24 pb-16 md:pt-28 md:pb-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 md:px-10 lg:grid-cols-[0.85fr_1.35fr] lg:gap-14">
        {/* ---------- texto ---------- */}
        <div className="relative z-10">
          <motion.div {...entrar(0.1)} className="mb-6 flex flex-wrap items-center gap-3">
            <span className="sello -rotate-3 text-rojo">INGE 3011 · Grupo 4</span>
            <span className="sello rotate-2 text-verde">Hecho en Puerto Rico</span>
          </motion.div>

          <motion.h1
            {...entrar(0.25)}
            className="font-display text-[3.4rem] leading-[0.92] font-medium text-tinta sm:text-7xl xl:text-[5.6rem]"
          >
            Cuando se va el agua,{" "}
            <span className="relative inline-block italic text-azul">
              el techo
              <Subrayado className="absolute -bottom-2 left-0 h-3 w-full text-naranja" />
            </span>{" "}
            la trae.
          </motion.h1>

          <motion.p {...entrar(0.4)} className="mt-7 max-w-md text-lg leading-relaxed text-tinta-2">
            Un filtro de bajo costo, impreso en 3D, que se conecta al bajante de la casa y limpia el agua de lluvia
            por capas, pa&apos; cuando el huracán deja la pluma seca.
          </motion.p>

          <motion.div {...entrar(0.55)} className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href="#como-funciona"
              className="rounded-full border-2 border-tinta bg-rojo px-7 py-3.5 text-sm font-bold text-papel shadow-[4px_4px_0_#211b14] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#211b14]"
            >
              Ver cómo funciona
            </a>
            <span className="font-mano text-2xl text-tinta-2">o baja despacio ↓</span>
          </motion.div>
        </div>

        {/* ---------- la "foto" con la escena 3D ---------- */}
        <motion.div
          initial={{ opacity: 0, rotate: 4, y: 40 }}
          animate={{ opacity: 1, rotate: 1.4, y: 0 }}
          transition={{ duration: 1.1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div className="foto">
            <span className="cinta -top-3 left-8 -rotate-6" />
            <span className="cinta -top-3 right-10 rotate-3" />
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#b6c2c9]">
              <EscenaCasa vista={vista} />
              <Fecha texto="'26 12 09" className="absolute right-4 bottom-3" />
            </div>
            <div className="absolute inset-x-3 bottom-0 flex h-[46px] items-center justify-between gap-3">
              <span className="font-mano truncate text-xl text-tinta-2 md:text-2xl">
                {vista === "casa" ? "la casita, lloviendo. el filtro está en la esquina →" : "el filtro, cortado a la mitad (sección A-A)"}
              </span>
              <div className="flex shrink-0 gap-1.5">
                {(["casa", "filtro"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setVista(v)}
                    className={`rounded-full border-2 border-tinta px-3 py-1 text-xs font-bold transition ${
                      vista === v ? "bg-tinta text-papel" : "bg-papel text-tinta hover:bg-amarillo"
                    }`}
                  >
                    {v === "casa" ? "Casa" : "Filtro"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute -bottom-14 -left-4 hidden items-start gap-1 text-rojo lg:flex">
            <Flecha className="h-12 w-24 -scale-y-100 rotate-[-20deg]" curva={0.6} />
            <span className="font-mano mt-6 -rotate-3 text-2xl">dale a &quot;Filtro&quot; pa&apos; verlo por dentro</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

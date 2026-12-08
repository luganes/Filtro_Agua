"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import type { Modo, Version } from "./three/Escena";

const Escena = dynamic(() => import("./three/Escena"), { ssr: false });

export default function Experiencia() {
  const [modo, setModo] = useState<Modo>("casa");
  const [sel, setSel] = useState<Version>("original");

  // doble clic en un filtro: casa -> funcionando -> piezas -> casa
  const dobleClick = useCallback(
    (v: Version) => {
      if (modo === "casa" || v !== sel) {
        setSel(v);
        setModo("filtro");
      } else if (modo === "filtro") setModo("despiece");
      else setModo("casa");
    },
    [modo, sel],
  );

  const botones: { nombre: string; activo: boolean; accion: () => void }[] = [
    { nombre: "Casa", activo: modo === "casa", accion: () => setModo("casa") },
    {
      nombre: "Original",
      activo: modo === "filtro" && sel === "original",
      accion: () => {
        setSel("original");
        setModo("filtro");
      },
    },
    {
      nombre: "Accesorios",
      activo: modo === "filtro" && sel === "accesorios",
      accion: () => {
        setSel("accesorios");
        setModo("filtro");
      },
    },
    { nombre: "Piezas", activo: modo === "despiece", accion: () => setModo("despiece") },
  ];

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#b9c6cf]">
      <div className="absolute inset-0">
        <Escena modo={modo} sel={sel} onDobleClick={dobleClick} />
      </div>

      <nav className="absolute inset-x-0 bottom-6 flex justify-center gap-2 px-3 md:bottom-8">
        {botones.map((b) => (
          <button
            key={b.nombre}
            onClick={b.accion}
            className={`rounded-full bg-[#1f4a2c] px-4 py-2 text-sm font-medium text-[#eef3e6] transition-opacity duration-300 md:px-5 md:text-[15px] ${
              b.activo ? "opacity-100" : "opacity-45 hover:opacity-75"
            }`}
          >
            {b.nombre}
          </button>
        ))}
      </nav>
    </main>
  );
}

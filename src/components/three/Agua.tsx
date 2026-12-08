"use client";

// Partículas de agua recorriendo el filtro (unidades en pulgadas, mismo origen que <Filtro/>).
// El color pasa de turbio a azul a medida que atraviesa las capas.

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

type V3 = [number, number, number];

type Props = {
  /** puntos ANTES de entrar a la cámara 1 (bajante, techo…) */
  entrada: V3[];
  /** hasta dónde baja el agua después de la salida */
  fondo?: number;
  cantidad?: number;
  velocidad?: number; // pulgadas por segundo
  tamano?: number;
  /** con el filtro en corte, las gotas van solo en la mitad de atrás */
  soloAtras?: boolean;
};

const TURBIA = new THREE.Color("#a1834f");
const LIMPIA = new THREE.Color("#7fdcff");

function rnd(seed: number) {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

export function Agua({ entrada, fondo = -4, cantidad = 220, velocidad = 14, tamano = 0.32, soloAtras = false }: Props) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const refLodo = useRef<THREE.InstancedMesh>(null);

  const { curva, largo, curvaLodo, largoLodo } = useMemo(() => {
    const pts: V3[] = [
      ...entrada,
      [0, 28.8, 0],
      [0, 24, 0],
      [0.2, 22.2, 0],
      [1.0, 21.8, 0],
      [1.6, 21.6, 0],
      [7.2, 18.37, 0],
      [8, 17.6, 0],
      [8, 16, 0],
      [8.9, 14.5, 0],
      [7.2, 12.5, 0],
      [8.8, 10.5, 0],
      [7.3, 8.5, 0],
      [8.6, 6.5, 0],
      [8, 4.5, 0],
      [8, 1, 0],
      [8, fondo, 0],
    ];
    const curva = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(...p)),
      false,
      "centripetal",
    );
    const curvaLodo = new THREE.CatmullRomCurve3(
      [...entrada, [0, 28.8, 0] as V3, [0, 22, 0] as V3, [0, 14, 0] as V3, [0, 8.6, 0] as V3].map(
        (p) => new THREE.Vector3(...p),
      ),
      false,
      "centripetal",
    );
    return { curva, largo: curva.getLength(), curvaLodo, largoLodo: curvaLodo.getLength() };
  }, [entrada, fondo]);

  const tmp = useMemo(
    () => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), c: new THREE.Color(), q: new THREE.Quaternion(), s: new THREE.Vector3() }),
    [],
  );
  const t = useRef(0);
  const cantLodo = Math.round(cantidad / 5);

  useFrame((_, dt) => {
    t.current += Math.min(dt, 0.05);
    const mesh = ref.current;
    if (mesh) {
      for (let i = 0; i < cantidad; i++) {
        const u = (t.current * velocidad / largo + i / cantidad + rnd(i) * 0.01) % 1;
        curva.getPointAt(u, tmp.p);
        // ancho disponible según dónde está la gota
        const { x, y } = tmp.p;
        let ancho = 0.25;
        if (Math.abs(x) < 0.5 && y > 11 && y < 23.5) ancho = 1.6;
        else if (Math.abs(x - 8) < 1.5 && y > 5 && y < 15.2) ancho = 3.1;
        else if (Math.abs(x - 8) < 1.5 && y > 1 && y <= 5) ancho = 0.25 + ((y - 1) / 4) * 2.6;
        const a = rnd(i + 3) * Math.PI * 2;
        const r = Math.sqrt(rnd(i + 9)) * ancho;
        tmp.p.x += Math.cos(a) * r;
        tmp.p.z += Math.sin(a) * r;
        if (soloAtras && tmp.p.z > -0.3) tmp.p.z = -0.3 - Math.abs(tmp.p.z);
        // suciedad: turbia hasta la malla, se aclara por capas
        let sucio = 1;
        if (x > 5) sucio = y > 15 ? 0.9 : y > 5 ? ((y - 5) / 10) * 0.85 : 0;
        tmp.c.copy(LIMPIA).lerp(TURBIA, sucio);
        const s = tamano * (0.75 + rnd(i + 5) * 0.5);
        tmp.s.setScalar(s);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        mesh.setMatrixAt(i, tmp.m);
        mesh.setColorAt(i, tmp.c);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    const lodo = refLodo.current;
    if (lodo) {
      for (let i = 0; i < cantLodo; i++) {
        const u = (t.current * velocidad * 0.8 / largoLodo + i / cantLodo) % 1;
        curvaLodo.getPointAt(u, tmp.p);
        const a = rnd(i + 31) * Math.PI * 2;
        const r = Math.sqrt(rnd(i + 17)) * (tmp.p.y < 23 ? 1.2 : 0.2);
        tmp.p.x += Math.cos(a) * r;
        tmp.p.z += Math.sin(a) * r;
        if (soloAtras && tmp.p.z > -0.3) tmp.p.z = -0.3 - Math.abs(tmp.p.z);
        const s = tamano * 0.9 * (u > 0.85 ? Math.max(0, (1 - u) / 0.15) : 1);
        tmp.s.setScalar(s);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        lodo.setMatrixAt(i, tmp.m);
      }
      lodo.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, cantidad]} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial roughness={0.1} metalness={0} emissive="#1b6f99" emissiveIntensity={0.25} />
      </instancedMesh>
      <instancedMesh ref={refLodo} args={[undefined, undefined, cantLodo]} frustumCulled={false} raycast={() => null}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#5a4129" roughness={1} />
      </instancedMesh>
    </group>
  );
}

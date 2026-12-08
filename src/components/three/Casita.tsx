"use client";

// La casita: una planta, techo plano gris, fachada rosa, balcón con arcos de borde amarillo,
// celosías, puerta de madera y muebles de patio.
// Unidades: METROS. Frente hacia +z. Pared derecha en x = 5.5.
//
// La casa buena se hace en Blender: tools/casa.py genera /public/models/casa.glb (casa + patio).
// Si ese archivo no existe, se dibuja esta versión simple hecha en código para que la página no quede vacía.

import * as THREE from "three";
import { Suspense, useEffect, useMemo, useState } from "react";
import { BakeShadows, useGLTF } from "@react-three/drei";

export const COLORES = {
  rosa: "#f2a3b3",
  rosaOscuro: "#e48ea0",
  amarillo: "#f6c445",
  techo: "#9ea3a8",
  piso: "#d8c4b4",
  base: "#c9b8ab",
  blanco: "#f4f1ea",
  madera: "#7a4a2b",
  ratan: "#b98549",
};

type V3 = [number, number, number];

function Caja({ p, s, color, rough = 0.85 }: { p: V3; s: V3; color: string; rough?: number }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={rough} />
    </mesh>
  );
}

/** Ventana con celosías (persianas) y marco amarillo, mirando hacia `rotY` */
function Celosia({ p, w, h, rotY = 0 }: { p: V3; w: number; h: number; rotY?: number }) {
  const n = Math.round(h / 0.11);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Caja p={[0, 0, 0]} s={[w + 0.16, h + 0.16, 0.06]} color={COLORES.amarillo} />
      <Caja p={[0, 0, 0.02]} s={[w, h, 0.05]} color="#3b3f44" />
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[0, -h / 2 + (i + 0.5) * (h / n), 0.06]} rotation={[-0.55, 0, 0]} castShadow>
          <boxGeometry args={[w - 0.04, h / n + 0.01, 0.012]} />
          <meshStandardMaterial color={COLORES.blanco} roughness={0.5} metalness={0.3} />
        </mesh>
      ))}
      <Caja p={[0, 0, 0.08]} s={[0.04, h, 0.02]} color={COLORES.blanco} />
    </group>
  );
}

function Silla({ p, rotY = 0 }: { p: V3; rotY?: number }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Caja p={[0, 0.42, 0]} s={[0.6, 0.08, 0.55]} color={COLORES.ratan} />
      <Caja p={[0, 0.75, -0.25]} s={[0.6, 0.6, 0.06]} color={COLORES.ratan} />
      <Caja p={[-0.28, 0.21, 0]} s={[0.05, 0.42, 0.5]} color={COLORES.ratan} />
      <Caja p={[0.28, 0.21, 0]} s={[0.05, 0.42, 0.5]} color={COLORES.ratan} />
      <Caja p={[-0.3, 0.58, 0]} s={[0.06, 0.06, 0.5]} color={COLORES.ratan} />
      <Caja p={[0.3, 0.58, 0]} s={[0.06, 0.06, 0.5]} color={COLORES.ratan} />
      <Caja p={[0, 0.5, 0.02]} s={[0.52, 0.08, 0.45]} color="#e9e2d0" />
    </group>
  );
}

function Mata({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.14, 0.36, 16]} />
        <meshStandardMaterial color="#b5653d" roughness={0.9} />
      </mesh>
      {[
        [0, 0.55, 0, 0.3],
        [0.12, 0.7, 0.05, 0.22],
        [-0.1, 0.68, -0.06, 0.24],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i ? "#3f7a3a" : "#356b32"} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Reja({ cx, ancho, z }: { cx: number; ancho: number; z: number }) {
  const n = Math.floor(ancho / 0.12);
  return (
    <group position={[cx, 0.25, z]}>
      {Array.from({ length: n }, (_, i) => (
        <Caja key={i} p={[-ancho / 2 + (i + 0.5) * (ancho / n), 0.47, 0]} s={[0.025, 0.94, 0.025]} color={COLORES.blanco} />
      ))}
      <Caja p={[0, 0.95, 0]} s={[ancho, 0.05, 0.06]} color={COLORES.blanco} />
      <Caja p={[0, 0.06, 0]} s={[ancho, 0.05, 0.05]} color={COLORES.blanco} />
    </group>
  );
}

// Pared de arcos del balcón (x local de -3.5 a 3.5, alto 2.75)
const ARCOS = [-2.175, 0, 2.175];
const MEDIO_ANCHO = 0.85;
const ARRANQUE = 1.75;

function useArcos() {
  return useMemo(() => {
    const pared = new THREE.Shape();
    pared.moveTo(-3.5, 0);
    pared.lineTo(3.5, 0);
    pared.lineTo(3.5, 2.75);
    pared.lineTo(-3.5, 2.75);
    pared.closePath();
    const bordes: THREE.Shape[] = [];
    for (const cx of ARCOS) {
      const h = new THREE.Path();
      h.moveTo(cx - MEDIO_ANCHO, 0.06);
      h.lineTo(cx - MEDIO_ANCHO, ARRANQUE);
      h.absarc(cx, ARRANQUE, MEDIO_ANCHO, Math.PI, 0, true);
      h.lineTo(cx + MEDIO_ANCHO, 0.06);
      h.closePath();
      pared.holes.push(h);

      const b = new THREE.Shape();
      const R = MEDIO_ANCHO + 0.1;
      b.moveTo(cx - R, 0.06);
      b.lineTo(cx - R, ARRANQUE);
      b.absarc(cx, ARRANQUE, R, Math.PI, 0, true);
      b.lineTo(cx + R, 0.06);
      b.lineTo(cx + MEDIO_ANCHO, 0.06);
      b.lineTo(cx + MEDIO_ANCHO, ARRANQUE);
      b.absarc(cx, ARRANQUE, MEDIO_ANCHO, 0, Math.PI, false);
      b.lineTo(cx - MEDIO_ANCHO, 0.06);
      b.closePath();
      bordes.push(b);
    }
    return {
      pared: new THREE.ExtrudeGeometry(pared, { depth: 0.3, bevelEnabled: false, curveSegments: 24 }),
      bordes: new THREE.ExtrudeGeometry(bordes, { depth: 0.34, bevelEnabled: false, curveSegments: 24 }),
    };
  }, []);
}

export function CasitaProcedural() {
  const arcos = useArcos();
  const c = COLORES;
  return (
    <group>
      {/* terreno (en la versión de Blender ya viene incluido) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#5d7a4d" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, 0.005, 6]} receiveShadow>
        <planeGeometry args={[3.4, 4.8]} />
        <meshStandardMaterial color="#9a9a97" roughness={0.6} />
      </mesh>
      {/* base */}
      <Caja p={[0, 0.125, -0.2]} s={[11.2, 0.25, 7.8]} color={c.base} />
      {/* cuerpo principal y cuarto del frente */}
      <Caja p={[0, 1.625, -1.5]} s={[11, 2.75, 5]} color={c.rosa} />
      <Caja p={[3.5, 1.625, 2.3]} s={[4, 2.75, 2.6]} color={c.rosa} />
      {/* piso del balcón */}
      <Caja p={[-2, 0.26, 2.3]} s={[7, 0.03, 2.6]} color={c.piso} rough={0.6} />
      {/* pared de arcos */}
      <mesh geometry={arcos.pared} position={[-2, 0.25, 3.3]} castShadow receiveShadow>
        <meshStandardMaterial color={c.rosa} roughness={0.85} />
      </mesh>
      <mesh geometry={arcos.bordes} position={[-2, 0.25, 3.28]} castShadow>
        <meshStandardMaterial color={c.amarillo} roughness={0.7} />
      </mesh>
      {/* rejas en los arcos de los lados; el del medio es la entrada */}
      <Reja cx={-2 - 2.175} ancho={1.7} z={3.45} />
      <Reja cx={-2 + 2.175} ancho={1.7} z={3.45} />
      <Caja p={[-2, 0.15, 3.85]} s={[1.6, 0.3, 0.5]} color={c.base} />

      {/* techo plano gris con pretil */}
      <Caja p={[0, 3.11, -0.2]} s={[11.3, 0.22, 7.9]} color={c.techo} rough={0.95} />
      <Caja p={[0, 3.39, 3.68]} s={[11.3, 0.35, 0.14]} color={c.rosa} />
      <Caja p={[0, 3.39, -4.08]} s={[11.3, 0.35, 0.14]} color={c.rosa} />
      <Caja p={[-5.58, 3.39, -0.2]} s={[0.14, 0.35, 7.9]} color={c.rosa} />
      <Caja p={[5.58, 3.39, -0.2]} s={[0.14, 0.35, 7.9]} color={c.rosa} />
      {/* franja amarilla bajo el techo y esquineras */}
      <Caja p={[0, 2.92, 3.64]} s={[11.2, 0.16, 0.05]} color={c.amarillo} />
      <Caja p={[5.52, 1.6, 3.55]} s={[0.1, 2.7, 0.14]} color={c.amarillo} />
      <Caja p={[-5.52, 1.6, 3.55]} s={[0.1, 2.7, 0.14]} color={c.amarillo} />
      <Caja p={[5.52, 2.92, -0.2]} s={[0.05, 0.16, 7.7]} color={c.amarillo} />

      {/* puerta de madera y ventanas */}
      <group position={[-2, 0.25, 1.01]}>
        <Caja p={[0, 1.1, 0]} s={[1.16, 2.28, 0.05]} color={c.amarillo} />
        <Caja p={[0, 1.08, 0.03]} s={[1.0, 2.15, 0.05]} color={c.madera} rough={0.7} />
        {[0.45, 1.1, 1.75].map((y) => (
          <Caja key={y} p={[0, y, 0.06]} s={[0.8, 0.45, 0.02]} color="#6a3f24" />
        ))}
        <mesh position={[0.38, 1.05, 0.09]}>
          <sphereGeometry args={[0.035, 12, 8]} />
          <meshStandardMaterial color="#d9b24a" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      <Celosia p={[-4.4, 1.55, 1.02]} w={1.0} h={1.2} />
      <Celosia p={[0.4, 1.55, 1.02]} w={1.0} h={1.2} />
      <Celosia p={[3.5, 1.6, 3.62]} w={1.5} h={1.25} />
      <Celosia p={[5.52, 1.6, 1.4]} w={1.2} h={1.2} rotY={Math.PI / 2} />
      <Celosia p={[5.52, 1.6, -2.2]} w={1.2} h={1.2} rotY={Math.PI / 2} />
      <Celosia p={[-5.52, 1.6, -1.5]} w={1.2} h={1.2} rotY={-Math.PI / 2} />

      {/* muebles de patio */}
      <Silla p={[-3.7, 0.27, 1.9]} rotY={0.35} />
      <Silla p={[-0.5, 0.27, 1.9]} rotY={-0.35} />
      <group position={[-2.1, 0.27, 2.3]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.35, 0.05, 24]} />
          <meshStandardMaterial color={c.ratan} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.05, 0.12, 0.44, 12]} />
          <meshStandardMaterial color={c.ratan} roughness={0.8} />
        </mesh>
      </group>
      <Mata p={[-5.1, 0.27, 1.4]} />
      <Mata p={[1.1, 0.27, 1.4]} s={0.9} />
      <Mata p={[-1.0, 0, 4.1]} s={0.8} />
      <Mata p={[-3.0, 0, 4.1]} s={0.8} />

      {/* tanque de agua en el techo */}
      <group position={[-3.2, 3.22, -2.4]}>
        <Caja p={[0, 0.1, 0]} s={[1.2, 0.2, 1.2]} color="#8f9499" />
        <mesh position={[0, 0.75, 0]} castShadow>
          <cylinderGeometry args={[0.5, 0.5, 1.1, 32]} />
          <meshStandardMaterial color="#2f5f8f" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.33, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.08, 24]} />
          <meshStandardMaterial color="#2a5580" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function CasitaGLB() {
  const { scene } = useGLTF("/models/casa.glb");
  useMemo(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  }, [scene]);
  return (
    <>
      <primitive object={scene} />
      <BakeShadows />
    </>
  );
}

export function Casita() {
  const [hayGlb, setHayGlb] = useState(false);
  useEffect(() => {
    fetch("/models/casa.glb", { method: "HEAD" })
      .then((r) => setHayGlb(r.ok && !(r.headers.get("content-type") ?? "").includes("text/html")))
      .catch(() => setHayGlb(false));
  }, []);
  if (!hayGlb)
    return (
      <>
        <CasitaProcedural />
        <BakeShadows />
      </>
    );
  return (
    <Suspense fallback={null}>
      <CasitaGLB />
    </Suspense>
  );
}

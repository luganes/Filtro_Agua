"use client";

import * as THREE from "three";
import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { Filtro } from "./Filtro";
import { Agua } from "./Agua";
import type { ParteFiltro } from "@/lib/datos";

const ESCALA = 0.1; // 10 pulgadas = 1 unidad
const ENTRADA: [number, number, number][] = [
  [0, 42, 0],
  [0, 34, 0],
];

function Rig({ foco, parte }: { foco: number; parte: ParteFiltro | null }) {
  const grupo = useRef<THREE.Group>(null);
  const { camera, pointer } = useThree();
  const mira = useRef(new THREE.Vector3(0, 0, 0));
  const objetivo = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    if (grupo.current) {
      // gira poquito para que siempre se vea la cara del corte
      grupo.current.rotation.y = THREE.MathUtils.lerp(
        grupo.current.rotation.y,
        Math.sin(t.current * 0.3) * 0.18 + pointer.x * 0.2 - 0.12,
        0.05,
      );
    }
    objetivo.set(0, (foco - 14) * ESCALA * 0.8, 0);
    mira.current.lerp(objetivo, 1 - Math.pow(0.04, dt));
    const cerca = parte && parte !== "camara1" ? 3.4 : 4.5;
    pos.set(0.35 + pointer.x * 0.25, mira.current.y + 0.35 + pointer.y * 0.2, cerca);
    camera.position.lerp(pos, 1 - Math.pow(0.04, dt));
    camera.lookAt(mira.current);
  });
  return (
    <group ref={grupo}>
      <group scale={ESCALA} position={[-0.4, -1.5, 0]}>
        <Filtro highlight={parte} corte manguera={2.5} />
        <Agua entrada={ENTRADA} fondo={-3} cantidad={220} velocidad={11} tamano={0.28} soloAtras />
        {/* pedazo de bajante de PVC */}
        <mesh position={[0, 36, 0]} castShadow>
          <cylinderGeometry args={[1.57, 1.57, 12, 40, 1, true, Math.PI / 2, Math.PI]} />
          <meshPhysicalMaterial color="#f3f3ef" roughness={0.35} clearcoat={0.4} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

export default function EscenaFiltro({ foco, parte }: { foco: number; parte: ParteFiltro | null }) {
  return (
    <Canvas
      shadows
      flat
      dpr={[1, 1.75]}
      camera={{ position: [0.35, 0.4, 4.5], fov: 34 }}
      gl={{ antialias: false }}
    >
      <color attach="background" args={["#e7dcc6"]} />
      <fog attach="fog" args={["#e7dcc6", 6, 14]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 6, 5]} intensity={2.2} color="#fff1df" castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4, 2, -3]} intensity={0.7} color="#9fd8ff" />
      <Environment resolution={128}>
        <Lightformer intensity={2.2} position={[0, 4, 5]} scale={[8, 3, 1]} color="#fff6ea" />
        <Lightformer intensity={0.8} position={[-5, 1, 0]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} color="#ffd9b0" />
      </Environment>
      <Suspense fallback={null}>
        <Rig foco={foco} parte={parte} />
      </Suspense>
      <ContactShadows position={[0, -1.55, 0]} opacity={0.45} scale={5} blur={2.6} far={2.2} color="#3b2a1a" />
      <EffectComposer multisampling={4}>
        <ToneMapping />
        <Vignette offset={0.35} darkness={0.4} />
        <Noise opacity={0.05} />
      </EffectComposer>
    </Canvas>
  );
}

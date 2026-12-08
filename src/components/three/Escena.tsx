"use client";

import * as THREE from "three";
import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { CameraControls, Environment, Lightformer } from "@react-three/drei";
import { Casita } from "./Casita";
import { Filtro } from "./Filtro";
import { Agua } from "./Agua";
import { Lluvia } from "./Lluvia";

export type Modo = "casa" | "filtro" | "despiece";
export type Version = "original" | "accesorios";

// Todo se define para la pared DERECHA (x = 5.5, z = 3.0).
// La versión con accesorios va en la pared IZQUIERDA: es la misma estación reflejada en x y movida en z.
const PULG = 0.0254;
const ORIGEN = new THREE.Vector3(5.78, 0.5, 3.0);
const FLOTA = new THREE.Vector3(0.7, 0.55, 0.75);
const Z_IZQ = 0.4; // posición de la estación en la pared izquierda
const LADO: Record<Version, { espejo: boolean; dz: number }> = {
  original: { espejo: false, dz: 0 },
  accesorios: { espejo: true, dz: Z_IZQ - ORIGEN.z },
};

const aLocal = (x: number, y: number, z: number): [number, number, number] => [
  (x - ORIGEN.x) / PULG,
  (y - ORIGEN.y) / PULG,
  (z - ORIGEN.z) / PULG,
];
const ENTRADA: [number, number, number][] = [
  aLocal(3.6, 3.24, 1.4),
  aLocal(5.0, 3.24, 2.6),
  aLocal(5.56, 3.24, 3.0),
  aLocal(5.56, 2.4, 3.0),
  aLocal(5.56, 1.62, 3.0),
  aLocal(5.7, 1.46, 3.0),
  aLocal(5.78, 1.36, 3.0),
];

type Cam = { pos: [number, number, number]; mira: [number, number, number]; min: number; max: number };
const CAM_CASA: Cam = { pos: [0.5, 5.6, 19], mira: [0, 1.5, 0.5], min: 3, max: 40 };
const CAM_FILTRO: Cam = { pos: [6.75, 1.05, 4.45], mira: [5.9, 0.82, 3.0], min: 0.35, max: 6 };
const CAM_DESPIECE: Cam = { pos: [8.9, 2.0, 6.6], mira: [6.62, 1.35, 3.75], min: 0.8, max: 10 };

function reflejar(c: Cam, v: Version): Cam {
  const { espejo, dz } = LADO[v];
  const f = (p: [number, number, number]): [number, number, number] => [espejo ? -p[0] : p[0], p[1], p[2] + dz];
  return { ...c, pos: f(c.pos), mira: f(c.mira) };
}

function camaraPara(modo: Modo, v: Version): Cam {
  if (modo === "casa") return CAM_CASA;
  return reflejar(modo === "filtro" ? CAM_FILTRO : CAM_DESPIECE, v);
}

// ------------------------------------------------------------ piezas de la estación
function Bajante({ accesorios }: { accesorios: boolean }) {
  const geo = useMemo(() => {
    const fin = accesorios ? 1.27 : 1.29; // con acople entra en la goma; sin acople cae a la boca
    const pts = [
      new THREE.Vector3(5.45, 3.24, 3.0),
      new THREE.Vector3(5.56, 3.24, 3.0),
      new THREE.Vector3(5.56, 3.1, 3.0),
      new THREE.Vector3(5.56, 1.66, 3.0),
      new THREE.Vector3(5.62, 1.55, 3.0),
      new THREE.Vector3(5.74, 1.47, 3.0),
      new THREE.Vector3(5.78, 1.38, 3.0),
      new THREE.Vector3(5.78, fin, 3.0),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.1), 64, 0.04, 16, false);
  }, [accesorios]);
  return (
    <group>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#f1f1ec" roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      {[2.7, 2.1].map((y) => (
        <mesh key={y} position={[5.56, y, 3.0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.043, 0.005, 6, 20]} />
          <meshStandardMaterial color="#d9dcdf" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** abrazaderas de acero a la pared (en pulgadas, relativas al filtro) */
function Soportes() {
  const pared = (5.5 - ORIGEN.x) / PULG; // -11"
  return (
    <group>
      {[12.6, 22.8].map((y) => (
        <group key={y}>
          <mesh position={[(pared - 2.3) / 2, y, 0]}>
            <boxGeometry args={[-pared - 2.3, 0.9, 1.3]} />
            <meshStandardMaterial color="#8d949b" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.4, 0.14, 6, 40]} />
            <meshStandardMaterial color="#8d949b" metalness={0.85} roughness={0.3} />
          </mesh>
          {[-0.4, 0.4].map((dz) => (
            <mesh key={dz} position={[pared + 0.2, y, dz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.22, 0.22, 0.4, 6]} />
              <meshStandardMaterial color="#b9bec3" metalness={0.9} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Cubeta() {
  return (
    <group position={[5.98, 0, 3.0]}>
      <mesh position={[0, 0.19, 0]} castShadow>
        <cylinderGeometry args={[0.152, 0.13, 0.38, 32, 1, true]} />
        <meshStandardMaterial color="#f4f4f1" roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.375, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.152, 0.007, 6, 32]} />
        <meshStandardMaterial color="#efefeb" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.145, 0.13, 0.3, 32]} />
        <meshStandardMaterial color="#6cc7ef" transparent opacity={0.65} roughness={0.05} />
      </mesh>
    </group>
  );
}

type Anim = { abierto: RefObject<number>; despiece: RefObject<number> };

/** bajante + filtro + cubeta. En el despiece el filtro se despega, flota y gira un poco. */
function Estacion({ version, anim, onDobleClick }: { version: Version; anim: Anim; onDobleClick: () => void }) {
  const accesorios = version === "accesorios";
  const raiz = useRef<THREE.Group>(null);
  const fijo = useRef<THREE.Group>(null);
  useFrame(() => {
    const d = anim.despiece.current ?? 0;
    const k = d * d * (3 - 2 * d);
    if (raiz.current) {
      raiz.current.position.copy(ORIGEN).addScaledVector(FLOTA, k);
      raiz.current.rotation.y = -0.45 * k;
    }
    if (fijo.current) fijo.current.visible = d < 0.05;
  });
  const { espejo, dz } = LADO[version];
  return (
    <group position={[0, 0, dz]} scale={[espejo ? -1 : 1, 1, 1]}>
      <Bajante accesorios={accesorios} />
      <Cubeta />
      <group
        ref={raiz}
        position={ORIGEN}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onDobleClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <group scale={PULG}>
          <Filtro abierto={anim.abierto} despiece={anim.despiece} accesorios={accesorios} />
          <group ref={fijo}>
            {accesorios && <Soportes />}
            <Agua entrada={ENTRADA} fondo={-11} cantidad={200} velocidad={22} tamano={0.34} soloAtras />
          </group>
        </group>
      </group>
    </group>
  );
}

function Animador({ modo, sel, anims }: { modo: Modo; sel: Version; anims: Record<Version, Anim> }) {
  useFrame((_, dt) => {
    const v = Math.min(dt, 0.05) * 0.9;
    for (const k of ["original", "accesorios"] as const) {
      const a = modo === "filtro" && sel === k ? 1 : 0;
      const d = modo === "despiece" && sel === k ? 1 : 0;
      const an = anims[k];
      an.abierto.current = THREE.MathUtils.clamp(an.abierto.current + Math.sign(a - an.abierto.current) * v * 1.6, 0, 1);
      an.despiece.current = THREE.MathUtils.clamp(an.despiece.current + Math.sign(d - an.despiece.current) * v * 0.7, 0, 1);
    }
  });
  return null;
}

function Camara({ modo, sel }: { modo: Modo; sel: Version }) {
  const ref = useRef<CameraControls>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const k = camaraPara(modo, sel);
    c.minDistance = k.min;
    c.maxDistance = k.max;
    c.setLookAt(...k.pos, ...k.mira, true);
  }, [modo, sel]);
  return (
    <CameraControls
      ref={ref}
      makeDefault
      smoothTime={0.6}
      draggingSmoothTime={0.15}
      maxPolarAngle={Math.PI / 2 - 0.04}
      dollyToCursor
    />
  );
}

export default function Escena({
  modo,
  sel,
  onDobleClick,
}: {
  modo: Modo;
  sel: Version;
  onDobleClick: (v: Version) => void;
}) {
  const a1 = useRef(0);
  const d1 = useRef(0);
  const a2 = useRef(0);
  const d2 = useRef(0);
  const anims = useMemo<Record<Version, Anim>>(
    () => ({ original: { abierto: a1, despiece: d1 }, accesorios: { abierto: a2, despiece: d2 } }),
    [],
  );
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: CAM_CASA.pos, fov: 38, near: 0.02, far: 220 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <color attach="background" args={["#b9c6cf"]} />
      <fog attach="fog" args={["#b9c6cf", 25, 80]} />
      <hemisphereLight args={["#e6eef5", "#5a6a46", 0.85]} />
      <directionalLight
        position={[10, 16, 12]}
        intensity={1.7}
        color="#fff3e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <Environment resolution={128}>
        <Lightformer intensity={1.6} position={[0, 10, 8]} scale={[30, 8, 1]} color="#eef3f8" />
        <Lightformer intensity={0.7} position={[-14, 4, -4]} rotation-y={Math.PI / 2} scale={[30, 8, 1]} color="#c9d6e2" />
        <Lightformer intensity={0.5} position={[14, 3, 4]} rotation-y={-Math.PI / 2} scale={[20, 6, 1]} color="#ffe2c4" />
      </Environment>

      <Suspense fallback={null}>
        <Casita />
        <Estacion version="original" anim={anims.original} onDobleClick={() => onDobleClick("original")} />
        <Estacion version="accesorios" anim={anims.accesorios} onDobleClick={() => onDobleClick("accesorios")} />
      </Suspense>

      <Lluvia cantidad={600} />
      <Animador modo={modo} sel={sel} anims={anims} />
      <Camara modo={modo} sel={sel} />
    </Canvas>
  );
}

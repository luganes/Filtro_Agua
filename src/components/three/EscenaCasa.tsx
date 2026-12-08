"use client";

import * as THREE from "three";
import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, Noise, SSAO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { Casita } from "./Casita";
import { Filtro } from "./Filtro";
import { Agua } from "./Agua";
import { Lluvia } from "./Lluvia";

// El filtro va en la pared derecha de la casa, cerca de la esquina del frente.
// Origen del filtro (fondo de la salida de la cámara 2) en coordenadas del mundo:
const PULG = 0.0254;
const ORIGEN_FILTRO = new THREE.Vector3(5.78, 0.5, 3.0);
const aLocal = (x: number, y: number, z: number): [number, number, number] => [
  (x - ORIGEN_FILTRO.x) / PULG,
  (y - ORIGEN_FILTRO.y) / PULG,
  (z - ORIGEN_FILTRO.z) / PULG,
];

// Recorrido del agua: techo -> gárgola -> bajante -> codo -> entrada de la cámara 1
const ENTRADA: [number, number, number][] = [
  aLocal(3.6, 3.24, 1.4),
  aLocal(5.0, 3.24, 2.6),
  aLocal(5.56, 3.24, 3.0),
  aLocal(5.56, 2.4, 3.0),
  aLocal(5.56, 1.62, 3.0),
  aLocal(5.7, 1.46, 3.0),
  aLocal(5.78, 1.36, 3.0),
];

export type Vista = "casa" | "filtro";

const VISTAS: Record<Vista, { pos: THREE.Vector3; mira: THREE.Vector3 }> = {
  casa: { pos: new THREE.Vector3(13.8, 4.6, 16.5), mira: new THREE.Vector3(1.4, 1.6, 1.0) },
  filtro: { pos: new THREE.Vector3(6.6, 1.05, 4.75), mira: new THREE.Vector3(5.88, 0.78, 3.0) },
};

function Camara({ vista }: { vista: Vista }) {
  const { camera, pointer } = useThree();
  const mira = useRef(VISTAS.casa.mira.clone());
  const dest = useMemo(() => new THREE.Vector3(), []);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    const v = VISTAS[vista];
    const k = vista === "casa" ? 1 : 0.12;
    dest.copy(v.pos);
    dest.x += (pointer.x * 1.6 + Math.sin(t.current * 0.15) * 0.8) * k;
    dest.y += pointer.y * 0.5 * k;
    camera.position.lerp(dest, 1 - Math.pow(0.03, dt));
    mira.current.lerp(v.mira, 1 - Math.pow(0.03, dt));
    camera.lookAt(mira.current);
  });
  return null;
}

function Bajante() {
  const geo = useMemo(() => {
    const pts = [
      new THREE.Vector3(5.45, 3.24, 3.0),
      new THREE.Vector3(5.56, 3.24, 3.0),
      new THREE.Vector3(5.56, 3.1, 3.0),
      new THREE.Vector3(5.56, 1.66, 3.0),
      new THREE.Vector3(5.62, 1.55, 3.0),
      new THREE.Vector3(5.74, 1.47, 3.0),
      new THREE.Vector3(5.78, 1.36, 3.0),
      new THREE.Vector3(5.78, 1.26, 3.0),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.1), 96, 0.04, 20, false);
  }, []);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial color="#f3f3ef" roughness={0.35} clearcoat={0.4} />
      </mesh>
      {[2.7, 2.1].map((y) => (
        <group key={y} position={[5.56, y, 3.0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.043, 0.005, 8, 24]} />
            <meshStandardMaterial color="#d9dcdf" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[-0.035, 0, 0]}>
            <boxGeometry args={[0.04, 0.012, 0.03]} />
            <meshStandardMaterial color="#d9dcdf" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Soportes() {
  // abrazaderas de acero que aguantan el filtro a la pared
  return (
    <group>
      {[0.82, 1.08].map((y) => (
        <group key={y}>
          <mesh position={[5.64, y, 3.0]} castShadow>
            <boxGeometry args={[0.22, 0.025, 0.035]} />
            <meshStandardMaterial color="#8d949b" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[5.78, y, 3.0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.0605, 0.004, 8, 40]} />
            <meshStandardMaterial color="#8d949b" metalness={0.85} roughness={0.3} />
          </mesh>
          {[-0.012, 0.012].map((dz) => (
            <mesh key={dz} position={[5.515, y, 3.0 + dz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.006, 0.006, 0.01, 8]} />
              <meshStandardMaterial color="#b9bec3" metalness={0.9} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Cubeta() {
  // cubeta de 5 galones con asa
  const asa = useMemo(() => {
    const c = new THREE.EllipseCurve(0, 0, 0.155, 0.12, 0, Math.PI, false, 0);
    const pts = c.getPoints(24).map((p) => new THREE.Vector3(p.x, p.y, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.004, 6, false);
  }, []);
  return (
    <group position={[5.98, 0, 3.0]} rotation={[0, 0.4, 0]}>
      <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.152, 0.13, 0.38, 40, 1, true]} />
        <meshPhysicalMaterial color="#f4f4f1" roughness={0.45} side={THREE.DoubleSide} clearcoat={0.2} />
      </mesh>
      <mesh position={[0, 0.005, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.01, 40]} />
        <meshStandardMaterial color="#e9e9e5" roughness={0.5} />
      </mesh>
      {[0.375, 0.33, 0.29].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.152 - i * 0.002, i ? 0.004 : 0.007, 8, 40]} />
          <meshStandardMaterial color="#efefeb" roughness={0.45} />
        </mesh>
      ))}
      <mesh geometry={asa} position={[0, 0.37, 0]}>
        <meshStandardMaterial color="#9aa0a6" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.145, 0.13, 0.3, 40]} />
        <meshPhysicalMaterial color="#6cc7ef" transparent opacity={0.6} roughness={0.02} />
      </mesh>
    </group>
  );
}

function Escena({ vista }: { vista: Vista }) {
  const corte = vista === "filtro";
  return (
    <>
      <color attach="background" args={["#b6c2c9"]} />
      <fog attach="fog" args={["#b6c2c9", 22, 70]} />
      <hemisphereLight args={["#e4ebf2", "#5a6a46", 0.9]} />
      <directionalLight
        position={[10, 16, 12]}
        intensity={1.6}
        color="#fff4e6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <Environment resolution={256}>
        <Lightformer intensity={1.6} position={[0, 10, 8]} scale={[30, 8, 1]} color="#eef3f8" />
        <Lightformer intensity={0.7} position={[-14, 4, -4]} rotation-y={Math.PI / 2} scale={[30, 8, 1]} color="#c9d6e2" />
        <Lightformer intensity={0.5} position={[14, 3, 4]} rotation-y={-Math.PI / 2} scale={[20, 6, 1]} color="#ffe2c4" />
      </Environment>

      <Suspense fallback={null}>
        <Casita />
        <Bajante />
        <Soportes />
        <Cubeta />
        {/* charco bajo la purga */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5.8, 0.012, 3.1]}>
          <circleGeometry args={[0.42, 40]} />
          <meshPhysicalMaterial color="#5f7480" roughness={0.03} metalness={0.1} clearcoat={1} transparent opacity={0.75} />
        </mesh>
        <group position={ORIGEN_FILTRO} scale={PULG}>
          <Filtro corte={corte} manguera={11} />
          <Agua entrada={ENTRADA} fondo={-11} cantidad={260} velocidad={22} tamano={0.34} soloAtras={corte} />
        </group>
      </Suspense>

      <Lluvia />
      <ContactShadows position={[0, 0.015, 0]} opacity={0.3} scale={34} blur={2.5} far={6} />
      <Camara vista={vista} />

      <EffectComposer enableNormalPass multisampling={4}>
        <SSAO
          samples={16}
          radius={0.12}
          intensity={18}
          luminanceInfluence={0.5}
          color="black"
          worldDistanceThreshold={40}
          worldDistanceFalloff={10}
          worldProximityThreshold={0.6}
          worldProximityFalloff={0.3}
        />
        <Bloom intensity={0.25} luminanceThreshold={0.85} mipmapBlur />
        <ToneMapping />
        <Vignette offset={0.3} darkness={0.55} />
        <Noise opacity={0.06} />
      </EffectComposer>
    </>
  );
}

export default function EscenaCasa({ vista }: { vista: Vista }) {
  return (
    <Canvas
      shadows="soft"
      flat
      dpr={[1, 1.75]}
      camera={{ position: [13.8, 4.6, 16.5], fov: 36, near: 0.03, far: 200 }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
    >
      <Escena vista={vista} />
    </Canvas>
  );
}

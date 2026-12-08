"use client";

// Filtro de Emergencia (Grupo 4), con las medidas de los planos. Unidades: PULGADAS.
// Origen = fondo de la salida de la cámara 2. Cámara 1 en x = 0; cámara 2 en x = 8.
//
// Cada pieza está hecha en dos mitades (atrás z<0 / frente z>0):
//   abierto  -> la mitad del frente se desvanece y se ve por dentro (con el agua pasando)
//   despiece -> las piezas se separan como en una vista explotada

import * as THREE from "three";
import { createContext, useContext, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";

type P2 = [number, number];
type V3 = [number, number, number];
const PARED = 0.25;

// ------------------------------------------------------------ medidas
const C1_SUP: P2[] = [
  [2.25, 23.85],
  [1.8, 27.85],
  [1.8, 28.5],
];
const C1_CUERPO: P2[] = [
  [2.25, 11.1],
  [2.25, 23.85],
];
const C1_INF: P2[] = [
  [1.0, 6.1],
  [1.0, 7.1],
  [2.25, 11.1],
];
const C2_SUP: P2[] = [
  [4.0, 15],
  [1.5, 17],
  [1.5, 19],
];
const C2_CUERPO: P2[] = [
  [4.0, 5],
  [4.0, 15],
];
const C2_INF: P2[] = [
  [1.0, 0],
  [1.0, 1],
  [4.0, 5],
];
const AGUA1: P2[] = [
  [0.01, 9],
  [1.55, 9],
  [2.0, 11.1],
  [2.0, 21.4],
  [0.01, 21.4],
];
const LODO: P2[] = [
  [0.01, 6.2],
  [0.75, 6.2],
  [0.75, 7.1],
  [1.55, 9],
  [0.01, 9],
];
const AGUA2: P2[] = [
  [0.01, 0.15],
  [0.75, 0.15],
  [0.75, 1],
  [3.75, 4.85],
  [0.01, 4.85],
];
export const TUBO_INICIO = new THREE.Vector3(1.6, 21.6, 0);
export const TUBO_FIN = new THREE.Vector3(7.2, 18.37, 0);

// pila de la cámara 2, de abajo hacia arriba (y0, y1, tipo)
const PILA: { y0: number; y1: number; tipo: "membrana" | "carbon" | "arena_fina" | "arena_gruesa" | "grava" | "malla" }[] = [
  { y0: 5, y1: 6.94, tipo: "membrana" },
  { y0: 6.94, y1: 7.06, tipo: "malla" },
  { y0: 7.06, y1: 8.94, tipo: "carbon" },
  { y0: 8.94, y1: 9.06, tipo: "malla" },
  { y0: 9.06, y1: 10.94, tipo: "arena_fina" },
  { y0: 10.94, y1: 11.06, tipo: "malla" },
  { y0: 11.06, y1: 12.94, tipo: "arena_gruesa" },
  { y0: 12.94, y1: 13.06, tipo: "malla" },
  { y0: 13.06, y1: 14.94, tipo: "grava" },
  { y0: 14.94, y1: 15.06, tipo: "malla" },
];
const SEP_PILA = 3.4; // separación vertical de cada capa en el despiece

// ------------------------------------------------------------ geometría
const ATRAS: [number, number] = [Math.PI / 2, Math.PI]; // phiStart, phiLength -> z <= 0
const FRENTE: [number, number] = [-Math.PI / 2, Math.PI]; // z >= 0

function uvAltura(g: THREE.BufferGeometry, esc = 2.5, u = 3) {
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, pos.getY(i) / esc);
  uv.needsUpdate = true;
  return g;
}

function lathe(p: P2[], mitad: [number, number], segs = 28) {
  return uvAltura(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), segs, mitad[0], mitad[1]));
}

const adentro = (p: P2[]): P2[] => p.map(([r, y]) => [Math.max(0.3, r - PARED), y]);

/** cara plana del corte (z = 0) de una pared: lado derecho e izquierdo */
function caraPared(ext: P2[], int: P2[]) {
  const formas: THREE.Shape[] = [];
  for (const lado of [1, -1]) {
    const s = new THREE.Shape();
    ext.forEach(([r, y], i) => (i ? s.lineTo(lado * r, y) : s.moveTo(lado * r, y)));
    [...int].reverse().forEach(([r, y]) => s.lineTo(lado * r, y));
    s.closePath();
    formas.push(s);
  }
  return new THREE.ShapeGeometry(formas);
}

/** cara plana de un volumen lleno (agua, lodo, capas) */
function caraLlena(p: P2[], k = 0.35) {
  const s = new THREE.Shape();
  p.forEach(([r, y], i) => (i ? s.lineTo(r, y) : s.moveTo(r, y)));
  [...p].reverse().forEach(([r, y]) => s.lineTo(-r, y));
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k);
  return g;
}

/** media pared (exterior + interior + caras del corte) */
function mediaPared(p: P2[], mitad: [number, number]) {
  const g = [lathe(p, mitad), lathe(adentro(p), mitad), caraPared(p, adentro(p))];
  return g;
}

function anillo(rExt: number, rInt: number, y0: number, y1: number, mitad: [number, number]) {
  return mediaPared(
    [
      [rExt, y0],
      [rExt, y1],
    ],
    mitad,
  ).concat(
    // tapas del anillo
    [y0, y1].map((y) => {
      const g = new THREE.RingGeometry(rInt, rExt, 28, 1, mitad === ATRAS ? 0 : Math.PI, Math.PI);
      g.rotateX(-Math.PI / 2);
      g.translate(0, y, 0);
      return g;
    }),
  );
}

// ------------------------------------------------------------ animación compartida
type Estado = { abierto: RefObject<number>; despiece: RefObject<number> };
const Ctx = createContext<Estado | null>(null);
const suave = (t: number) => t * t * (3 - 2 * t);

/** grupo que se mueve `ex` (pulgadas) cuando hay despiece. `retraso` escalona la animación. */
function Pieza({ ex, retraso = 0, children }: { ex: V3; retraso?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const est = useContext(Ctx)!;
  useFrame(() => {
    if (!ref.current) return;
    const d = est.despiece.current ?? 0;
    const k = suave(THREE.MathUtils.clamp((d - retraso) / (1 - retraso), 0, 1));
    ref.current.position.set(ex[0] * k, ex[1] * k, ex[2] * k);
  });
  return <group ref={ref}>{children}</group>;
}

// ------------------------------------------------------------ texturas y materiales
const TEX = ["petg_n", "malla", "grava", "arena_gruesa", "arena_fina", "carbon", "membrana"] as const;

function useMateriales() {
  const arr = useTexture(TEX.map((t) => `/tex/${t}.webp`));
  return useMemo(() => {
    const tx = {} as Record<(typeof TEX)[number], THREE.Texture>;
    arr.forEach((t, i) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (TEX[i] !== "petg_n") t.colorSpace = THREE.SRGBColorSpace;
      tx[TEX[i]] = t;
    });
    const petg = (frente: boolean) =>
      new THREE.MeshStandardMaterial({
        color: "#7f98ad",
        roughness: 0.5,
        metalness: 0.05,
        side: THREE.DoubleSide,
        transparent: frente,
      });
    const medio = (t: THREE.Texture, frente: boolean, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide, transparent: frente, ...extra });
    const medios = (frente: boolean) => ({
      membrana: medio(tx.membrana, frente),
      carbon: medio(tx.carbon, frente),
      arena_fina: medio(tx.arena_fina, frente),
      arena_gruesa: medio(tx.arena_gruesa, frente),
      grava: medio(tx.grava, frente),
      malla: medio(tx.malla, frente, { roughness: 0.35, metalness: 0.75 }),
    });
    return {
      atras: { petg: petg(false), ...medios(false) },
      frente: { petg: petg(true), ...medios(true) },
      piedra: new THREE.MeshStandardMaterial({ color: "#8f8f8b", roughness: 0.9, flatShading: true }),
      piedraF: new THREE.MeshStandardMaterial({ color: "#8f8f8b", roughness: 0.9, flatShading: true, transparent: true }),
      trozo: new THREE.MeshStandardMaterial({ color: "#1d1d20", roughness: 0.7, flatShading: true }),
      trozoF: new THREE.MeshStandardMaterial({ color: "#1d1d20", roughness: 0.7, flatShading: true, transparent: true }),
      laton: new THREE.MeshStandardMaterial({ color: "#c9a14a", roughness: 0.3, metalness: 0.9 }),
      rojo: new THREE.MeshStandardMaterial({ color: "#d63a2b", roughness: 0.45 }),
      palanca: new THREE.MeshStandardMaterial({ color: "#1e2124", roughness: 0.5 }),
      oscuro: new THREE.MeshStandardMaterial({ color: "#2a2d30", roughness: 0.7 }),
      acero: new THREE.MeshStandardMaterial({ color: "#c7ccd1", roughness: 0.25, metalness: 0.95 }),
      goma: new THREE.MeshStandardMaterial({ color: "#1c1d1f", roughness: 0.85, side: THREE.DoubleSide }),
      aguaSucia: new THREE.MeshStandardMaterial({ color: "#8a7346", transparent: true, opacity: 0.6, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }),
      aguaLimpia: new THREE.MeshStandardMaterial({ color: "#5fc3f0", transparent: true, opacity: 0.55, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }),
      lodo: new THREE.MeshStandardMaterial({ color: "#4a3622", roughness: 1, side: THREE.DoubleSide }),
      manguera: new THREE.MeshStandardMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    };
  }, [arr]);
}
type Mats = ReturnType<typeof useMateriales>;

// ------------------------------------------------------------ piezas
function Pared({ p, m }: { p: P2[]; m: Mats }) {
  const g = useMemo(() => ({ a: mediaPared(p, ATRAS), f: mediaPared(p, FRENTE) }), [p]);
  return (
    <>
      {g.a.map((x, i) => (
        <mesh key={`a${i}`} geometry={x} material={m.atras.petg} />
      ))}
      {g.f.map((x, i) => (
        <mesh key={`f${i}`} geometry={x} material={m.frente.petg} />
      ))}
    </>
  );
}

function Mitad({ p, mitad, material }: { p: P2[]; mitad: [number, number]; material: THREE.Material }) {
  const g = useMemo(() => mediaPared(p, mitad), [p, mitad]);
  return (
    <>
      {g.map((x, i) => (
        <mesh key={i} geometry={x} material={material} />
      ))}
    </>
  );
}

function Anillo({ r, ri, y0, y1, m }: { r: number; ri: number; y0: number; y1: number; m: Mats }) {
  const g = useMemo(() => ({ a: anillo(r, ri, y0, y1, ATRAS), f: anillo(r, ri, y0, y1, FRENTE) }), [r, ri, y0, y1]);
  return (
    <>
      {g.a.map((x, i) => (
        <mesh key={`a${i}`} geometry={x} material={m.atras.petg} />
      ))}
      {g.f.map((x, i) => (
        <mesh key={`f${i}`} geometry={x} material={m.frente.petg} />
      ))}
    </>
  );
}

/** una capa de la pila (medio filtrante o malla) en dos mitades */
function Capa({ y0, y1, tipo, m }: { y0: number; y1: number; tipo: (typeof PILA)[number]["tipo"]; m: Mats }) {
  const r = tipo === "malla" ? 3.76 : 3.73;
  const g = useMemo(() => {
    const h = y1 - y0;
    const mk = (mitad: [number, number]) => {
      const lado = new THREE.CylinderGeometry(r, r, h, 28, 1, false, mitad[0], mitad[1]);
      lado.translate(0, (y0 + y1) / 2, 0);
      return lado;
    };
    const cara = caraLlena(
      [
        [r, y0],
        [r, y1],
      ],
      tipo === "malla" ? 0.5 : 0.3,
    );
    return { a: mk(ATRAS), f: mk(FRENTE), cara };
  }, [y0, y1, r, tipo]);
  return (
    <>
      <mesh geometry={g.a} material={m.atras[tipo]} />
      <mesh geometry={g.cara} material={m.atras[tipo]} />
      <mesh geometry={g.f} material={m.frente[tipo]} />
    </>
  );
}

/** piedras de grava o trozos de carbón, en un solo lote (atrás y frente por separado) */
function Trozos({ y0, y1, n, s0, s1, tipo, m }: { y0: number; y1: number; n: number; s0: number; s1: number; tipo: "piedra" | "trozo"; m: Mats }) {
  const refA = useRef<THREE.InstancedMesh>(null);
  const refF = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(
    () => (tipo === "piedra" ? new THREE.DodecahedronGeometry(1, 0) : new THREE.BoxGeometry(1.2, 0.8, 1)),
    [tipo],
  );
  const listo = useRef(false);
  useFrame(() => {
    if (listo.current || !refA.current || !refF.current) return;
    let seed = tipo === "piedra" ? 7 : 19;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const o = new THREE.Object3D();
    let ia = 0;
    let iff = 0;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 3.3;
      o.position.set(Math.sin(a) * r, y0 + rnd() * (y1 - y0), Math.cos(a) * r);
      o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      o.scale.setScalar(s0 + rnd() * (s1 - s0));
      o.updateMatrix();
      if (o.position.z <= 0) refA.current.setMatrixAt(ia++, o.matrix);
      else refF.current.setMatrixAt(iff++, o.matrix);
    }
    refA.current.count = ia;
    refF.current.count = iff;
    refA.current.instanceMatrix.needsUpdate = true;
    refF.current.instanceMatrix.needsUpdate = true;
    listo.current = true;
  });
  return (
    <>
      <instancedMesh ref={refA} args={[geo, tipo === "piedra" ? m.piedra : m.trozo, n]} />
      <instancedMesh ref={refF} args={[geo, tipo === "piedra" ? m.piedraF : m.trozoF, n]} />
    </>
  );
}

function Valvula({ m }: { m: Mats }) {
  // Como en los planos: cuerpo cilíndrico de ~Ø1.25" x 1" debajo de la salida de Ø2",
  // con una palanca de ~1" que sale hacia el frente (en la vista frontal se ve de punta: el cuadradito).
  const cuerpo = useMemo(
    () =>
      new THREE.LatheGeometry(
        (
          [
            [0.0, -0.5],
            [0.42, -0.5],
            [0.55, -0.46],
            [0.6, -0.38],
            [0.62, -0.1],
            [0.66, -0.06],
            [0.66, 0.06],
            [0.62, 0.1],
            [0.62, 0.42],
            [0.58, 0.5],
            [0.0, 0.5],
          ] as P2[]
        ).map(([r, y]) => new THREE.Vector2(r, y)),
        32,
      ),
    [],
  );
  return (
    <group position={[0, 5.6, 0]}>
      <mesh geometry={cuerpo} material={m.atras.petg} />
      {/* boca de descarga abajo */}
      <mesh position={[0, -0.56, 0]} material={m.oscuro}>
        <cylinderGeometry args={[0.2, 0.2, 0.14, 16]} />
      </mesh>
      {/* vástago */}
      <mesh position={[0, 0, 0.7]} rotation={[Math.PI / 2, 0, 0]} material={m.atras.petg}>
        <cylinderGeometry args={[0.17, 0.2, 0.2, 16]} />
      </mesh>
      {/* palanca */}
      <mesh position={[0, 0, 1.25]} material={m.palanca}>
        <boxGeometry args={[0.3, 0.3, 1.0]} />
      </mesh>
      <mesh position={[0, 0, 1.75]} rotation={[Math.PI / 2, 0, 0]} material={m.palanca}>
        <cylinderGeometry args={[0.15, 0.15, 0.04, 16]} />
      </mesh>
    </group>
  );
}

/** accesorios que pone el usuario: acople de goma con abrazaderas */
function Acople({ m }: { m: Mats }) {
  return (
    <group>
      <mesh position={[0, 29.6, 0]} material={m.goma}>
        <cylinderGeometry args={[2.0, 2.08, 2.6, 32, 1, true]} />
      </mesh>
      <mesh position={[0, 30.9, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.goma}>
        <ringGeometry args={[1.62, 2.0, 32]} />
      </mesh>
      {[28.9, 30.4].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={m.acero}>
            <torusGeometry args={[2.12, 0.1, 6, 40]} />
          </mesh>
          {/* tornillo de la abrazadera */}
          <mesh position={[0, 0, 2.3]} material={m.acero}>
            <boxGeometry args={[0.7, 0.45, 0.4]} />
          </mesh>
          <mesh position={[0.5, 0, 2.3]} rotation={[0, 0, Math.PI / 2]} material={m.acero}>
            <cylinderGeometry args={[0.13, 0.13, 0.9, 6]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** espiga en la salida de la cámara 2 + manguera transparente hasta la cubeta */
function Espiga({ m }: { m: Mats }) {
  return (
    <group>
      <mesh position={[0, -0.6, 0]} material={m.atras.petg}>
        <cylinderGeometry args={[0.8, 0.95, 1.2, 24]} />
      </mesh>
      <mesh position={[0, -0.8, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.acero}>
        <torusGeometry args={[1.02, 0.08, 6, 28]} />
      </mesh>
    </group>
  );
}

function Manguera({ m, largo }: { m: Mats; largo: number }) {
  return (
    <mesh position={[0, -0.9 - largo / 2, 0]} material={m.manguera}>
      <cylinderGeometry args={[0.97, 0.97, largo, 24, 1, true]} />
    </mesh>
  );
}

function Tubo({ m }: { m: Mats }) {
  const g = useMemo(() => {
    const dir = TUBO_FIN.clone().sub(TUBO_INICIO);
    const L = dir.length();
    const mk = (mitad: [number, number]) => {
      const e = uvAltura(new THREE.CylinderGeometry(1, 1, L, 24, 1, true, mitad[0], mitad[1]));
      const i = new THREE.CylinderGeometry(1 - PARED, 1 - PARED, L, 24, 1, true, mitad[0], mitad[1]);
      return [e, i];
    };
    const caras = [1, -1].map((lado) => {
      const p = new THREE.PlaneGeometry(PARED, L);
      p.translate(lado * (1 - PARED / 2), 0, 0);
      return p;
    });
    return {
      a: [...mk(ATRAS), ...caras],
      f: mk(FRENTE),
      pos: TUBO_INICIO.clone().add(TUBO_FIN).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()),
    };
  }, []);
  return (
    <group position={g.pos} quaternion={g.quat}>
      {g.a.map((x, i) => (
        <mesh key={`a${i}`} geometry={x} material={m.atras.petg} />
      ))}
      {g.f.map((x, i) => (
        <mesh key={`f${i}`} geometry={x} material={m.frente.petg} />
      ))}
    </group>
  );
}

function Volumen({ p, material, conCara = true }: { p: P2[]; material: THREE.Material; conCara?: boolean }) {
  const g = useMemo(() => ({ v: lathe(p, ATRAS), c: caraLlena(p) }), [p]);
  return (
    <>
      <mesh geometry={g.v} material={material} />
      {conCara && <mesh geometry={g.c} material={material} />}
    </>
  );
}

// ------------------------------------------------------------ filtro completo
type Props = {
  /** 0..1 — se desvanece la mitad del frente */
  abierto: RefObject<number>;
  /** 0..1 — vista explotada */
  despiece: RefObject<number>;
  /** versión con lo que le añade el usuario (acople, espiga, manguera) */
  accesorios?: boolean;
};

export function Filtro({ abierto, despiece, accesorios = false }: Props) {
  const m = useMateriales();
  const interior = useRef<THREE.Group>(null);

  // desvanecer el frente y esconder el agua en el despiece
  useFrame(() => {
    const a = abierto.current ?? 0;
    const op = 1 - a;
    const frentes: THREE.Material[] = [
      m.frente.petg,
      m.frente.membrana,
      m.frente.carbon,
      m.frente.arena_fina,
      m.frente.arena_gruesa,
      m.frente.grava,
      m.frente.malla,
      m.piedraF,
      m.trozoF,
    ];
    for (const mat of frentes) {
      mat.opacity = op;
      mat.visible = op > 0.01;
      mat.depthWrite = op > 0.98;
    }
    if (interior.current) interior.current.visible = (despiece.current ?? 0) < 0.05;
  });

  const est = useMemo(() => ({ abierto, despiece }), [abierto, despiece]);

  return (
    <Ctx.Provider value={est}>
      <group>
        {/* ================= Cámara 1 ================= */}
        <Pieza ex={[-8, 0, 0]}>
          <Pieza ex={[0, 6, 0]} retraso={0.2}>
            <Pared p={C1_SUP} m={m} />
            <Anillo r={2.1} ri={1.55} y0={27.9} y1={28.5} m={m} />
          </Pieza>
          {accesorios && (
            <Pieza ex={[0, 13, 0]} retraso={0.3}>
              <Acople m={m} />
            </Pieza>
          )}
          <Pared p={C1_CUERPO} m={m} />
          <Anillo r={2.5} ri={2.25} y0={11.1} y1={11.85} m={m} />
          <Pieza ex={[0, -5, 0]} retraso={0.2}>
            <Pared p={C1_INF} m={m} />
          </Pieza>
          <Pieza ex={[0, -5, 0]} retraso={0.3}>
            <Valvula m={m} />
          </Pieza>
        </Pieza>

        {/* ================= Tubo a 150° ================= */}
        <Pieza ex={[0, 4, 9]} retraso={0.1}>
          <Tubo m={m} />
        </Pieza>

        {/* ================= Cámara 2 ================= */}
        <Pieza ex={[8, 0, 0]}>
          <group position={[8, 0, 0]}>
            <Pieza ex={[0, 36, 0]} retraso={0.15}>
              <Pared p={C2_SUP} m={m} />
              <mesh position={[0, 19, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.atras.petg}>
                <circleGeometry args={[1.5, 28]} />
              </mesh>
            </Pieza>
            {/* cuerpo: se abre en dos conchas */}
            <Pieza ex={[0, 0, -10]} retraso={0.05}>
              <Mitad p={C2_CUERPO} mitad={ATRAS} material={m.atras.petg} />
            </Pieza>
            <Pieza ex={[0, 0, 10]} retraso={0.05}>
              <Mitad p={C2_CUERPO} mitad={FRENTE} material={m.frente.petg} />
            </Pieza>
            <Pieza ex={[0, -7, 0]} retraso={0.2}>
              <Pared p={C2_INF} m={m} />
              {accesorios && <Espiga m={m} />}
            </Pieza>
            {accesorios && (
              <Pieza ex={[0, -13, 0]} retraso={0.3}>
                <Manguera m={m} largo={10.5} />
              </Pieza>
            )}

            {/* pila de capas: en el despiece sube y se separa */}
            {PILA.map((c, i) => (
              <Pieza key={i} ex={[0, i * SEP_PILA, 0]} retraso={0.25 + i * 0.04}>
                <Capa y0={c.y0} y1={c.y1} tipo={c.tipo} m={m} />
                {c.tipo === "grava" && <Trozos y0={13.3} y1={14.8} n={110} s0={0.3} s1={0.55} tipo="piedra" m={m} />}
                {c.tipo === "carbon" && <Trozos y0={7.3} y1={8.8} n={90} s0={0.18} s1={0.35} tipo="trozo" m={m} />}
              </Pieza>
            ))}
          </group>
        </Pieza>

        {/* ================= agua y lodo (solo con el filtro armado) ================= */}
        <group ref={interior}>
          <Volumen p={AGUA1} material={m.aguaSucia} />
          <Volumen p={LODO} material={m.lodo} />
          <group position={[8, 0, 0]}>
            <Volumen p={AGUA2} material={m.aguaLimpia} />
          </group>
        </group>
      </group>
    </Ctx.Provider>
  );
}

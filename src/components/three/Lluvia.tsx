"use client";

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

const AREA: [number, number, number, number] = [-12, 16, -9, 12];

type Props = { cantidad?: number; area?: [number, number, number, number]; alto?: number };

export function Lluvia({ cantidad = 1400, area = AREA, alto = 14 }: Props) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const gotas = useMemo(() => {
    const [x0, x1, z0, z1] = area;
    return Array.from({ length: cantidad }, () => ({
      x: x0 + Math.random() * (x1 - x0),
      y: Math.random() * alto,
      z: z0 + Math.random() * (z1 - z0),
      v: 8 + Math.random() * 4,
    }));
  }, [cantidad, area, alto]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.12)), []);
  const s = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const p = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const d = Math.min(dt, 0.05);
    for (let i = 0; i < gotas.length; i++) {
      const g = gotas[i];
      g.y -= g.v * d;
      g.x += g.v * d * 0.12;
      if (g.y < 0) {
        g.y += alto;
        g.x -= alto * 0.12;
      }
      p.set(g.x, g.y, g.z);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cantidad]} frustumCulled={false} raycast={() => null}>
      <boxGeometry args={[0.012, 0.38, 0.012]} />
      <meshBasicMaterial color="#c8dcec" transparent opacity={0.45} depthWrite={false} />
    </instancedMesh>
  );
}

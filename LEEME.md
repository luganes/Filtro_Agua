# Filtro de Emergencia · página web

Next.js 16 + React Three Fiber. Todo el 3D (filtro, agua, lluvia, casita) está en `src/components/three/`.

## Probar en tu PC

```powershell
npm run dev
```

Abre http://localhost:3000

## La casita en Blender

La casa y el patio se hacen en Blender con `tools/casa.py`, usando las texturas de `public/tex`
(ya vienen hechas; si las quieres regenerar: `python tools/texturas.py`, necesita numpy y Pillow).
Si no existe `public/models/casa.glb`, la página muestra una casita simple hecha en código.
Corre esto en una segunda terminal (la primera tiene `npm run dev`):

```powershell
$blender = (Get-ChildItem "C:\Program Files\Blender Foundation\*\blender.exe").FullName
& $blender --background --python tools\casa.py
```

Para abrirla en Blender y retocarla a mano (sin exportar):

```powershell
& $blender --python tools\casa.py -- --no-export
```

Si la retocas, expórtala tú desde Blender: File > Export > glTF 2.0 (.glb) a `public/models/casa.glb`
(con "+Y Up" marcado, que es lo que viene por defecto).

## Subir a Vercel (igual que Exploding Kittens)

1. GitHub Desktop > File > Add local repository > la carpeta `filtro-web` (ya es un repo).
2. Commit > Publish repository.
3. vercel.com > Add New > Project > importa el repo. Vercel detecta Next.js solo; no toques nada.
4. Deploy. Cada vez que hagas Push, se actualiza.

Antes de subir, prueba que compile:

```powershell
npm run build
```

## Cómo está armado

Una sola escena 3D a pantalla completa (`src/components/Experiencia.tsx`) con tres modos:
Casa (girar alrededor), Filtro (zoom con el frente abierto) y Despiece (vista explotada).

- Escena, cámara y modos: `src/components/three/Escena.tsx`
- Filtro, piezas y despiece: `src/components/three/Filtro.tsx`
- Recorrido y color del agua: `src/components/three/Agua.tsx`
- Casa: `tools/casa.py` (Blender). `Casita.tsx` es solo el respaldo si no hay casa.glb

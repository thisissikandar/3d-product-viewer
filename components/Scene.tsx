'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Html, OrbitControls } from '@react-three/drei'
import type { PresetsType } from '@react-three/drei/helpers/environment-assets'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Box3, Color, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import type { Material, Object3D, Texture } from 'three'

export type Hotspot = { id: string; label: string; position: [number, number, number] }
export type MaterialFinish = 'original' | 'matte' | 'gloss' | 'metal'

type SceneProps = {
  src: string | null
  background: string
  wireframe: boolean
  materialColor: string
  finish: MaterialFinish
  textureFile: File | null
  environment: 'off' | PresetsType
  hotspots: Hotspot[]
  hotspotMode: boolean
  onHotspotAdd: (position: [number, number, number]) => void
}

type OriginalMaterial = { color?: Color; roughness?: number; metalness?: number; map?: Texture | null }

function ProductModel({ src, wireframe, materialColor, finish, textureFile, hotspots, hotspotMode, onHotspotAdd }: Omit<SceneProps, 'background' | 'environment'>) {
  const [model, setModel] = useState<Object3D | null>(null)
  const [customTexture, setCustomTexture] = useState<Texture | null>(null)
  const originals = useRef(new WeakMap<Material, OriginalMaterial>())

  useEffect(() => {
    if (!src) {
      setModel(null)
      return
    }
    let active = true
    const loader = new GLTFLoader()
    loader.load(src, (gltf) => {
      const bounds = new Box3().setFromObject(gltf.scene)
      const center = bounds.getCenter(new Vector3())
      const size = bounds.getSize(new Vector3())
      const scale = 2.4 / Math.max(size.x, size.y, size.z, 0.001)
      gltf.scene.scale.setScalar(scale)
      gltf.scene.position.set(-center.x * scale, -bounds.min.y * scale - 0.92, -center.z * scale)
      if (active) setModel(gltf.scene)
    }, undefined, (error) => {
      console.error('Could not load this 3D model', error)
      if (active) setModel(null)
    })
    return () => { active = false }
  }, [src])

  useEffect(() => {
    if (!textureFile) {
      setCustomTexture(null)
      return
    }
    let active = true
    const url = URL.createObjectURL(textureFile)
    const loader = new TextureLoader()
    loader.load(url, (texture) => {
      URL.revokeObjectURL(url)
      texture.colorSpace = SRGBColorSpace
      if (active) setCustomTexture(texture)
      else texture.dispose()
    }, undefined, () => {
      URL.revokeObjectURL(url)
      if (active) setCustomTexture(null)
    })
    return () => {
      active = false
      URL.revokeObjectURL(url)
    }
  }, [textureFile])

  useEffect(() => {
    if (!model) return
    model.traverse((object) => {
      const mesh = object as Object3D & { material?: Material | Material[] }
      if (!mesh.material) return
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      materials.forEach((material) => {
        let original = originals.current.get(material)
        if (!original) {
          const typed = material as Material & { color?: Color; roughness?: number; metalness?: number; map?: Texture | null }
          original = {
            color: typed.color?.clone(),
            roughness: typed.roughness,
            metalness: typed.metalness,
            map: typed.map,
          }
          originals.current.set(material, original)
        }
        const typed = material as Material & { color?: Color; roughness?: number; metalness?: number; map?: Texture | null }
        if (typed.color && original.color) {
          typed.color.copy(original.color)
          if (materialColor !== '#ffffff') typed.color.multiply(new Color(materialColor))
        }
        if ('roughness' in typed && original.roughness !== undefined) {
          typed.roughness = finish === 'original' ? original.roughness : finish === 'matte' ? 0.9 : finish === 'gloss' ? 0.12 : 0.28
        }
        if ('metalness' in typed && original.metalness !== undefined) {
          typed.metalness = finish === 'metal' ? 0.85 : finish === 'original' ? original.metalness : 0.05
        }
        if ('map' in typed) typed.map = customTexture || original.map || null
        if ('wireframe' in typed) (typed as Material & { wireframe: boolean }).wireframe = wireframe
        material.needsUpdate = true
      })
    })
  }, [model, materialColor, finish, customTexture, wireframe])

  useEffect(() => () => customTexture?.dispose(), [customTexture])

  const placeHotspot = (event: { point: Vector3; stopPropagation: () => void }) => {
    if (!hotspotMode) return
    event.stopPropagation()
    onHotspotAdd(event.point.toArray() as [number, number, number])
  }

  return (
    <>
      {model ? <primitive object={model} onPointerDown={placeHotspot} /> : (
        <group position={[0, -0.4, 0]}>
          <mesh castShadow position={[0, 0.42, 0]} onPointerDown={placeHotspot}>
            <cylinderGeometry args={[0.52, 0.68, 1.35, 64, 1, false]} />
            <meshPhysicalMaterial map={customTexture} color={materialColor === '#ffffff' ? '#d9e4d5' : materialColor} roughness={finish === 'matte' ? 0.9 : finish === 'gloss' ? 0.12 : 0.28} metalness={finish === 'metal' ? 0.85 : 0.12} wireframe={wireframe} />
          </mesh>
          <mesh castShadow position={[0, 1.18, 0]} onPointerDown={placeHotspot}>
            <cylinderGeometry args={[0.18, 0.18, 0.28, 32]} />
            <meshStandardMaterial map={customTexture} color={materialColor === '#ffffff' ? '#b9c8b1' : materialColor} roughness={finish === 'matte' ? 0.9 : finish === 'gloss' ? 0.12 : 0.25} metalness={finish === 'metal' ? 0.85 : 0} wireframe={wireframe} />
          </mesh>
          <mesh castShadow position={[0, 1.39, 0]} onPointerDown={placeHotspot}>
            <cylinderGeometry args={[0.22, 0.22, 0.13, 32]} />
            <meshStandardMaterial map={customTexture} color={materialColor === '#ffffff' ? '#252b28' : materialColor} metalness={finish === 'metal' ? 0.85 : 0.55} roughness={finish === 'matte' ? 0.9 : finish === 'gloss' ? 0.12 : 0.24} wireframe={wireframe} />
          </mesh>
        </group>
      )}
      {hotspots.map((hotspot, index) => (
        <Html key={hotspot.id} position={hotspot.position} center distanceFactor={8} zIndexRange={[30, 0]}>
          <div className="hotspot-marker"><span>{index + 1}</span><strong>{hotspot.label}</strong></div>
        </Html>
      ))}
    </>
  )
}

export default function Scene({ src, background, wireframe, materialColor, finish, textureFile, environment, hotspots, hotspotMode, onHotspotAdd }: SceneProps) {
  const camera = useMemo(() => ({ position: [3.3, 2.3, 4.7] as [number, number, number], fov: 38 }), [])
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={camera}>
      <color attach="background" args={[background]} />
      {environment !== 'off' && <Environment preset={environment} environmentIntensity={0.75} />}
      <ambientLight intensity={environment === 'off' ? 1.25 : 0.28} />
      <directionalLight castShadow position={[4, 6, 4]} intensity={environment === 'off' ? 3 : 1.3} shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4, 2, -3]} intensity={environment === 'off' ? 1.1 : 0.5} color="#dbe8ff" />
      <ProductModel src={src} wireframe={wireframe} materialColor={materialColor} finish={finish} textureFile={textureFile} hotspots={hotspots} hotspotMode={hotspotMode} onHotspotAdd={onHotspotAdd} />
      <ContactShadows position={[0, -0.92, 0]} opacity={0.32} scale={5} blur={2.4} far={3} />
      <OrbitControls makeDefault enableDamping minDistance={2.2} maxDistance={9} target={[0, 0.2, 0]} />
    </Canvas>
  )
}

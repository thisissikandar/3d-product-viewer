'use client'

import dynamic from 'next/dynamic'
import type { ComponentProps } from 'react'
import type SceneComponent from './Scene'

const Scene = dynamic(() => import('./Scene'), {
  ssr: false,
  loading: () => <div className="scene-loading">Preparing the 3D studio…</div>,
})

export default function SceneLoader(props: ComponentProps<typeof SceneComponent>) {
  return <Scene {...props} />
}

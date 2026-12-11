'use client'

import { useEffect, useRef, useState } from 'react'
import { Box, ChevronDown, CircleHelp, CloudUpload, Expand, MapPin, RotateCcw, Scan, Settings2, Share2, Sparkles, Trash2, Upload } from 'lucide-react'
import SceneLoader from './SceneLoader'
import api from '@/lib/api'
import type { Hotspot, MaterialFinish } from './Scene'

type ViewerSettings = { backgroundColor: string; wireframe: boolean }

export default function Viewer() {
  const [background, setBackground] = useState('#eef0e9')
  const [wireframe, setWireframe] = useState(false)
  const [modelUrl, setModelUrl] = useState<string | null>(null)
  const [modelName, setModelName] = useState('Studio object')
  const [materialColor, setMaterialColor] = useState('#ffffff')
  const [finish, setFinish] = useState<MaterialFinish>('original')
  const [textureFile, setTextureFile] = useState<File | null>(null)
  const [environment, setEnvironment] = useState<'off' | 'studio' | 'city' | 'sunset' | 'forest'>('off')
  const [hotspots, setHotspots] = useState<Hotspot[]>([])
  const [hotspotLabel, setHotspotLabel] = useState('Product detail')
  const [hotspotMode, setHotspotMode] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('Ready to explore')
  const inputRef = useRef<HTMLInputElement>(null)
  const textureInputRef = useRef<HTMLInputElement>(null)

  function addHotspot(position: [number, number, number]) {
    const label = hotspotLabel.trim() || `Detail ${hotspots.length + 1}`
    setHotspots((current) => [...current, { id: `${Date.now()}-${current.length}`, label, position }])
    setHotspotMode(false)
    setStatus(`Added annotation: ${label}`)
  }

  useEffect(() => {
    api.get<{ data?: ViewerSettings }>('/settings', { params: { _ts: Date.now() } })
      .then((response) => {
        const settings = response.data.data
        if (settings?.backgroundColor) setBackground(settings.backgroundColor)
        if (typeof settings?.wireframe === 'boolean') setWireframe(settings.wireframe)
      })
      .catch(() => setStatus('Local preview · API is offline'))
  }, [])

  async function saveSettings(next: ViewerSettings) {
    try {
      await api.post('/settings', next)
      setStatus('Settings saved')
    } catch {
      setStatus('Preview updated · could not reach API')
    }
  }

  function updateBackground(value: string) {
    setBackground(value)
    void saveSettings({ backgroundColor: value, wireframe })
  }

  function updateWireframe(value: boolean) {
    setWireframe(value)
    void saveSettings({ backgroundColor: background, wireframe: value })
  }

  async function uploadModel(file?: File) {
    if (!file) return
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setStatus('Choose a .glb or .gltf file')
      return
    }
    const form = new FormData()
    form.append('model', file)
    setBusy(true)
    setStatus('Uploading model…')
    try {
      const response = await api.post<{ data: { url: string } }>('/models/upload', form)
      setModelUrl(response.data.data.url)
      setModelName(file.name)
      setHotspots([])
      setStatus('Model loaded into the studio')
    } catch (error) {
      const message = axiosErrorMessage(error, 'Upload failed')
      setStatus(message)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Forma Studio home"><span className="brand-mark"><Box size={17} strokeWidth={1.8} /></span><span>forma<span className="brand-dot">.</span></span><span className="brand-divider" /><span className="brand-sub">3D STUDIO</span></a>
        <div className="topbar-right"><span className="saved-state"><span className="live-dot" />{status}</span><button className="icon-button" aria-label="Help"><CircleHelp size={17} /></button><button className="avatar" aria-label="Your profile">S</button></div>
      </header>

      <section className="workspace">
        <aside className="sidebar">
          <div className="sidebar-heading"><div><span className="eyebrow">YOUR WORKSPACE</span><h1>Product viewer</h1></div><button className="icon-button subtle" aria-label="Workspace options"><Settings2 size={17} /></button></div>
          <div className="side-section">
            <div className="section-label"><span>MODEL</span><button className="text-action" onClick={() => inputRef.current?.click()}><Upload size={13} /> Replace</button></div>
            <button className="model-card" onClick={() => inputRef.current?.click()}>
              <span className="model-thumb"><Box size={23} strokeWidth={1.4} /></span><span className="model-meta"><strong>{modelName}</strong><small>{modelUrl ? 'Uploaded model' : 'Sample object · 3D preview'}</small></span><ChevronDown size={15} className="muted-icon" />
            </button>
            <input ref={inputRef} className="visually-hidden" type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" onChange={(event) => void uploadModel(event.target.files?.[0])} />
            <button className="upload-drop" onClick={() => inputRef.current?.click()} disabled={busy}><span className="upload-icon">{busy ? <Sparkles size={17} className="spin" /> : <CloudUpload size={18} />}</span><span><strong>{busy ? 'Uploading your model…' : 'Upload a 3D model'}</strong><small>GLB or GLTF · up to 50 MB</small></span><span className="drop-plus">+</span></button>
          </div>

          <div className="side-section appearance-section">
            <div className="section-label"><span>APPEARANCE</span><span className="section-hint">Scene settings</span></div>
            <label className="setting-row" htmlFor="background-color"><span className="setting-icon palette-icon"><span /></span><span className="setting-copy"><strong>Background</strong><small>Canvas color</small></span><span className="color-wrap"><span className="color-swatch" style={{ backgroundColor: background }} /><input id="background-color" aria-label="Background color" type="color" value={background} onChange={(event) => updateBackground(event.target.value)} /></span></label>
            <button className={`setting-row wire-row ${wireframe ? 'active' : ''}`} onClick={() => updateWireframe(!wireframe)} aria-pressed={wireframe}><span className="setting-icon"><Scan size={17} /></span><span className="setting-copy"><strong>Wireframe</strong><small>Show mesh structure</small></span><span className={`switch ${wireframe ? 'on' : ''}`}><span /></span></button>
          </div>

          <div className="side-section bonus-section">
            <div className="section-label"><span>MATERIAL</span><span className="section-hint">Surface look</span></div>
            <label className="setting-row material-color-row" htmlFor="material-color"><span className="setting-copy"><strong>Material tint</strong><small>Color the model surface</small></span><span className="color-wrap"><span className="color-swatch" style={{ backgroundColor: materialColor }} /><input id="material-color" aria-label="Material tint" type="color" value={materialColor} onChange={(event) => setMaterialColor(event.target.value)} /></span></label>
            <label className="select-row"><span>Finish</span><select value={finish} onChange={(event) => setFinish(event.target.value as MaterialFinish)}><option value="original">Original</option><option value="matte">Matte</option><option value="gloss">Gloss</option><option value="metal">Metallic</option></select></label>
            <input ref={textureInputRef} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setTextureFile(event.target.files?.[0] ?? null)} />
            <button className="upload-texture" onClick={() => textureInputRef.current?.click()}><Upload size={13} />{textureFile ? textureFile.name : 'Apply an image texture'}{textureFile && <span className="clear-texture" onClick={(event) => { event.stopPropagation(); setTextureFile(null); if (textureInputRef.current) textureInputRef.current.value = '' }} aria-label="Remove texture">×</span>}</button>
          </div>

          <div className="side-section bonus-section">
            <div className="section-label"><span>ENVIRONMENT</span><span className="section-hint">HDR lighting</span></div>
            <label className="select-row"><span><Sparkles size={13} /> HDRI preset</span><select value={environment} onChange={(event) => setEnvironment(event.target.value as typeof environment)}><option value="off">Studio lights</option><option value="studio">Soft studio</option><option value="city">City</option><option value="sunset">Sunset</option><option value="forest">Forest</option></select></label>
            <small className="field-note">Environment maps load from the Drei preset CDN.</small>
          </div>

          <div className="side-section bonus-section hotspot-section">
            <div className="section-label"><span>ANNOTATIONS</span><span className="section-hint">{hotspots.length} added</span></div>
            <input className="hotspot-label-input" aria-label="Annotation label" value={hotspotLabel} onChange={(event) => setHotspotLabel(event.target.value)} placeholder="Annotation label" maxLength={40} />
            <button className={`place-hotspot ${hotspotMode ? 'placing' : ''}`} onClick={() => { setHotspotMode(!hotspotMode); setStatus(hotspotMode ? 'Annotation placement cancelled' : 'Click a point on the model to place the annotation') }}><MapPin size={14} />{hotspotMode ? 'Click the model to place…' : 'Add annotation'}</button>
            {hotspots.length > 0 && <ul className="hotspot-list">{hotspots.map((hotspot, index) => <li key={hotspot.id}><span className="hotspot-number">{index + 1}</span><span>{hotspot.label}</span><button aria-label={`Remove ${hotspot.label}`} onClick={() => setHotspots((current) => current.filter((item) => item.id !== hotspot.id))}><Trash2 size={12} /></button></li>)}</ul>}
          </div>

          <div className="sidebar-note"><Sparkles size={15} /><span><strong>Make it yours</strong><small>Drag to orbit · scroll to zoom · right-drag to pan.</small></span></div>
          <div className="sidebar-footer"><span>FORMA STUDIO <span>·</span> PREVIEW</span><button className="icon-button subtle" aria-label="More options"><ChevronDown size={15} /></button></div>
        </aside>

        <section className="viewer-area" aria-label="3D product viewer">
          <div className="viewer-toolbar"><div className="breadcrumb"><span>My workspace</span><span className="crumb-sep">/</span><strong>{modelName}</strong><span className="file-chip">3D</span></div><div className="toolbar-actions"><button className="toolbar-button" onClick={() => { setModelUrl(null); setModelName('Studio object'); setHotspots([]); setStatus('Sample object restored') }}><RotateCcw size={14} /> Reset</button><span className="toolbar-divider" /><button className="toolbar-button" onClick={() => setStatus('Use your browser’s share menu to share this page')}><Share2 size={14} /> Share</button><button className="square-button" aria-label="Fullscreen" onClick={() => document.querySelector('.canvas-frame')?.requestFullscreen()}><Expand size={15} /></button></div></div>
          <div className={`canvas-frame ${hotspotMode ? 'placing-hotspot' : ''}`}><SceneLoader src={modelUrl} background={background} wireframe={wireframe} materialColor={materialColor} finish={finish} textureFile={textureFile} environment={environment} hotspots={hotspots} hotspotMode={hotspotMode} onHotspotAdd={addHotspot} /><div className="canvas-badge"><span className="badge-dot" /> LIVE PREVIEW</div>{hotspotMode ? <div className="placing-hint"><MapPin size={13} /> Click the model to drop “{hotspotLabel || 'Product detail'}”</div> : <div className="canvas-help"><span className="mouse-glyph"><span /></span><span>Drag to rotate</span><i /><span>Scroll to zoom</span></div>}<div className="canvas-corner">{wireframe ? 'WIREFRAME VIEW' : 'PERSPECTIVE VIEW'}</div></div>
          <div className="viewer-bottom"><div className="view-info"><span className="info-icon"><Box size={15} /></span><span><strong>{modelName}</strong><small>{modelUrl ? 'Ready for inspection' : 'Interactive sample · drag to explore'}</small></span></div><div className="bottom-meta"><span><span className="live-dot" /> REAL-TIME RENDER</span><button className="bottom-help" onClick={() => setStatus('Drag to rotate · scroll to zoom · right-drag to pan')}><CircleHelp size={14} /> Controls</button></div></div>
        </section>
      </section>
    </main>
  )
}

function axiosErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null && 'isAxiosError' in error) {
    const axiosError = error as { response?: { data?: { message?: string } }; message?: string }
    return axiosError.response?.data?.message || axiosError.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

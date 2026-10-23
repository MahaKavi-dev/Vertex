import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { Mesh } from 'three';
import { getSavedSandboxScenes, saveSandboxScene } from '../../lib/experiments';
import type { SceneDocument, SceneObject, SceneObjectType } from '../../modules/physics/types/scene';
import { validateSceneDocument } from '../../modules/physics/validation/sceneValidator';
import { extractSandboxMeasurements } from '../../modules/physics/calculations/sandboxMeasurements';
import type { SandboxScenario } from '../../physics/scenarios/sandbox';
import './sandbox.css';

const palette: SceneObjectType[] = ['ball', 'box', 'ramp', 'platform', 'wall'];
const blank: SceneDocument = { version: 1, gravity: 9.81, objects: [] };
const makeObject = (type: SceneObjectType, id: string): SceneObject => ({ id, type, position: [0, 2, 0], rotation: [0, type === 'ramp' ? -0.25 : 0, 0], size: type === 'ball' ? [0.7, 0.7, 0.7] : type === 'platform' ? [4, 0.35, 2] : type === 'wall' ? [0.35, 3, 3] : [1, 1, 1], mass: 1, isStatic: ['platform', 'wall', 'ramp'].includes(type), friction: 0.6, restitution: type === 'ball' ? 0.55 : 0.2, initialVelocity: [0, 0, 0], color: type === 'ball' ? '#f6ad55' : '#60a5fa' });

function Body({ object, scenario, running }: { object: SceneObject; scenario: SandboxScenario | null; running: boolean }) {
  const mesh = useRef<Mesh>(null);
  useFrame((_, delta) => {
    void delta; void running;
    const state = scenario?.getState().objects.find((entry) => entry.objectId === object.id);
    if (mesh.current && state) {
      mesh.current.position.set(state.position.x, state.position.y, state.position.z);
      mesh.current.quaternion.set(state.rotation.x, state.rotation.y, state.rotation.z, state.rotation.w);
    }
  });
  const size = object.size;
  return <mesh ref={mesh} position={object.position} rotation={object.rotation} castShadow receiveShadow>
    {object.type === 'ball' ? <sphereGeometry args={[Math.max(...size) / 2, 24, 16]} /> : <boxGeometry args={size} />}
    <meshStandardMaterial color={object.color} roughness={0.62} />
  </mesh>;
}

function PhysicsStepper({ scenario, running }: { scenario: SandboxScenario | null; running: boolean }) {
  useFrame((_, delta) => { if (running && scenario) scenario.step(Math.min(5, Math.max(1, Math.floor(delta * 60)))); });
  return null;
}

export default function Sandbox() {
  const [document, setDocument] = useState(blank);
  const [selected, setSelected] = useState<string | null>(null);
  const [scenario, setScenario] = useState<SandboxScenario | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('Ready');
  const [sceneName, setSceneName] = useState('My physics scene');
  const [saved, setSaved] = useState<Array<{id:string;name:string;configuration: unknown}>>([]);
  const [measurements, setMeasurements] = useState<{ energy: number; speeds: Array<{ id: string; speed: number }> }>({ energy: 0, speeds: [] });
  const initialized = useRef(false);
  const current = document.objects.find((object) => object.id === selected) ?? null;
  const dispose = useCallback(() => { scenario?.dispose(); setScenario(null); }, [scenario]);
  useEffect(() => () => { scenario?.dispose(); }, [scenario]);
  const buildRuntime = useCallback(async (scene: SceneDocument) => {
    scenario?.dispose(); setRunning(false);
    try {
      const { SandboxScenario: Runtime } = await import('../../physics/scenarios/sandbox');
      const next = new Runtime(scene); await next.initialize(); setScenario(next); setStatus('Physics engine ready');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not initialize physics'); }
  }, [scenario]);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const timer = window.setTimeout(() => { void buildRuntime(document); }, 0);
    return () => window.clearTimeout(timer);
  }, [buildRuntime, document]);
  useEffect(() => {
    if (!scenario) return;
    const timer = window.setInterval(() => {
      const values = extractSandboxMeasurements(document, scenario.getState());
      setMeasurements({ energy: values.totalKineticEnergy.value, speeds: values.objectSpeeds });
    }, 100);
    return () => window.clearInterval(timer);
  }, [document, scenario]);
  const updateObject = (key: keyof SceneObject, value: unknown) => setDocument((scene) => ({ ...scene, objects: scene.objects.map((object) => object.id === selected ? { ...object, [key]: value } as SceneObject : object) }));
  const addObject = (type: SceneObjectType) => {
    const object = makeObject(type, crypto.randomUUID()); const next = { ...document, objects: [...document.objects, object] };
    setDocument(next); setSelected(object.id); void buildRuntime(next);
  };
  const removeObject = () => { if (!selected) return; const next = { ...document, objects: document.objects.filter((object) => object.id !== selected) }; setDocument(next); setSelected(null); void buildRuntime(next); };
  const control = async (action: 'run'|'pause'|'reset') => {
    if (!scenario) return;
    if (action === 'run') { if (scenario.lifecycle === 'PAUSED') scenario.resume(); else scenario.start(); setRunning(true); }
    if (action === 'pause') { scenario.pause(); setRunning(false); }
    if (action === 'reset') { scenario.reset(); setRunning(false); }
  };
  const save = async () => {
    try { await saveSandboxScene(sceneName, document); setStatus('Scene saved'); await loadSaved(); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Sign in to save scenes'); }
  };
  const loadSaved = async () => {
    try { const rows = await getSavedSandboxScenes(); setSaved(rows.map((row) => ({id:row.id,name:row.name,configuration:row.configuration}))); }
    catch { setStatus('Could not load saved scenes'); }
  };
  const loadScene = (value: unknown) => {
    if (!validateSceneDocument(value)) { setStatus('Saved scene is invalid'); return; }
    setDocument(value); setSelected(null); void buildRuntime(value); setStatus('Scene loaded');
  };
  void dispose;
  return <main className="sandbox-page">
    <header className="sandbox-top"><div><a href="/physics/experiments">← Experiments</a><h1>Physics Sandbox</h1><span>{status}</span></div><div className="sandbox-actions"><button onClick={() => void control('run')}>Run</button><button onClick={() => void control('pause')}>Pause</button><button onClick={() => void control('reset')}>Reset</button><input aria-label="Scene name" value={sceneName} onChange={(e)=>setSceneName(e.target.value)} /><button onClick={()=>void save()}>Save scene</button><button onClick={()=>void loadSaved()}>Load scenes</button></div></header>
    <div className="sandbox-layout"><aside className="sandbox-palette"><h2>Objects</h2><p>Drag onto the board or click to add.</p>{palette.map((type)=><button key={type} draggable onDragStart={(e)=>e.dataTransfer.setData('scene-object',type)} onClick={()=>addObject(type)}>＋ {type}</button>)}<h2>Saved scenes</h2>{saved.map((item)=><button key={item.id} onClick={()=>loadScene(item.configuration)}>{item.name}</button>)}</aside>
      <section className="sandbox-board" onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{e.preventDefault();const type=e.dataTransfer.getData('scene-object') as SceneObjectType;if(palette.includes(type))addObject(type);}}>
        <Canvas camera={{position:[7,7,9],fov:48}} shadows><color attach="background" args={['#101827']} /><ambientLight intensity={0.8}/><directionalLight position={[5,9,3]} intensity={2} castShadow/><gridHelper args={[24,24,'#536579','#263345']}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.28,0]} receiveShadow><planeGeometry args={[24,24]}/><meshStandardMaterial color="#1b293a"/></mesh><PhysicsStepper scenario={scenario} running={running}/><Suspense fallback={null}>{document.objects.map((object)=><group key={object.id} onClick={(e)=>{e.stopPropagation();setSelected(object.id);}}><Body object={object} scenario={scenario} running={running}/></group>)}</Suspense></Canvas>
      </section><aside className="sandbox-inspector"><h2>Inspector</h2>{current ? <><strong>{current.type}</strong>{(['mass','friction','restitution'] as const).map((key)=><label key={key}>{key}<input type="number" min="0" step="0.1" value={current[key]} onChange={(e)=>updateObject(key,Number(e.target.value))}/></label>)}{(['size','initialVelocity'] as const).map((key)=><fieldset key={key}><legend>{key === 'size'?'Size':'Initial velocity'}</legend>{current[key].map((value,index)=><input aria-label={`${key} ${index+1}`} key={index} type="number" step="0.1" value={value} onChange={(e)=>{const next=[...current[key]] as [number,number,number];next[index]=Number(e.target.value);updateObject(key,next);}} />)}</fieldset>)}<label><input type="checkbox" checked={current.isStatic} onChange={(e)=>updateObject('isStatic',e.target.checked)}/> Static</label><button onClick={removeObject}>Delete object</button><button onClick={()=>void buildRuntime(document)}>Apply changes</button></> : <p>Select an object to edit its properties.</p>}<h2>Live measurements</h2><p>Total kinetic energy: {measurements.energy.toFixed(2)} J</p>{measurements.speeds.map((item)=><p key={item.id}>{item.id}: {item.speed.toFixed(2)} m/s</p>)}</aside></div>
  </main>;
}

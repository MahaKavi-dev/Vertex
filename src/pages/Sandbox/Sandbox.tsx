import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef, type DragEvent } from 'react';
import type { Mesh } from 'three';
import type { SceneObject, SceneObjectType } from '../../modules/physics/types/scene';
import type { SandboxScenario } from '../../physics/scenarios/sandbox';
import { SandboxInspector } from './SandboxInspector';
import { SandboxPalette } from './SandboxPalette';
import { SandboxToolbar } from './SandboxToolbar';
import { useSandboxScene } from './useSandboxScene';
import './sandbox.css';

function Body({ object, scenario }: { object: SceneObject; scenario: SandboxScenario | null }) {
  const mesh = useRef<Mesh>(null);
  useFrame(() => {
    const state = scenario?.getState().objects.find((entry) => entry.objectId === object.id);
    if (mesh.current && state) {
      mesh.current.position.set(state.position.x, state.position.y, state.position.z);
      mesh.current.quaternion.set(state.rotation.x, state.rotation.y, state.rotation.z, state.rotation.w);
    }
  });
  return <mesh ref={mesh} position={object.position} rotation={object.rotation} castShadow receiveShadow>
    {object.type === 'ball' ? <sphereGeometry args={[Math.max(...object.size) / 2, 24, 16]} /> : <boxGeometry args={object.size} />}
    <meshStandardMaterial color={object.color} roughness={0.62} />
  </mesh>;
}

function PhysicsStepper({ scenario, running }: { scenario: SandboxScenario | null; running: boolean }) {
  useFrame((_, delta) => { if (running && scenario) scenario.step(Math.min(5, Math.max(1, Math.floor(delta * 60)))); });
  return null;
}

export default function Sandbox() {
  const scene = useSandboxScene();
  const dropPosition = (event: DragEvent<HTMLElement>): [number, number, number] => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - rect.left) / rect.width - 0.5) * 12, 2, ((event.clientY - rect.top) / rect.height - 0.5) * 8];
  };
  return <main className="sandbox-page">
    <SandboxToolbar status={scene.status} sceneName={scene.sceneName} running={scene.running} prompt={scene.prompt} promptLoading={scene.promptLoading} promptError={scene.promptError} canUndo={scene.history.length > 0} canRedo={scene.future.length > 0} onSceneNameChange={scene.setSceneName} onPromptChange={scene.setPrompt} onPromptSubmit={() => void scene.runPrompt()} onControl={scene.control} onUndo={scene.undo} onRedo={scene.redo} onSave={() => void scene.save()} onLoad={() => void scene.loadSaved()} />
    <div className="sandbox-layout">
      <SandboxPalette saved={scene.saved} onAdd={scene.addObject} onLoad={scene.loadScene} />
      <section className="sandbox-board" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const type = event.dataTransfer.getData('scene-object') as SceneObjectType; if (['ball', 'box', 'ramp', 'platform', 'wall'].includes(type)) scene.addObject(type, dropPosition(event)); }}>
        <Canvas camera={{ position: [7, 7, 9], fov: 48 }} shadows><color attach="background" args={['#101827']} /><ambientLight intensity={0.8} /><directionalLight position={[5, 9, 3]} intensity={2} castShadow /><gridHelper args={[24, 24, '#536579', '#263345']} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.28, 0]} receiveShadow><planeGeometry args={[24, 24]} /><meshStandardMaterial color="#1b293a" /></mesh><PhysicsStepper scenario={scene.scenario} running={scene.running} /><Suspense fallback={null}>{scene.document.objects.map((object) => <group key={object.id} onClick={(event) => { event.stopPropagation(); scene.setSelected(object.id); }}><Body object={object} scenario={scene.scenario} /></group>)}</Suspense></Canvas>
      </section>
      <SandboxInspector current={scene.current} measurements={scene.measurements} onUpdate={scene.updateObject} onDelete={scene.removeObject} onDuplicate={scene.duplicateObject} />
    </div>
  </main>;
}

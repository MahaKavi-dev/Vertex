import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useCallback, useMemo, useRef, type DragEvent } from 'react';
import type { Mesh } from 'three';
import type { SceneObject, SceneObjectType } from '../../modules/physics/types/scene';
import { FixedStepAccumulator } from '../../modules/physics/calculations/fixedStepAccumulator';
import type { SandboxScenario } from '../../physics/scenarios/sandbox';
import { SandboxInspector } from './SandboxInspector';
import { SandboxPalette } from './SandboxPalette';
import { SandboxToolbar } from './SandboxToolbar';
import { useSandboxScene } from './useSandboxScene';
import './sandbox.css';

function SandboxRuntimeView({
  objects,
  scenario,
  running,
  onSelect,
}: {
  objects: SceneObject[];
  scenario: SandboxScenario | null;
  running: boolean;
  onSelect: (id: string) => void;
}) {
  const meshRefs = useRef(new Map<string, Mesh>());
  const accumulator = useMemo(() => new FixedStepAccumulator(), []);
  const setMeshRef = useCallback((id: string, mesh: Mesh | null) => {
    if (mesh) meshRefs.current.set(id, mesh);
    else meshRefs.current.delete(id);
  }, []);

  useFrame((_, delta) => {
    if (!scenario || !running || scenario.lifecycle !== 'RUNNING') {
      accumulator.reset();
    } else {
      // Rapier advances in fixed 1/60-second ticks, independent of display FPS.
      const steps = accumulator.advance(delta);
      for (let index = 0; index < steps && scenario.lifecycle === 'RUNNING'; index += 1) {
        scenario.step(1);
      }
      if (scenario.lifecycle !== 'RUNNING') accumulator.reset();
    }

    if (!scenario) return;
    const states = new Map(scenario.getState().objects.map((state) => [state.objectId, state]));
    for (const [id, mesh] of meshRefs.current) {
      const state = states.get(id);
      if (!state) continue;
      mesh.position.set(state.position.x, state.position.y, state.position.z);
      mesh.quaternion.set(state.rotation.x, state.rotation.y, state.rotation.z, state.rotation.w);
    }
  });

  return <Suspense fallback={null}>{objects.map((object) => <group key={object.id} onClick={(event) => { event.stopPropagation(); onSelect(object.id); }}>
    <mesh ref={(mesh) => setMeshRef(object.id, mesh)} position={object.position} rotation={object.rotation} castShadow receiveShadow>
      {object.type === 'ball' ? <sphereGeometry args={[Math.max(...object.size) / 2, 24, 16]} /> : <boxGeometry args={object.size} />}
      <meshStandardMaterial color={object.color} roughness={0.62} />
    </mesh>
  </group>)}</Suspense>;
}

export default function Sandbox() {
  const scene = useSandboxScene();
  const dropPosition = (event: DragEvent<HTMLElement>): [number, number, number] => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - rect.left) / rect.width - 0.5) * 12, 2, ((event.clientY - rect.top) / rect.height - 0.5) * 8];
  };
  return <main className="sandbox-page">
    <SandboxToolbar status={scene.status} sceneName={scene.sceneName} running={scene.running} prompt={scene.prompt} promptLoading={scene.promptLoading} promptError={scene.promptError} canUndo={scene.history.length > 0} canRedo={scene.future.length > 0} canSaveRun={scene.hasRun && !scene.running} onSceneNameChange={scene.setSceneName} onPromptChange={scene.setPrompt} onPromptSubmit={() => void scene.runPrompt()} onControl={scene.control} onUndo={scene.undo} onRedo={scene.redo} onSave={() => void scene.save()} onSaveRun={() => void scene.saveRun()} onLoad={() => void scene.loadSaved()} />
    <div className="sandbox-layout">
      <SandboxPalette saved={scene.saved} onAdd={scene.addObject} onLoad={scene.loadScene} />
      <section className="sandbox-board" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const type = event.dataTransfer.getData('scene-object') as SceneObjectType; if (['ball', 'box', 'ramp', 'platform', 'wall'].includes(type)) scene.addObject(type, dropPosition(event)); }}>
        <Canvas camera={{ position: [7, 7, 9], fov: 48 }} shadows><color attach="background" args={['#101827']} /><ambientLight intensity={0.8} /><directionalLight position={[5, 9, 3]} intensity={2} castShadow /><gridHelper args={[24, 24, '#536579', '#263345']} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.28, 0]} receiveShadow><planeGeometry args={[24, 24]} /><meshStandardMaterial color="#1b293a" /></mesh><SandboxRuntimeView objects={scene.document.objects} scenario={scene.scenario} running={scene.running} onSelect={scene.setSelected} /></Canvas>
      </section>
      <SandboxInspector current={scene.current} measurements={scene.measurements} onUpdate={scene.updateObject} onDelete={scene.removeObject} onDuplicate={scene.duplicateObject} />
    </div>
  </main>;
}

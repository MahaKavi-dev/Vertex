import type { SceneObject, SceneObjectType } from '../../modules/physics/types/scene';

interface Props {
  current: SceneObject | null;
  measurements: { energy: number; speeds: Array<{ id: string; speed: number }> };
  onUpdate: (key: keyof SceneObject, value: unknown) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}

export function SandboxInspector({ current, measurements, onUpdate, onDelete, onDuplicate }: Props) {
  const vector = (key: 'position' | 'rotation' | 'size' | 'initialVelocity', label: string) => current && <fieldset><legend>{label}</legend>{current[key].map((value, index) => <input key={index} aria-label={`${label} ${index + 1}`} type="number" step="0.1" min={key === 'size' ? '0.1' : undefined} value={value} onChange={(event) => { const next = [...current[key]] as [number, number, number]; next[index] = Number(event.target.value); onUpdate(key, next); }} />)}</fieldset>;
  return <aside className="sandbox-inspector"><h2>Inspector</h2>{current ? <><strong>{current.type as SceneObjectType}</strong>{vector('position', 'Position')}{vector('rotation', 'Rotation')}{vector('size', 'Size')}{vector('initialVelocity', 'Initial velocity')}<label>Mass<input type="number" min="0.01" step="0.1" value={current.mass} onChange={(event) => onUpdate('mass', Number(event.target.value))} /></label><label>Friction<input type="number" min="0" max="2" step="0.1" value={current.friction} onChange={(event) => onUpdate('friction', Number(event.target.value))} /></label><label>Restitution<input type="number" min="0" max="1" step="0.1" value={current.restitution} onChange={(event) => onUpdate('restitution', Number(event.target.value))} /></label><label>Color<input type="color" value={current.color} onChange={(event) => onUpdate('color', event.target.value)} /></label><label><input type="checkbox" checked={current.isStatic} onChange={(event) => onUpdate('isStatic', event.target.checked)} /> Static</label><button onClick={onDuplicate}>Duplicate</button><button onClick={onDelete}>Delete object</button></> : <p>Select an object to edit its properties.</p>}<h2>Live measurements</h2><p>Total kinetic energy: {measurements.energy.toFixed(2)} J</p>{measurements.speeds.map((item) => <p key={item.id}>{item.id}: {item.speed.toFixed(2)} m/s</p>)}</aside>;
}

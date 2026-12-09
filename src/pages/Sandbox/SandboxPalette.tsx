import type { SceneObjectType } from '../../modules/physics/types/scene';
import { palette } from './useSandboxScene';

interface Props {
  saved: Array<{ id: string; name: string; configuration: unknown }>;
  onAdd: (type: SceneObjectType) => void;
  onLoad: (configuration: unknown, experimentId?: string) => void;
}

export function SandboxPalette({ saved, onAdd, onLoad }: Props) {
  return <aside className="sandbox-palette">
    <h2>Instruments</h2>
    <p>Drag an instrument onto the board or click to add it.</p>
    <div className="sandbox-tool-grid">{palette.map((type, index) => <button className="sandbox-tool-card" key={type} draggable onDragStart={(event) => event.dataTransfer.setData('scene-object', type)} onClick={() => onAdd(type)}><strong>{index + 1}. {type}</strong><span>{type === 'ball' ? 'Steel ball' : type === 'box' ? 'Wooden block' : type === 'ramp' ? 'Inclined ramp' : type === 'platform' ? 'Lab bench' : 'Vertical wall'}</span></button>)}</div>
    <h2>Saved scenes</h2>
    {saved.map((item) => <button key={item.id} onClick={() => onLoad(item.configuration, item.id)}>{item.name}</button>)}
  </aside>;
}

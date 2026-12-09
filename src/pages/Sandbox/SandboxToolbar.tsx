interface Props {
  status: string;
  sceneName: string;
  running: boolean;
  prompt: string;
  promptLoading: boolean;
  promptError: string;
  canUndo: boolean;
  canRedo: boolean;
  canSaveRun: boolean;
  onSceneNameChange: (value: string) => void;
  onPromptChange: (value: string) => void;
  onPromptSubmit: () => void;
  onControl: (action: 'run' | 'pause' | 'reset') => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onSaveRun: () => void;
  onLoad: () => void;
}

export function SandboxToolbar(props: Props) {
  return <><header className="sandbox-top"><div><a href="/physics/experiments">← Experiments</a><h1>Physics Sandbox</h1><span>{props.status}</span></div><div className="sandbox-actions"><button onClick={() => props.onControl('run')} disabled={props.running}>Run</button><button onClick={() => props.onControl('pause')} disabled={!props.running}>Pause</button><button onClick={() => props.onControl('reset')}>Reset</button><button onClick={props.onUndo} disabled={!props.canUndo}>Undo</button><button onClick={props.onRedo} disabled={!props.canRedo}>Redo</button><input aria-label="Scene name" value={props.sceneName} onChange={(event) => props.onSceneNameChange(event.target.value)} /><button onClick={props.onSave}>Save scene</button><button onClick={props.onSaveRun} disabled={!props.canSaveRun}>Save run</button><button onClick={props.onLoad}>Load scenes</button></div></header><form className="sandbox-prompt" onSubmit={(event) => { event.preventDefault(); props.onPromptSubmit(); }}><label htmlFor="sandbox-ai-prompt">Describe a scene</label><input id="sandbox-ai-prompt" value={props.prompt} onChange={(event) => props.onPromptChange(event.target.value)} placeholder="A ball rolling down a ramp" /><button type="submit" disabled={props.promptLoading || !props.prompt.trim()}>{props.promptLoading ? 'Generating…' : 'Generate scene'}</button>{props.promptError && <span role="alert">{props.promptError}</span>}</form></>;
}

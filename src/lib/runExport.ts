import type { SavedRun } from './runs';
import type { SavedExperiment } from './experiments';
import { formatRunValue } from './comparison';

export interface RunExportJSON {
  experiment?: {
    id?: string;
    name?: string;
    description?: string | null;
    experiment_type?: string;
  };
  run: {
    id: string;
    status: string;
    started_at?: string | null;
    completed_at?: string | null;
    created_at?: string;
  };
  configuration: Record<string, unknown>;
  results: Record<string, unknown> | null;
}

/**
 * Escapes a single string/value for RFC 4180 CSV compliance.
 * Wraps in double quotes if value contains commas, double quotes, or newlines,
 * and doubles internal quotes.
 */
export function escapeCSVField(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates structured JSON object for a saved run.
 */
export function generateRunJSON(
  run: SavedRun,
  experiment?: SavedExperiment | null
): RunExportJSON {
  const expName = experiment?.name || run.experiments?.name;
  const expDesc = experiment?.description;
  const expType = experiment?.experiment_type || run.experiments?.experiment_type;
  const expId = experiment?.id || run.experiments?.id;

  const exportObj: RunExportJSON = {
    run: {
      id: run.id,
      status: run.status,
      ...(run.started_at !== undefined && { started_at: run.started_at }),
      ...(run.completed_at !== undefined && { completed_at: run.completed_at }),
      ...(run.created_at !== undefined && { created_at: run.created_at }),
    },
    configuration: (run.input_data || {}) as Record<string, unknown>,
    results: (run.result_data || null) as Record<string, unknown> | null,
  };

  if (expName || expType || expId) {
    exportObj.experiment = {
      ...(expId && { id: expId }),
      ...(expName && { name: expName }),
      ...(expDesc !== undefined && { description: expDesc }),
      ...(expType && { experiment_type: expType }),
    };
  }

  return exportObj;
}

/**
 * Generates formatted JSON string for a saved run.
 */
export function generateRunJSONString(
  run: SavedRun,
  experiment?: SavedExperiment | null
): string {
  const data = generateRunJSON(run, experiment);
  return JSON.stringify(data, null, 2);
}

/**
 * Generates human-readable CSV string for a saved run.
 */
export function generateRunCSVString(
  run: SavedRun,
  experiment?: SavedExperiment | null
): string {
  const rows: Array<[string, string, string]> = [];
  rows.push(['Category', 'Parameter', 'Value']);

  // Metadata
  const expName = experiment?.name || run.experiments?.name;
  if (expName) {
    rows.push(['Metadata', 'Experiment Name', expName]);
  }
  rows.push(['Metadata', 'Run ID', run.id]);
  rows.push(['Metadata', 'Status', run.status]);
  if (run.created_at) {
    rows.push(['Metadata', 'Created At', run.created_at]);
  }

  // Configuration
  const configMap: Record<string, { label: string; unit: string }> = {
    initialVelocity: { label: 'Initial Velocity', unit: 'm/s' },
    launchAngle: { label: 'Launch Angle', unit: '°' },
    initialHeight: { label: 'Initial Height', unit: 'm' },
    gravity: { label: 'Gravity', unit: 'm/s²' },
    mass: { label: 'Mass', unit: 'kg' },
    airResistance: { label: 'Air Resistance', unit: '' },
  };

  const inputData = (run.input_data || {}) as Record<string, unknown>;
  const processedConfigKeys = new Set<string>();

  // Process known config keys first in canonical order
  for (const [key, meta] of Object.entries(configMap)) {
    if (key in inputData) {
      processedConfigKeys.add(key);
      const val = inputData[key];
      const formattedVal = typeof val === 'number' ? formatRunValue(val, meta.unit) : String(val ?? '—');
      rows.push(['Configuration', meta.label, formattedVal]);
    }
  }

  // Any extra config keys
  for (const [key, val] of Object.entries(inputData)) {
    if (!processedConfigKeys.has(key)) {
      const formattedVal = typeof val === 'number' ? formatRunValue(val) : String(val ?? '—');
      rows.push(['Configuration', key, formattedVal]);
    }
  }

  // Results
  const resultData = (run.result_data || {}) as Record<string, unknown>;
  if (resultData.measurements && Array.isArray(resultData.measurements)) {
    const measurements = resultData.measurements as Array<{
      label?: string;
      id?: string;
      value?: number;
      unit?: string;
    }>;
    for (const m of measurements) {
      const label = m.label || m.id || 'Measurement';
      const formattedVal = formatRunValue(m.value, m.unit || '');
      rows.push(['Result', label, formattedVal]);
    }
  }

  // Other top-level result fields if present (e.g. summary)
  for (const [key, val] of Object.entries(resultData)) {
    if (key !== 'measurements' && val !== null && val !== undefined) {
      const valStr = typeof val === 'object' ? JSON.stringify(val) : String(val);
      rows.push(['Result', key, valStr]);
    }
  }

  return rows
    .map(([cat, param, val]) => `${escapeCSVField(cat)},${escapeCSVField(param)},${escapeCSVField(val)}`)
    .join('\n');
}

/**
 * Triggers a browser file download using Blob and ObjectURL.
 */
export function triggerDownload(content: string, filename: string, mimeType: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Helper to sanitize filenames.
 */
function sanitizeFilename(name: string): string {
  const sanitized = name.toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  return sanitized || 'experiment';
}

/**
 * Exports a run as a JSON file download.
 */
export function exportRunAsJSON(run: SavedRun, experiment?: SavedExperiment | null): void {
  const expName = experiment?.name || run.experiments?.name || 'run';
  const filename = `${sanitizeFilename(expName)}_run_${run.id.slice(0, 8)}.json`;
  const jsonStr = generateRunJSONString(run, experiment);
  triggerDownload(jsonStr, filename, 'application/json');
}

/**
 * Exports a run as a CSV file download.
 */
export function exportRunAsCSV(run: SavedRun, experiment?: SavedExperiment | null): void {
  const expName = experiment?.name || run.experiments?.name || 'run';
  const filename = `${sanitizeFilename(expName)}_run_${run.id.slice(0, 8)}.csv`;
  const csvStr = generateRunCSVString(run, experiment);
  triggerDownload(csvStr, filename, 'text/csv;charset=utf-8;');
}

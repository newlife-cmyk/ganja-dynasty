/**
 * Ganja Dynasty browser diagnostics.
 * Local-first by design: no telemetry is sent over the network. A bounded
 * event buffer is kept in memory and mirrored to localStorage so a crash or
 * reload does not erase the last useful events. Export is always user-driven.
 */
export type DiagnosticLevel = 'debug' | 'info' | 'warn' | 'error';

export interface DiagnosticRecord {
  id: string;
  timestamp: string;
  elapsedMs: number;
  sessionId: string;
  appVersion: string;
  level: DiagnosticLevel;
  scope: string;
  event: string;
  message: string;
  details?: unknown;
}

const STORAGE_KEY = 'ganja-dynasty:diagnostics:v1';
const ERROR_SUMMARY_STORAGE_KEY = 'ganja-dynasty:runtime-errors:v1';
const MAX_RECORDS = 350;
const MAX_DETAILS_DEPTH = 4;
const MAX_STRING_LENGTH = 1800;
const MAX_DETAIL_CHARS = 6000;
const REDACTED_KEY = /(password|passwd|token|authorization|cookie|secret|api[-_]?key)/i;

let appVersion = 'unknown';
let sessionId = createSessionId();
let sessionStartedAt = Date.now();
let records: DiagnosticRecord[] = [];
let initialized = false;
let persistScheduled = false;
let consoleCaptureInstalled = false;
const recentConsoleMessages = new Map<string, number>();
const subscribers = new Set<(items: readonly DiagnosticRecord[]) => void>();
const runtimeErrorAggregates = new Map<string, {
  signature: string;
  message: string;
  filename: string | null;
  line: number;
  column: number;
  count: number;
  firstAt: string;
  lastAt: string;
  lastLoggedAtMs: number;
}>();
let lastRenderObjectSnapshot: unknown = null;
let currentRenderZone: string | null = null;
let currentRenderFrame = 0;
const MAX_RUNTIME_ERROR_SIGNATURES = 24;
const RUNTIME_ERROR_REPEAT_LOG_MS = 4000;

function createSessionId(): string {
  try {
    return typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `gd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  } catch {
    return `gd-${Date.now().toString(36)}`;
  }
}

function safeUrl(value: string): string {
  if (value.startsWith('data:')) return 'data:[omitted]';
  try {
    const url = new URL(value, typeof location !== 'undefined' ? location.href : 'https://local.invalid');
    return `${url.origin}${url.pathname}`;
  } catch {
    return value.slice(0, 240).split('?')[0].split('#')[0];
  }
}

function safeText(value: string): string {
  const redacted = value
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[redacted]')
    .replace(/((?:access[_-]?token|refresh[_-]?token|token|password|passwd|api[_-]?key|authorization|secret)\s*[:=]\s*)(\"[^\"]*\"|'[^']*'|[^\s,;]+)/gi, '$1[redacted]')
    .replace(/https?:\/\/[^\s\"'<>]+/gi, value => safeUrl(value));
  return redacted.length > MAX_STRING_LENGTH ? `${redacted.slice(0, MAX_STRING_LENGTH)}…[truncated]` : redacted;
}

function normalize(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (value == null || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return safeText(value);
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'function') return `[Function ${(value as Function).name || 'anonymous'}]`;
  if (typeof value !== 'object') return String(value);
  if (depth >= MAX_DETAILS_DEPTH) return '[max-depth]';
  if (seen.has(value)) return '[circular]';
  seen.add(value);

  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack?.slice(0, MAX_STRING_LENGTH),
      cause: value.cause === undefined ? undefined : normalize(value.cause, depth + 1, seen),
    };
  }
  if (Array.isArray(value)) return value.slice(0, 40).map(item => normalize(item, depth + 1, seen));

  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>).slice(0, 60)) {
    output[key] = REDACTED_KEY.test(key)
      ? '[redacted]'
      : typeof entry === 'string' && /(url|src|href)$/i.test(key)
        ? safeUrl(entry)
        : normalize(entry, depth + 1, seen);
  }
  return output;
}

function notify(): void {
  // A broken UI subscriber must never interrupt the logger that is recording
  // the original engine error. Isolate every listener independently.
  for (const subscriber of subscribers) {
    try { subscriber(records); } catch { /* Diagnostics must remain non-throwing. */ }
  }
}

function persistNow(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(-MAX_RECORDS)));
    localStorage.setItem(ERROR_SUMMARY_STORAGE_KEY, JSON.stringify(readRuntimeErrorSummary()));
  } catch {
    // Storage can be disabled, full, or unavailable in private browsing.
  }
}

function schedulePersist(): void {
  if (persistScheduled || typeof window === 'undefined') return;
  persistScheduled = true;
  window.setTimeout(() => {
    persistScheduled = false;
    persistNow();
  }, 180);
}

function hydratePreviousRecords(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return;
    const validRecords = parsed.slice(-MAX_RECORDS).filter((item): item is DiagnosticRecord => Boolean(
      item && typeof item === 'object' && typeof (item as DiagnosticRecord).event === 'string',
    ));
    const kept: DiagnosticRecord[] = [];
    const repeatedErrors = new Map<string, { first: DiagnosticRecord; last: DiagnosticRecord; count: number; filename: string | null; line: number; column: number }>();
    for (const record of validRecords) {
      if (record.event !== 'window.error') { kept.push(record); continue; }
      const details = record.details && typeof record.details === 'object' ? record.details as Record<string, unknown> : {};
      const filename = typeof details.filename === 'string' ? details.filename : null;
      const line = typeof details.line === 'number' ? details.line : 0;
      const column = typeof details.column === 'number' ? details.column : 0;
      const signature = `${record.message}|${filename ?? ''}|${line}|${column}`;
      const current = repeatedErrors.get(signature);
      if (current) {
        current.last = record;
        current.count += 1;
      } else {
        kept.push(record);
        repeatedErrors.set(signature, { first: record, last: record, count: 1, filename, line, column });
      }
    }
    for (const [signature, repeated] of repeatedErrors) {
      runtimeErrorAggregates.set(signature, {
        signature, message: repeated.first.message, filename: repeated.filename,
        line: repeated.line, column: repeated.column, count: repeated.count,
        firstAt: repeated.first.timestamp, lastAt: repeated.last.timestamp, lastLoggedAtMs: 0,
      });
      if (repeated.count > 1) {
        kept.push({
          ...repeated.last,
          id: `${Date.now().toString(36)}-hydrated-${kept.length.toString(36)}`,
          level: 'warn',
          scope: 'runtime',
          event: 'window.error.hydrated_repeats',
          message: 'Les occurrences identiques de l’ancienne session ont été regroupées.',
          details: { message: repeated.first.message, filename: repeated.filename, line: repeated.line, column: repeated.column, repeatedCount: repeated.count, firstAt: repeated.first.timestamp, lastAt: repeated.last.timestamp },
        });
      }
    }
    records = kept.slice(-MAX_RECORDS);
  } catch {
    records = [];
    runtimeErrorAggregates.clear();
  }
  try {
    const rawErrors = localStorage.getItem(ERROR_SUMMARY_STORAGE_KEY);
    const parsedErrors = rawErrors ? JSON.parse(rawErrors) as unknown : [];
    if (Array.isArray(parsedErrors)) {
      for (const item of parsedErrors.slice(0, MAX_RUNTIME_ERROR_SIGNATURES)) {
        if (!item || typeof item !== 'object') continue;
        const value = item as { message?: unknown; filename?: unknown; line?: unknown; column?: unknown; count?: unknown; firstAt?: unknown; lastAt?: unknown };
        if (typeof value.message !== 'string' || typeof value.count !== 'number') continue;
        const filename = typeof value.filename === 'string' ? value.filename : null;
        const line = typeof value.line === 'number' ? value.line : 0;
        const column = typeof value.column === 'number' ? value.column : 0;
        const signature = `${value.message}|${filename ?? ''}|${line}|${column}`;
        runtimeErrorAggregates.set(signature, {
          signature, message: value.message, filename, line, column,
          count: value.count,
          firstAt: typeof value.firstAt === 'string' ? value.firstAt : new Date().toISOString(),
          lastAt: typeof value.lastAt === 'string' ? value.lastAt : new Date().toISOString(),
          lastLoggedAtMs: 0,
        });
      }
    }
  } catch {
    runtimeErrorAggregates.clear();
  }
}

function consoleMessage(args: unknown[]): string {
  const first = args[0];
  if (first instanceof Error) return `${first.name}: ${first.message}`;
  if (typeof first === 'string') return first;
  try { return JSON.stringify(normalize(args)).slice(0, MAX_STRING_LENGTH); }
  catch { return 'Message console non sérialisable.'; }
}

function installConsoleCapture(): void {
  if (consoleCaptureInstalled || typeof console === 'undefined') return;
  consoleCaptureInstalled = true;
  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);
  const capture = (level: 'warn' | 'error', args: unknown[]) => {
    const message = consoleMessage(args);
    const signature = `${level}:${message}`;
    const now = Date.now();
    const previous = recentConsoleMessages.get(signature) ?? 0;
    if (now - previous < 1800) return;
    recentConsoleMessages.set(signature, now);
    if (recentConsoleMessages.size > 80) {
      for (const [key, timestamp] of recentConsoleMessages) if (now - timestamp > 10000) recentConsoleMessages.delete(key);
    }
    logDiagnostic(level, 'console', level === 'error' ? 'console.error' : 'console.warn', message, {
      args: normalize(args),
      zone: typeof document !== 'undefined' ? document.querySelector('[data-world-zone]')?.getAttribute('data-world-zone') ?? null : null,
    });
  };
  console.error = (...args: unknown[]) => { originalError(...args); capture('error', args); };
  console.warn = (...args: unknown[]) => { originalWarn(...args); capture('warn', args); };
}

export function beginRenderDiagnosticFrame(zone: string, frame: number): void {
  currentRenderZone = zone;
  currentRenderFrame = frame;
  lastRenderObjectSnapshot = null;
}

export function setLastRenderObjectSnapshot(snapshot: unknown): void {
  // The renderer updates one mutable context object for every submitted mesh.
  // Keep the reference hot-path allocation-free; expand it only on errors/export.
  lastRenderObjectSnapshot = snapshot;
}

function describeLastRenderObjectSnapshot(): unknown {
  if (!lastRenderObjectSnapshot || typeof lastRenderObjectSnapshot !== 'object') return null;
  const context = lastRenderObjectSnapshot as {
    zone?: string;
    object?: { type?: string; name?: string; uuid?: string; parent?: any; morphTargetInfluences?: unknown; morphTargetDictionary?: unknown };
    geometry?: { type?: string; name?: string; uuid?: string; attributes?: Record<string, unknown>; morphAttributes?: Record<string, unknown>; groups?: unknown[]; drawRange?: { start?: number; count?: number }; index?: { count?: number; array?: ArrayLike<number> } | null };
    material?: unknown;
    camera?: { type?: string; name?: string };
    renderer?: { localClippingEnabled?: boolean; clippingPlanes?: unknown; info?: { render?: { calls?: number; triangles?: number }; memory?: { geometries?: number; textures?: number } } };
    group?: { name: string | null; type: string; uuid: string } | null;
  };
  const object = context.object;
  const path: string[] = [];
  let current = object;
  while (current && path.length < 8) {
    path.unshift(current.name || current.type || 'Object3D');
    current = current.parent;
  }
  const geometry = context.geometry;
  const rawMaterials = Array.isArray(context.material) ? context.material : context.material ? [context.material] : [];
  const materials = rawMaterials.slice(0, 8).map((value: any) => ({
    name: value?.name || 'unnamed',
    type: value?.type || 'unknown',
    clippingPlanes: Array.isArray(value?.clippingPlanes) ? value.clippingPlanes.length : value?.clippingPlanes === null ? 'null' : typeof value?.clippingPlanes,
    shaderMaterial: value?.isShaderMaterial === true,
    rawShaderMaterial: value?.isRawShaderMaterial === true,
    uniformsGroups: Array.isArray(value?.uniformsGroups) ? value.uniformsGroups.length : value?.uniformsGroups === undefined ? 'undefined' : typeof value?.uniformsGroups,
    uniformsKeys: value?.uniforms && typeof value.uniforms === 'object' ? Object.keys(value.uniforms).slice(0, 24) : null,
    side: value?.side ?? null,
    visible: value?.visible ?? null,
  }));
  const renderer = context.renderer;
  return {
    zone: context.zone ?? null,
    object: object ? {
      type: object.type, name: object.name || null, uuid: object.uuid, path,
      morphTargetInfluences: Array.isArray(object.morphTargetInfluences)
        ? { type: 'array', length: object.morphTargetInfluences.length, values: object.morphTargetInfluences.slice(0, 16) }
        : { type: typeof object.morphTargetInfluences, value: object.morphTargetInfluences === null ? 'null' : undefined },
      morphTargetDictionary: object.morphTargetDictionary && typeof object.morphTargetDictionary === 'object'
        ? Object.fromEntries(Object.entries(object.morphTargetDictionary).slice(0, 16))
        : { type: typeof object.morphTargetDictionary },
    } : null,
    geometry: geometry ? {
      type: geometry.type,
      name: geometry.name || null,
      uuid: geometry.uuid,
      attributes: Object.fromEntries(Object.entries(geometry.attributes ?? {}).slice(0, 32).map(([key, value]: [string, any]) => [key, {
        count: Number.isFinite(value?.count) ? value.count : null,
        itemSize: Number.isFinite(value?.itemSize) ? value.itemSize : null,
        arrayLength: Number.isFinite(value?.array?.length) ? value.array.length : Number.isFinite(value?.data?.array?.length) ? value.data.array.length : null,
      }])),
      morphAttributes: Object.fromEntries(Object.entries(geometry.morphAttributes ?? {}).map(([key, value]) => [key, Array.isArray(value) ? value.length : 'invalid'])),
      indexCount: geometry.index?.count ?? null,
      indexArrayLength: Number.isFinite((geometry.index?.array as any)?.length) ? (geometry.index?.array as any).length : null,
      groupCount: Array.isArray(geometry.groups) ? geometry.groups.length : typeof geometry.groups,
      groups: Array.isArray(geometry.groups) ? geometry.groups.slice(0, 12) : null,
      drawRange: geometry.drawRange ? { start: geometry.drawRange.start ?? null, count: geometry.drawRange.count ?? null } : null,
    } : null,
    drawGroup: context.group ?? null,
    materials,
    camera: context.camera ? { type: context.camera.type, name: context.camera.name || null } : null,
    renderer: renderer ? {
      localClippingEnabled: renderer.localClippingEnabled,
      globalClippingPlaneState: Array.isArray(renderer.clippingPlanes) ? 'array' : typeof renderer.clippingPlanes,
      globalClippingPlanes: Array.isArray(renderer.clippingPlanes) ? renderer.clippingPlanes.length : typeof renderer.clippingPlanes,
      calls: renderer.info?.render?.calls ?? null,
      triangles: renderer.info?.render?.triangles ?? null,
      geometries: renderer.info?.memory?.geometries ?? null,
      textures: renderer.info?.memory?.textures ?? null,
    } : null,
  };
}

export function readLastRenderObjectSnapshot(): unknown {
  return describeLastRenderObjectSnapshot();
}

export function readRuntimeErrorSummary(): Array<{
  message: string; filename: string | null; line: number; column: number; count: number;
  firstAt: string; lastAt: string;
}> {
  return Array.from(runtimeErrorAggregates.values())
    .sort((a, b) => b.count - a.count)
    .map(({ message, filename, line, column, count, firstAt, lastAt }) => ({
      message, filename, line, column, count, firstAt, lastAt,
    }));
}

function captureWindowRuntimeError(event: ErrorEvent): void {
  const message = event.message || 'Erreur JavaScript globale.';
  const filename = event.filename ? safeUrl(event.filename) : null;
  const line = event.lineno || 0;
  const column = event.colno || 0;
  const signature = `${message}|${filename ?? ''}|${line}|${column}`;
  const now = Date.now();
  const timestamp = new Date(now).toISOString();
  let aggregate = runtimeErrorAggregates.get(signature);
  if (!aggregate) {
    if (runtimeErrorAggregates.size >= MAX_RUNTIME_ERROR_SIGNATURES) {
      const oldest = Array.from(runtimeErrorAggregates.entries()).sort((a, b) => a[1].lastLoggedAtMs - b[1].lastLoggedAtMs)[0];
      if (oldest) runtimeErrorAggregates.delete(oldest[0]);
    }
    aggregate = {
      signature, message, filename, line, column, count: 0,
      firstAt: timestamp, lastAt: timestamp, lastLoggedAtMs: 0,
    };
    runtimeErrorAggregates.set(signature, aggregate);
  }
  aggregate.count += 1;
  aggregate.lastAt = timestamp;

  const details = {
    filename, line, column,
    error: normalize(event.error),
    repeatedCount: aggregate.count,
    zone: currentRenderZone ?? (typeof document !== 'undefined' ? document.querySelector('[data-world-zone]')?.getAttribute('data-world-zone') ?? null : null),
    renderFrame: currentRenderFrame,
    lastRenderObject: describeLastRenderObjectSnapshot(),
  };
  if (aggregate.count === 1) {
    aggregate.lastLoggedAtMs = now;
    logDiagnostic('error', 'runtime', 'window.error', message, details);
  } else if (now - aggregate.lastLoggedAtMs >= RUNTIME_ERROR_REPEAT_LOG_MS) {
    aggregate.lastLoggedAtMs = now;
    logDiagnostic('warn', 'runtime', 'window.error.repeated', 'Une erreur moteur identique se répète pendant le rendu.', details);
  }
}

export function initializeGameDiagnostics(version: string): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  appVersion = version;
  hydratePreviousRecords();
  logDiagnostic('info', 'runtime', 'session.started', 'Session de jeu démarrée.', {
    version,
    previousRecords: records.length,
    previousRuntimeErrors: readRuntimeErrorSummary(),
    href: safeUrl(window.location.href),
    userAgent: navigator.userAgent,
    language: navigator.language,
    hardwareConcurrency: navigator.hardwareConcurrency ?? null,
    deviceMemoryGb: (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null,
    viewport: { width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio || 1 },
  });

  window.addEventListener('error', event => {
    const target = event.target;
    if (target && target !== window && target instanceof HTMLElement) {
      const element = target as HTMLElement & { src?: string; href?: string };
      logDiagnostic('error', 'assets', 'dom.resource.failed', 'Une ressource HTML n’a pas pu être chargée.', {
        tag: element.tagName,
        source: element.src ? safeUrl(element.src) : element.href ? safeUrl(element.href) : null,
        id: element.id || null,
        className: typeof element.className === 'string' ? element.className.slice(0, 160) : null,
      });
      return;
    }
    captureWindowRuntimeError(event);
  }, true);

  window.addEventListener('unhandledrejection', event => {
    logDiagnostic('error', 'runtime', 'promise.unhandled_rejection', 'Une promesse a été rejetée sans gestionnaire.', {
      reason: normalize(event.reason),
    });
  });

  window.addEventListener('pagehide', () => {
    logDiagnostic('info', 'runtime', 'session.pagehide', 'La page quitte le premier plan ou se ferme.');
    persistNow();
  });
  window.addEventListener('online', () => logDiagnostic('info', 'network', 'network.online', 'La connexion réseau est disponible.'));
  window.addEventListener('offline', () => logDiagnostic('warn', 'network', 'network.offline', 'La connexion réseau est indisponible.'));
  document.addEventListener('visibilitychange', () => logDiagnostic('debug', 'runtime', 'page.visibility', 'La visibilité de la page a changé.', {
    visibility: document.visibilityState,
  }));
  installConsoleCapture();

  if ('PerformanceObserver' in window) {
    try {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.duration < 120) continue;
          logDiagnostic('warn', 'performance', 'browser.long_task', 'Tâche JavaScript longue détectée.', {
            durationMs: Math.round(entry.duration * 10) / 10,
            startTimeMs: Math.round(entry.startTime),
          });
        }
      });
      observer.observe({ type: 'longtask', buffered: true });
    } catch {
      // Long Tasks API is not available in every browser.
    }

    try {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
          if (entry.duration < 1800) continue;
          logDiagnostic('warn', 'assets', 'resource.slow', 'Chargement de ressource particulièrement lent.', {
            name: safeUrl(entry.name),
            durationMs: Math.round(entry.duration),
            transferSize: entry.transferSize || null,
            decodedBodySize: entry.decodedBodySize || null,
          });
        }
      });
      observer.observe({ type: 'resource', buffered: true });
    } catch {
      // Resource Timing is best-effort only.
    }
  }
}

export function logDiagnostic(
  level: DiagnosticLevel,
  scope: string,
  event: string,
  message: string,
  details?: unknown,
): DiagnosticRecord {
  let normalizedDetails = details === undefined ? undefined : normalize(details);
  if (normalizedDetails !== undefined) {
    try {
      const serialized = JSON.stringify(normalizedDetails);
      if (serialized.length > MAX_DETAIL_CHARS) normalizedDetails = { truncated: true, originalChars: serialized.length, preview: serialized.slice(0, MAX_DETAIL_CHARS - 80) };
    } catch {
      normalizedDetails = '[details serialization failed]';
    }
  }
  const record: DiagnosticRecord = {
    id: `${Date.now().toString(36)}-${records.length.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    elapsedMs: Math.max(0, Date.now() - sessionStartedAt),
    sessionId,
    appVersion,
    level,
    scope,
    event,
    message: safeText(message),
    details: normalizedDetails,
  };
  records = [...records.slice(-(MAX_RECORDS - 1)), record];
  notify();
  if (level === 'error' || level === 'warn' || event.includes('transition') || event.includes('session.started')) persistNow();
  else schedulePersist();
  return record;
}

export function logException(error: unknown, scope: string, event: string, details?: unknown): DiagnosticRecord {
  const normalized = normalize(error);
  const message = error instanceof Error ? error.message : String(error ?? 'Erreur inconnue');
  return logDiagnostic('error', scope, event, message, { ...((details && typeof details === 'object') ? details as object : { context: details }), error: normalized });
}

export function readDiagnosticRecords(): readonly DiagnosticRecord[] {
  return records;
}

export function subscribeDiagnosticRecords(subscriber: (items: readonly DiagnosticRecord[]) => void): () => void {
  subscribers.add(subscriber);
  try { subscriber(records); } catch { /* A UI listener cannot break subscription setup. */ }
  return () => subscribers.delete(subscriber);
}

export function clearDiagnosticRecords(): void {
  records = [];
  runtimeErrorAggregates.clear();
  if (typeof localStorage !== 'undefined') {
    try { localStorage.removeItem(ERROR_SUMMARY_STORAGE_KEY); } catch { /* storage is optional */ }
  }
  persistNow();
  notify();
  logDiagnostic('info', 'diagnostics', 'records.cleared', 'Le journal local a été vidé.');
}

export function buildDiagnosticReport(): object {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const perf = typeof performance !== 'undefined' ? performance : null;
  const memory = perf as (Performance & { memory?: { usedJSHeapSize?: number; totalJSHeapSize?: number; jsHeapSizeLimit?: number } }) | null;
  return {
    product: 'GANJA DYNASTY',
    appVersion,
    generatedAt: new Date().toISOString(),
    sessionId,
    runtimeErrorSummary: readRuntimeErrorSummary(),
    lastRenderObjectSnapshot: describeLastRenderObjectSnapshot(),
    environment: nav ? {
      userAgent: nav.userAgent,
      platform: nav.platform,
      language: nav.language,
      hardwareConcurrency: nav.hardwareConcurrency ?? null,
      deviceMemoryGb: (nav as Navigator & { deviceMemory?: number }).deviceMemory ?? null,
      viewport: typeof window !== 'undefined' ? { width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio || 1 } : null,
      jsHeap: memory?.memory ? {
        usedMb: Math.round((memory.memory.usedJSHeapSize ?? 0) / 1048576),
        totalMb: Math.round((memory.memory.totalJSHeapSize ?? 0) / 1048576),
        limitMb: Math.round((memory.memory.jsHeapSizeLimit ?? 0) / 1048576),
      } : null,
    } : null,
    records,
  };
}

export function downloadDiagnosticReport(): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([JSON.stringify(buildDiagnosticReport(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `ganja-dynasty-diagnostics-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  logDiagnostic('info', 'diagnostics', 'report.exported', 'Rapport de diagnostic exporté.');
}

export function installThreeLoadingDiagnostics(manager: { onStart?: (url: string, loaded: number, total: number) => void; onLoad?: () => void; onError?: (url: string) => void }): void {
  const previousStart = manager.onStart;
  const previousLoad = manager.onLoad;
  const previousError = manager.onError;
  manager.onStart = (url, loaded, total) => {
    previousStart?.(url, loaded, total);
    logDiagnostic('debug', 'assets', 'three.load.started', 'Chargement d’un asset Three.js.', { url: safeUrl(url), loaded, total });
  };
  manager.onLoad = () => {
    previousLoad?.();
    logDiagnostic('info', 'assets', 'three.load.complete', 'File d’assets Three.js terminée.');
  };
  manager.onError = url => {
    previousError?.(url);
    logDiagnostic('error', 'assets', 'three.load.failed', 'Échec du chargement d’un asset Three.js.', { url: safeUrl(url) });
  };
}

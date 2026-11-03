type Listener = () => void;

const listeners = new Map<string, Set<Listener>>();

export function onTabReselect(name: string, listener: Listener): () => void {
  const group = listeners.get(name) ?? new Set<Listener>();
  group.add(listener);
  listeners.set(name, group);
  return () => group.delete(listener);
}

export function emitTabReselect(name: string): void {
  listeners.get(name)?.forEach((listener) => listener());
}

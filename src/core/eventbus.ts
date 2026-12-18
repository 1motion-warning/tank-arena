export class EventBus<M extends Record<string, unknown>> {
  private handlers = new Map<string, Set<(p: unknown) => void>>();

  on<K extends keyof M & string>(key: K, fn: (p: M[K]) => void): () => void {
    const set = this.handlers.get(key) ?? new Set<(p: unknown) => void>();
    const wrapped = (p: unknown): void => { fn(p as M[K]); };
    set.add(wrapped);
    this.handlers.set(key, set);
    return () => { set.delete(wrapped); };
  }

  emit<K extends keyof M & string>(key: K, payload: M[K]): void {
    const set = this.handlers.get(key);
    if (set) for (const fn of set) fn(payload);
  }

  clear(): void { this.handlers.clear(); }
}

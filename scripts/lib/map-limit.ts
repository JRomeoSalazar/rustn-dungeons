import { availableParallelism } from 'node:os';

/** Como Promise.all con map, pero sin lanzar más tareas a la vez que procesadores. */
export async function mapLimit<T, R>(items: T[], task: (item: T) => Promise<R>, limit = availableParallelism()): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]!);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

import { LayoutScene } from '../types/studio';

export function sceneAt(scenes: LayoutScene[], time: number): LayoutScene | null {
  return scenes.reduce<LayoutScene | null>(
    (active, scene) =>
      scene.startTime <= time &&
      time < scene.endTime &&
      (!active || scene.startTime >= active.startTime)
        ? scene
        : active,
    null
  );
}

/** A new interval changes only its own time, retaining earlier and later scenes. */
export function insertTimedScene(scenes: LayoutScene[], next: LayoutScene): LayoutScene[] {
  return [
    ...scenes.flatMap((old) => {
      if (old.endTime <= next.startTime || old.startTime >= next.endTime) return [old];
      const kept: LayoutScene[] = [];
      if (old.startTime < next.startTime) kept.push({ ...old, endTime: next.startTime });
      if (old.endTime > next.endTime) {
        kept.push({
          ...old,
          id: `${old.id}-after-${next.id}`,
          startTime: next.endTime,
          transitionDuration: 0,
        });
      }
      return kept;
    }),
    next,
  ].sort((a, b) => a.startTime - b.startTime);
}

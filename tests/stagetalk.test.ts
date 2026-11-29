import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../app/renderer/ui/panels', () => ({ renderBoard: () => {}, showParcel: () => {} }));
import { Stage } from '../app/renderer/stage/stage';
import type { ActorId } from '../app/shared/types';

// plan-2.0.md J34: a keeper mutters a line of small talk, then is clicked and answers. When the small talk's time is up
// it must not take the answer down with it; only the line it put up.

function fakeScene() {
  const speech = new Map<ActorId, string>();
  return {
    speech,
    say: (who: ActorId, text: string | null) => void (text === null ? speech.delete(who) : speech.set(who, text)),
    isSaying: (who: ActorId, text: string) => speech.get(who) === text,
    busyTalking: () => false,
    lookAt: () => {},
  };
}

afterEach(() => vi.useRealTimers());

describe('small talk and an answer at once', () => {
  it('the small talk ending leaves the answer said over it', async () => {
    vi.useFakeTimers();
    const scene = fakeScene();
    const stage = Object.create(Stage.prototype) as Stage;
    (stage as unknown as { scene: unknown }).scene = scene;
    const talking = stage.talk([{ speaker: 'aqian', text: 'Quiet morning.' }]);
    expect(scene.speech.get('aqian')).toBe('Quiet morning.');
    const answering = stage.answer('aqian', 'Sharp knife, straight edge, every time.');
    await vi.advanceTimersByTimeAsync(4500);
    expect(scene.speech.get('aqian')).toBe('Sharp knife, straight edge, every time.');
    await vi.advanceTimersByTimeAsync(10_000);
    await Promise.all([talking, answering]);
    expect(scene.speech.has('aqian')).toBe(false);
  });
});

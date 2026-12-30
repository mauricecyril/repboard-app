import { afterEach } from 'vitest';
// Long tests without a pause keep the runner's own timers waiting, so it reports a timeout. A short break after each test lets them run.
afterEach(() => new Promise<void>((r) => setTimeout(r)));

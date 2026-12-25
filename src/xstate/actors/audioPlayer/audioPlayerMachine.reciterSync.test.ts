/* eslint-disable max-lines */
/* eslint-disable react-func/max-lines-per-function */
import { describe, expect, it, vi } from 'vitest';
import { interpret } from 'xstate';

import { audioPlayerMachine } from './audioPlayerMachine';

import AudioData from 'types/AudioData';

interface MockAudioElement {
  src: string;
  currentTime: number;
  readyState: number;
  playbackRate: number;
  volume: number;
  load: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  play: ReturnType<typeof vi.fn>;
}

const createMockAudioElement = (initialReadyState = 0): MockAudioElement => {
  const el: MockAudioElement = {
    src: '',
    currentTime: 0,
    readyState: initialReadyState,
    playbackRate: 1,
    volume: 1,
    load: vi.fn(() => {
      // Simulate browser resetting readyState and currentTime upon .load()
      el.readyState = 0;
      el.currentTime = 0;
    }),
    pause: vi.fn(),
    play: vi.fn(() => Promise.resolve()),
  };
  return el;
};

const createAudioData = (
  reciterId: number,
  chapterId: number,
  ayahTimestampsMs: Array<[number, number]> = [
    [0, 5_000],
    [5_000, 12_000],
    [12_000, 20_000],
  ],
): AudioData => ({
  id: reciterId * 1000 + chapterId,
  chapterId,
  fileSize: 1024,
  format: 'mp3',
  audioUrl: `https://audio.example.com/reciter-${reciterId}/surah-${chapterId}.mp3`,
  duration: ayahTimestampsMs.length ? ayahTimestampsMs[ayahTimestampsMs.length - 1][1] : 30_000,
  reciterId,
  verseTimings: ayahTimestampsMs.map(([timestampFrom, timestampTo], idx) => ({
    verseKey: `${chapterId}:${idx + 1}`,
    timestampFrom,
    timestampTo,
    duration: timestampTo - timestampFrom,
    segments: [],
  })),
});

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

const createDeferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const flushMicrotasks = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('audioPlayerMachine reciter-sync flows', () => {
  it('switches reciter while playing: pauses old audio, loads new src, ignores premature PAUSE, preserves ayah, seeks on METADATA_LOADED, and resumes', async () => {
    const audioEl = createMockAudioElement(0);
    const reciter7Data = createAudioData(7, 67, [
      [0, 4_000],
      [4_000, 10_000],
      [10_000, 18_000],
    ]);
    const reciter2Data = createAudioData(2, 67, [
      [0, 6_000],
      [6_000, 15_000],
      [15_000, 25_000],
    ]);

    const fetchReciter = vi.fn((context) =>
      Promise.resolve(context.reciterId === 7 ? reciter7Data : reciter2Data),
    );

    const service = interpret(
      audioPlayerMachine.withConfig({
        services: {
          fetchReciter,
          initMediaSession: () => () => undefined,
        },
      }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });

      // Start playing Surah 67, Ayah 2 with default reciter 7
      service.send({ type: 'PLAY_AYAH', surah: 67, ayahNumber: 2 });
      await flushMicrotasks();

      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING')).toBe(
        true,
      );
      audioEl.readyState = 4;
      service.send({ type: 'METADATA_LOADED' });
      service.send({ type: 'CAN_PLAY' });
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.ACTIVE')).toBe(
        true,
      );
      expect(audioEl.currentTime).toBe(4);
      expect(service.getSnapshot().context.elapsed).toBe(4);

      service.send({ type: 'PROGRESS', timestamp: 12 });
      expect(service.getSnapshot().context.downloadProgress).toBe(12);

      audioEl.pause.mockClear();
      audioEl.load.mockClear();
      audioEl.play.mockClear();

      // Switch to reciter 2 while playing Ayah 2
      service.send({ type: 'CHANGE_RECITER', reciterId: 2 });

      expect(audioEl.pause).toHaveBeenCalledTimes(1);
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA')).toBe(true);
      expect(service.getSnapshot().context.reciterId).toBe(2);
      expect(service.getSnapshot().context.previousReciterId).toBe(7);
      expect(service.getSnapshot().context.downloadProgress).toBe(0);
      expect(service.getSnapshot().context.ayahNumber).toBe(2);

      await flushMicrotasks();

      // After fetch completes: src updated, .load() called, pendingSeekTime stored for Ayah 2 (6s)
      expect(audioEl.src).toBe(reciter2Data.audioUrl);
      expect(audioEl.load).toHaveBeenCalledTimes(1);
      expect(audioEl.play).toHaveBeenCalledTimes(1);
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING')).toBe(
        true,
      );
      expect(service.getSnapshot().context.ayahNumber).toBe(2);
      expect(service.getSnapshot().context.pendingSeekTime).toBe(6);
      expect(service.getSnapshot().context.elapsed).toBe(6);

      // Simulate synchronous PAUSE triggered by .load() while readyState === 0 / pendingSeekTime != null
      service.send({ type: 'PAUSE' });
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING')).toBe(
        true,
      );

      // Metadata loads -> seeks audioEl.currentTime to Ayah 2 (6s) and clears pendingSeekTime
      audioEl.readyState = 1;
      service.send({ type: 'METADATA_LOADED' });
      expect(audioEl.currentTime).toBe(6);
      expect(service.getSnapshot().context.elapsed).toBe(6);
      expect(service.getSnapshot().context.pendingSeekTime).toBeNull();

      // Can play -> transitions to PLAYING.ACTIVE
      service.send({ type: 'CAN_PLAY' });
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.ACTIVE')).toBe(
        true,
      );
    } finally {
      service.stop();
    }
  });

  it('switches reciter while paused: loads new src, stays paused, and seeks to active ayah on METADATA_LOADED', async () => {
    const audioEl = createMockAudioElement(0);
    const reciter7Data = createAudioData(7, 1, [
      [0, 3_000],
      [3_000, 7_000],
      [7_000, 11_000],
    ]);
    const reciter5Data = createAudioData(5, 1, [
      [0, 5_000],
      [5_000, 12_000],
      [12_000, 20_000],
    ]);

    const fetchReciter = vi.fn((context) =>
      Promise.resolve(context.reciterId === 7 ? reciter7Data : reciter5Data),
    );

    const service = interpret(
      audioPlayerMachine.withConfig({
        services: {
          fetchReciter,
          initMediaSession: () => () => undefined,
        },
      }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });

      service.send({ type: 'PLAY_AYAH', surah: 1, ayahNumber: 3 });
      await flushMicrotasks();
      audioEl.readyState = 4;
      service.send({ type: 'METADATA_LOADED' });
      service.send({ type: 'CAN_PLAY' });

      // Pause at Ayah 3
      service.send({ type: 'TOGGLE' });
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE')).toBe(
        true,
      );

      audioEl.play.mockClear();
      audioEl.load.mockClear();

      // Switch to reciter 5 while paused
      service.send({ type: 'CHANGE_RECITER', reciterId: 5 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA_AND_PAUSE')).toBe(true);

      await flushMicrotasks();

      expect(audioEl.src).toBe(reciter5Data.audioUrl);
      expect(audioEl.load).toHaveBeenCalledTimes(1);
      expect(audioEl.play).not.toHaveBeenCalled();
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE')).toBe(
        true,
      );
      expect(service.getSnapshot().context.ayahNumber).toBe(3);
      expect(service.getSnapshot().context.pendingSeekTime).toBe(12);
      expect(service.getSnapshot().context.elapsed).toBe(12);

      // Metadata loads while paused -> applies pending seek to Ayah 3 (12s) and remains paused
      audioEl.readyState = 1;
      service.send({ type: 'METADATA_LOADED' });
      expect(audioEl.currentTime).toBe(12);
      expect(service.getSnapshot().context.elapsed).toBe(12);
      expect(service.getSnapshot().context.pendingSeekTime).toBeNull();
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE')).toBe(
        true,
      );
    } finally {
      service.stop();
    }
  });

  it('handles rapid double reciter switch by canceling the stale fetch and settling on the second reciter', async () => {
    const audioEl = createMockAudioElement(0);
    const initialData = createAudioData(7, 67);
    const firstSwitchDeferred = createDeferred<AudioData>();
    const secondSwitchDeferred = createDeferred<AudioData>();
    const secondReciterData = createAudioData(9, 67, [
      [0, 8_000],
      [8_000, 16_000],
    ]);

    const fetchReciter = vi.fn((context) => {
      if (context.reciterId === 7) return Promise.resolve(initialData);
      if (context.reciterId === 2) return firstSwitchDeferred.promise;
      return secondSwitchDeferred.promise;
    });

    const service = interpret(
      audioPlayerMachine.withConfig({
        services: {
          fetchReciter,
          initMediaSession: () => () => undefined,
        },
      }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });

      service.send({ type: 'PLAY_AYAH', surah: 67, ayahNumber: 2 });
      await flushMicrotasks();
      audioEl.readyState = 4;
      service.send({ type: 'METADATA_LOADED' });
      service.send({ type: 'CAN_PLAY' });

      // Rapid double switch: 7 -> 2 -> 9 while playing
      service.send({ type: 'CHANGE_RECITER', reciterId: 2 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA')).toBe(true);

      service.send({ type: 'CHANGE_RECITER', reciterId: 9 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA')).toBe(true);
      expect(service.getSnapshot().context.reciterId).toBe(9);
      expect(service.getSnapshot().context.previousReciterId).toBe(7);

      // Stale first fetch resolves AFTER second switch was triggered — must be ignored
      firstSwitchDeferred.resolve(createAudioData(2, 67));
      await flushMicrotasks();
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA')).toBe(true);
      expect(service.getSnapshot().context.audioData.reciterId).toBe(7);

      // Second fetch resolves -> settles cleanly on reciter 9 at Ayah 2 (8s)
      secondSwitchDeferred.resolve(secondReciterData);
      await flushMicrotasks();

      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING')).toBe(
        true,
      );
      expect(service.getSnapshot().context.audioData.reciterId).toBe(9);
      expect(audioEl.src).toBe(secondReciterData.audioUrl);
      expect(service.getSnapshot().context.pendingSeekTime).toBe(8);
    } finally {
      service.stop();
    }
  });

  it('rolls back reciterId and stays visible in PAUSED.ACTIVE when fetchReciter fails with existing valid audioData', async () => {
    const audioEl = createMockAudioElement(0);
    const initialData = createAudioData(7, 67);

    const fetchReciter = vi.fn((context) => {
      if (context.reciterId === 7) return Promise.resolve(initialData);
      return Promise.reject(new Error('Network failure'));
    });

    const service = interpret(
      audioPlayerMachine.withConfig({
        services: {
          fetchReciter,
          initMediaSession: () => () => undefined,
        },
      }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });

      service.send({ type: 'PLAY_AYAH', surah: 67, ayahNumber: 2 });
      await flushMicrotasks();
      audioEl.readyState = 4;
      service.send({ type: 'METADATA_LOADED' });
      service.send({ type: 'CAN_PLAY' });

      // Attempt switch to reciter 99 which fails
      service.send({ type: 'CHANGE_RECITER', reciterId: 99 });
      await flushMicrotasks();

      const snapshot = service.getSnapshot();
      expect(snapshot.matches('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE')).toBe(true);
      expect(snapshot.matches('VISIBLE.FAILED')).toBe(false);
      expect(snapshot.context.reciterId).toBe(7);
      expect(snapshot.context.audioData.reciterId).toBe(7);
      expect(snapshot.context.pendingSeekTime).toBeNull();
    } finally {
      service.stop();
    }
  });

  it('falls back cleanly on empty verseTimings and preserves random timestamp seek in Radio Mode', async () => {
    const audioEl = createMockAudioElement(0);
    const emptyTimingsData: AudioData = {
      id: 1,
      chapterId: 1,
      fileSize: 512,
      format: 'mp3',
      audioUrl: 'https://audio.example.com/empty-timings.mp3',
      duration: 60_000,
      reciterId: 7,
      verseTimings: [],
    };

    const fetchReciter = vi.fn(() => Promise.resolve(emptyTimingsData));

    const service = interpret(
      audioPlayerMachine.withConfig({
        services: {
          fetchReciter,
          initMediaSession: () => () => undefined,
        },
      }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });

      // Empty verseTimings must not throw and should fall back to 0
      service.send({ type: 'PLAY_AYAH', surah: 1, ayahNumber: 3 });
      await flushMicrotasks();

      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING')).toBe(
        true,
      );
      expect(service.getSnapshot().context.pendingSeekTime).toBe(0);
      expect(service.getSnapshot().context.elapsed).toBe(0);

      // Radio Mode with shouldPlayFromRandomTimeStamp
      service.send({
        type: 'PLAY_RADIO_TRACK',
        reciterId: 7,
        surah: 2,
        shouldPlayFromRandomTimeStamp: true,
      });
      await flushMicrotasks();

      const pendingSeek = service.getSnapshot().context.pendingSeekTime;
      expect(typeof pendingSeek).toBe('number');
      expect(pendingSeek).toBeGreaterThanOrEqual(0);
      expect(pendingSeek).toBeLessThanOrEqual(60);

      // Applying via CAN_PLAY fallback if METADATA_LOADED wasn't received
      audioEl.readyState = 4;
      service.send({ type: 'CAN_PLAY' });
      expect(audioEl.currentTime).toBe(pendingSeek);
      expect(service.getSnapshot().context.pendingSeekTime).toBeNull();
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.ACTIVE')).toBe(
        true,
      );
    } finally {
      service.stop();
    }
  });

  it('triggers LOADING_RECITER_DATA or LOADING_CUSTOM_RECITER_DATA on PLAY_AYAH / PLAY_SURAH after reciter change in the same Surah (HIDDEN, PAUSED, PLAYING, ENDED)', async () => {
    const audioEl = createMockAudioElement(0);
    const fetchReciter = vi.fn((context) =>
      Promise.resolve(createAudioData(context.reciterId, context.surah ?? 1)),
    );
    const fetchCustomReciter = vi.fn((context, event) =>
      Promise.resolve(
        createAudioData(event.reciterId || context.reciterId, event.surah || context.surah || 1),
      ),
    );

    const service = interpret(
      audioPlayerMachine.withConfig({
        services: {
          fetchReciter,
          fetchCustomReciter,
          initMediaSession: () => () => undefined,
        },
      }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });

      // 1. HIDDEN -> PLAY_AYAH with custom reciter syncs context.reciterId
      service.send({ type: 'PLAY_AYAH', surah: 67, ayahNumber: 2, reciterId: 3 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_CUSTOM_RECITER_DATA')).toBe(true);
      expect(service.getSnapshot().context.reciterId).toBe(3);

      await flushMicrotasks();
      audioEl.readyState = 4;
      service.send({ type: 'METADATA_LOADED' });
      service.send({ type: 'CAN_PLAY' });
      expect(service.getSnapshot().context.audioData.reciterId).toBe(3);

      // 2. PLAYING -> PLAY_AYAH on same Surah & same Ayah with DIFFERENT reciterId must fetch new reciter
      service.send({ type: 'PLAY_AYAH', surah: 67, ayahNumber: 2, reciterId: 5 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_CUSTOM_RECITER_DATA')).toBe(true);
      expect(service.getSnapshot().context.reciterId).toBe(5);
      await flushMicrotasks();
      audioEl.readyState = 4;
      service.send({ type: 'METADATA_LOADED' });
      service.send({ type: 'CAN_PLAY' });
      expect(service.getSnapshot().context.audioData.reciterId).toBe(5);

      // 3. ENDED -> PLAY_AYAH / PLAY_SURAH with different reciter in same Surah
      service.send({ type: 'END' });
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.ENDED')).toBe(true);

      // Change context reciter via SET_INITIAL_CONTEXT (simulating reciter mismatch with audioData)
      service.send({ type: 'SET_INITIAL_CONTEXT', reciterId: 7, playbackRate: 1, volume: 1 });
      service.send({ type: 'PLAY_SURAH', surah: 67 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA')).toBe(true);
      await flushMicrotasks();
      expect(service.getSnapshot().context.audioData.reciterId).toBe(7);

      // 4. PAUSED -> PLAY_AYAH on same Surah & same Ayah after context reciter mismatch must not reuse stale reciter
      audioEl.readyState = 4;
      service.send({ type: 'METADATA_LOADED' });
      service.send({ type: 'CAN_PLAY' });
      service.send({ type: 'TOGGLE' });
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE')).toBe(
        true,
      );

      service.send({ type: 'SET_INITIAL_CONTEXT', reciterId: 2, playbackRate: 1, volume: 1 });
      service.send({ type: 'PLAY_AYAH', surah: 67, ayahNumber: 1 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA')).toBe(true);
      await flushMicrotasks();
      expect(service.getSnapshot().context.audioData.reciterId).toBe(2);

      // 5. HIDDEN after CLOSE + CHANGE_RECITER -> PLAY_SURAH in same Surah fetches new reciter
      service.send({ type: 'CLOSE' });
      expect(service.getSnapshot().matches('HIDDEN')).toBe(true);
      service.send({ type: 'CHANGE_RECITER', reciterId: 4 });
      service.send({ type: 'PLAY_SURAH', surah: 67 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA')).toBe(true);
      await flushMicrotasks();
      expect(service.getSnapshot().context.audioData.reciterId).toBe(4);
    } finally {
      service.stop();
    }
  });

  it('handles rapid double reciter switch while paused and stays paused on the second reciter', async () => {
    const audioEl = createMockAudioElement(0);
    const initialData = createAudioData(7, 67);
    const firstSwitchDeferred = createDeferred<AudioData>();
    const secondSwitchDeferred = createDeferred<AudioData>();
    const secondReciterData = createAudioData(4, 67, [
      [0, 5_000],
      [5_000, 14_000],
    ]);

    const fetchReciter = vi.fn((context) => {
      if (context.reciterId === 7) return Promise.resolve(initialData);
      if (context.reciterId === 2) return firstSwitchDeferred.promise;
      return secondSwitchDeferred.promise;
    });

    const service = interpret(
      audioPlayerMachine.withConfig({
        services: {
          fetchReciter,
          initMediaSession: () => () => undefined,
        },
      }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });
      service.send({ type: 'PLAY_AYAH', surah: 67, ayahNumber: 2 });
      await flushMicrotasks();
      audioEl.readyState = 4;
      service.send({ type: 'METADATA_LOADED' });
      service.send({ type: 'CAN_PLAY' });
      service.send({ type: 'TOGGLE' });
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE')).toBe(
        true,
      );

      // Rapid double switch while paused
      service.send({ type: 'CHANGE_RECITER', reciterId: 2 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA_AND_PAUSE')).toBe(true);

      service.send({ type: 'CHANGE_RECITER', reciterId: 4 });
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA_AND_PAUSE')).toBe(true);
      expect(service.getSnapshot().context.reciterId).toBe(4);

      firstSwitchDeferred.resolve(createAudioData(2, 67));
      await flushMicrotasks();
      expect(service.getSnapshot().matches('VISIBLE.LOADING_RECITER_DATA_AND_PAUSE')).toBe(true);

      secondSwitchDeferred.resolve(secondReciterData);
      await flushMicrotasks();

      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE')).toBe(
        true,
      );
      expect(service.getSnapshot().context.audioData.reciterId).toBe(4);
      expect(audioEl.src).toBe(secondReciterData.audioUrl);
    } finally {
      service.stop();
    }
  });

  it('transitions to VISIBLE.FAILED when initial fetchReciter fails without existing audioData', async () => {
    const audioEl = createMockAudioElement(0);
    const service = interpret(
      audioPlayerMachine.withConfig({
        services: {
          fetchReciter: () => Promise.reject(new Error('Initial fetch failed')),
          initMediaSession: () => () => undefined,
        },
      }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });

      service.send({ type: 'PLAY_SURAH', surah: 1 });
      await flushMicrotasks();

      expect(service.getSnapshot().matches('VISIBLE.FAILED')).toBe(true);
    } finally {
      service.stop();
    }
  });

  it('forwards CHANGE_RECITER to radio machine while PLAYING when radio is active', async () => {
    const audioEl = createMockAudioElement(0);
    const initialData = createAudioData(7, 1);
    const forwardSpy = vi.fn();

    const service = interpret(
      audioPlayerMachine
        .withContext({
          ...audioPlayerMachine.initialState.context,
          radioActor: {
            id: 'radio-mock',
          } as unknown as typeof audioPlayerMachine.initialState.context.radioActor,
        })
        .withConfig({
          actions: {
            forwardChangeReciterToRadioMachine: forwardSpy,
          },
          services: {
            fetchReciter: () => Promise.resolve(initialData),
            initMediaSession: () => () => undefined,
          },
        }),
    ).start();

    try {
      service.send({
        type: 'SET_AUDIO_REF',
        audioPlayerRef: audioEl as unknown as HTMLAudioElement,
      });
      service.send({
        type: 'PLAY_RADIO_TRACK',
        reciterId: 7,
        surah: 1,
        shouldPlayFromRandomTimeStamp: true,
      });
      await flushMicrotasks();
      audioEl.readyState = 4;
      service.send({ type: 'CAN_PLAY' });
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.ACTIVE')).toBe(
        true,
      );

      service.send({ type: 'CHANGE_RECITER', reciterId: 3 });

      expect(forwardSpy).toHaveBeenCalledTimes(1);
      expect(service.getSnapshot().matches('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.ACTIVE')).toBe(
        true,
      );
    } finally {
      service.stop();
    }
  });
});

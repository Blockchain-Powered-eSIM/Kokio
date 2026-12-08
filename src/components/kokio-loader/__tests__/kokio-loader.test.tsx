import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { useReducedMotion } from 'react-native-reanimated';
import { KokioLoader } from '../kokio-loader';
import { KokioSplash } from '../kokio-splash';
import { INTRO_MS } from '../keyframes';

jest.mock('react-native-reanimated', () => ({ useReducedMotion: jest.fn() }));

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(useReducedMotion).mockReturnValue(false);
});
afterEach(() => jest.useRealTimers());

describe('KokioLoader', () => {
  it('ends the intro after it has played', () => {
    const onIntroEnd = jest.fn();
    act(() => {
      TestRenderer.create(<KokioLoader intro onIntroEnd={onIntroEnd} />);
    });
    expect(onIntroEnd).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(INTRO_MS + 100));
    expect(onIntroEnd).toHaveBeenCalledTimes(1);
  });

  it('skips the intro with reduced motion', () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const onIntroEnd = jest.fn();
    act(() => {
      TestRenderer.create(<KokioLoader intro onIntroEnd={onIntroEnd} />);
    });
    expect(onIntroEnd).toHaveBeenCalledTimes(1);
  });
});

describe('KokioSplash', () => {
  it('waits for the app to be ready, even after the intro', () => {
    const onFinish = jest.fn();
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<KokioSplash ready={false} onFinish={onFinish} />);
    });
    act(() => jest.advanceTimersByTime(INTRO_MS + 1000));
    expect(onFinish).not.toHaveBeenCalled();

    act(() => renderer.update(<KokioSplash ready onFinish={onFinish} />));
    act(() => jest.advanceTimersByTime(1000));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('closes as soon as the app is ready when there is no intro', () => {
    const onFinish = jest.fn();
    act(() => {
      TestRenderer.create(<KokioSplash ready intro={false} onFinish={onFinish} />);
    });
    act(() => jest.advanceTimersByTime(500));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('waits for the intro, even when the app is ready at once', () => {
    const onFinish = jest.fn();
    act(() => {
      TestRenderer.create(<KokioSplash ready onFinish={onFinish} />);
    });
    act(() => jest.advanceTimersByTime(INTRO_MS / 2));
    expect(onFinish).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(INTRO_MS + 1000));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});

import type Phaser from 'phaser';
import { reduce } from '../core';
import type { Action, GameState } from '../core/types';
import { route } from './route';
import { summarize } from './summary';

export interface SceneData {
  state: GameState;
  message?: string;
}

export function show(scene: Phaser.Scene, state: GameState, message?: string): void {
  scene.scene.start(route(state.phase), { state, message } satisfies SceneData);
}

export function act(scene: Phaser.Scene, state: GameState, action: Action): void {
  const next = reduce(state, action).state;
  show(scene, next, summarize(state, next));
}

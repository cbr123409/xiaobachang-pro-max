import type { ArenaCallResponse, LevelMeta } from '@shared/api.interface';

export type ArenaInputValues = Record<string, string | number | boolean | null | undefined>;
export type CallArenaFn = (action: string, input: ArenaInputValues) => Promise<ArenaCallResponse>;

export interface ArenaProps {
  level: LevelMeta;
  callArena: CallArenaFn;
}

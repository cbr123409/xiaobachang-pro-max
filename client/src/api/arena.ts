import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import { ARENA_GUEST_HEADER, ARENA_INPUT_ENCODED_PREFIX } from '@shared/api.interface';
import type {
  ArenaCallRequest,
  ArenaCallResponse,
  CertificateResponse,
  DailyInfo,
  FriendsResponse,
  HintResponse,
  LeaderboardResponse,
  LevelDetailResponse,
  LevelsResponse,
  LevelProgress,
  MasterLevelRequest,
  MeResponse,
  MergeGuestResponse,
  ProfileAckResponse,
  PublicProfileResponse,
  SubmitFlagResponse,
  UserSearchResponse,
  WrongBookResponse,
} from '@shared/api.interface';
import { getGuestId } from '@client/src/utils/guest-id';

function getStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } })?.response?.status;
}

const guestConfig = () => ({
  headers: { [ARENA_GUEST_HEADER]: getGuestId() },
  meta: { autoJumpToLogin: false },
});

function encodeArenaText(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `${ARENA_INPUT_ENCODED_PREFIX}${btoa(binary)}`;
}

function encodeArenaInput(
  input: ArenaCallRequest['input'],
): ArenaCallRequest['input'] {
  const encoded: ArenaCallRequest['input'] = {};
  for (const [key, value] of Object.entries(input)) {
    encoded[key] = typeof value === 'string' && value.length > 0 ? encodeArenaText(value) : value;
  }
  return encoded;
}

async function unwrap<T>(promise: Promise<{ status: number; data: T }>): Promise<T> {
  const response = await promise;
  if (response.status === 403) {
    throw Object.assign(new Error('HTTP 403'), { status: 403, response });
  }
  return response.data;
}

export async function fetchMe(): Promise<MeResponse | null> {
  try {
    const response = await axiosForBackend.get<MeResponse>('/api/arena/me', guestConfig());
    if (response.status === 403) return null;
    return response.data;
  } catch (error) {
    const status = getStatus(error);
    if (status === 401 || status === 403) return null;
    throw error;
  }
}

export function updateNickname(nickname: string): Promise<{ profile: MeResponse['profile'] }> {
  return unwrap(axiosForBackend.patch('/api/arena/me', { nickname }, guestConfig()));
}

export function completeWarmup(): Promise<ProfileAckResponse> {
  return unwrap(axiosForBackend.post<ProfileAckResponse>('/api/arena/me/warmup', {}, guestConfig()));
}

export function updateMode(beginnerMode: boolean): Promise<ProfileAckResponse> {
  return unwrap(
    axiosForBackend.patch<ProfileAckResponse>('/api/arena/me/mode', { beginnerMode }, guestConfig()),
  );
}

export function fetchLevels(): Promise<LevelsResponse> {
  return unwrap(axiosForBackend.get<LevelsResponse>('/api/arena/levels', guestConfig()));
}

export function fetchLevel(levelId: string): Promise<LevelDetailResponse> {
  return unwrap(
    axiosForBackend.get<LevelDetailResponse>(`/api/arena/levels/${levelId}`, guestConfig()),
  );
}

export function callArena(levelId: string, body: ArenaCallRequest): Promise<ArenaCallResponse> {
  const payload: ArenaCallRequest = {
    action: body.action,
    input: encodeArenaInput(body.input),
  };
  return unwrap(
    axiosForBackend.post<ArenaCallResponse>(`/api/arena/levels/${levelId}/arena`, payload, guestConfig()),
  );
}

export function requestHint(levelId: string): Promise<HintResponse> {
  return unwrap(axiosForBackend.post<HintResponse>(`/api/arena/levels/${levelId}/hint`, {}, guestConfig()));
}

export function submitFlag(levelId: string, flag: string): Promise<SubmitFlagResponse> {
  return unwrap(
    axiosForBackend.post<SubmitFlagResponse>(`/api/arena/levels/${levelId}/submit`, { flag }, guestConfig()),
  );
}

export function setLevelMastered(
  levelId: string,
  body: MasterLevelRequest,
): Promise<{ progress: LevelProgress }> {
  return unwrap(
    axiosForBackend.post<{ progress: LevelProgress }>(
      `/api/arena/levels/${levelId}/master`,
      body,
      guestConfig(),
    ),
  );
}

export function fetchLeaderboard(scope: 'global' | 'friends'): Promise<LeaderboardResponse> {
  return unwrap(
    axiosForBackend.get<LeaderboardResponse>('/api/arena/leaderboard', {
      ...guestConfig(),
      params: { scope },
    }),
  );
}

export function fetchDaily(): Promise<DailyInfo> {
  return unwrap(axiosForBackend.get<DailyInfo>('/api/arena/daily', guestConfig()));
}

export function fetchPublicProfile(userId: string): Promise<PublicProfileResponse> {
  return unwrap(
    axiosForBackend.get<PublicProfileResponse>(
      `/api/arena/profile/${encodeURIComponent(userId)}`,
      guestConfig(),
    ),
  );
}

export function fetchFriends(): Promise<FriendsResponse> {
  return unwrap(axiosForBackend.get<FriendsResponse>('/api/arena/friends', guestConfig()));
}

export function addFriend(userId: string): Promise<FriendsResponse> {
  return unwrap(axiosForBackend.post<FriendsResponse>('/api/arena/friends', { userId }, guestConfig()));
}

export function removeFriend(userId: string): Promise<FriendsResponse> {
  return unwrap(
    axiosForBackend.delete<FriendsResponse>(
      `/api/arena/friends/${encodeURIComponent(userId)}`,
      guestConfig(),
    ),
  );
}

export function searchUsers(q: string): Promise<UserSearchResponse> {
  return unwrap(
    axiosForBackend.get<UserSearchResponse>('/api/arena/users/search', {
      ...guestConfig(),
      params: { q: encodeArenaText(q) },
    }),
  );
}

export function fetchWrongBook(): Promise<WrongBookResponse> {
  return unwrap(axiosForBackend.get<WrongBookResponse>('/api/arena/wrongbook', guestConfig()));
}

export function fetchCertificate(): Promise<CertificateResponse> {
  return unwrap(axiosForBackend.get<CertificateResponse>('/api/arena/certificate', guestConfig()));
}

export function mergeGuestProgress(guestId: string): Promise<MergeGuestResponse> {
  return unwrap(axiosForBackend.post<MergeGuestResponse>('/api/arena/guest/merge', { guestId }));
}

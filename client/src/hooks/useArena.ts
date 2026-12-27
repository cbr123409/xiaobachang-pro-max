import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addFriend,
  callArena,
  completeWarmup,
  fetchCertificate,
  fetchDaily,
  fetchFriends,
  fetchLeaderboard,
  fetchLevel,
  fetchLevels,
  fetchPublicProfile,
  fetchWrongBook,
  removeFriend,
  requestHint,
  searchUsers,
  setLevelMastered,
  submitFlag,
  updateMode,
  updateNickname,
} from '@client/src/api/arena';
import type { ArenaCallRequest } from '@shared/api.interface';

export function useLevels() {
  return useQuery({
    queryKey: ['arena', 'levels'],
    queryFn: fetchLevels,
  });
}

export function useLevelDetail(levelId: string | undefined) {
  return useQuery({
    queryKey: ['arena', 'level', levelId],
    queryFn: () => fetchLevel(levelId as string),
    enabled: Boolean(levelId),
  });
}

export function useArenaCall(levelId: string) {
  return useMutation({
    mutationFn: (body: ArenaCallRequest) => callArena(levelId, body),
    retry: false,
  });
}

export function useRequestHint(levelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => requestHint(levelId),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    },
  });
}

export function useSubmitFlag(levelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (flag: string) => submitFlag(levelId, flag),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    },
  });
}

export function useSetMastered(levelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (mastered: boolean) => setLevelMastered(levelId, { mastered }),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    },
  });
}

export function useLeaderboard(scope: 'global' | 'friends') {
  return useQuery({
    queryKey: ['arena', 'leaderboard', scope],
    queryFn: () => fetchLeaderboard(scope),
  });
}

export function useDaily() {
  return useQuery({
    queryKey: ['arena', 'daily'],
    queryFn: fetchDaily,
  });
}

export function usePublicProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['arena', 'profile', userId],
    queryFn: () => fetchPublicProfile(userId as string),
    enabled: Boolean(userId),
  });
}

export function useFriends() {
  return useQuery({
    queryKey: ['arena', 'friends'],
    queryFn: fetchFriends,
  });
}

export function useAddFriend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => addFriend(userId),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    },
  });
}

export function useRemoveFriend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeFriend(userId),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    },
  });
}

export function useSearchUsers(keyword: string) {
  return useQuery({
    queryKey: ['arena', 'user-search', keyword],
    queryFn: () => searchUsers(keyword),
    enabled: keyword.trim().length > 0,
  });
}

export function useWrongBook() {
  return useQuery({
    queryKey: ['arena', 'wrongbook'],
    queryFn: fetchWrongBook,
  });
}

export function useCertificate() {
  return useQuery({
    queryKey: ['arena', 'certificate'],
    queryFn: fetchCertificate,
  });
}

export function useUpdateNickname() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nickname: string) => updateNickname(nickname),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    },
  });
}

export function useCompleteWarmup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => completeWarmup(),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    },
  });
}

export function useUpdateMode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (beginnerMode: boolean) => updateMode(beginnerMode),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    },
  });
}

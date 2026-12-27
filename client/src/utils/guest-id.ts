const GUEST_ID_STORAGE_KEY = 'arena_guest_id';
const MERGED_ACCOUNT_STORAGE_KEY = 'arena_guest_merged_into';
const GUEST_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

let memoryGuestId: string | null = null;

function createGuestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getGuestId(): string {
  if (memoryGuestId) return memoryGuestId;
  try {
    const stored = window.localStorage.getItem(GUEST_ID_STORAGE_KEY);
    if (stored && GUEST_ID_PATTERN.test(stored)) {
      memoryGuestId = stored;
      return stored;
    }
    const created = createGuestId();
    window.localStorage.setItem(GUEST_ID_STORAGE_KEY, created);
    memoryGuestId = created;
    return created;
  } catch {
    memoryGuestId = createGuestId();
    return memoryGuestId;
  }
}

export function shouldMergeGuestProgress(accountId: string): boolean {
  try {
    return window.localStorage.getItem(MERGED_ACCOUNT_STORAGE_KEY) !== accountId;
  } catch {
    return false;
  }
}

export function markGuestMerged(accountId: string): void {
  try {
    window.localStorage.setItem(MERGED_ACCOUNT_STORAGE_KEY, accountId);
  } catch {
    // 本地存储不可用时跳过：服务端合并本身是幂等的
  }
}

export function resetGuestMergeFlag(): void {
  try {
    window.localStorage.removeItem(MERGED_ACCOUNT_STORAGE_KEY);
  } catch {
    // 本地存储不可用时跳过
  }
}

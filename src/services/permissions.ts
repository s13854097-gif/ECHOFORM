export type PermissionKey = 'camera' | 'microphone' | 'geolocation';
export type StoredPermissionState = 'granted' | 'denied' | 'prompt';

export interface SavedPermissions {
  camera: StoredPermissionState;
  microphone: StoredPermissionState;
  geolocation: StoredPermissionState;
}

const STORAGE_KEY = 'echoform_permissions_v1';

const DEFAULT_PERMISSIONS: SavedPermissions = {
  camera: 'prompt',
  microphone: 'prompt',
  geolocation: 'prompt',
};

export function getSavedPermissions(): SavedPermissions {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PERMISSIONS };
    const parsed = JSON.parse(raw) as Partial<SavedPermissions>;
    const norm = (val: unknown): StoredPermissionState =>
      val === 'granted' || val === 'denied' ? val : 'prompt';
    return {
      camera: norm(parsed.camera),
      microphone: norm(parsed.microphone),
      geolocation: norm(parsed.geolocation),
    };
  } catch {
    return { ...DEFAULT_PERMISSIONS };
  }
}

export function savePermissionState(key: PermissionKey, state: StoredPermissionState): SavedPermissions {
  const next: SavedPermissions = {
    ...getSavedPermissions(),
    [key]: state,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function resetSavedPermissions(): SavedPermissions {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_PERMISSIONS };
}

/**
 * Syncs stored permission states with the browser/WebView Permissions API when available,
 * so permissions granted once are remembered seamlessly without re-prompting.
 */
export async function syncPermissionsWithBrowser(): Promise<SavedPermissions> {
  const current = getSavedPermissions();
  if (typeof navigator === 'undefined' || !('permissions' in navigator)) {
    return current;
  }

  const next: SavedPermissions = { ...current };
  const keys: PermissionKey[] = ['camera', 'microphone', 'geolocation'];

  await Promise.all(
    keys.map(async (key) => {
      try {
        const status = await navigator.permissions.query({
          name: key as PermissionName,
        });
        if (status.state === 'granted' || status.state === 'denied') {
          next[key] = status.state;
        }
      } catch {
        // Older WebViews do not support querying camera/microphone names; keep stored preference.
      }
    })
  );

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

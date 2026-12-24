import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Capsule, UserProfile, AppSettings } from '../types/echoform';

interface EchoformDB extends DBSchema {
  capsules: {
    key: string;
    value: Capsule;
    indexes: { 'by-date': string; 'by-privacy': string };
  };
  settings: {
    key: string;
    value: any;
  };
}

const DB_NAME = 'echoform_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<EchoformDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<EchoformDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('capsules')) {
          const capsuleStore = db.createObjectStore('capsules', { keyPath: 'id' });
          capsuleStore.createIndex('by-date', 'creationDate');
          capsuleStore.createIndex('by-privacy', 'privacySettings');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}

const INITIAL_CAPSULES: Capsule[] = [
  {
    id: 'cap-tokyo-rain-01',
    creatorId: 'user-zyvalin-01',
    creatorName: 'Zyvalin Core Lab',
    creatorAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
    title: 'Midnight Neon Rain Archive',
    description: 'A sensory living experience of neon reflections, distant city ambient hum, and soft rainfall in a quiet urban alleyway.',
    creationDate: '2026-12-20T02:14:00Z',
    mediaAssets: [
      {
        id: 'asset-1',
        type: 'video',
        url: 'https://assets.mixkit.co/videos/preview/mixkit-rain-falling-on-the-water-1558-large.mp4',
        timestamp: '00:00',
        duration: 15,
        perspective: 'primary',
        location: { lat: 35.6938, lng: 139.7034, name: 'Urban Sector 7' },
      },
      {
        id: 'asset-2',
        type: 'video',
        url: 'https://assets.mixkit.co/videos/preview/mixkit-neon-signs-in-a-city-at-night-41527-large.mp4',
        timestamp: '00:15',
        duration: 20,
        perspective: 'ambient',
        location: { lat: 35.6940, lng: 139.7040, name: 'Neon District' },
      },
    ],
    sceneSequence: [
      {
        id: 'scene-1',
        title: 'The Entrance Alley',
        description: 'First raindrops hitting the pavement under glowing architectural lights.',
        assetIds: ['asset-1'],
        transition: 'cinematic',
        durationSec: 15,
      },
      {
        id: 'scene-2',
        title: 'Neon Reflection Pool',
        description: 'Surface ripples mirroring electric cyan and violet lighting.',
        assetIds: ['asset-2'],
        transition: 'dissolve',
        durationSec: 20,
      },
    ],
    audioTracks: [
      {
        id: 'aud-1',
        type: 'environmental',
        url: 'https://actions.google.com/sounds/v1/weather/rain_heavy.ogg',
        volume: 0.8,
        loop: true,
        name: 'Gentle Rain & Spatial Hum',
      },
    ],
    interactivePoints: [
      {
        id: 'pt-1',
        sceneId: 'scene-1',
        timestampSec: 5,
        title: 'Architectural Beacon',
        content: 'Constructed light node. Temperature: 11°C.',
        type: 'hotspot',
        coordinates: { x: 35, y: 45 },
      },
    ],
    captureMetadata: {
      deviceModel: 'ZYVALIN Spatial Rig X1',
      os: 'EchoOS 4.2',
      location: { lat: 35.6938, lng: 139.7034, name: 'Urban Sector 7' },
      ambientNoiseLevel: 'Quiet (38dB)',
      weather: 'Light Rain, 11°C',
      lighting: 'Neon Night',
    },
    privacySettings: 'public',
    thumbnail: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80',
    processingStatus: 'ready',
    version: '1.0.0',
    integrityHash: 'sha256-tokyo-rain-xyz99',
    aiSummary: 'A meditative nocturnal journey capturing ambient water sounds, neon light play, and contemplative calm.',
    categories: ['Ambient', 'Urban', 'Meditation'],
    downloadsCount: 1420,
    viewsCount: 5210,
    isDownloaded: true,
  },
  {
    id: 'cap-alpine-wind-02',
    creatorId: 'user-zyvalin-02',
    creatorName: 'Echoform Spatial Unit',
    creatorAvatar: 'https://images.unsplash.com/photo-1614680376593-902f749f7ffc?w=150&auto=format&fit=crop&q=80',
    title: 'High Altitude Ridge at Dawn',
    description: 'Standing at high elevation ridge as morning light breaks across jagged mountain peaks and cold wind whips through alpine terrain.',
    creationDate: '2026-12-18T06:30:00Z',
    mediaAssets: [
      {
        id: 'asset-alp-1',
        type: 'video',
        url: 'https://assets.mixkit.co/videos/preview/mixkit-clouds-and-blue-sky-2408-large.mp4',
        timestamp: '00:00',
        duration: 25,
        perspective: 'primary',
        location: { lat: 45.9763, lng: 7.6586, name: 'High Ridge Alpha' },
      },
    ],
    sceneSequence: [
      {
        id: 'scene-alp-1',
        title: 'Golden Summit',
        description: 'First sunrays touching the high elevation ridge.',
        assetIds: ['asset-alp-1'],
        transition: 'fade',
        durationSec: 25,
      },
    ],
    audioTracks: [
      {
        id: 'aud-alp-1',
        type: 'environmental',
        url: 'https://assets.mixkit.co/sfx/preview/mixkit-wind-breeze-and-trees-1175.mp3',
        volume: 0.9,
        loop: true,
        name: 'Alpine Gale',
      },
    ],
    interactivePoints: [
      {
        id: 'pt-alp-1',
        sceneId: 'scene-alp-1',
        timestampSec: 10,
        title: 'Summit Beacon',
        content: 'Automated meteorological sensor station.',
        type: 'spatial_marker',
        coordinates: { x: 50, y: 50 },
      },
    ],
    captureMetadata: {
      deviceModel: 'ZYVALIN Field Unit Pro',
      os: 'EchoOS 4.2',
      location: { lat: 45.9763, lng: 7.6586, name: 'High Ridge Alpha' },
      ambientNoiseLevel: 'Windy (62dB)',
      weather: 'Clear, -4°C',
      lighting: 'Golden Hour Dawn',
    },
    privacySettings: 'public',
    thumbnail: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80',
    processingStatus: 'ready',
    version: '1.0.0',
    integrityHash: 'sha256-alpine-wind-abc11',
    aiSummary: 'A breathtaking high-altitude sunrise experience emphasizing crisp alpine wind and vast spatial openness.',
    categories: ['Nature', 'Mountain', 'Expedition'],
    downloadsCount: 890,
    viewsCount: 3400,
    isDownloaded: false,
  },
  {
    id: 'cap-cyber-cafe-03',
    creatorId: 'user-zyvalin-03',
    creatorName: 'Nexus Field Archive',
    creatorAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    title: 'Analog Acoustics Lounge',
    description: 'Inside an underground analog acoustic lounge featuring warm vacuum tube amplifiers and high-fidelity sound reproduction.',
    creationDate: '2026-12-15T21:00:00Z',
    mediaAssets: [
      {
        id: 'asset-cc-1',
        type: 'video',
        url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-man-playing-electric-guitar-41528-large.mp4',
        timestamp: '00:00',
        duration: 18,
        perspective: 'secondary',
        location: { lat: 35.7022, lng: 139.7741, name: 'Acoustic Chamber 3' },
      },
    ],
    sceneSequence: [
      {
        id: 'scene-cc-1',
        title: 'Warm Vacuum Glow',
        description: 'Tubes glowing amber during analog playback session.',
        assetIds: ['asset-cc-1'],
        transition: 'cinematic',
        durationSec: 18,
      },
    ],
    audioTracks: [
      {
        id: 'aud-cc-1',
        type: 'environmental',
        url: 'https://assets.mixkit.co/sfx/preview/mixkit-vinyl-record-player-needle-drop-1107.mp3',
        volume: 0.7,
        loop: true,
        name: 'Warm Acoustic Resonance',
      },
    ],
    interactivePoints: [
      {
        id: 'pt-cc-1',
        sceneId: 'scene-cc-1',
        timestampSec: 8,
        title: 'Vacuum Tube Array',
        content: 'Pure Class A amplification unit.',
        type: 'hotspot',
        coordinates: { x: 45, y: 55 },
      },
    ],
    captureMetadata: {
      deviceModel: 'ZYVALIN Spatial Rig X1',
      os: 'EchoOS 4.2',
      location: { lat: 35.7022, lng: 139.7741, name: 'Acoustic Chamber 3' },
      ambientNoiseLevel: 'Warm Acoustic (52dB)',
      weather: 'Indoor Controlled',
      lighting: 'Amber Warmth',
    },
    privacySettings: 'public',
    thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
    processingStatus: 'ready',
    version: '1.0.0',
    integrityHash: 'sha256-jazz-bar-777',
    aiSummary: 'An immersive analog listening session celebrating warm audio gear and intimate nocturnal atmosphere.',
    categories: ['Music', 'Analog', 'Nightlife'],
    downloadsCount: 2150,
    viewsCount: 7800,
    isDownloaded: true,
  }
];

const DEFAULT_PROFILE: UserProfile = {
  username: 'ZYVALIN Operator',
  handle: '@zyvalin_operator',
  profileImage: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  bio: 'Official ZYVALIN ECHOFORM field operator capturing spatial living experiences.',
  privacySettings: {
    showProfileInExplore: true,
    allowDownloads: true,
  },
};

const DEFAULT_SETTINGS: AppSettings = {
  videoQuality: '1080p',
  audioQuality: 'spatial',
  downloadOverWifiOnly: false,
  autoSaveDrafts: true,
  accessibilityHighContrast: false,
  theme: 'deep-charcoal',
};

export async function initStorage() {
  const db = await getDB();
  // Always upsert seed capsules so brand updates (like ZYVALIN creator names) reflect immediately
  for (const cap of INITIAL_CAPSULES) {
    const existing = await db.get('capsules', cap.id);
    if (!existing || existing.creatorName.includes('Kai Zen') || existing.creatorName.includes('Elena Vance') || existing.creatorName.includes('Sora Tanaka') || existing.creatorName.includes('Zeta') || existing.creatorName.includes('Aether') || existing.creatorName.includes('Nova')) {
      await db.put('capsules', cap);
    }
  }
  const settings = await db.get('settings', 'user_profile');
  if (!settings) {
    await db.put('settings', DEFAULT_PROFILE, 'user_profile');
  }
  const appSettings = await db.get('settings', 'app_settings');
  if (!appSettings) {
    await db.put('settings', DEFAULT_SETTINGS, 'app_settings');
  }
}

export async function getAllCapsules(): Promise<Capsule[]> {
  const db = await getDB();
  return db.getAll('capsules');
}

export async function getCapsuleById(id: string): Promise<Capsule | undefined> {
  const db = await getDB();
  return db.get('capsules', id);
}

export async function saveCapsule(capsule: Capsule): Promise<void> {
  const db = await getDB();
  await db.put('capsules', capsule);
}

export async function deleteCapsuleById(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('capsules', id);
}

export async function getUserProfile(): Promise<UserProfile> {
  const db = await getDB();
  const profile = await db.get('settings', 'user_profile');
  return profile || DEFAULT_PROFILE;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const db = await getDB();
  await db.put('settings', profile, 'user_profile');
}

export async function getAppSettings(): Promise<AppSettings> {
  const db = await getDB();
  const settings = await db.get('settings', 'app_settings');
  return settings || DEFAULT_SETTINGS;
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', settings, 'app_settings');
}

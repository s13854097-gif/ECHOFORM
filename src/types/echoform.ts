export type MediaAssetType = 'video' | 'audio' | 'photo';
export type PerspectiveType = 'primary' | 'secondary' | 'ambient' | 'macro';
export type SceneTransitionType = 'fade' | 'dissolve' | 'glitch' | 'cinematic' | 'instant';
export type InteractivePointType = 'hotspot' | 'audio_note' | 'memory_flash' | 'spatial_marker';
export type PrivacySetting = 'public' | 'private' | 'unlisted';
export type ProcessingStatus = 'draft' | 'processing' | 'ready' | 'error';

export interface MediaAsset {
  id: string;
  type: MediaAssetType;
  url: string;
  blob?: Blob;
  timestamp: string;
  duration: number; // in seconds
  perspective: PerspectiveType;
  location?: {
    lat: number;
    lng: number;
    name?: string;
  };
  thumbnailUrl?: string;
}

export interface SceneNode {
  id: string;
  title: string;
  description: string;
  assetIds: string[];
  transition: SceneTransitionType;
  durationSec: number;
}

export interface AudioTrack {
  id: string;
  type: 'voice' | 'environmental' | 'music';
  url: string;
  volume: number;
  loop: boolean;
  name: string;
}

export interface InteractivePoint {
  id: string;
  sceneId: string;
  timestampSec: number;
  title: string;
  content: string;
  type: InteractivePointType;
  coordinates: {
    x: number; // percentage 0-100
    y: number; // percentage 0-100
  };
}

export interface CaptureMetadata {
  deviceModel: string;
  os: string;
  location?: {
    lat: number;
    lng: number;
    name?: string;
  };
  ambientNoiseLevel?: string; // e.g. "Moderate (45dB)"
  weather?: string;
  lighting?: string;
}

export interface Capsule {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  title: string;
  description: string;
  creationDate: string;
  mediaAssets: MediaAsset[];
  sceneSequence: SceneNode[];
  audioTracks: AudioTrack[];
  interactivePoints: InteractivePoint[];
  captureMetadata: CaptureMetadata;
  privacySettings: PrivacySetting;
  thumbnail: string;
  processingStatus: ProcessingStatus;
  version: string;
  integrityHash: string;
  aiSummary?: string;
  categories: string[];
  downloadsCount: number;
  viewsCount: number;
  isDownloaded: boolean;
  isDraft?: boolean;
}

export interface UserProfile {
  username: string;
  handle: string;
  profileImage: string;
  bio: string;
  privacySettings: {
    showProfileInExplore: boolean;
    allowDownloads: boolean;
  };
}

export interface AppSettings {
  videoQuality: '720p' | '1080p' | '4K';
  audioQuality: 'standard' | 'high' | 'spatial';
  downloadOverWifiOnly: boolean;
  autoSaveDrafts: boolean;
  accessibilityHighContrast: boolean;
  theme: 'deep-charcoal' | 'electric-violet' | 'obsidian';
}

export type ActiveTab = 'home' | 'explore' | 'library' | 'capture' | 'builder' | 'player' | 'profile' | 'settings';

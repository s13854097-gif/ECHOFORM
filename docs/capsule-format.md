# ZYVALIN ECHOFORM — Capsule Format Specification (.echo)

**Package ID:** `com.zyvalin.echoform`  
**Format Version:** 1.0.0  

## Overview
An experience capsule is the core product unit of ZYVALIN ECHOFORM. It represents an organized, interactive collection of recorded media, scenes, audio tracks, and exploration points.

## JSON Package Structure
```json
{
  "id": "cap-uuid-v4",
  "creatorId": "user-zyvalin-id",
  "creatorName": "Creator Name",
  "creatorAvatar": "https://...",
  "title": "Midnight Rain in Shinjuku Alley",
  "description": "Sensory living experience of neon reflections...",
  "creationDate": "2026-12-23T20:57:04Z",
  "mediaAssets": [
    {
      "id": "asset-1",
      "type": "video",
      "url": "blob:...",
      "timestamp": "00:00",
      "duration": 15,
      "perspective": "primary",
      "location": { "lat": 35.69, "lng": 139.70, "name": "Shinjuku, Tokyo" }
    }
  ],
  "sceneSequence": [
    {
      "id": "scene-1",
      "title": "The Entrance Alley",
      "description": "First raindrops...",
      "assetIds": ["asset-1"],
      "transition": "cinematic",
      "durationSec": 15
    }
  ],
  "audioTracks": [
    {
      "id": "aud-1",
      "type": "environmental",
      "url": "...",
      "volume": 0.8,
      "loop": true,
      "name": "Gentle Rain"
    }
  ],
  "interactivePoints": [
    {
      "id": "pt-1",
      "sceneId": "scene-1",
      "timestampSec": 5,
      "title": "Izakaya Lantern",
      "content": "Handmade paper lantern glowing.",
      "type": "hotspot",
      "coordinates": { "x": 35, "y": 45 }
    }
  ],
  "captureMetadata": {
    "deviceModel": "Galaxy S24 Ultra",
    "os": "Android 14 / One UI 6",
    "ambientNoiseLevel": "Quiet (38dB)"
  },
  "privacySettings": "public",
  "thumbnail": "https://...",
  "processingStatus": "ready",
  "version": "1.0.0",
  "integrityHash": "sha256-xyz..."
}
```

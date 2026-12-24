# ZYVALIN ECHOFORM — System Architecture

**Company:** ZYVALIN  
**Product:** ZYVALIN ECHOFORM  
**Category:** Living Experiences  
**Package ID:** `com.zyvalin.echoform`  

## Architectural Overview
ZYVALIN ECHOFORM is engineered with an offline-first hybrid architecture optimized for Samsung Galaxy Android smartphones and modern web clients.

### Layers
1. **Presentation Layer**: React 19 SPA with Tailwind CSS, delivering a deep black & charcoal futuristic UI with electric violet and cyan accents.
2. **Local Storage Layer**: IndexedDB (via `idb`) storing all capsules, metadata, and media blobs locally for high-performance offline recording, editing, and replay.
3. **AI Intelligence Layer**: Server-side Express proxy (`server.ts`) integrating `@google/genai` (Gemini Flash) for automatic scene detection, transcription, and summary generation with automatic offline fallback.
4. **Monetization & Ads Layer**: Google Mobile Ads SDK (AdMob) integration module supporting adaptive banner ads, frequency-capped interstitial ads, and rewarded video ads for optional cloud credits.
5. **Privacy & Consent Layer**: Google UMP SDK simulation for GDPR/CCPA consent collection and privacy controls.

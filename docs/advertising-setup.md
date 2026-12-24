# ZYVALIN ECHOFORM — Advertising & AdMob Setup Guide

**Company:** ZYVALIN  
**Product:** ZYVALIN ECHOFORM  

## AdMob Integration Specification
ZYVALIN ECHOFORM is distributed free of charge, monetized through Google AdMob via the official Google Mobile Ads Android SDK and Capacitor plugin bindings.

### Ad Unit Identifiers (Test IDs during development)
- **Banner Ad Unit ID**: `ca-app-pub-3940256099942544/6300978111`
- **Interstitial Ad Unit ID**: `ca-app-pub-3940256099942544/1033173712`
- **Rewarded Ad Unit ID**: `ca-app-pub-3940256099942544/5224354917`

### Ad Placement Rules
1. **Banners**: Displayed on Home, Explore, and Library views in adaptive banner format.
2. **Interstitials**: Triggered at natural navigation breaks (e.g. after completing an experience session or exporting a capsule), subject to strict frequency caps (minimum 15 minutes between impressions). Never shown during recording, editing, or active playback.
3. **Rewarded Ads**: Optional user-opt-in ads to earn temporary cloud processing credits or additional storage allowances. Never blocks core offline recording or playback.

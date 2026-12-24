/**
 * ZYVALIN ECHOFORM — AdMob Advertisement Service
 * Company: ZYVALIN
 */

export const AD_IDS = {
  banner: 'ca-app-pub-3940256099942544/6300978111', // Test AdMob Banner ID
  interstitial: 'ca-app-pub-3940256099942544/1033173712', // Test AdMob Interstitial ID
  rewarded: 'ca-app-pub-3940256099942544/5224354917', // Test AdMob Rewarded ID
};

let lastInterstitialTime = 0;
const INTERSTITIAL_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes frequency limit

export async function initAds(): Promise<boolean> {
  console.log('ZYVALIN ECHOFORM: Initializing Google Mobile Ads SDK (AdMob)...');
  return true;
}

export function canShowInterstitial(): boolean {
  const now = Date.now();
  if (now - lastInterstitialTime > INTERSTITIAL_COOLDOWN_MS) {
    lastInterstitialTime = now;
    return true;
  }
  return false;
}

export async function showRewardedAd(onRewardGranted: () => void): Promise<void> {
  console.log('ZYVALIN ECHOFORM: Displaying Rewarded Ad...');
  // Simulate successful ad completion after 2 seconds
  setTimeout(() => {
    onRewardGranted();
    alert('ZYVALIN REWARD: 50 Cloud Processing Credits successfully granted!');
  }, 2000);
}

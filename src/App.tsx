import React, { useState, useEffect } from 'react';
import { Capsule, ActiveTab, UserProfile, AppSettings } from './types/echoform';
import {
  initStorage,
  getAllCapsules,
  saveCapsule,
  deleteCapsuleById,
  getUserProfile,
  saveUserProfile,
  getAppSettings,
  saveAppSettings
} from './services/storage';

import { Navbar } from './components/Navbar';
import { Home } from './components/Home';
import { Explore } from './components/Explore';
import { Library } from './components/Library';
import { Capture } from './components/Capture';
import { Builder } from './components/Builder';
import { Player } from './components/Player';
import { Profile } from './components/Profile';
import { Settings } from './components/Settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [selectedCapsule, setSelectedCapsule] = useState<Capsule | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    username: 'Alex Vance',
    handle: '@alexvance',
    profileImage: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    bio: 'Capturing rare moments and living memory capsules.',
    privacySettings: { showProfileInExplore: true, allowDownloads: true }
  });
  const [appSettings, setAppSettings] = useState<AppSettings>({
    videoQuality: '1080p',
    audioQuality: 'spatial',
    downloadOverWifiOnly: false,
    autoSaveDrafts: true,
    accessibilityHighContrast: false,
    theme: 'deep-charcoal'
  });
  const [isLoading, setIsLoading] = useState(true);

  // Load initial data from IndexedDB
  useEffect(() => {
    async function loadData() {
      try {
        await initStorage();
        const loadedCapsules = await getAllCapsules();
        const profile = await getUserProfile();
        const settings = await getAppSettings();
        setCapsules(loadedCapsules);
        setUserProfile(profile);
        setAppSettings(settings);
      } catch (err) {
        console.error('Failed to initialize storage:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSaveDraft = async (newCapsule: Capsule) => {
    await saveCapsule(newCapsule);
    const updated = await getAllCapsules();
    setCapsules(updated);
  };

  const handleUpdateCapsule = async (updatedCapsule: Capsule) => {
    await saveCapsule(updatedCapsule);
    const updated = await getAllCapsules();
    setCapsules(updated);
  };

  const handleDeleteCapsule = async (id: string) => {
    await deleteCapsuleById(id);
    const updated = await getAllCapsules();
    setCapsules(updated);
  };

  const handleImportCapsule = async (imported: Capsule) => {
    await saveCapsule(imported);
    const updated = await getAllCapsules();
    setCapsules(updated);
    alert('Capsule successfully imported into your library.');
  };

  const handleUpdateProfile = async (profile: UserProfile) => {
    await saveUserProfile(profile);
    setUserProfile(profile);
  };

  const handleUpdateSettings = async (settings: AppSettings) => {
    await saveAppSettings(settings);
    setAppSettings(settings);
  };

  const draftCount = capsules.filter(c => c.isDraft).length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#07090e] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-cyan-400 p-0.5 animate-pulse">
            <div className="w-full h-full bg-black rounded-[14px]" />
          </div>
          <span className="text-xs uppercase font-bold tracking-widest text-violet-400">Loading ECHOFORM...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 flex flex-col font-sans select-none">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        draftCount={draftCount}
      />

      <main className="flex-1">
        {activeTab === 'home' && (
          <Home
            capsules={capsules}
            onSelectCapsule={(cap) => {
              setSelectedCapsule(cap);
              setActiveTab('player');
            }}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'explore' && (
          <Explore
            capsules={capsules}
            onSelectCapsule={(cap) => {
              setSelectedCapsule(cap);
              setActiveTab('player');
            }}
          />
        )}

        {activeTab === 'library' && (
          <Library
            capsules={capsules}
            onSelectCapsule={(cap) => {
              setSelectedCapsule(cap);
              setActiveTab('player');
            }}
            onEditCapsule={(cap) => {
              setSelectedCapsule(cap);
              setActiveTab('builder');
            }}
            onDeleteCapsule={handleDeleteCapsule}
            onImportCapsule={handleImportCapsule}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'capture' && (
          <Capture
            onSaveDraft={handleSaveDraft}
            setActiveTab={setActiveTab}
            onEditInBuilder={(cap) => {
              setSelectedCapsule(cap);
              setActiveTab('builder');
            }}
          />
        )}

        {activeTab === 'builder' && selectedCapsule && (
          <Builder
            capsule={selectedCapsule}
            onUpdateCapsule={handleUpdateCapsule}
            onPreview={(cap) => {
              setSelectedCapsule(cap);
              setActiveTab('player');
            }}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'player' && selectedCapsule && (
          <Player
            capsule={selectedCapsule}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'profile' && (
          <Profile
            profile={userProfile}
            onUpdateProfile={handleUpdateProfile}
            capsules={capsules}
            onSelectCapsule={(cap) => {
              setSelectedCapsule(cap);
              setActiveTab('player');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <Settings
            settings={appSettings}
            onUpdateSettings={handleUpdateSettings}
            onClearStorage={async () => {
              // Reset storage
              window.location.reload();
            }}
          />
        )}
      </main>
    </div>
  );
}

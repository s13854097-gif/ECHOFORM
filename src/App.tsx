import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Capsule, ActiveTab, UserProfile, AppSettings } from './types/echoform';
import {
  initStorage,
  getAllCapsules,
  saveCapsule,
  deleteCapsuleById,
  getAppSettings,
  saveAppSettings,
  clearAllLocalData,
} from './services/storage';
import { auth } from './services/firebase';
import {
  loadActiveSessionProfile,
  signOutCloudAccount,
  updateCloudPublicProfile,
} from './services/auth';

import { AuthGate } from './components/AuthGate';
import { Navbar } from './components/Navbar';
import { Home } from './components/Home';
import { Explore } from './components/Explore';
import { Library } from './components/Library';
import { Capture } from './components/Capture';
import { Builder } from './components/Builder';
import { Player } from './components/Player';
import { Profile } from './components/Profile';
import { AccountsAdmin } from './components/AccountsAdmin';
import { Settings } from './components/Settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [selectedCapsule, setSelectedCapsule] = useState<Capsule | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [googleSetup, setGoogleSetup] = useState<{
    suggestedName: string;
    email: string;
  } | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings>({
    videoQuality: '1080p',
    audioQuality: 'spatial',
    downloadOverWifiOnly: false,
    autoSaveDrafts: true,
    accessibilityHighContrast: false,
    theme: 'deep-charcoal',
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        await initStorage();
        const [loadedCapsules, settings] = await Promise.all([
          getAllCapsules(),
          getAppSettings(),
        ]);
        setCapsules(loadedCapsules);
        setAppSettings(settings);
      } catch (err) {
        console.error('Failed to initialize storage:', err);
      } finally {
        setIsLoading(false);
      }
    }
    void loadData();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUserProfile(null);
        setIsAdmin(false);
        setGoogleSetup(null);
        setAuthReady(true);
        return;
      }

      try {
        const res = await loadActiveSessionProfile(firebaseUser);
        if (res.status === 'authenticated') {
          setUserProfile(res.profile);
          setIsAdmin(res.isAdmin);
          setGoogleSetup(null);
        } else if (res.status === 'needs_setup') {
          setUserProfile(null);
          setIsAdmin(false);
          setGoogleSetup({
            suggestedName: res.suggestedName,
            email: res.email,
          });
        }
      } catch {
        // Leave user at AuthGate when session profile cannot be read.
        setUserProfile(null);
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleAuthenticated = (profile: UserProfile, adminFlag: boolean) => {
    setUserProfile(profile);
    setIsAdmin(adminFlag);
    setGoogleSetup(null);
    setActiveTab('home');
  };

  const handleSignOut = async () => {
    await signOutCloudAccount();
    setUserProfile(null);
    setIsAdmin(false);
    setGoogleSetup(null);
    setSelectedCapsule(null);
    setActiveTab('home');
  };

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
  };

  const handleUpdateProfile = async (
    nextProfile: UserProfile
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!userProfile || !userProfile.uid) return { ok: false, error: 'Not signed in.' };
    const res = await updateCloudPublicProfile(userProfile.uid, userProfile.username, nextProfile);
    if (!res.ok) return res;
    setUserProfile(res.profile);
    return { ok: true };
  };

  const handleUpdateSettings = async (settings: AppSettings) => {
    await saveAppSettings(settings);
    setAppSettings(settings);
  };

  const handleClearStorage = async () => {
    await clearAllLocalData();
    await initStorage();
    const loadedCapsules = await getAllCapsules();
    setCapsules(loadedCapsules);
    setSelectedCapsule(null);
    setActiveTab('home');
  };

  const draftCount = capsules.filter(c => c.isDraft).length;

  if (isLoading || !authReady) {
    return (
      <div className="min-h-screen bg-[#07090e] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-cyan-400 p-0.5 animate-pulse">
            <div className="w-full h-full bg-black rounded-[14px]" />
          </div>
          <span className="text-xs uppercase font-bold tracking-widest text-violet-400">
            Loading ZYVALIN ECHOFORM...
          </span>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <AuthGate
        initialMode={googleSetup ? 'google_setup' : 'signin'}
        suggestedName={googleSetup?.suggestedName}
        googleEmail={googleSetup?.email}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 flex flex-col font-sans select-none">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        draftCount={draftCount}
        publicHandle={userProfile.handle}
        isAdmin={isAdmin}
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
            creatorHandle={userProfile.handle}
            creatorAvatar={userProfile.profileImage}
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
            isAdmin={isAdmin}
            onOpenAccounts={() => setActiveTab('accounts')}
            onUpdateProfile={handleUpdateProfile}
            onSignOut={() => void handleSignOut()}
            capsules={capsules}
            onSelectCapsule={(cap) => {
              setSelectedCapsule(cap);
              setActiveTab('player');
            }}
          />
        )}

        {activeTab === 'accounts' && isAdmin && <AccountsAdmin />}

        {activeTab === 'settings' && (
          <Settings
            settings={appSettings}
            onUpdateSettings={handleUpdateSettings}
            onClearStorage={handleClearStorage}
          />
        )}
      </main>
    </div>
  );
}

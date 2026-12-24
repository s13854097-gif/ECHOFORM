import React, { useState } from 'react';
import { AppSettings } from '../types/echoform';
import { Settings as SettingsIcon, Shield, Camera, Mic, HardDrive, Download, Palette, Trash2, Check, RefreshCw } from 'lucide-react';

interface SettingsProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  onClearStorage: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ settings, onUpdateSettings, onClearStorage }) => {
  const [currentSettings, setCurrentSettings] = useState<AppSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleChange = (key: keyof AppSettings, value: any) => {
    const updated = { ...currentSettings, [key]: value };
    setCurrentSettings(updated);
    onUpdateSettings(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-24 px-6 lg:px-16 py-12">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-medium mb-3">
              <SettingsIcon className="w-3.5 h-3.5" />
              <span>System Preferences</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Platform Settings</h1>
            <p className="text-xs text-zinc-400 mt-1">Configure capture quality, spatial audio, permissions, and storage</p>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs animate-in fade-in">
              <Check className="w-3.5 h-3.5" />
              <span>Settings Saved</span>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Media Capture Quality */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-3xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Camera className="w-4 h-4 text-violet-400" />
              Capture & Media Quality
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">Default Video Quality</label>
                <select
                  value={currentSettings.videoQuality}
                  onChange={(e: any) => handleChange('videoQuality', e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
                >
                  <option value="1080p">1080p Spatial HD</option>
                  <option value="720p">720p Optimized (Low Storage)</option>
                  <option value="4K">4K Ultra HDR Field</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">Audio Fidelity</label>
                <select
                  value={currentSettings.audioQuality}
                  onChange={(e: any) => handleChange('audioQuality', e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
                >
                  <option value="spatial">Spatial 3D Soundscape</option>
                  <option value="high">High Bitrate Stereo</option>
                  <option value="standard">Standard HD</option>
                </select>
              </div>
            </div>
          </div>

          {/* Permissions & Privacy */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-3xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan-400" />
              Permissions & Offline Storage
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-white/5">
                <div>
                  <span className="text-xs font-semibold text-white block">Auto-Save Drafts</span>
                  <span className="text-[11px] text-zinc-400">Automatically preserve recording sessions in local IndexedDB</span>
                </div>
                <input
                  type="checkbox"
                  checked={currentSettings.autoSaveDrafts}
                  onChange={(e) => handleChange('autoSaveDrafts', e.target.checked)}
                  className="w-4 h-4 accent-violet-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between py-2 border-b border-white/5">
                <div>
                  <span className="text-xs font-semibold text-white block">Download Over Wi-Fi Only</span>
                  <span className="text-[11px] text-zinc-400">Restrict heavy capsule cloud downloads to Wi-Fi networks</span>
                </div>
                <input
                  type="checkbox"
                  checked={currentSettings.downloadOverWifiOnly}
                  onChange={(e) => handleChange('downloadOverWifiOnly', e.target.checked)}
                  className="w-4 h-4 accent-violet-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between py-2">
                <div>
                  <span className="text-xs font-semibold text-white block">High Contrast Accessibility</span>
                  <span className="text-[11px] text-zinc-400">Enhance visual typography contrast across spatial player</span>
                </div>
                <input
                  type="checkbox"
                  checked={currentSettings.accessibilityHighContrast}
                  onChange={(e) => handleChange('accessibilityHighContrast', e.target.checked)}
                  className="w-4 h-4 accent-violet-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Storage Management */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-3xl p-6 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-amber-400" />
                Storage Management & Cache
              </h3>
              <p className="text-xs text-zinc-400">Clear local IndexedDB capsule cache and downloaded offline assets</p>
            </div>
            <button
              onClick={() => {
                if (confirm('Clear all local cached capsules? Custom unsaved drafts will be removed.')) {
                  onClearStorage();
                }
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Clear Local Storage
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

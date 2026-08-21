import React from 'react';
import { 
  Mic, 
  Download, 
  Volume2, 
  VolumeX, 
  FolderCode, 
  Layers, 
  ShieldCheck, 
  Home, 
  Radio, 
  Youtube, 
  Bluetooth, 
  Zap,
  ListFilter
} from 'lucide-react';
import { downloadProjectZip } from '../utils/zipExporter';

export type ActiveTabType = 
  | 'voice' 
  | 'youtube' 
  | 'bluetooth' 
  | 'switches' 
  | 'homeassistant' 
  | 'safety' 
  | 'rooms' 
  | 'scenarios' 
  | 'code' 
  | 'logs';

interface HeaderProps {
  activeTab: ActiveTabType;
  setActiveTab: (tab: ActiveTabType) => void;
  ttsEnabled: boolean;
  setTtsEnabled: (enabled: boolean) => void;
  isListening: boolean;
  haConnected: boolean;
  safetyActive: boolean;
  bluetoothConnected?: boolean;
  youtubePlaying?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  ttsEnabled,
  setTtsEnabled,
  isListening,
  haConnected,
  safetyActive,
  bluetoothConnected = false,
  youtubePlaying = false,
}) => {
  return (
    <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white shadow-lg" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-emerald-900/40 text-white font-bold text-lg">
                ع
              </div>
              {isListening && (
                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white font-sans">
                  Akooshi <span className="text-emerald-400 text-lg font-arabic font-normal">عكوشي</span>
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full flex items-center gap-1">
                  <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
                  Smart Home & Music AI
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 hidden sm:flex">
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
                  Home Assistant Connected
                </span>
                <span>•</span>
                <span className={`flex items-center gap-1 ${bluetoothConnected ? 'text-blue-400' : 'text-slate-500'}`}>
                  <Bluetooth className="w-3 h-3" />
                  {bluetoothConnected ? 'Bluetooth Speaker HD' : 'Bluetooth Ready'}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 overflow-x-auto max-w-full">
            <button
              id="tab-voice"
              onClick={() => setActiveTab('voice')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'voice'
                  ? 'bg-emerald-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>المساعد الصوتي</span>
            </button>

            <button
              id="tab-youtube"
              onClick={() => setActiveTab('youtube')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'youtube'
                  ? 'bg-red-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Youtube className={`w-4 h-4 ${youtubePlaying ? 'text-white animate-pulse' : 'text-red-400'}`} />
              <span>يوتيوب والموسيقى</span>
              {youtubePlaying && <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>}
            </button>

            <button
              id="tab-bluetooth"
              onClick={() => setActiveTab('bluetooth')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'bluetooth'
                  ? 'bg-blue-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Bluetooth className={`w-4 h-4 ${bluetoothConnected ? 'text-blue-300 animate-pulse' : 'text-slate-400'}`} />
              <span>سماعة البلوتوث</span>
            </button>

            <button
              id="tab-switches"
              onClick={() => setActiveTab('switches')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'switches'
                  ? 'bg-teal-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>مفاتيح سمارت</span>
            </button>

            <button
              id="tab-scenarios"
              onClick={() => setActiveTab('scenarios')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'scenarios'
                  ? 'bg-indigo-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>السيناريوهات</span>
            </button>

            <button
              id="tab-homeassistant"
              onClick={() => setActiveTab('homeassistant')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'homeassistant'
                  ? 'bg-cyan-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Home Assistant</span>
            </button>

            <button
              id="tab-code"
              onClick={() => setActiveTab('code')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'code'
                  ? 'bg-slate-700 text-emerald-300 shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <FolderCode className="w-4 h-4" />
              <span className="hidden md:inline">مشروع Python</span>
              <span className="md:hidden">Python</span>
            </button>
          </nav>

          {/* Quick Actions: TTS Toggle & Download ZIP */}
          <div className="flex items-center gap-2">
            <button
              id="btn-toggle-tts"
              onClick={() => setTtsEnabled(!ttsEnabled)}
              title={ttsEnabled ? 'النطق الصوتي مفعّل' : 'النطق الصوتي مكتوم'}
              className={`p-2 rounded-xl border text-xs transition-colors flex items-center gap-1 ${
                ttsEnabled
                  ? 'bg-slate-800 text-emerald-400 border-emerald-500/40 hover:bg-slate-700'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden lg:inline">{ttsEnabled ? 'صوت عكوشي' : 'صامت'}</span>
            </button>

            <button
              id="btn-download-project-zip"
              onClick={downloadProjectZip}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs sm:text-sm font-medium px-3.5 py-2 rounded-xl shadow-md shadow-emerald-950/40 flex items-center gap-2 transition-all border border-emerald-400/20 active:scale-95 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">تحميل كود Python (ZIP)</span>
              <span className="sm:hidden">ZIP</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { 
  DeviceState, 
  CommandLogEntry, 
  AkooshiMood, 
  AiChatResponse, 
  Scenario, 
  ConversationState,
  HomeAssistantConfig,
  YouTubeTrack,
  BluetoothDeviceState
} from './types';
import { INITIAL_SMART_HOME_DEVICES } from './data/initialDevices';
import { DEFAULT_SCENARIOS } from './data/defaultScenarios';
import { POPULAR_YOUTUBE_TRACKS } from './data/youtubeDatabase';
import { Header, ActiveTabType } from './components/Header';
import { PureVoiceAssistant } from './components/PureVoiceAssistant';
import { YouTubeMusicPlayer } from './components/YouTubeMusicPlayer';
import { BluetoothSpeakerHub } from './components/BluetoothSpeakerHub';
import { SmartSwitchModal } from './components/SmartSwitchModal';
import { HomeAssistantHub } from './components/HomeAssistantHub';
import { SafetyDashboard } from './components/SafetyDashboard';
import { RoomVisualizer } from './components/RoomVisualizer';
import { DevicesControlGrid } from './components/DevicesControlGrid';
import { ScenariosManager } from './components/ScenariosManager';
import { ProjectExplorer } from './components/ProjectExplorer';
import { CommandLogTable } from './components/CommandLogTable';
import { Play, Pause, SkipForward, Youtube, Bluetooth, Volume2, Sparkles } from 'lucide-react';

const LOCAL_STORAGE_SCENARIOS_KEY = 'akooshi_smart_scenarios_v2';
const LOCAL_STORAGE_DEVICES_KEY = 'akooshi_smart_devices_v2';
const LOCAL_STORAGE_BT_KEY = 'akooshi_bluetooth_state_v1';

export default function App() {
  const [devices, setDevices] = useState<DeviceState[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_DEVICES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load saved devices', e);
    }
    return INITIAL_SMART_HOME_DEVICES;
  });

  const [scenarios, setScenarios] = useState<Scenario[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_SCENARIOS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load saved scenarios', e);
    }
    return DEFAULT_SCENARIOS;
  });

  // Bluetooth State
  const [bluetoothState, setBluetoothState] = useState<BluetoothDeviceState>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_BT_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      connected: true,
      deviceName: 'JBL Flip 6 (سماعة الصالة الذكية)',
      deviceId: 'bt_jbl_flip6',
      batteryLevel: 94,
      signalStrength: -42,
      codec: 'AAC High-Definition (HD)',
      isScanning: false,
      supported: true,
      volume: 85,
    };
  });

  // YouTube Music State
  const [currentYouTubeTrack, setCurrentYouTubeTrack] = useState<YouTubeTrack>(POPULAR_YOUTUBE_TRACKS[0]);
  const [isYouTubePlaying, setIsYouTubePlaying] = useState<boolean>(false);
  const [isSwitchModalOpen, setIsSwitchModalOpen] = useState<boolean>(false);

  const [logs, setLogs] = useState<CommandLogEntry[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTabType>('voice');
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(true);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [continuousListening, setContinuousListening] = useState<boolean>(false);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [currentMood, setCurrentMood] = useState<AkooshiMood>('happy');
  const [conversationState, setConversationState] = useState<ConversationState>('IDLE');

  const [haConfig, setHaConfig] = useState<HomeAssistantConfig>({
    baseUrl: 'http://homeassistant.local:8123',
    token: 'Bearer token_configured_in_env',
    useMock: true,
    connected: true,
    lastSyncTime: 'الآن (متصل)',
  });

  // Save changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_DEVICES_KEY, JSON.stringify(devices));
    } catch (e) {}
  }, [devices]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_SCENARIOS_KEY, JSON.stringify(scenarios));
    } catch (e) {}
  }, [scenarios]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_BT_KEY, JSON.stringify(bluetoothState));
    } catch (e) {}
  }, [bluetoothState]);

  // Spoken voice messages
  const [lastSpokenText, setLastSpokenText] = useState<string | null>(
    'يا هلا والله بيك! أنا عكوشي، مساعدك المنزلي الذكي.. قل «يا عكوشي شغل اغنية محمد وردي» أو «ولع نور الصالة» أو «شغل سخان الحمام» 🎙️📻✨'
  );
  const [lastUserTranscript, setLastUserTranscript] = useState<string | null>(null);
  const [lastActionTaken, setLastActionTaken] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const continuousListeningRef = useRef<boolean>(continuousListening);
  continuousListeningRef.current = continuousListening;

  // Play Harmonic Audio Chime via Web Audio API
  const playHarmonicChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Note 1 (587.33 Hz - D5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.3, now + 0.05);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.6);

      // Note 2 (880 Hz - A5)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.12);
      gain2.gain.setValueAtTime(0, now + 0.12);
      gain2.gain.linearRampToValueAtTime(0.35, now + 0.18);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.85);
    } catch (e) {
      console.warn('Audio chime error:', e);
    }
  }, []);

  // Arabic Speech Synthesis (TTS)
  const speakArabic = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleanText = text
        .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}✅❌💡💨❄️🔒⚡🤔🧠💬😂😴🎬🚪🌙📚☀️☕🎮🏋️✨🍿💤🚀🎧🛡️🔥🚿🛋️🎵📻🔊]/gu, '')
        .trim();

      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'ar-SA';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const arabicVoice = voices.find((v) => v.lang.startsWith('ar') || v.lang.includes('Arabic') || v.lang.includes('Saudi') || v.lang.includes('Maged') || v.lang.includes('Tarik'));
      if (arabicVoice) {
        utterance.voice = arabicVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        setConversationState('TTS');
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setConversationState('IDLE');
        if (continuousListeningRef.current && recognitionRef.current) {
          try {
            recognitionRef.current.start();
            setIsListening(true);
            setConversationState('LISTENING');
          } catch (e) {}
        }
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
        setConversationState('IDLE');
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('TTS error:', e);
      setIsSpeaking(false);
      setConversationState('IDLE');
    }
  }, []);

  // Emergency stop for high power heaters
  const handleEmergencyStopHeaters = useCallback(() => {
    setDevices((prev) =>
      prev.map((d) => (d.type === 'heater' || d.id === 'switch.bathroom_heater' ? { ...d, isOn: false } : d))
    );
    const msg = 'تم تنفيذ إيقاف طوارئ فوري لجميع السخانات والأحمال العالية بنجاح 🛡️🔒';
    setLastSpokenText(msg);
    if (ttsEnabled) speakArabic(msg);

    const newLog: CommandLogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString('ar-SA'),
      rawInput: 'EMERGENCY_STOP_HEATERS',
      normalizedInput: 'إيقاف طوارئ السخانات',
      detectedAction: 'turn_off',
      targetDeviceId: 'switch.bathroom_heater',
      targetDeviceName: 'سخان الحمام',
      responseMessage: msg,
      success: true,
      executionMode: 'voice',
      aiPowered: false,
    };
    setLogs((prev) => [newLog, ...prev]);
  }, [ttsEnabled, speakArabic]);

  // Trigger Scenario
  const handleTriggerScenario = useCallback(
    (scenario: Scenario) => {
      setConversationState('EXECUTION');
      if (scenario.deviceActions) {
        setDevices((prev) =>
          prev.map((d) => {
            if (scenario.deviceActions[d.id] !== undefined) {
              return { ...d, isOn: !!scenario.deviceActions[d.id] };
            }
            return d;
          })
        );
      }

      const reply = scenario.spokenReply || `أبشر يا زول! تم تفعيل سيناريو "${scenario.name_ar}" بنجاح ✨`;
      const mood = scenario.mood || 'happy';

      setLastSpokenText(reply);
      setCurrentMood(mood);
      setLastActionTaken(`سيناريو: ${scenario.name_ar}`);

      if (ttsEnabled) {
        speakArabic(reply);
      } else {
        setConversationState('IDLE');
      }

      const newLog: CommandLogEntry = {
        id: Math.random().toString(36).substring(2, 9),
        timestamp: new Date().toLocaleTimeString('ar-SA'),
        rawInput: scenario.triggerPhrases[0] || scenario.name_ar,
        normalizedInput: scenario.name_ar,
        detectedAction: 'scenario',
        targetDeviceId: scenario.id,
        targetDeviceName: scenario.name_ar,
        responseMessage: reply,
        success: true,
        executionMode: 'voice',
        aiPowered: true,
      };

      setLogs((prev) => [newLog, ...prev.slice(0, 49)]);
    },
    [ttsEnabled, speakArabic]
  );

  // Send Voice Command (Smart Home + YouTube + Bluetooth Router)
  const handleSendVoiceCommand = useCallback(
    async (rawVoiceText: string) => {
      const cleanText = rawVoiceText.trim();
      if (!cleanText) return;

      setLastUserTranscript(cleanText);
      setIsAiLoading(true);
      setConversationState('UNDERSTANDING');
      setCurrentMood('thinking');

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: cleanText,
            devices: devices.map((d) => ({
              id: d.id,
              entityId: d.id,
              name_ar: d.name_ar,
              type: d.type,
              area: d.area,
              roomZone: d.roomZone,
              isOn: d.isOn,
              aliases: d.aliases,
            })),
            scenarios: scenarios.map((s) => ({
              id: s.id,
              name_ar: s.name_ar,
              triggerPhrases: s.triggerPhrases,
              deviceActions: s.deviceActions,
              spokenReply: s.spokenReply,
            })),
          }),
        });

        const data: AiChatResponse = await response.json();
        setConversationState('SAFETY_CHECK');

        // Apply action to devices & YouTube Music
        if (data.action === 'play_youtube' || data.action === 'play_music') {
          setConversationState('EXECUTION');
          if (data.youtubeTrack) {
            setCurrentYouTubeTrack(data.youtubeTrack);
          } else if (data.musicQuery) {
            const trackFound = POPULAR_YOUTUBE_TRACKS.find(
              (t) =>
                t.title.toLowerCase().includes(data.musicQuery!.toLowerCase()) ||
                t.artist.toLowerCase().includes(data.musicQuery!.toLowerCase())
            ) || {
              id: `search_${encodeURIComponent(data.musicQuery)}`,
              title: data.musicQuery,
              artist: 'بحث يوتيوب مباشر',
              channelTitle: 'YouTube Audio',
              thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80',
              duration: 'متعدد',
            };
            setCurrentYouTubeTrack(trackFound);
          }
          setIsYouTubePlaying(true);
          setDevices((prev) => prev.map((d) => (d.type === 'media_player' ? { ...d, isOn: true } : d)));
        } else if (data.action === 'pause_music' || data.action === 'stop_music') {
          setIsYouTubePlaying(false);
          setDevices((prev) => prev.map((d) => (d.type === 'media_player' ? { ...d, isOn: false } : d)));
        } else if (data.action === 'next_music') {
          const currentIndex = POPULAR_YOUTUBE_TRACKS.findIndex((t) => t.id === currentYouTubeTrack.id);
          const nextTrack = POPULAR_YOUTUBE_TRACKS[(currentIndex + 1) % POPULAR_YOUTUBE_TRACKS.length];
          setCurrentYouTubeTrack(nextTrack);
          setIsYouTubePlaying(true);
        } else if (data.action === 'prev_music') {
          const currentIndex = POPULAR_YOUTUBE_TRACKS.findIndex((t) => t.id === currentYouTubeTrack.id);
          const prevTrack = POPULAR_YOUTUBE_TRACKS[(currentIndex - 1 + POPULAR_YOUTUBE_TRACKS.length) % POPULAR_YOUTUBE_TRACKS.length];
          setCurrentYouTubeTrack(prevTrack);
          setIsYouTubePlaying(true);
        } else if (data.action === 'scenario' && data.scenarioDeviceActions) {
          setConversationState('EXECUTION');
          setDevices((prev) =>
            prev.map((d) => {
              if (data.scenarioDeviceActions && data.scenarioDeviceActions[d.id] !== undefined) {
                return { ...d, isOn: !!data.scenarioDeviceActions[d.id] };
              }
              return d;
            })
          );
        } else {
          setConversationState('EXECUTION');
          const targetId = data.targetDeviceId;
          if (data.action === 'turn_on') {
            if (targetId) {
              setDevices((prev) => prev.map((d) => (d.id === targetId || d.entityId === targetId ? { ...d, isOn: true } : d)));
            } else {
              setDevices((prev) => prev.map((d) => (d.id === 'light.bedroom_main' ? { ...d, isOn: true } : d)));
            }
          } else if (data.action === 'turn_off') {
            if (targetId) {
              setDevices((prev) => prev.map((d) => (d.id === targetId || d.entityId === targetId ? { ...d, isOn: false } : d)));
            }
          } else if (data.action === 'all_on') {
            setDevices((prev) => prev.map((d) => ({ ...d, isOn: true })));
          } else if (data.action === 'all_off') {
            setDevices((prev) => prev.map((d) => ({ ...d, isOn: false })));
            setIsYouTubePlaying(false);
          }
        }

        const reply = data.replyText || 'أبشر يا زول! سمعتك زين وجاهز لخدمتك ✨';
        const mood = data.mood || (data.action === 'play_youtube' ? 'musical' : 'happy');

        setLastSpokenText(reply);
        setCurrentMood(mood);
        setLastActionTaken(data.action !== 'none' ? data.action : null);

        if (ttsEnabled) {
          speakArabic(reply);
        } else {
          setConversationState('IDLE');
        }

        const newLog: CommandLogEntry = {
          id: Math.random().toString(36).substring(2, 9),
          timestamp: new Date().toLocaleTimeString('ar-SA'),
          rawInput: cleanText,
          normalizedInput: cleanText,
          detectedAction: data.action,
          targetDeviceId: data.targetDeviceId || (data.youtubeTrack ? `youtube:${data.youtubeTrack.id}` : null),
          targetDeviceName: data.targetDeviceName || (data.youtubeTrack ? data.youtubeTrack.title : null),
          responseMessage: reply,
          success: true,
          executionMode: 'voice',
          aiPowered: data.aiPowered ?? true,
        };

        setLogs((prev) => [newLog, ...prev.slice(0, 49)]);
      } catch (err) {
        console.error('Error handling voice command:', err);
        const errMsg = 'حصل معي خطأ بسيط في الصوت، تفضل وتكلم مرة ثانية يا غالي!';
        setLastSpokenText(errMsg);
        setCurrentMood('caring');
        setConversationState('IDLE');
        if (ttsEnabled) speakArabic(errMsg);
      } finally {
        setIsAiLoading(false);
      }
    },
    [devices, scenarios, ttsEnabled, speakArabic, currentYouTubeTrack]
  );

  // Web Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'ar-SA';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setConversationState('STT');
          handleSendVoiceCommand(transcript);
        }
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        setConversationState('IDLE');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [handleSendVoiceCommand]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('متصفحك لا يدعم الميكروفون المباشر Web Speech API، يمكنك استخدام الأوامر الصوتية السريعة بالأسفل.');
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      setIsListening(false);
      setConversationState('IDLE');
    } else {
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          setIsSpeaking(false);
        }
        setConversationState('WAKE_WORD_DETECTED');
        setTimeout(() => {
          recognitionRef.current.start();
          setIsListening(true);
          setConversationState('LISTENING');
        }, 150);
      } catch (err) {
        console.error('Failed to start speech recognition', err);
      }
    }
  };

  const handleToggleDevice = (deviceId: string) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id === deviceId || d.entityId === deviceId) {
          const nextState = !d.isOn;
          const msg = `${d.name_ar} ${nextState ? 'اشتغل ✅' : 'انطفأ ❌'}`;
          setLastSpokenText(msg);
          if (ttsEnabled) speakArabic(msg);
          return { ...d, isOn: nextState };
        }
        return d;
      })
    );
  };

  const handleAddDevice = (newDevice: DeviceState) => {
    setDevices((prev) => [newDevice, ...prev]);
    const msg = `تم تسجيل المفتاح الذكي "${newDevice.name_ar}" بنجاح في عكوشي!`;
    setLastSpokenText(msg);
    if (ttsEnabled) speakArabic(msg);
  };

  const handleDeleteCustomDevice = (deviceId: string) => {
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
    const msg = 'تم حذف المفتاح الذكي بنجاح';
    setLastSpokenText(msg);
    if (ttsEnabled) speakArabic(msg);
  };

  const handleResetAll = () => {
    setDevices((prev) => prev.map((d) => ({ ...d, isOn: false })));
    setIsYouTubePlaying(false);
    const msg = 'تم إطفاء كل شيء في البيت بالكامل 🔒✨';
    setLastSpokenText(msg);
    if (ttsEnabled) speakArabic(msg);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white flex flex-col" dir="rtl">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        ttsEnabled={ttsEnabled}
        setTtsEnabled={setTtsEnabled}
        isListening={isListening}
        haConnected={haConfig.connected}
        safetyActive={true}
        bluetoothConnected={bluetoothState.connected}
        youtubePlaying={isYouTubePlaying}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* TAB 1: Voice-First Assistant */}
        {activeTab === 'voice' && (
          <div className="space-y-6">
            <PureVoiceAssistant
              onSendVoiceCommand={handleSendVoiceCommand}
              isLoading={isAiLoading}
              isListening={isListening}
              onToggleListening={toggleListening}
              continuousListening={continuousListening}
              onToggleContinuousListening={() => setContinuousListening(!continuousListening)}
              lastSpokenText={lastSpokenText}
              lastUserTranscript={lastUserTranscript}
              lastActionTaken={lastActionTaken}
              currentMood={currentMood}
              ttsEnabled={ttsEnabled}
              onToggleTts={() => setTtsEnabled(!ttsEnabled)}
              onReplayAudio={() => lastSpokenText && speakArabic(lastSpokenText)}
              devices={devices}
              isSpeaking={isSpeaking}
              scenarios={scenarios}
              onTriggerScenario={handleTriggerScenario}
              conversationState={conversationState}
            />

            {/* Quick Active YouTube Track banner if playing */}
            {isYouTubePlaying && (
              <div 
                onClick={() => setActiveTab('youtube')}
                className="bg-gradient-to-r from-red-950/60 to-slate-900 border border-red-500/40 rounded-2xl p-4 flex items-center justify-between gap-4 cursor-pointer hover:border-red-500 transition-all shadow-lg group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-red-600 text-white group-hover:scale-105 transition-transform">
                    <Youtube className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white line-clamp-1">{currentYouTubeTrack.title}</h4>
                      <span className="text-[10px] bg-red-500/20 text-red-300 px-2 py-0.5 rounded-full font-bold">
                        يوتيوب شغال 🔊
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{currentYouTubeTrack.artist} • اضغط لفتح الاستوديو الكامل</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 hidden sm:inline">
                    عبر {bluetoothState.connected ? bluetoothState.deviceName : 'السماعة'}
                  </span>
                  <div className="p-2 rounded-xl bg-slate-800 text-red-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>
              </div>
            )}

            <RoomVisualizer
              devices={devices}
              onToggleDevice={handleToggleDevice}
              onResetAll={handleResetAll}
            />
          </div>
        )}

        {/* TAB 2: YouTube Music Studio */}
        {activeTab === 'youtube' && (
          <YouTubeMusicPlayer
            currentTrack={currentYouTubeTrack}
            setCurrentTrack={setCurrentYouTubeTrack}
            isPlaying={isYouTubePlaying}
            setIsPlaying={setIsYouTubePlaying}
            bluetoothState={bluetoothState}
            onVoiceSearch={handleSendVoiceCommand}
          />
        )}

        {/* TAB 3: Bluetooth Speaker Hub */}
        {activeTab === 'bluetooth' && (
          <BluetoothSpeakerHub
            bluetoothState={bluetoothState}
            setBluetoothState={setBluetoothState}
            onPlayTestSound={playHarmonicChime}
            onSpeakTest={speakArabic}
          />
        )}

        {/* TAB 4: Custom Smart Switches Management */}
        {activeTab === 'switches' && (
          <div className="space-y-6">
            <DevicesControlGrid
              devices={devices}
              onToggleDevice={handleToggleDevice}
              onTurnOn={(id) => setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, isOn: true } : d)))}
              onTurnOff={(id) => setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, isOn: false } : d)))}
              onTurnAllOn={() => setDevices((prev) => prev.map((d) => ({ ...d, isOn: true })))}
              onTurnAllOff={handleResetAll}
              onOpenAddModal={() => setIsSwitchModalOpen(true)}
              onDeleteCustomDevice={handleDeleteCustomDevice}
            />
            <RoomVisualizer
              devices={devices}
              onToggleDevice={handleToggleDevice}
              onResetAll={handleResetAll}
            />
          </div>
        )}

        {/* TAB 5: Smart Scenarios & Routines */}
        {activeTab === 'scenarios' && (
          <ScenariosManager
            scenarios={scenarios}
            devices={devices}
            onTriggerScenario={handleTriggerScenario}
            onSaveScenario={(sc) => setScenarios((prev) => [sc, ...prev.filter((s) => s.id !== sc.id)])}
            onDeleteScenario={(scId) => setScenarios((prev) => prev.filter((s) => s.id !== scId))}
            isLoading={isAiLoading}
          />
        )}

        {/* TAB 6: Home Assistant Hub */}
        {activeTab === 'homeassistant' && (
          <HomeAssistantHub
            devices={devices}
            onAddDevice={handleAddDevice}
            onToggleDevice={handleToggleDevice}
            haConfig={haConfig}
            setHaConfig={setHaConfig}
          />
        )}

        {/* TAB 7: Safety Interlock Dashboard */}
        {activeTab === 'safety' && (
          <SafetyDashboard
            devices={devices}
            onToggleDevice={handleToggleDevice}
            onEmergencyStopHeaters={handleEmergencyStopHeaters}
          />
        )}

        {/* TAB 8: Python Windows Service & Source Code Explorer */}
        {activeTab === 'code' && <ProjectExplorer />}

        {/* TAB 9: Command Logs & Latency Audit */}
        {activeTab === 'logs' && (
          <CommandLogTable logs={logs} onClearLogs={() => setLogs([])} />
        )}
      </main>

      {/* Floating Mini Music Bar at Bottom if Track is Playing */}
      {isYouTubePlaying && activeTab !== 'youtube' && (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-4xl mx-auto animate-bounce-in" dir="rtl">
          <div className="bg-slate-900/95 backdrop-blur-md border border-red-500/40 rounded-2xl p-3 sm:p-3.5 shadow-2xl flex items-center justify-between gap-3 text-white">
            <div 
              onClick={() => setActiveTab('youtube')}
              className="flex items-center gap-3 min-w-0 cursor-pointer group"
            >
              <img
                src={currentYouTubeTrack.thumbnail}
                alt={currentYouTubeTrack.title}
                className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
              />
              <div className="min-w-0">
                <h5 className="text-xs font-bold truncate group-hover:text-red-400 transition-colors">{currentYouTubeTrack.title}</h5>
                <p className="text-[11px] text-slate-400 truncate flex items-center gap-1">
                  <span>{currentYouTubeTrack.artist}</span>
                  <span>•</span>
                  <span className="text-blue-400 flex items-center gap-0.5">
                    <Bluetooth className="w-2.5 h-2.5" />
                    {bluetoothState.connected ? bluetoothState.deviceName.split(' ')[0] : 'سماعة'}
                  </span>
                </p>
              </div>
            </div>

            {/* Quick Playback Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsYouTubePlaying(!isYouTubePlaying)}
                className="w-9 h-9 rounded-xl bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow transition-all active:scale-95"
              >
                {isYouTubePlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              </button>

              <button
                onClick={() => setActiveTab('youtube')}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-medium rounded-xl border border-slate-700 text-slate-200 transition-colors"
              >
                فتح المشغل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smart Switch Modal */}
      <SmartSwitchModal
        isOpen={isSwitchModalOpen}
        onClose={() => setIsSwitchModalOpen(false)}
        onAddDevice={handleAddDevice}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-4 text-center text-xs text-slate-500" dir="rtl">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>مشروع <strong className="text-slate-300">عكوشي — Akooshi Smart Home & YouTube Music AI</strong> • متصل مع Home Assistant والسماعات اللاسلكية</span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            Gemini 3.7 Flash Voice Engine • Web Bluetooth • YouTube IFrame API • Windows Service
          </div>
        </div>
      </footer>
    </div>
  );
}

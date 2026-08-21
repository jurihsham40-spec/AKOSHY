import React from 'react';
import { DeviceState, AkooshiMood, Scenario, ConversationState } from '../types';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  Radio,
  RotateCcw,
  Zap,
  Loader2,
  CheckCircle2,
  Layers,
  Flame,
  Music,
  ShieldCheck,
  Home,
  MessageSquareQuote
} from 'lucide-react';

interface PureVoiceAssistantProps {
  onSendVoiceCommand: (text: string) => Promise<void>;
  isLoading: boolean;
  isListening: boolean;
  onToggleListening: () => void;
  continuousListening: boolean;
  onToggleContinuousListening: () => void;
  lastSpokenText: string | null;
  lastUserTranscript: string | null;
  lastActionTaken: string | null;
  currentMood: AkooshiMood;
  ttsEnabled: boolean;
  onToggleTts: () => void;
  onReplayAudio: () => void;
  devices: DeviceState[];
  isSpeaking: boolean;
  scenarios: Scenario[];
  onTriggerScenario: (scenario: Scenario) => void;
  conversationState: ConversationState;
}

export const PureVoiceAssistant: React.FC<PureVoiceAssistantProps> = ({
  onSendVoiceCommand,
  isLoading,
  isListening,
  onToggleListening,
  continuousListening,
  onToggleContinuousListening,
  lastSpokenText,
  lastUserTranscript,
  lastActionTaken,
  currentMood,
  ttsEnabled,
  onToggleTts,
  onReplayAudio,
  devices,
  isSpeaking,
  scenarios,
  onTriggerScenario,
  conversationState,
}) => {
  // Voice prompts organized by functional category
  const VOICE_CATEGORIES = [
    {
      category: '💡 أجهزة البيت والغرف',
      prompts: [
        { label: 'شغل نور الغرفة 💡', text: 'يا عكوشي شغل نور الغرفة' },
        { label: 'طفي المكيف ❄️', text: 'يا عكوشي طفي المكيف' },
        { label: 'ولع لي النور يا زول 🇸🇩', text: 'يا زول ولع لي نور الغرفة' },
        { label: 'شغل كل أنوار البيت 🌟', text: 'يا عكوشي شغل كل انوار البيت' },
        { label: 'طفي كل شيء بالغرفة 🔒', text: 'يا عكوشي طفي كل شي' },
      ],
    },
    {
      category: '🔥 سخان الحمام والأمان',
      prompts: [
        { label: 'شغل سخان الحمام 🚿', text: 'يا عكوشي شغل سخان الحمام' },
        { label: 'طفي سخان الحمام 🛡️', text: 'يا عكوشي طفي سخان الحمام' },
        { label: 'هل السخان شغال؟ 📊', text: 'يا عكوشي هل سخان الحمام شغال؟' },
      ],
    },
    {
      category: '🎵 الموسيقى والوسائط',
      prompts: [
        { label: 'شغل أغنية 🎵', text: 'يا عكوشي شغل أغنية' },
        { label: 'شغل لي غنية يا زول 🎶', text: 'يا زول شغل لي غنية رايقة' },
        { label: 'وقف الموسيقى 🔇', text: 'يا عكوشي وقف الموسيقى' },
      ],
    },
    {
      category: '🚪 المشاهد والسيناريوهات',
      prompts: [
        { label: 'عكوشي، أنا خارج 🚪', text: 'عكوشي، أنا خارج' },
        { label: 'عكوشي أنا نمت 🌙', text: 'عكوشي أنا نمت' },
        { label: 'عكوشي صباح الخير ☀️', text: 'عكوشي صباح الخير' },
        { label: 'وقت الفيلم 🎬', text: 'يا عكوشي وقت الفيلم' },
      ],
    },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden text-slate-100 max-w-7xl mx-auto" dir="rtl">
      {/* Ambient background glow */}
      <div
        className={`absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
          isListening
            ? 'bg-rose-500/25'
            : isSpeaking
            ? 'bg-cyan-500/25'
            : isLoading
            ? 'bg-amber-500/25'
            : 'bg-emerald-500/15'
        }`}
      />
      <div
        className={`absolute -bottom-24 -right-24 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
          isListening
            ? 'bg-rose-500/20'
            : isSpeaking
            ? 'bg-emerald-500/25'
            : 'bg-teal-500/15'
        }`}
      />

      {/* Top Bar: Wake Word & State Tracker */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-slate-800 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">عبارة التنبيه النشطة (Wake Word):</span>
              <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                « يا عكوشي » أو « عكوشي »
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              تحدث بصوتك مباشرة عبر الميكروفون أو اختر أي أمر من القائمة السريعة
            </p>
          </div>
        </div>

        {/* State Machine Flow Indicator */}
        <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/80 px-3.5 py-1.5 rounded-2xl text-xs">
          <span className="text-slate-400 text-[11px]">حالة المحادثة:</span>
          <span
            className={`font-bold px-2 py-0.5 rounded-lg text-[11px] ${
              conversationState === 'LISTENING' || conversationState === 'WAKE_WORD_DETECTED'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                : conversationState === 'TTS'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : conversationState === 'UNDERSTANDING' || conversationState === 'SAFETY_CHECK'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {conversationState === 'IDLE' && '🟢 في انتظارك (IDLE)'}
            {conversationState === 'WAKE_WORD_DETECTED' && '✨ كشف التنبيه (WAKE WORD)'}
            {conversationState === 'LISTENING' && '🎙️ يستمع لك الآن (LISTENING)'}
            {conversationState === 'STT' && '📝 تحويل الصوت (STT)'}
            {conversationState === 'UNDERSTANDING' && '🧠 يفهم ويحلل النية (BRAIN)'}
            {conversationState === 'SAFETY_CHECK' && '🛡️ فحص الأمان (SAFETY CHECK)'}
            {conversationState === 'EXECUTION' && '⚡ إرسال لـ Home Assistant'}
            {conversationState === 'TTS' && '🔊 ينطق الرد بصوته (TTS SPEAKING)'}
          </span>
        </div>
      </div>

      {/* Main Interactive Assistant Visualizer Orb */}
      <div className="py-8 sm:py-12 flex flex-col items-center justify-center text-center relative z-10">
        <div className="relative group">
          {/* Animated Wave Rings */}
          {isListening && (
            <>
              <div className="absolute inset-0 rounded-full bg-rose-500/30 animate-ping opacity-75 duration-1000" />
              <div className="absolute -inset-4 rounded-full bg-rose-500/20 animate-pulse duration-700" />
            </>
          )}
          {isSpeaking && (
            <>
              <div className="absolute inset-0 rounded-full bg-cyan-500/30 animate-ping opacity-75 duration-1000" />
              <div className="absolute -inset-4 rounded-full bg-emerald-500/20 animate-pulse duration-700" />
            </>
          )}

          {/* Center Orb Button */}
          <button
            id="btn-voice-orb-toggle"
            onClick={onToggleListening}
            className={`w-32 h-32 sm:w-40 sm:h-40 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all duration-300 transform active:scale-95 border-2 ${
              isListening
                ? 'bg-gradient-to-tr from-rose-600 via-pink-600 to-amber-500 text-white border-rose-300 shadow-rose-900/50 scale-105'
                : isSpeaking
                ? 'bg-gradient-to-tr from-cyan-600 via-teal-500 to-emerald-500 text-white border-cyan-300 shadow-cyan-900/50 scale-105'
                : isLoading
                ? 'bg-gradient-to-tr from-amber-600 to-orange-500 text-white border-amber-300 shadow-amber-900/50'
                : 'bg-gradient-to-tr from-slate-800 via-slate-800 to-slate-700 text-emerald-400 border-emerald-500/40 hover:border-emerald-400 hover:scale-105 shadow-emerald-950/40'
            }`}
          >
            {isListening ? (
              <>
                <Mic className="w-10 h-10 sm:w-12 sm:h-12 animate-bounce" />
                <span className="text-[11px] font-bold mt-1 text-white">يستمع لك...</span>
              </>
            ) : isSpeaking ? (
              <>
                <Volume2 className="w-10 h-10 sm:w-12 sm:h-12 animate-pulse" />
                <span className="text-[11px] font-bold mt-1 text-white">يتحدث الآن...</span>
              </>
            ) : isLoading ? (
              <>
                <Loader2 className="w-10 h-10 sm:w-12 sm:h-12 animate-spin" />
                <span className="text-[11px] font-bold mt-1 text-white">يفكر...</span>
              </>
            ) : (
              <>
                <Mic className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-400" />
                <span className="text-[11px] font-bold mt-1 text-slate-300">انقر للتحدث</span>
              </>
            )}
          </button>
        </div>

        {/* Live Spoken Output Card */}
        <div className="mt-8 max-w-2xl w-full">
          {lastSpokenText ? (
            <div className="bg-slate-800/90 border border-emerald-500/30 rounded-2xl p-5 shadow-xl text-right transition-all">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                  <span>رد عكوشي المنطوق:</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={onReplayAudio}
                    title="إعادة نطق الرد صوتياً"
                    className="p-1.5 rounded-lg bg-slate-700/80 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
                "{lastSpokenText}"
              </p>

              {lastUserTranscript && (
                <div className="mt-3 pt-3 border-t border-slate-700/60 flex items-center gap-2 text-xs text-slate-400">
                  <MessageSquareQuote className="w-3.5 h-3.5 text-cyan-400" />
                  <span>سمع منك: "{lastUserTranscript}"</span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-800/40 border border-slate-700/40 rounded-2xl p-5 text-center text-xs text-slate-400">
              قل <span className="text-emerald-400 font-bold">"يا عكوشي شغل نور الغرفة"</span> أو اختر أمراً صوتياً للبدء
            </div>
          )}
        </div>
      </div>

      {/* Voice Prompt Categories Grid */}
      <div className="mt-6 pt-6 border-t border-slate-800 relative z-10">
        <h3 className="text-xs font-bold text-slate-400 mb-4 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          نماذج الأوامر الصوتية المدعومة (Voice Command Chips):
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {VOICE_CATEGORIES.map((cat, idx) => (
            <div key={idx} className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-cyan-300 mb-2.5 pb-1.5 border-b border-slate-700/40">
                {cat.category}
              </h4>
              <div className="space-y-1.5">
                {cat.prompts.map((p, pIdx) => (
                  <button
                    key={pIdx}
                    onClick={() => onSendVoiceCommand(p.text)}
                    className="w-full text-right bg-slate-800 hover:bg-emerald-600/30 hover:border-emerald-500/50 text-slate-300 hover:text-white border border-slate-700/70 rounded-xl px-3 py-2 text-xs transition-all flex items-center justify-between gap-2 group"
                  >
                    <span>{p.label}</span>
                    <span className="text-[10px] opacity-0 group-hover:opacity-100 text-emerald-400 font-mono">
                      نطق 🗣️
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

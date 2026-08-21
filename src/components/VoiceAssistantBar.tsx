import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Sparkles, AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';

interface VoiceAssistantBarProps {
  onExecuteCommand: (command: string, mode: 'voice' | 'quick_chip' | 'simulation') => void;
  lastResponse: string | null;
  lastSuccess: boolean | null;
  ttsEnabled: boolean;
  isListening: boolean;
  setIsListening: (val: boolean) => void;
}

export const VoiceAssistantBar: React.FC<VoiceAssistantBarProps> = ({
  onExecuteCommand,
  lastResponse,
  lastSuccess,
  ttsEnabled,
  isListening,
  setIsListening,
}) => {
  const [inputText, setInputText] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  // Quick preset commands according to user requirements
  const QUICK_COMMANDS = [
    'يا عكوشي شغل النور الأول',
    'يا عكوشي طفي النور الأول',
    'يا عكوشي شغل النور الثاني',
    'يا عكوشي طفي النور الثاني',
    'يا عكوشي شغل المروحة',
    'يا عكوشي طفي المروحة',
    'يا عكوشي شغل المكيف',
    'يا عكوشي طفي المكيف',
    'يا عكوشي شغل نور الحمام',
    'يا عكوشي طفي نور الحمام',
    'يا عكوشي طفي كل شيء',
    'يا عكوشي حالة الغرفة',
    'افتح النور الأول',
    'سكر المكيف',
    'ولع المروحة',
  ];

  // Initialize Web Speech Recognition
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
          setInputText(transcript);
          onExecuteCommand(transcript, 'voice');
        }
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setSpeechSupported(false);
    }
  }, [onExecuteCommand, setIsListening]);

  const toggleListening = () => {
    if (!speechSupported) {
      alert('متصفحك الحالي لا يدعم التعرف الصوتي المباشر Web Speech API، يمكنك كتابة الأمر في المربع النصي أدناه.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start speech recognition', err);
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onExecuteCommand(inputText, 'simulation');
    setInputText('');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl relative overflow-hidden" dir="rtl">
      {/* Top Banner / Pulse */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-xl transition-all ${isListening ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
            {isListening ? <Mic className="w-6 h-6 animate-bounce" /> : <Sparkles className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              تحدث إلى عكوشي أو اكتب أمرك
              <span className="text-xs font-normal text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/40">
                {isListening ? 'عكوشي يستمع الآن 🎙️' : 'جاهز للاستقبال'}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              يقبل صيغ مختلفة: "شغل"، "افتح"، "ولع"، "طفي"، "اقفل"، "سكر"، "حالة الغرفة"
            </p>
          </div>
        </div>

        {/* Big Mic Button */}
        <button
          id="btn-voice-toggle"
          type="button"
          onClick={toggleListening}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 shadow-md ${
            isListening
              ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-900/50 ring-4 ring-rose-500/30'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/50 hover:scale-[1.02] active:scale-95'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-5 h-5" />
              <span>إيقاف الاستماع</span>
            </>
          ) : (
            <>
              <Mic className="w-5 h-5" />
              <span>تحدث بالصوت 🎙️</span>
            </>
          )}
        </button>
      </div>

      {/* Input Form */}
      <form onSubmit={handleFormSubmit} className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <input
            id="input-command-text"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder='جرب: "يا عكوشي شغل النور الأول" أو "يا عكوشي حالة الغرفة"...'
            className="w-full bg-slate-950/80 border border-slate-700/80 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all"
          />
        </div>
        <button
          id="btn-send-command"
          type="submit"
          disabled={!inputText.trim()}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl font-medium text-sm flex items-center gap-1.5 transition-all shadow-md active:scale-95"
        >
          <Send className="w-4 h-4 rotate-180" />
          <span className="hidden sm:inline">تنفيذ</span>
        </button>
      </form>

      {/* Real-time Response Banner */}
      {lastResponse && (
        <div
          className={`mt-4 p-3.5 rounded-xl border flex items-start gap-3 transition-all animate-fadeIn ${
            lastSuccess
              ? 'bg-emerald-950/40 border-emerald-600/40 text-emerald-200'
              : 'bg-amber-950/40 border-amber-600/40 text-amber-200'
          }`}
        >
          {lastSuccess ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
          )}
          <div className="flex-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
              رد عكوشي:
            </div>
            <div className="text-sm font-medium whitespace-pre-line text-white">
              {lastResponse}
            </div>
          </div>
        </div>
      )}

      {/* Quick Command Chips */}
      <div className="mt-4 pt-3 border-t border-slate-800/60">
        <div className="text-xs text-slate-400 mb-2 flex items-center justify-between">
          <span>أوامر سريعة بنقرة واحدة (Quick Test Chips):</span>
          <span className="text-[11px] text-slate-500">انقر للتجربة الفورية</span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
          {QUICK_COMMANDS.map((cmd, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onExecuteCommand(cmd, 'quick_chip')}
              className="text-xs bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white px-2.5 py-1.5 rounded-lg border border-slate-700/60 hover:border-emerald-500/40 transition-all active:scale-95"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

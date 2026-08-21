import React, { useState, useEffect } from 'react';
import { DeviceState } from '../types';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Flame, 
  Clock, 
  Lock, 
  Unlock, 
  AlertTriangle, 
  Zap, 
  PowerOff,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface SafetyDashboardProps {
  devices: DeviceState[];
  onToggleDevice: (id: string) => void;
  onEmergencyStopHeaters: () => void;
}

export const SafetyDashboard: React.FC<SafetyDashboardProps> = ({
  devices,
  onToggleDevice,
  onEmergencyStopHeaters,
}) => {
  const [heaterSeconds, setHeaterSeconds] = useState<number>(720); // 12 mins elapsed simulation
  const maxSeconds = 30 * 60; // 30 mins

  const highPowerDevices = devices.filter((d) => d.isHighPower || d.type === 'heater');
  const isHeaterRunning = devices.some((d) => d.type === 'heater' && d.isOn);

  // Live timer for active high power heater
  useEffect(() => {
    let timer: any;
    if (isHeaterRunning) {
      timer = setInterval(() => {
        setHeaterSeconds((prev) => {
          if (prev >= maxSeconds) {
            // Auto cutoff!
            onEmergencyStopHeaters();
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      setHeaterSeconds(0);
    }
    return () => clearInterval(timer);
  }, [isHeaterRunning, maxSeconds, onEmergencyStopHeaters]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const remainingSeconds = Math.max(0, maxSeconds - heaterSeconds);

  return (
    <div className="space-y-6 text-slate-100 max-w-7xl mx-auto" dir="rtl">
      {/* Safety Banner */}
      <div className="bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-900 border border-amber-500/30 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-white">طبقة الأمان المتقدمة (Safety Interlock Layer)</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  الحماية مفعلة ونشطة
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                تمنع تشغيل الأجهزة الكهربائية ذات الحمل العالي (كالسخانات) دون تدقيق زمني، وتفرض إيقافاً تلقائياً لمنع الحوادث وارتفاع درجات الحرارة.
              </p>
            </div>
          </div>

          <button
            id="btn-emergency-stop"
            onClick={onEmergencyStopHeaters}
            className="bg-red-600 hover:bg-red-500 text-white font-bold px-5 py-3 rounded-xl text-sm transition-all flex items-center gap-2 shadow-lg shadow-red-950/60 active:scale-95 whitespace-nowrap"
          >
            <PowerOff className="w-5 h-5" />
            <span>إيقاف طوارئ لجميع السخانات فوراً</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Water Heater Watchdog & High Power Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Water Heater Live Watchdog Card */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-white">مراقب سخان الحمام (Water Heater Watchdog)</h3>
                <p className="text-xs text-slate-400">مؤقت إيقاف ذاتي بحد أقصى 30 دقيقة للحماية وتوفير الكهرباء</p>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                isHeaterRunning
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {isHeaterRunning ? 'شغال حالياً (2000 Watts)' : 'مطفي وآمن (0 Watts)'}
            </span>
          </div>

          {/* Progress / Countdown Bar */}
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 mb-6">
            <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                الوقت المتبقي حتى الإغلاق التلقائي:
              </span>
              <span className="font-mono font-bold text-base text-amber-400">
                {isHeaterRunning ? formatTime(remainingSeconds) : '30:00'}
              </span>
            </div>

            {/* Bar */}
            <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full transition-all duration-1000 rounded-full ${
                  heaterSeconds > maxSeconds * 0.8 ? 'bg-red-500' : 'bg-gradient-to-r from-emerald-500 to-amber-500'
                }`}
                style={{ width: `${isHeaterRunning ? (heaterSeconds / maxSeconds) * 100 : 0}%` }}
              ></div>
            </div>

            <div className="flex justify-between text-[11px] text-slate-500 mt-2">
              <span>0 دقيقة (بدء التشغيل)</span>
              <span>15 دقيقة (تسخين كافٍ)</span>
              <span>30 دقيقة (فصل إجباري للأمان)</span>
            </div>
          </div>

          {/* Safety Rules Checklist */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-3.5 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-200">التحقق من هوية الجهاز (Entity Whitelist)</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  يرفض عكوشي تشغيل أي سخان مجهول أو غير مسجل في قائمة الكيانات المعتمدة.
                </p>
              </div>
            </div>

            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-3.5 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-200">تنبيه صوتي فوري عند التشغيل</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  يؤكد عكوشي بصوته مدة تشغيل السخان وموعد الإغلاق التلقائي.
                </p>
              </div>
            </div>

            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-3.5 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-200">الإغلاق مع سيناريو المغادرة</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  عند قول "يا عكوشي، أنا خارج"، يُفصل السخان فوراً دون تأخير.
                </p>
              </div>
            </div>

            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-3.5 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-200">قفل الأمان اليدوي (Safety Lock)</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  إمكانية تثبيت قفل يمنع الأوامر الصوتية من تشغيل السخان للأطفال.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: High-Power Appliances Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-base text-white">الأجهزة ذات الأحمال العالية</h3>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            الأجهزة الكهربائية التي تتجاوز قدرتها 1000 واط وتخضع لرقابة مستمرة:
          </p>

          <div className="space-y-3">
            {highPowerDevices.map((dev) => (
              <div
                key={dev.id}
                className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{dev.name_ar}</span>
                    <span className="text-[10px] font-mono text-amber-400">
                      {dev.details?.powerWatts || 1500}W
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    المنطقة: {dev.roomZone} • الحد الأقصى: {dev.maxRuntimeMinutes || 30} دقيقة
                  </span>
                </div>

                <button
                  onClick={() => onToggleDevice(dev.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    dev.isOn
                      ? 'bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30'
                      : 'bg-emerald-600 text-white hover:bg-emerald-500'
                  }`}
                >
                  {dev.isOn ? 'إيقاف' : 'تشغيل'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { DeviceState } from '../types';
import { 
  Lightbulb, 
  Wind, 
  Snowflake, 
  Flame, 
  Tv, 
  Music, 
  Coffee, 
  Bath, 
  Power, 
  Sparkles, 
  RefreshCw,
  ShieldCheck
} from 'lucide-react';

interface RoomVisualizerProps {
  devices: DeviceState[];
  onToggleDevice: (deviceId: string) => void;
  onResetAll: () => void;
}

export const RoomVisualizer: React.FC<RoomVisualizerProps> = ({
  devices,
  onToggleDevice,
  onResetAll,
}) => {
  const getDev = (id: string) => devices.find((d) => d.id === id || d.entityId === id);

  const bedLight = getDev('light.bedroom_main');
  const deskLight = getDev('light.bedroom_desk');
  const bedAc = getDev('climate.bedroom_ac');
  const bedFan = getDev('fan.bedroom_ceiling');
  const bedMusic = getDev('media_player.bedroom_speaker');

  const bathHeater = getDev('switch.bathroom_heater');
  const bathLight = getDev('light.bathroom_mirror');

  const livingLight = getDev('light.living_room_ceiling');
  const livingTv = getDev('media_player.living_room_tv');
  const livingAc = getDev('climate.living_room_ac');

  const kitchenLight = getDev('light.kitchen_spots');
  const kitchenKettle = getDev('switch.kitchen_kettle');

  const anyLightOn = devices.some((d) => d.type === 'light' && d.isOn);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden text-slate-100 max-w-7xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-white">
              مخطط البيت الذكي التفاعلي (Smart Home Interactive 2D Floor Plan)
            </h3>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              {devices.length} أجهزة متزامنة
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            شاهد استجابة أجهزة غرف البيت للأوامر الصوتية فورياً عبر Home Assistant، أو انقر للتحكم المباشر.
          </p>
        </div>

        <button
          onClick={onResetAll}
          className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3.5 py-2 rounded-xl border border-slate-700 flex items-center gap-2 transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>إطفاء كل شيء</span>
        </button>
      </div>

      {/* House 2D Floor Plan Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Room 1: Bedroom (Cols 7) */}
        <div className="lg:col-span-7 bg-slate-950/80 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden shadow-inner flex flex-col justify-between min-h-[360px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 mb-4">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              غرفة النوم الرئيسية (Master Bedroom)
            </span>
            <span className="text-[11px] font-mono text-cyan-400">
              {bedAc?.isOn ? '22°C • بارد' : '26°C • معتدل'}
            </span>
          </div>

          {/* Devices Grid Inside Bedroom */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {/* Main Light */}
            <div
              onClick={() => onToggleDevice('light.bedroom_main')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                bedLight?.isOn
                  ? 'bg-amber-950/40 border-amber-400/80 text-amber-300 shadow-md shadow-amber-900/30'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Lightbulb className={`w-5 h-5 ${bedLight?.isOn ? 'text-amber-400 fill-amber-400' : 'text-slate-500'}`} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">نور الغرفة</span>
                <span className="text-[10px] text-slate-400">{bedLight?.isOn ? 'ON (100%)' : 'OFF'}</span>
              </div>
            </div>

            {/* Desk Light */}
            <div
              onClick={() => onToggleDevice('light.bedroom_desk')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                deskLight?.isOn
                  ? 'bg-amber-950/40 border-amber-400/80 text-amber-300 shadow-md shadow-amber-900/30'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Lightbulb className={`w-5 h-5 ${deskLight?.isOn ? 'text-amber-400 fill-amber-400' : 'text-slate-500'}`} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">إضاءة المكتب</span>
                <span className="text-[10px] text-slate-400">{deskLight?.isOn ? 'ON' : 'OFF'}</span>
              </div>
            </div>

            {/* Bedroom AC */}
            <div
              onClick={() => onToggleDevice('climate.bedroom_ac')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                bedAc?.isOn
                  ? 'bg-cyan-950/40 border-cyan-400/80 text-cyan-300 shadow-md shadow-cyan-900/30'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Snowflake className={`w-5 h-5 ${bedAc?.isOn ? 'text-cyan-400 animate-spin' : 'text-slate-500'}`} style={{ animationDuration: '8s' }} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">مكيف الغرفة</span>
                <span className="text-[10px] text-slate-400">{bedAc?.isOn ? '22°C تبريد' : 'OFF'}</span>
              </div>
            </div>

            {/* Ceiling Fan */}
            <div
              onClick={() => onToggleDevice('fan.bedroom_ceiling')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                bedFan?.isOn
                  ? 'bg-teal-950/40 border-teal-400/80 text-teal-300 shadow-md shadow-teal-900/30'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Wind className={`w-5 h-5 ${bedFan?.isOn ? 'text-teal-400 animate-spin' : 'text-slate-500'}`} style={{ animationDuration: '3s' }} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">مروحة السقف</span>
                <span className="text-[10px] text-slate-400">{bedFan?.isOn ? 'سرعة 3' : 'OFF'}</span>
              </div>
            </div>

            {/* Music Speaker */}
            <div
              onClick={() => onToggleDevice('media_player.bedroom_speaker')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                bedMusic?.isOn
                  ? 'bg-indigo-950/40 border-indigo-400/80 text-indigo-300 shadow-md shadow-indigo-900/30'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Music className={`w-5 h-5 ${bedMusic?.isOn ? 'text-indigo-400 animate-pulse' : 'text-slate-500'}`} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">سماعة الموسيقى</span>
                <span className="text-[10px] text-slate-400">{bedMusic?.isOn ? 'مشغل 🎵' : 'OFF'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Room 2: Bathroom with High Power Water Heater (Cols 5) */}
        <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden shadow-inner flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 mb-4">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Bath className="w-4 h-4 text-cyan-400" />
              الحمام الملحق (Bathroom)
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              حماية السخان نشطة
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Water Heater (High Power) */}
            <div
              onClick={() => onToggleDevice('switch.bathroom_heater')}
              className={`cursor-pointer p-4 rounded-xl border transition-all relative ${
                bathHeater?.isOn
                  ? 'bg-red-950/50 border-red-500 text-red-200 shadow-lg shadow-red-950/50 ring-2 ring-red-500/40 animate-pulse'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Flame className={`w-6 h-6 ${bathHeater?.isOn ? 'text-red-400 animate-bounce' : 'text-slate-500'}`} />
              <div className="mt-2">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-white">سخان الحمام</span>
                </div>
                <span className="text-[10px] text-amber-400 block mt-0.5">
                  {bathHeater?.isOn ? '🔥 2000W (شغال)' : 'مطفي وآمن (0W)'}
                </span>
                <span className="text-[9px] text-slate-400 mt-1 block">إيقاف تلقائي 30 دقيقة</span>
              </div>
            </div>

            {/* Bathroom Mirror Light */}
            <div
              onClick={() => onToggleDevice('light.bathroom_mirror')}
              className={`cursor-pointer p-4 rounded-xl border transition-all ${
                bathLight?.isOn
                  ? 'bg-amber-950/40 border-amber-400 text-amber-300 shadow-md shadow-amber-900/30'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Lightbulb className={`w-6 h-6 ${bathLight?.isOn ? 'text-amber-400 fill-amber-400' : 'text-slate-500'}`} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">نور الحمام</span>
                <span className="text-[10px] text-slate-400">{bathLight?.isOn ? 'ON' : 'OFF'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Room 3: Living Room & TV (Cols 7) */}
        <div className="lg:col-span-7 bg-slate-950/80 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden shadow-inner">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 mb-4">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              الصالة والمعيشة (Living Room)
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {/* Living Lights */}
            <div
              onClick={() => onToggleDevice('light.living_room_ceiling')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                livingLight?.isOn
                  ? 'bg-amber-950/40 border-amber-400 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Lightbulb className={`w-5 h-5 ${livingLight?.isOn ? 'text-amber-400 fill-amber-400' : 'text-slate-500'}`} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">أنوار الصالة</span>
                <span className="text-[10px] text-slate-400">{livingLight?.isOn ? 'ON' : 'OFF'}</span>
              </div>
            </div>

            {/* Smart TV */}
            <div
              onClick={() => onToggleDevice('media_player.living_room_tv')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                livingTv?.isOn
                  ? 'bg-indigo-950/40 border-indigo-400 text-indigo-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Tv className={`w-5 h-5 ${livingTv?.isOn ? 'text-indigo-400 animate-pulse' : 'text-slate-500'}`} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">تلفزيون الصالة</span>
                <span className="text-[10px] text-slate-400">{livingTv?.isOn ? 'شاشة نشطة' : 'OFF'}</span>
              </div>
            </div>

            {/* Living AC */}
            <div
              onClick={() => onToggleDevice('climate.living_room_ac')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                livingAc?.isOn
                  ? 'bg-cyan-950/40 border-cyan-400 text-cyan-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Snowflake className={`w-5 h-5 ${livingAc?.isOn ? 'text-cyan-400 animate-spin' : 'text-slate-500'}`} style={{ animationDuration: '8s' }} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">مكيف الصالة</span>
                <span className="text-[10px] text-slate-400">{livingAc?.isOn ? '23°C تبريد' : 'OFF'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Room 4: Kitchen (Cols 5) */}
        <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden shadow-inner">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 mb-4">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              المطبخ (Kitchen)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Kitchen Spots */}
            <div
              onClick={() => onToggleDevice('light.kitchen_spots')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                kitchenLight?.isOn
                  ? 'bg-amber-950/40 border-amber-400 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Lightbulb className={`w-5 h-5 ${kitchenLight?.isOn ? 'text-amber-400 fill-amber-400' : 'text-slate-500'}`} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">إضاءة المطبخ</span>
                <span className="text-[10px] text-slate-400">{kitchenLight?.isOn ? 'ON' : 'OFF'}</span>
              </div>
            </div>

            {/* Kettle */}
            <div
              onClick={() => onToggleDevice('switch.kitchen_kettle')}
              className={`cursor-pointer p-3 rounded-xl border transition-all ${
                kitchenKettle?.isOn
                  ? 'bg-amber-950/50 border-amber-500 text-amber-200 shadow-lg shadow-amber-950/50'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Coffee className={`w-5 h-5 ${kitchenKettle?.isOn ? 'text-amber-400 animate-bounce' : 'text-slate-500'}`} />
              <div className="mt-2">
                <span className="text-xs font-bold block text-white">غلاية القهوة</span>
                <span className="text-[10px] text-amber-400">{kitchenKettle?.isOn ? '1500W غليان' : 'OFF'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

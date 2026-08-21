import React, { useState } from 'react';
import { DeviceState, RoomArea } from '../types';
import { 
  Lightbulb, 
  Wind, 
  Snowflake, 
  Power, 
  Tag, 
  Plus, 
  Trash2, 
  ShieldAlert, 
  Tv, 
  Speaker, 
  Zap, 
  Flame, 
  SlidersHorizontal,
  Sparkles
} from 'lucide-react';

interface DevicesControlGridProps {
  devices: DeviceState[];
  onToggleDevice: (deviceId: string) => void;
  onTurnOn: (deviceId: string) => void;
  onTurnOff: (deviceId: string) => void;
  onTurnAllOn: () => void;
  onTurnAllOff: () => void;
  onOpenAddModal: () => void;
  onDeleteCustomDevice?: (deviceId: string) => void;
}

export const DevicesControlGrid: React.FC<DevicesControlGridProps> = ({
  devices,
  onToggleDevice,
  onTurnOn,
  onTurnOff,
  onTurnAllOn,
  onTurnAllOff,
  onOpenAddModal,
  onDeleteCustomDevice,
}) => {
  const [selectedArea, setSelectedArea] = useState<RoomArea | 'all'>('all');

  const getDeviceIcon = (type: string, isOn: boolean) => {
    switch (type) {
      case 'light':
        return <Lightbulb className={`w-5 h-5 ${isOn ? 'text-amber-400' : 'text-slate-500'}`} />;
      case 'fan':
        return <Wind className={`w-5 h-5 ${isOn ? 'text-emerald-400 animate-spin' : 'text-slate-500'}`} style={{ animationDuration: '1s' }} />;
      case 'climate':
      case 'ac':
        return <Snowflake className={`w-5 h-5 ${isOn ? 'text-cyan-400' : 'text-slate-500'}`} />;
      case 'heater':
        return <Flame className={`w-5 h-5 ${isOn ? 'text-rose-500 animate-pulse' : 'text-slate-500'}`} />;
      case 'tv':
        return <Tv className={`w-5 h-5 ${isOn ? 'text-indigo-400' : 'text-slate-500'}`} />;
      case 'media_player':
        return <Speaker className={`w-5 h-5 ${isOn ? 'text-purple-400' : 'text-slate-500'}`} />;
      case 'socket':
      case 'switch':
      default:
        return <Zap className={`w-5 h-5 ${isOn ? 'text-emerald-400' : 'text-slate-500'}`} />;
    }
  };

  const filteredDevices = devices.filter((d) => {
    if (selectedArea === 'all') return true;
    return d.area === selectedArea;
  });

  const totalWatts = devices
    .filter((d) => d.isOn)
    .reduce((acc, d) => acc + (d.powerWatts || (d.isHighPower ? 1500 : 50)), 0);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl" dir="rtl">
      {/* Title & Controls Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              لوحة المفاتيح والأجهزة الذكية
              <span className="text-xs font-mono font-normal bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                {devices.length} جهاز مسجل
              </span>
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            الاستهلاك الحالي النشط: <span className="font-mono text-emerald-400 font-bold">{totalWatts}W</span> • متوافق 100% مع أوامر عكوشي الصوتية
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={onOpenAddModal}
            className="flex-1 sm:flex-none text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-3.5 py-2 rounded-xl shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-1.5 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة مفتاح سمارت مخصص</span>
          </button>

          <button
            onClick={onTurnAllOn}
            className="text-xs font-medium bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 px-3 py-2 rounded-xl transition-all"
          >
            ⚡ تشغيل الكل
          </button>
          <button
            onClick={onTurnAllOff}
            className="text-xs font-medium bg-slate-800 hover:bg-slate-700 text-rose-400 hover:text-rose-300 border border-rose-500/30 px-3 py-2 rounded-xl transition-all"
          >
            🔒 إطفاء الكل
          </button>
        </div>
      </div>

      {/* Room Area Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-3 border-b border-slate-800/80 scrollbar-none">
        <span className="text-xs text-slate-500 font-medium pl-1 flex items-center gap-1">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          المناطق:
        </span>
        {[
          { id: 'all', label: 'الكل' },
          { id: 'living_room', label: 'الصالة' },
          { id: 'bedroom', label: 'غرفة النوم' },
          { id: 'kitchen', label: 'المطبخ' },
          { id: 'bathroom', label: 'الحمام' },
          { id: 'hallway', label: 'الممر' },
          { id: 'garden', label: 'الحديقة' },
          { id: 'office', label: 'المكتب' },
        ].map((area) => (
          <button
            key={area.id}
            onClick={() => setSelectedArea(area.id as any)}
            className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              selectedArea === area.id
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            {area.label}
          </button>
        ))}
      </div>

      {/* Grid of Devices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-4">
        {filteredDevices.map((device) => {
          const isFeminine = device.name_ar.endsWith('ة') || device.name_ar.endsWith('ه') || device.name_ar.includes('مروحة');
          const statusText = device.isOn ? (isFeminine ? 'شغالة' : 'شغال') : (isFeminine ? 'مطفية' : 'مطفي');

          return (
            <div
              key={device.id}
              className={`p-4 rounded-xl border transition-all duration-200 flex flex-col justify-between relative ${
                device.isOn
                  ? 'bg-slate-800/90 border-emerald-500/40 shadow-md shadow-emerald-950/20'
                  : 'bg-slate-950/70 border-slate-800/90 hover:border-slate-700'
              }`}
            >
              <div>
                {/* Header with Icon, Name, and Status Badge */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2.5 rounded-xl border ${device.isOn ? 'bg-slate-900 border-emerald-500/30' : 'bg-slate-900 border-slate-800'}`}>
                      {getDeviceIcon(device.type, device.isOn)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-sm font-bold text-white">{device.name_ar}</h4>
                        {device.isCustom && (
                          <span className="text-[10px] bg-teal-500/10 text-teal-300 border border-teal-500/30 px-1.5 py-0.2 rounded font-normal">
                            مخصص
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">{device.roomZone}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {device.isCustom && onDeleteCustomDevice && (
                      <button
                        onClick={() => onDeleteCustomDevice(device.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 hover:bg-slate-900 rounded-lg transition-colors"
                        title="حذف هذا المفتاح"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                        device.isOn
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>
                </div>

                {/* High Power Safety Badge */}
                {device.isHighPower && (
                  <div className="mb-2 px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center justify-between text-[10px] text-amber-300">
                    <span className="flex items-center gap-1 font-semibold">
                      <ShieldAlert className="w-3 h-3" />
                      درع الأمان نشط (مؤقت 30 دقيقة)
                    </span>
                    <span className="font-mono">{device.powerWatts || 1500}W</span>
                  </div>
                )}

                {/* Aliases Tags */}
                <div className="mt-2 pt-2 border-t border-slate-800/60">
                  <div className="text-[11px] text-slate-400 mb-1.5 flex items-center gap-1">
                    <Tag className="w-3 h-3 text-slate-500" />
                    <span>المرادفات الصوتية:</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {device.aliases.slice(0, 3).map((alias, i) => (
                      <span
                        key={i}
                        className="text-[10px] bg-slate-900 text-slate-300 px-1.5 py-0.5 rounded border border-slate-800"
                      >
                        {alias}
                      </span>
                    ))}
                    {device.aliases.length > 3 && (
                      <span className="text-[10px] text-slate-500 self-center">
                        +{device.aliases.length - 3} أخرى
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Toggle Buttons */}
              <div className="mt-3 pt-2.5 flex items-center gap-2">
                <button
                  onClick={() => onToggleDevice(device.id)}
                  className={`flex-1 text-xs py-2 rounded-xl font-medium transition-all border flex items-center justify-center gap-1.5 ${
                    device.isOn
                      ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/30'
                      : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{device.isOn ? 'إطفاء المفتاح' : 'تشغيل المفتاح'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

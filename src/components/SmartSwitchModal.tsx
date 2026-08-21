import React, { useState } from 'react';
import { DeviceState, DeviceDomain, RoomArea } from '../types';
import { X, Plus, ToggleLeft, ToggleRight, Sparkles, ShieldAlert, Cpu } from 'lucide-react';

interface SmartSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDevice: (device: DeviceState) => void;
}

export const SmartSwitchModal: React.FC<SmartSwitchModalProps> = ({
  isOpen,
  onClose,
  onAddDevice,
}) => {
  const [nameAr, setNameAr] = useState('');
  const [type, setType] = useState<DeviceDomain>('switch');
  const [area, setArea] = useState<RoomArea>('living_room');
  const [customAreaName, setCustomAreaName] = useState('');
  const [entityId, setEntityId] = useState('');
  const [aliases, setAliases] = useState('');
  const [powerWatts, setPowerWatts] = useState('60');
  const [isHighPower, setIsHighPower] = useState(false);
  const [initialOn, setInitialOn] = useState(false);

  if (!isOpen) return null;

  const handleTypeChange = (newType: DeviceDomain) => {
    setType(newType);
    if (newType === 'heater') {
      setIsHighPower(true);
      setPowerWatts('1500');
    } else if (newType === 'climate') {
      setIsHighPower(true);
      setPowerWatts('2000');
    } else if (newType === 'light') {
      setIsHighPower(false);
      setPowerWatts('15');
    } else {
      setIsHighPower(false);
      setPowerWatts('60');
    }

    if (!entityId || entityId.includes('.')) {
      const slug = nameAr ? nameAr.trim().replace(/\s+/g, '_').toLowerCase() : 'switch_' + Math.floor(Math.random() * 1000);
      setEntityId(`${newType}.${slug}`);
    }
  };

  const handleNameChange = (val: string) => {
    setNameAr(val);
    const slug = val
      .trim()
      .replace(/[\u0600-\u06FF]/g, 'custom')
      .replace(/\s+/g, '_')
      .toLowerCase();
    const cleanSlug = slug || 'custom_switch_' + Math.floor(Math.random() * 100);
    setEntityId(`${type}.${cleanSlug}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) return;

    const areaNameMap: Record<RoomArea, string> = {
      bedroom: 'غرفة النوم',
      living_room: 'الصالة الرئيسية',
      bathroom: 'الحمام',
      kitchen: 'المطبخ',
      hallway: 'الممر / المدخل',
      garden: 'الحديقة / الحوش',
      office: 'المكتب',
      all: 'البيت بالكامل',
    };

    const roomZone = customAreaName.trim() || areaNameMap[area] || 'المنزل الذكي';

    const parsedAliases = aliases
      .split(/[,،\n]+/)
      .map((a) => a.trim())
      .filter(Boolean);

    if (!parsedAliases.includes(nameAr.trim())) {
      parsedAliases.push(nameAr.trim());
    }

    const uniqueId = entityId.trim() || `${type}.switch_${Date.now()}`;

    const newDevice: DeviceState = {
      id: uniqueId,
      entityId: uniqueId,
      name_ar: nameAr.trim(),
      type: type,
      isOn: initialOn,
      roomZone: roomZone,
      area: area,
      aliases: parsedAliases,
      isCustom: true,
      powerWatts: parseInt(powerWatts) || 50,
      isHighPower: isHighPower || parseInt(powerWatts) > 1000,
      maxRuntimeMinutes: isHighPower || type === 'heater' ? 30 : undefined,
      turnedOnAt: initialOn ? Date.now() : null,
      details: {
        powerWatts: parseInt(powerWatts) || 50,
      },
    };

    onAddDevice(newDevice);
    onClose();

    // Reset form
    setNameAr('');
    setAliases('');
    setEntityId('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in" dir="rtl">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6 border-b border-slate-800 pb-4">
          <div className="p-2.5 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-md">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              إضافة وتخصيص مفتاح سمارت جديد
              <Sparkles className="w-4 h-4 text-emerald-400" />
            </h3>
            <p className="text-xs text-slate-400">
              قم بتسجيل أي ريلاي، مفتاح إنارة، فيش، أو جهاز ذكي للتحكم فيه بالصوت عبر عكوشي
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Device Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              اسم المفتاح / الجهاز بالعربية <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="مثال: مفتاح الصالة الثاني، لمبة المدخل، شاحن السيارة"
              value={nameAr}
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors"
            />
          </div>

          {/* Device Type Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              نوع المفتاح أو الجهاز
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'switch', label: 'مفتاح ذكي / ريلاي', icon: '⚡' },
                { id: 'light', label: 'لمبة / إضاءة', icon: '💡' },
                { id: 'socket', label: 'فيش / مقبس كهرباء', icon: '🔌' },
                { id: 'heater', label: 'سخان / دفاية', icon: '🔥' },
                { id: 'climate', label: 'مكيف / تبريد', icon: '❄️' },
                { id: 'fan', label: 'مروحة سقف / شفاط', icon: '💨' },
                { id: 'media_player', label: 'سماعة / صوت', icon: '🔊' },
                { id: 'tv', label: 'شاشة / تلفزيون', icon: '📺' },
              ].map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => handleTypeChange(item.id as DeviceDomain)}
                  className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition-all ${
                    type === item.id
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300 shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span className="text-center line-clamp-1">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Area / Room Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                الغرفة أو المنطقة
              </label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value as RoomArea)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
              >
                <option value="living_room">الصالة الرئيسية</option>
                <option value="bedroom">غرفة النوم</option>
                <option value="kitchen">المطبخ</option>
                <option value="bathroom">الحمام</option>
                <option value="hallway">الممر / المدخل</option>
                <option value="garden">الحديقة / الحوش</option>
                <option value="office">المكتب</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                اسم المنطقة المخصص (اختياري)
              </label>
              <input
                type="text"
                placeholder="مثال: ركن القهوة، الموزع"
                value={customAreaName}
                onChange={(e) => setCustomAreaName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Home Assistant Entity ID */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              معرف الكيان في Home Assistant (Entity ID)
            </label>
            <input
              type="text"
              value={entityId}
              onChange={(e) => setEntityId(e.target.value)}
              placeholder="مثال: switch.living_room_relay_2"
              className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-mono text-emerald-400 placeholder-slate-600 focus:outline-none"
            />
          </div>

          {/* Voice Aliases */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              المرادفات الصوتية المقبولة (مفصولة بفواصل)
            </label>
            <input
              type="text"
              value={aliases}
              onChange={(e) => setAliases(e.target.value)}
              placeholder="مثال: لمبة المدخل، سبوت لايت، نور الباب، السقف"
              className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              سيستجيب عكوشي فوراً لأي من هذه العبارات عند قول "شغل..." أو "طفي..."
            </span>
          </div>

          {/* Power and Safety Settings */}
          <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <ShieldAlert className={`w-4 h-4 ${isHighPower ? 'text-amber-400' : 'text-slate-500'}`} />
                جهاز ذو استهلاك عالي (تفعيل درع الأمان ومؤقت 30 دقيقة)
              </span>
              <button
                type="button"
                onClick={() => setIsHighPower(!isHighPower)}
                className="text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                {isHighPower ? <ToggleRight className="w-6 h-6 text-amber-400" /> : <ToggleLeft className="w-6 h-6 text-slate-600" />}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-900">
              <span className="text-xs text-slate-400">قدرة الاستهلاك التقديرية (واط W):</span>
              <input
                type="number"
                value={powerWatts}
                onChange={(e) => setPowerWatts(e.target.value)}
                className="w-24 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-emerald-400 font-mono text-center focus:outline-none"
              />
            </div>
          </div>

          {/* Initial State */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-slate-300">الحالة المبدئية عند الإضافة:</span>
            <button
              type="button"
              onClick={() => setInitialOn(!initialOn)}
              className={`text-xs px-3 py-1 rounded-full font-medium border transition-colors ${
                initialOn
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              {initialOn ? 'شغال ✅' : 'مطفي ❌'}
            </button>
          </div>

          {/* Submit Actions */}
          <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
            <button
              type="submit"
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm py-2.5 rounded-xl shadow-lg shadow-emerald-950/40 transition-all flex items-center justify-center gap-2 active:scale-98"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة المفتاح إلى عكوشي</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium rounded-xl transition-colors"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

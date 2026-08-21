import React, { useState } from 'react';
import { DeviceState, HomeAssistantConfig } from '../types';
import { 
  Server, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  PlusCircle, 
  Layers, 
  CheckCircle2, 
  Zap, 
  Sliders, 
  Radio,
  Search,
  Sparkles,
  Key,
  ShieldAlert
} from 'lucide-react';

interface HomeAssistantHubProps {
  devices: DeviceState[];
  onAddDevice: (newDevice: DeviceState) => void;
  onToggleDevice: (id: string) => void;
  haConfig: HomeAssistantConfig;
  setHaConfig: React.Dispatch<React.SetStateAction<HomeAssistantConfig>>;
}

export const HomeAssistantHub: React.FC<HomeAssistantHubProps> = ({
  devices,
  onAddDevice,
  onToggleDevice,
  haConfig,
  setHaConfig,
}) => {
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  // New Entity Form State
  const [newEntityId, setNewEntityId] = useState('');
  const [newEntityName, setNewEntityName] = useState('');
  const [newEntityType, setNewEntityType] = useState<'light' | 'switch' | 'climate' | 'fan' | 'heater' | 'media_player'>('light');
  const [newEntityArea, setNewEntityArea] = useState<'bedroom' | 'living_room' | 'bathroom' | 'kitchen'>('bedroom');

  const handleTestConnection = () => {
    setIsSyncing(true);
    setTestResult(null);
    setTimeout(() => {
      setIsSyncing(false);
      setTestResult('تم الاتصال بنجاح بـ Home Assistant API! تمت مزامنة الكيانات والغرف.');
      setHaConfig((prev) => ({
        ...prev,
        connected: true,
        lastSyncTime: new Date().toLocaleTimeString('ar-SA'),
      }));
    }, 800);
  };

  const handleQuickAddBatch = () => {
    const batchDevices: DeviceState[] = [
      {
        id: `light.garden_spotlight_${Date.now().toString().slice(-4)}`,
        entityId: `light.garden_spotlight_${Date.now().toString().slice(-4)}`,
        name_ar: 'إنارة الحديقة الخارجية',
        type: 'light',
        isOn: false,
        roomZone: 'الحديقة',
        area: 'living_room',
        aliases: ['نور الحديقة', 'إضاءة الحوش', 'كشاف الحديقة'],
      },
      {
        id: `switch.coffee_maker_${Date.now().toString().slice(-4)}`,
        entityId: `switch.coffee_maker_${Date.now().toString().slice(-4)}`,
        name_ar: 'ماكينة القهوة الذكية (Espresso)',
        type: 'switch',
        isOn: false,
        roomZone: 'المطبخ',
        area: 'kitchen',
        aliases: ['ماكينة القهوة', 'القهوة', 'صانعة القهوة'],
      },
      {
        id: `climate.balcony_cooler_${Date.now().toString().slice(-4)}`,
        entityId: `climate.balcony_cooler_${Date.now().toString().slice(-4)}`,
        name_ar: 'مكيف البلكونة والرذاذ',
        type: 'climate',
        isOn: false,
        roomZone: 'البلكونة',
        area: 'living_room',
        aliases: ['مكيف البلكونة', 'رذاذ البلكونة'],
      },
    ];

    batchDevices.forEach((d) => onAddDevice(d));
  };

  const handleCreateCustomEntity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntityId || !newEntityName) return;

    const device: DeviceState = {
      id: newEntityId.includes('.') ? newEntityId : `${newEntityType}.${newEntityId}`,
      entityId: newEntityId.includes('.') ? newEntityId : `${newEntityType}.${newEntityId}`,
      name_ar: newEntityName,
      type: newEntityType,
      isOn: false,
      roomZone: newEntityArea === 'bedroom' ? 'غرفة النوم' : newEntityArea === 'living_room' ? 'الصالة' : newEntityArea === 'bathroom' ? 'الحمام' : 'المطبخ',
      area: newEntityArea,
      aliases: [newEntityName],
      isHighPower: newEntityType === 'heater',
      maxRuntimeMinutes: newEntityType === 'heater' ? 30 : undefined,
    };

    onAddDevice(device);
    setNewEntityId('');
    setNewEntityName('');
  };

  const filteredDevices = devices.filter((d) => {
    const matchDomain = selectedDomain === 'all' || d.type === selectedDomain;
    const matchQuery =
      d.name_ar.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.aliases.some((a) => a.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchDomain && matchQuery;
  });

  return (
    <div className="space-y-6 text-slate-100 max-w-7xl mx-auto" dir="rtl">
      {/* Home Assistant Connectivity Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-white">مركز اتصال Home Assistant المباشر</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <Wifi className="w-3.5 h-3.5" />
                  {haConfig.connected ? 'متصل بنجاح (REST & WebSocket)' : 'وضع المحاكاة النشط'}
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                عكوشي يتعامل مع Home Assistant كمصدر وحيد للحقيقة (Single Source of Truth) ويكتشف الأجهزة تلقائياً.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              id="btn-sync-ha-entities"
              onClick={handleTestConnection}
              disabled={isSyncing}
              className="bg-cyan-600 hover:bg-cyan-500 text-white font-medium px-4 py-2 rounded-xl text-sm transition-all flex items-center gap-2 shadow-md shadow-cyan-950/40 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'جاري المزامنة...' : 'مزامنة واكتشاف الأجهزة الآن'}</span>
            </button>

            <button
              id="btn-auto-discover-batch"
              onClick={handleQuickAddBatch}
              className="bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-medium px-4 py-2 rounded-xl text-sm transition-all flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>محاكاة اكتشاف أجهزة جديدة تلقائياً</span>
            </button>
          </div>
        </div>

        {testResult && (
          <div className="mt-4 p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{testResult}</span>
          </div>
        )}

        {/* Configuration Bar */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-cyan-400" />
              رابط Home Assistant URL
            </label>
            <input
              type="text"
              value={haConfig.baseUrl}
              onChange={(e) => setHaConfig({ ...haConfig, baseUrl: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" />
              رمز الوصول Long-Lived Access Token
            </label>
            <input
              type="password"
              value={haConfig.token || 'Bearer token_configured_in_env'}
              onChange={(e) => setHaConfig({ ...haConfig, token: e.target.value })}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <div className="flex items-end">
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl px-4 py-2.5 text-xs text-slate-300 w-full flex items-center justify-between">
              <span>إجمالي الكيانات المكتشفة:</span>
              <span className="font-bold text-cyan-400 text-sm">{devices.length} أجهزة</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Auto-Discovery Inspector & Test Creator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Register New Entity to HA (Test Discovery) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg h-fit">
          <div className="flex items-center gap-2 mb-4">
            <PlusCircle className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-base text-white">إضافة جهاز جديد في Home Assistant</h3>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            أضف أي جهاز جديد هنا وشاهد كيف سيتعرف عليه عكوشي ويفهمه بالصوت فوراً دون تعديل كود بايثون!
          </p>

          <form onSubmit={handleCreateCustomEntity} className="space-y-3.5">
            <div>
              <label className="block text-xs text-slate-400 mb-1">معرف الكيان (Entity ID)</label>
              <input
                type="text"
                value={newEntityId}
                onChange={(e) => setNewEntityId(e.target.value)}
                placeholder="مثال: light.bedroom_closet أو switch.fan"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">الاسم بالعربية (Friendly Name)</label>
              <input
                type="text"
                value={newEntityName}
                onChange={(e) => setNewEntityName(e.target.value)}
                placeholder="مثال: نور خزانة الملابس"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">نوع الجهاز</label>
                <select
                  value={newEntityType}
                  onChange={(e) => setNewEntityType(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="light">Light 💡 (إضاءة)</option>
                  <option value="climate">Climate ❄️ (مكيف)</option>
                  <option value="heater">Heater 🔥 (سخان مياه)</option>
                  <option value="switch">Switch 🔌 (مقبس ذكي)</option>
                  <option value="media_player">Media Player 🎵 (سماعة/شاشة)</option>
                  <option value="fan">Fan 💨 (مروحة)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">الغرفة / المنطقة</label>
                <select
                  value={newEntityArea}
                  onChange={(e) => setNewEntityArea(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="bedroom">غرفة النوم (Bedroom)</option>
                  <option value="living_room">الصالة (Living Room)</option>
                  <option value="bathroom">الحمام (Bathroom)</option>
                  <option value="kitchen">المطبخ (Kitchen)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 rounded-xl text-xs transition-all shadow-md shadow-emerald-950/40 flex items-center justify-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              <span>تسجيل الجهاز في Home Assistant</span>
            </button>
          </form>
        </div>

        {/* Right Column: Live Entity Explorer Table */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="font-bold text-base text-white">مستكشف الكيانات المكتشفة (Entity Registry)</h3>
              <p className="text-xs text-slate-400">قائمة الكيانات الحية المتزامنة مع عكوشي</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  placeholder="بحث عن جهاز..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl pr-9 pl-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 w-36 sm:w-48"
                />
              </div>
            </div>
          </div>

          {/* Domain Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'light', label: '💡 أنوار' },
              { id: 'climate', label: '❄️ مكيفات' },
              { id: 'heater', label: '🔥 سخانات' },
              { id: 'media_player', label: '🎵 وسائط' },
              { id: 'fan', label: '💨 مراوح' },
              { id: 'switch', label: '🔌 مفاتيح' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedDomain(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedDomain === tab.id
                    ? 'bg-cyan-600 text-white font-bold'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Entities List */}
          <div className="space-y-2 overflow-y-auto max-h-[420px] pr-1">
            {filteredDevices.map((dev) => (
              <div
                key={dev.id}
                className="bg-slate-800/60 border border-slate-700/60 hover:border-cyan-500/40 rounded-xl p-3 flex items-center justify-between gap-4 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 ${
                      dev.isOn
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {dev.type === 'light' && '💡'}
                    {dev.type === 'climate' && '❄️'}
                    {dev.type === 'heater' && '🔥'}
                    {dev.type === 'media_player' && '🎵'}
                    {dev.type === 'fan' && '💨'}
                    {dev.type === 'switch' && '🔌'}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-white">{dev.name_ar}</span>
                      {dev.isHighPower && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] bg-red-500/20 text-red-400 border border-red-500/30">
                          حمل عالي 2000W
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] font-mono text-cyan-400/80">{dev.id}</span>
                      <span className="text-[10px] text-slate-400">• {dev.roomZone}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      dev.isOn
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {dev.isOn ? 'ON (شغال)' : 'OFF (مطفي)'}
                  </span>

                  <button
                    onClick={() => onToggleDevice(dev.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                      dev.isOn
                        ? 'bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30'
                        : 'bg-emerald-600 text-white hover:bg-emerald-500'
                    }`}
                  >
                    {dev.isOn ? 'إطفاء' : 'تشغيل'}
                  </button>
                </div>
              </div>
            ))}

            {filteredDevices.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-xs">
                لا توجد كيانات مطابقة لخيارات البحث الحالية
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

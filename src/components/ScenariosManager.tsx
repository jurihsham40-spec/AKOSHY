import React, { useState } from 'react';
import { Scenario, DeviceState } from '../types';
import {
  Sparkles,
  Plus,
  Play,
  Trash2,
  Edit3,
  CheckCircle2,
  Volume2,
  Sliders,
  X,
  Radio,
  Zap,
  Layers,
  HelpCircle,
} from 'lucide-react';

interface ScenariosManagerProps {
  scenarios: Scenario[];
  devices: DeviceState[];
  onTriggerScenario: (scenario: Scenario) => void;
  onSaveScenario: (scenario: Scenario) => void;
  onDeleteScenario: (scenarioId: string) => void;
  isLoading: boolean;
}

const AVAILABLE_ICONS = ['🎬', '🚪', '🌙', '📚', '☀️', '☕', '🎮', '🏋️', '💡', '❄️', '✨', '🔒', '🍿', '💤', '🚀', '🎧'];

export const ScenariosManager: React.FC<ScenariosManagerProps> = ({
  scenarios,
  devices,
  onTriggerScenario,
  onSaveScenario,
  onDeleteScenario,
  isLoading,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingScenario, setEditingScenario] = useState<Scenario | null>(null);

  // Form State
  const [nameAr, setNameAr] = useState('');
  const [descAr, setDescAr] = useState('');
  const [icon, setIcon] = useState('🎬');
  const [triggersInput, setTriggersInput] = useState('');
  const [spokenReply, setSpokenReply] = useState('');
  const [deviceActions, setDeviceActions] = useState<Record<string, boolean>>({
    light1: false,
    light2: false,
    fan: false,
    ac: false,
    bathroom_light: false,
  });

  const openCreateModal = () => {
    setEditingScenario(null);
    setNameAr('');
    setDescAr('');
    setIcon('🎬');
    setTriggersInput('يا عكوشي سوي كذا, وقت كذا');
    setSpokenReply('أبشر من عيوني! جهزت لك الغرفة ونفذت السيناريو تمام ✨');
    // Default current devices states
    const initialActions: Record<string, boolean> = {};
    devices.forEach((d) => {
      initialActions[d.id] = false;
    });
    setDeviceActions(initialActions);
    setIsModalOpen(true);
  };

  const openEditModal = (sc: Scenario) => {
    setEditingScenario(sc);
    setNameAr(sc.name_ar);
    setDescAr(sc.description_ar);
    setIcon(sc.icon || '🎬');
    setTriggersInput(sc.triggerPhrases.join('، '));
    setSpokenReply(sc.spokenReply);
    setDeviceActions(sc.deviceActions || {});
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) return;

    const parsedTriggers = triggersInput
      .split(/[,،\n]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const scenarioData: Scenario = {
      id: editingScenario ? editingScenario.id : `scenario_${Date.now()}`,
      name_ar: nameAr.trim(),
      description_ar: descAr.trim() || 'سيناريو مخصص تم إنشاؤه للغرفة',
      icon: icon || '🎬',
      triggerPhrases: parsedTriggers.length > 0 ? parsedTriggers : [nameAr.trim()],
      deviceActions: deviceActions,
      spokenReply: spokenReply.trim() || `أبشر! تم تفعيل سيناريو "${nameAr.trim()}" بنجاح ✨`,
      mood: 'happy',
      isCustom: true,
      category: 'custom',
    };

    onSaveScenario(scenarioData);
    setIsModalOpen(false);
  };

  const handleToggleDeviceAction = (deviceId: string) => {
    setDeviceActions((prev) => ({
      ...prev,
      [deviceId]: !prev[deviceId],
    }));
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden" dir="rtl">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white">نظام السيناريوهات الذكية (Smart Scenarios)</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium">
                {scenarios.length} سيناريوهات جاهزة
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              أوامر صوتية مخصصة تجمع عدة أجهزة معاً (مثل: "يا عكوشي أنا طالع" لإطفاء كل شيء، أو "وقت الفيلم" لخفت الإضاءة وتشغيل المكيف).
            </p>
          </div>
        </div>

        <button
          id="btn-add-custom-scenario"
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/60 flex items-center gap-2 transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>إنشاء سيناريو مخصص جديد</span>
        </button>
      </div>

      {/* Scenarios Grid */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {scenarios.map((sc) => {
          const actionCount = Object.keys(sc.deviceActions || {}).length;
          const onDevices = devices.filter((d) => sc.deviceActions && sc.deviceActions[d.id] === true);
          const offDevices = devices.filter((d) => sc.deviceActions && sc.deviceActions[d.id] === false);

          return (
            <div
              key={sc.id}
              className="bg-slate-950/70 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 group relative shadow-md"
            >
              <div>
                {/* Top Title & Badge */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl p-2 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
                      {sc.icon}
                    </span>
                    <div>
                      <h3 className="font-bold text-sm text-white group-hover:text-indigo-300 transition-colors">
                        {sc.name_ar}
                      </h3>
                      {sc.isCustom ? (
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          مخصص من المستخدم ⚙️
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-full">
                          سيناريو قياسي 🌟
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions for custom scenarios */}
                  {sc.isCustom && (
                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEditModal(sc)}
                        title="تعديل السيناريو"
                        className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteScenario(sc.id)}
                        title="حذف السيناريو"
                        className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-rose-400 hover:bg-slate-800 border border-slate-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-400 leading-relaxed mb-3">
                  {sc.description_ar}
                </p>

                {/* Voice Triggers */}
                <div className="bg-slate-900/90 rounded-xl p-2.5 border border-slate-800/80 mb-3">
                  <div className="text-[10px] font-bold text-slate-400 mb-1 flex items-center gap-1">
                    <Radio className="w-3 h-3 text-indigo-400" />
                    <span>العبارة الصوتية للتنفيذ:</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {sc.triggerPhrases.slice(0, 2).map((phrase, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] font-mono text-indigo-200 bg-indigo-950/60 border border-indigo-800/40 px-2 py-0.5 rounded-md"
                      >
                        «{phrase}»
                      </span>
                    ))}
                    {sc.triggerPhrases.length > 2 && (
                      <span className="text-[10px] text-slate-500 self-center">
                        +{sc.triggerPhrases.length - 2} عبارات أخرى
                      </span>
                    )}
                  </div>
                </div>

                {/* Device Actions Visual Summary */}
                <div className="flex items-center gap-2 text-[11px] text-slate-400 bg-slate-900/40 px-3 py-2 rounded-xl border border-slate-800/60">
                  <Sliders className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <div className="flex-1 truncate">
                    {onDevices.length > 0 && (
                      <span className="text-emerald-400 ml-2">
                        تشغيل ({onDevices.map((d) => d.name_ar).join('، ')})
                      </span>
                    )}
                    {offDevices.length > 0 && (
                      <span className="text-rose-400">
                        إطفاء ({offDevices.map((d) => d.name_ar).join('، ')})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Spoken Response & Trigger Button */}
              <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 max-w-[65%] truncate">
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate" title={sc.spokenReply}>
                    {sc.spokenReply}
                  </span>
                </div>

                <button
                  onClick={() => onTriggerScenario(sc)}
                  disabled={isLoading}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-950 transition-all active:scale-95 disabled:opacity-50 shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>تنفيذ الآن</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Scenario Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            {/* Close Button */}
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-6 left-6 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingScenario ? 'تعديل السيناريو المخصص' : 'إنشاء سيناريو صوتي مخصص جديد'}
                </h3>
                <p className="text-xs text-slate-400">
                  حدد اسم السيناريو، عبارات الصوت، وحالة كل جهاز من أجهزة الغرفة الخمسة.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Scenario Name & Icon */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    اسم السيناريو <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder="مثال: وقت البلايستيشن، سهرة ألعاب، تمارين رياضية"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">الأيقونة</label>
                  <select
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-base text-white focus:outline-none focus:border-emerald-500"
                  >
                    {AVAILABLE_ICONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">الوصف المختصر</label>
                <input
                  type="text"
                  value={descAr}
                  onChange={(e) => setDescAr(e.target.value)}
                  placeholder="وصف لما يقوم به هذا السيناريو في الغرفة..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Trigger Phrases */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  العبارات الصوتية المنبهة (مفصولة بفواصل) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={triggersInput}
                  onChange={(e) => setTriggersInput(e.target.value)}
                  placeholder="مثال: وقت اللعب، يا عكوشي وقت اللعب، بلعب بلايستيشن"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  عند نطق أي من هذه العبارات بصوتك، سيتعرف عليها عكوشي فوراً وينفذ السيناريو.
                </p>
              </div>

              {/* Device States Configuration Grid */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <label className="block text-xs font-bold text-slate-300 mb-3 flex items-center justify-between">
                  <span>حالة أجهزة الغرفة الخمسة في هذا السيناريو:</span>
                  <span className="text-[10px] text-emerald-400 font-normal">اختر تشغيل أو إطفاء لكل جهاز</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {devices.map((device) => {
                    const isTargetOn = !!deviceActions[device.id];
                    return (
                      <button
                        type="button"
                        key={device.id}
                        onClick={() => handleToggleDeviceAction(device.id)}
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs font-medium transition-all ${
                          isTargetOn
                            ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base">{device.type === 'ac' ? '❄️' : device.type === 'fan' ? '💨' : '💡'}</span>
                          <span>{device.name_ar}</span>
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isTargetOn ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {isTargetOn ? 'تشغيل (ON)' : 'إطفاء (OFF)'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Akooshi's Spoken Response */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>الرد المنطوق بصوت عكوشي (Voice Speech):</span>
                </label>
                <input
                  type="text"
                  required
                  value={spokenReply}
                  onChange={(e) => setSpokenReply(e.target.value)}
                  placeholder="مثال: جاهز للعب! رتبت لك إضاءة السقف والمكيف، بالتوفيق في الجيم 🎮🔥"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950 transition-all active:scale-95"
                >
                  {editingScenario ? 'حفظ التعديلات' : 'إنشاء وحفظ السيناريو'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

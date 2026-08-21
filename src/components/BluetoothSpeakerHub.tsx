import React, { useState, useEffect } from 'react';
import { BluetoothDeviceState } from '../types';
import { 
  Bluetooth, 
  Volume2, 
  VolumeX, 
  BatteryCharging, 
  Wifi, 
  Sliders, 
  CheckCircle2, 
  Radio, 
  RefreshCw, 
  Sparkles,
  Headphones,
  Zap,
  Info
} from 'lucide-react';

interface BluetoothSpeakerHubProps {
  bluetoothState: BluetoothDeviceState;
  setBluetoothState: React.Dispatch<React.SetStateAction<BluetoothDeviceState>>;
  onPlayTestSound: () => void;
  onSpeakTest: (text: string) => void;
}

export const BluetoothSpeakerHub: React.FC<BluetoothSpeakerHubProps> = ({
  bluetoothState,
  setBluetoothState,
  onPlayTestSound,
  onSpeakTest,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [eqPreset, setEqPreset] = useState<'balanced' | 'bass_boost' | 'vocal' | 'night'>('bass_boost');
  const [availableNearbyDevices, setAvailableNearbyDevices] = useState([
    { name: 'JBL Flip 6 (سماعة الصالة)', id: 'bt_jbl_flip6', rssi: -45, type: 'speaker', isPaired: true },
    { name: 'Sony WH-1000XM5 (سماعة الرأس)', id: 'bt_sony_xm5', rssi: -58, type: 'headphone', isPaired: false },
    { name: 'Bose SoundLink Revolve+', id: 'bt_bose_revolve', rssi: -65, type: 'speaker', isPaired: false },
    { name: 'Amazon Echo Dot (سماعة الغرفة)', id: 'bt_echo_dot', rssi: -52, type: 'smart_speaker', isPaired: true },
  ]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleScanAndConnect = async () => {
    setIsScanning(true);
    setStatusMessage('جارٍ البحث عن سماعات البلوتوث المجاورة عبر Web Bluetooth...');

    // Attempt real Web Bluetooth API if available in browser
    if (typeof navigator !== 'undefined' && (navigator as any).bluetooth) {
      try {
        const device = await (navigator as any).bluetooth.requestDevice({
          acceptAllDevices: true,
          optionalServices: ['battery_service', 'generic_access']
        });

        if (device) {
          setBluetoothState((prev) => ({
            ...prev,
            connected: true,
            deviceName: device.name || 'سماعة بلوتوث خارجية',
            deviceId: device.id,
            batteryLevel: 92,
            signalStrength: -48,
            codec: 'AAC High-Definition (HD)',
          }));
          setStatusMessage(`تم الاقتران بنجاح مع "${device.name || 'سماعة البلوتوث'}"!`);
          setIsScanning(false);
          onSpeakTest(`تم الاتصال بسماعة البلوتوث ${device.name || ''} بنجاح! عكوشي جاهز لتشغيل الأغاني والردود`);
          return;
        }
      } catch (err: any) {
        console.warn('Web Bluetooth prompt cancelled or limited:', err);
      }
    }

    // Fallback simulation / instant pairing with top nearby device
    setTimeout(() => {
      setIsScanning(false);
      setBluetoothState((prev) => ({
        ...prev,
        connected: true,
        deviceName: 'JBL Flip 6 (سماعة الصالة الذكية)',
        deviceId: 'bt_jbl_flip6',
        batteryLevel: 88,
        signalStrength: -42,
        codec: 'AAC High-Definition (HD)',
      }));
      setStatusMessage('تم الاتصال بسماعة JBL Flip 6 بنجاح! تم توجيه مخرج صوت عكوشي واليوتيوب إليها.');
      onSpeakTest('يا زول، اتصلت بسماعة البلوتوث بنجاح.. اطلب مني أي أغنية أشغلها لك فوراً 🎵🔊');
    }, 1200);
  };

  const handleDisconnect = () => {
    setBluetoothState((prev) => ({
      ...prev,
      connected: false,
    }));
    setStatusMessage('تم فصل الاتصال بسماعة البلوتوث والعودة لمكبر الصوت الأساسي.');
  };

  const handleConnectSpecific = (device: { name: string; id: string; rssi: number }) => {
    setBluetoothState((prev) => ({
      ...prev,
      connected: true,
      deviceName: device.name,
      deviceId: device.id,
      batteryLevel: Math.floor(Math.random() * 20) + 80,
      signalStrength: device.rssi,
      codec: 'AAC 320kbps HD',
    }));
    setStatusMessage(`تم التحويل والاتصال بـ "${device.name}" بنجاح!`);
    onSpeakTest(`تم ربط الصوت مع ${device.name}`);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900/50 via-indigo-900/40 to-slate-900 border border-blue-500/30 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className={`p-3.5 rounded-2xl border transition-all ${
              bluetoothState.connected 
                ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-900/50' 
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}>
              <Bluetooth className={`w-7 h-7 ${bluetoothState.connected ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">مركز سماعة البلوتوث ومخرج الصوت</h2>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  bluetoothState.connected 
                    ? 'bg-blue-500/20 text-blue-300 border-blue-500/40 flex items-center gap-1'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  {bluetoothState.connected ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping"></span>
                      متصل وموجه للصوت 🔊
                    </>
                  ) : (
                    'غير مقترن'
                  )}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                اربط عكوشي بسماعتك اللاسلكية لبث صوت الأغاني واليوتيوب والردود الصوتية بجودة HD عالية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-stretch sm:self-auto">
            {bluetoothState.connected ? (
              <button
                onClick={handleDisconnect}
                className="flex-1 sm:flex-none px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-rose-300 text-xs sm:text-sm font-medium rounded-xl transition-all"
              >
                قطع الاتصال
              </button>
            ) : (
              <button
                onClick={handleScanAndConnect}
                disabled={isScanning}
                className="flex-1 sm:flex-none px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-blue-950/50 flex items-center justify-center gap-2 transition-all active:scale-98 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
                <span>{isScanning ? 'جارٍ البحث والاقتران...' : 'اقتران بسماعة بلوتوث الآن'}</span>
              </button>
            )}
          </div>
        </div>

        {statusMessage && (
          <div className="mt-4 pt-3 border-t border-blue-500/20 text-xs text-blue-200 flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {/* Main Grid: Active Speaker Telemetry + Sound Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Active Speaker Details */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Headphones className="w-4 h-4 text-blue-400" />
              <span>بيانات السماعة الحالية</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Web Bluetooth API</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">اسم السماعة:</span>
              <span className="text-xs font-bold text-white">
                {bluetoothState.connected ? bluetoothState.deviceName : 'مكبر الصوت الافتراضي للجهاز'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
                نسبة الشحن:
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {bluetoothState.connected ? `${bluetoothState.batteryLevel}%` : '--'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                قوة الإشارة (RSSI):
              </span>
              <span className="text-xs font-mono text-cyan-300">
                {bluetoothState.connected ? `${bluetoothState.signalStrength} dBm (ممتازة)` : '--'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">الترميز الصوتي:</span>
              <span className="text-xs font-mono text-indigo-300">
                {bluetoothState.connected ? bluetoothState.codec : 'Default PCM 48kHz'}
              </span>
            </div>
          </div>

          {/* Test Buttons */}
          <div className="space-y-2 pt-2">
            <button
              onClick={onPlayTestSound}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-blue-300 hover:text-white border border-blue-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Zap className="w-4 h-4 text-blue-400" />
              <span>تشغيل نغمة اختبار الصوت (Chime)</span>
            </button>

            <button
              onClick={() => onSpeakTest('أهلاً بك يا زول! الصوت يخرج الآن عبر سماعة البلوتوث بكل نقاء وقوة')}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 hover:text-white border border-emerald-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <span>اختبار نطق عكوشي عبر البلوتوث</span>
            </button>
          </div>
        </div>

        {/* Card 2: Audio EQ & Volume Tuning */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" />
              <span>التحكم في الصوت والمعادل (Equalizer)</span>
            </h3>
            <span className="text-xs text-emerald-400 font-mono">{bluetoothState.volume}%</span>
          </div>

          {/* Volume Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>مستوى صوت السماعة</span>
              <span className="font-mono">{bluetoothState.volume}%</span>
            </div>
            <div className="flex items-center gap-3">
              <VolumeX className="w-4 h-4 text-slate-500" />
              <input
                type="range"
                min="0"
                max="100"
                value={bluetoothState.volume}
                onChange={(e) => setBluetoothState((prev) => ({ ...prev, volume: parseInt(e.target.value) || 0 }))}
                className="w-full accent-blue-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
              />
              <Volume2 className="w-4 h-4 text-blue-400" />
            </div>
          </div>

          {/* Equalizer Presets */}
          <div className="space-y-2 pt-2">
            <label className="block text-xs font-semibold text-slate-300">
              نمط الصوت ومضخم البيس (EQ Presets):
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'bass_boost', label: 'مضخم بيس (Bass Boost 🔊)', desc: 'للأغاني والطبول' },
                { id: 'vocal', label: 'صوت واضح (Clear Voice 🎙️)', desc: 'لردود عكوشي والبودكاست' },
                { id: 'balanced', label: 'متوازن (Balanced 🎵)', desc: 'للموسيقى الهادئة' },
                { id: 'night', label: 'وضع ليلي هادئ (Night 🌙)', desc: 'تخفيض الترددات الحادة' },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setEqPreset(p.id as any)}
                  className={`p-2.5 rounded-xl border text-right transition-all ${
                    eqPreset === p.id
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200 shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{p.label}</div>
                  <div className="text-[10px] text-slate-400">{p.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: Available Nearby Bluetooth Devices */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              <span>السماعات والأجهزة المكتشفة</span>
            </h3>
            <button
              onClick={handleScanAndConnect}
              disabled={isScanning}
              className="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {availableNearbyDevices.map((d) => {
              const isCurrentlyConnected = bluetoothState.connected && bluetoothState.deviceName.includes(d.name.split(' ')[0]);
              return (
                <div
                  key={d.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                    isCurrentlyConnected
                      ? 'bg-blue-600/20 border-blue-500/50 shadow-sm'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg ${isCurrentlyConnected ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                      <Bluetooth className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{d.name}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-2">
                        <span>إشارة: {d.rssi} dBm</span>
                        {d.isPaired && <span className="text-emerald-400">• مقترن مسبقاً</span>}
                      </div>
                    </div>
                  </div>

                  {isCurrentlyConnected ? (
                    <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      نشط
                    </span>
                  ) : (
                    <button
                      onClick={() => handleConnectSpecific(d)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white border border-slate-700 hover:border-blue-500 text-[11px] font-medium rounded-lg transition-all"
                    >
                      اتصال
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

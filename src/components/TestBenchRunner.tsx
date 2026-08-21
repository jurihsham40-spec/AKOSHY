import React, { useState } from 'react';
import { DeviceState } from '../types';
import { parseAndExecuteCommand } from '../utils/arabicParser';
import { CheckCircle2, XCircle, Play, Sparkles, RefreshCw } from 'lucide-react';

interface TestCase {
  input: string;
  expectedAction: string | null;
  expectedDevice: string | null;
  description: string;
}

const TEST_SUITE: TestCase[] = [
  {
    input: 'يا عكوشي شغل النور الأول',
    expectedAction: 'turn_on',
    expectedDevice: 'light1',
    description: 'تشغيل النور الأول',
  },
  {
    input: 'يا عكوشي طفي النور الأول',
    expectedAction: 'turn_off',
    expectedDevice: 'light1',
    description: 'إطفاء النور الأول',
  },
  {
    input: 'يا عكوشي شغل النور الثاني',
    expectedAction: 'turn_on',
    expectedDevice: 'light2',
    description: 'تشغيل النور الثاني',
  },
  {
    input: 'يا عكوشي طفي النور الثاني',
    expectedAction: 'turn_off',
    expectedDevice: 'light2',
    description: 'إطفاء النور الثاني',
  },
  {
    input: 'يا عكوشي شغل المروحة',
    expectedAction: 'turn_on',
    expectedDevice: 'fan',
    description: 'تشغيل المروحة',
  },
  {
    input: 'يا عكوشي طفي المروحة',
    expectedAction: 'turn_off',
    expectedDevice: 'fan',
    description: 'إطفاء المروحة',
  },
  {
    input: 'يا عكوشي شغل المكيف',
    expectedAction: 'turn_on',
    expectedDevice: 'ac',
    description: 'تشغيل المكيف',
  },
  {
    input: 'يا عكوشي طفي المكيف',
    expectedAction: 'turn_off',
    expectedDevice: 'ac',
    description: 'إطفاء المكيف',
  },
  {
    input: 'يا عكوشي شغل نور الحمام',
    expectedAction: 'turn_on',
    expectedDevice: 'bathroom_light',
    description: 'تشغيل إضاءة الحمام',
  },
  {
    input: 'يا عكوشي طفي نور الحمام',
    expectedAction: 'turn_off',
    expectedDevice: 'bathroom_light',
    description: 'إطفاء إضاءة الحمام',
  },
  {
    input: 'يا عكوشي طفي كل شيء',
    expectedAction: 'all_off',
    expectedDevice: null,
    description: 'إطفاء جميع الأجهزة في الغرفة',
  },
  {
    input: 'يا عكوشي حالة الغرفة',
    expectedAction: 'status',
    expectedDevice: null,
    description: 'تقرير حالة جميع الأجهزة',
  },
  {
    input: 'افتح النور الأول',
    expectedAction: 'turn_on',
    expectedDevice: 'light1',
    description: 'صيغة بديلة: "افتح" بدل "شغل"',
  },
  {
    input: 'سكر المكيف',
    expectedAction: 'turn_off',
    expectedDevice: 'ac',
    description: 'صيغة بديلة: "سكر" بدل "طفي"',
  },
  {
    input: 'شغل التلفزيون',
    expectedAction: null,
    expectedDevice: null,
    description: 'جهاز غير موجود (معالجة الخطأ الذكية)',
  },
  {
    input: 'النور الأول',
    expectedAction: null,
    expectedDevice: 'light1',
    description: 'اسم الجهاز فقط بدون تحديد الإجراء',
  },
];

interface TestBenchRunnerProps {
  devices: DeviceState[];
  setDevices: React.Dispatch<React.SetStateAction<DeviceState[]>>;
}

export const TestBenchRunner: React.FC<TestBenchRunnerProps> = ({ devices, setDevices }) => {
  const [testResults, setTestResults] = useState<
    Array<{
      test: TestCase;
      actualResponse: string;
      actualAction: string | null;
      actualDevice: string | null;
      passed: boolean;
    }>
  >([]);

  const [isRunning, setIsRunning] = useState<boolean>(false);

  const runAllTests = () => {
    setIsRunning(true);
    const results = TEST_SUITE.map((test) => {
      const execResult = parseAndExecuteCommand(test.input, devices, setDevices);
      const actionMatches = execResult.action === test.expectedAction;
      const deviceMatches = execResult.targetDeviceId === test.expectedDevice;
      const passed = actionMatches && (test.expectedDevice ? deviceMatches : true);

      return {
        test,
        actualResponse: execResult.responseMessage,
        actualAction: execResult.action,
        actualDevice: execResult.targetDeviceId,
        passed,
      };
    });

    setTestResults(results);
    setIsRunning(false);
  };

  const totalPassed = testResults.filter((r) => r.passed).length;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl" dir="rtl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              منصة الاختبارات الآلية الشاملة (Automated Test Suite)
            </h3>
            {testResults.length > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {totalPassed} / {TEST_SUITE.length} ناجح
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            فحص جميع صيغ الأوامر العربية المطلوبة والبدائل ومعالجة الحالات الشاذة
          </p>
        </div>

        <button
          onClick={runAllTests}
          disabled={isRunning}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-md shadow-emerald-950/50 flex items-center gap-2 transition-all active:scale-95 self-stretch sm:self-auto justify-center"
        >
          {isRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          <span>تشغيل الاختبارات الآلية (16 اختبار)</span>
        </button>
      </div>

      {testResults.length > 0 ? (
        <div className="mt-4 space-y-2 max-h-[480px] overflow-y-auto pr-1">
          {testResults.map((res, i) => (
            <div
              key={i}
              className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-all ${
                res.passed
                  ? 'bg-slate-950/80 border-emerald-500/30 text-slate-200'
                  : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5">
                  {res.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400" />
                  )}
                </div>
                <div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <span>{res.test.input}</span>
                    <span className="text-[11px] font-normal text-slate-400">({res.test.description})</span>
                  </div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    الرد: <span className="text-slate-300 font-arabic">{res.actualResponse}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                  {res.actualAction || 'none'}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    res.passed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {res.passed ? 'PASS ✅' : 'FAIL ❌'}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-10 text-slate-500 text-xs">
          انقر على زر "تشغيل الاختبارات الآلية" أعلاه للتحقق من جميع الأوامر العربية ومرادفاتها بنقرة واحدة.
        </div>
      )}
    </div>
  );
};

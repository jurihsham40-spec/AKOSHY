import React from 'react';
import { CommandLogEntry } from '../types';
import { Terminal, CheckCircle2, AlertCircle, Trash2, Clock } from 'lucide-react';

interface CommandLogTableProps {
  logs: CommandLogEntry[];
  onClearLogs: () => void;
}

export const CommandLogTable: React.FC<CommandLogTableProps> = ({ logs, onClearLogs }) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl" dir="rtl">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-emerald-400" />
          <h3 className="text-base font-bold text-white">سجل العمليات والأوامر (Logging Stream)</h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
            {logs.length} عمليات مسجلة
          </span>
        </div>

        {logs.length > 0 && (
          <button
            onClick={onClearLogs}
            className="text-xs text-rose-400 hover:text-rose-300 bg-slate-800/80 hover:bg-slate-800 px-3 py-1.5 rounded-xl border border-rose-500/20 flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>مسح السجل</span>
          </button>
        )}
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-12 text-slate-500 text-sm">
          لم يتم تنفيذ أي أوامر بعد. جرب التحدث أو الضغط على أحد الأوامر السريعة!
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-3 font-medium">الوقت</th>
                <th className="py-2.5 px-3 font-medium">الأمر الأصلي</th>
                <th className="py-2.5 px-3 font-medium">الأمر بعد التطبيع</th>
                <th className="py-2.5 px-3 font-medium">الجهاز المستهدف</th>
                <th className="py-2.5 px-3 font-medium">العملية</th>
                <th className="py-2.5 px-3 font-medium">النتيجة والرد</th>
                <th className="py-2.5 px-3 font-medium text-center">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 text-slate-400 font-mono whitespace-nowrap flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {log.timestamp}
                  </td>
                  <td className="py-3 px-3 font-medium text-white max-w-[180px] truncate" title={log.rawInput}>
                    {log.rawInput}
                  </td>
                  <td className="py-3 px-3 text-slate-400 font-mono max-w-[150px] truncate">
                    {log.normalizedInput || '—'}
                  </td>
                  <td className="py-3 px-3 text-emerald-400 font-medium whitespace-nowrap">
                    {log.targetDeviceName || '—'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        log.detectedAction === 'turn_on'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : log.detectedAction === 'turn_off'
                          ? 'bg-rose-500/20 text-rose-300'
                          : log.detectedAction === 'status'
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {log.detectedAction || 'none'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-300 max-w-[220px] truncate" title={log.responseMessage}>
                    {log.responseMessage}
                  </td>
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    {log.success ? (
                      <span className="inline-flex items-center text-emerald-400 font-medium">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-amber-400 font-medium">
                        <AlertCircle className="w-4 h-4" />
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

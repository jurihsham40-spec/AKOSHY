import React, { useState } from 'react';
import { PROJECT_FILES } from '../data/projectFiles';
import { downloadProjectZip } from '../utils/zipExporter';
import { FileCode, Download, Copy, Check, Terminal, FolderTree, Info, ShieldCheck, ChevronRight } from 'lucide-react';

export const ProjectExplorer: React.FC = () => {
  const [selectedFilePath, setSelectedFilePath] = useState<string>('app/main.py');
  const [copied, setCopied] = useState<boolean>(false);

  const activeFile = PROJECT_FILES.find((f) => f.path === selectedFilePath) || PROJECT_FILES[0];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl" dir="rtl">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              مستعرض ملفات مشروع عكوشي (Project Source Files)
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              جاهز للتشغيل على Windows
            </span>
          </div>
          <p className="text-xs text-slate-400">
            جميع الملفات منظمة بمسارات نسبية (Portable) ومجهزة بملفات BAT لاكتشاف Python تلقائياً.
          </p>
        </div>

        <button
          onClick={downloadProjectZip}
          className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg shadow-emerald-950/50 flex items-center gap-2 transition-all active:scale-95 self-stretch sm:self-auto justify-center"
        >
          <Download className="w-4 h-4" />
          <span>تحميل المشروع كاملاً بصيغة ZIP</span>
        </button>
      </div>

      {/* Windows Portability & Quick Guide Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-4">
        <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl flex items-start gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 mt-0.5">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <h5 className="text-xs font-bold text-white mb-0.5">التثبيت: install.bat</h5>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              يكتشف Python تلقائياً (py -3 / python3) وينشئ بيئة <code className="text-emerald-400 font-mono">.venv</code> بدون الحاجة لإعداد PATH.
            </p>
          </div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl flex items-start gap-2.5">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 mt-0.5">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h5 className="text-xs font-bold text-white mb-0.5">التشغيل: start.bat</h5>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              تشغيل فوري بنقرة مزدوجة على Windows 10 و 11 مع دعم كامل للأحرف العربية عبر UTF-8.
            </p>
          </div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl flex items-start gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 mt-0.5">
            <Info className="w-4 h-4" />
          </div>
          <div>
            <h5 className="text-xs font-bold text-white mb-0.5">قابلية النقل (Portable)</h5>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              لا توجد أي مسارات ثابتة (No hardcoded paths). انسخ المجلد لأي جهاز وسيعمل فوراً.
            </p>
          </div>
        </div>
      </div>

      {/* Main File Explorer Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mt-4">
        {/* Left Sidebar: File Tree */}
        <div className="lg:col-span-1 bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 px-2 py-1 uppercase tracking-wider mb-2">
            شجرة الملفات (File Tree)
          </div>

          <div className="space-y-1">
            {PROJECT_FILES.map((file) => {
              const isSelected = file.path === selectedFilePath;
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedFilePath(file.path)}
                  className={`w-full text-right px-3 py-2 rounded-lg text-xs font-mono flex items-center justify-between transition-colors ${
                    isSelected
                      ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileCode className={`w-4 h-4 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span className="truncate">{file.path}</span>
                  </div>
                  {isSelected && <ChevronRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Content: Code Viewer */}
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          {/* File Header Bar */}
          <div className="bg-slate-900/90 px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-emerald-400">{activeFile.path}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 uppercase font-mono">
                  {activeFile.language}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">{activeFile.description}</p>
            </div>

            <button
              onClick={handleCopyCode}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
            </button>
          </div>

          {/* Code Body */}
          <div className="p-4 overflow-x-auto max-h-[500px] overflow-y-auto font-mono text-xs text-slate-300 leading-relaxed" dir="ltr">
            <pre className="whitespace-pre">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

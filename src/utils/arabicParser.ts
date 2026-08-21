import { Dispatch, SetStateAction } from 'react';
import { DeviceState } from '../types';

export const WAKE_WORDS = [
  'يا عكوشي', 'عكوشي', 'ياعكوشي', 'يا عكوش', 'عكوش', 'ياعكوش',
  'akooshi', 'akoshi', 'hey akooshi', 'ok akooshi'
];

export const TURN_ON_VERBS = [
  'شغل', 'شغللي', 'شغّل', 'شغل لي', 'افتح', 'افتّح', 'ولع', 'ولّع',
  'ضوي', 'ضوّي', 'شعل', 'شعل لي', 'انير', 'أنر', 'دور', 'دوّر',
  'turn on', 'on', 'enable', 'start'
];

export const TURN_OFF_VERBS = [
  'طفي', 'اطفي', 'أطفئ', 'اطفئ', 'طفّي', 'طفيء', 'اقفل', 'قفل',
  'سكر', 'سكّر', 'اغلق', 'أغلق', 'بند', 'بنّد', 'عطل', 'وقّف', 'وقف',
  'turn off', 'off', 'disable', 'stop'
];

export const ALL_OFF_PHRASES = [
  'طفي كل شيء', 'طفي كل شي', 'اطفي كل شيء', 'اطفي كل شي',
  'اطفئ كل شيء', 'اطفئ كل شي', 'أطفئ كل شيء', 'أطفئ كل شي',
  'طفي الكل', 'اطفي الكل', 'اقفل كل شي', 'اقفل كل شيء',
  'سكر كل شي', 'سكر كل شيء', 'اغلق كل شيء', 'طفي الغرفة', 'اطفي الغرفة',
  'اطفئ جميع الاجهزة', 'اطفي كل الاجهزة', 'turn off all', 'all off'
];

export const ALL_ON_PHRASES = [
  'شغل كل شيء', 'شغل كل شي', 'شغل الكل', 'افتح الكل', 'افتح كل شي',
  'ولع الكل', 'ولع كل شي', 'شغل جميع الاجهزة', 'شغل الغرفة', 'all on'
];

export const STATUS_PHRASES = [
  'حالة الغرفة', 'حاله الغرفه', 'حالة', 'الوضع', 'وضع الغرفة',
  'تقرير الغرفة', 'شو شغال', 'ايش شغال', 'ما هي الحالة',
  'الحالة', 'استعلام', 'status', 'room status'
];

export function normalizeArabicText(text: string): string {
  if (!text) return '';
  let str = text.toLowerCase().trim();

  // إزالة التشكيل
  str = str.replace(/[\u064B-\u0652\u0670\u0640]/g, '');

  // توحيد الألف
  str = str.replace(/[إأآٱ]/g, 'ا');

  // توحيد الياء
  str = str.replace(/ى/g, 'ي');

  // توحيد التاء المربوطة
  str = str.replace(/ة/g, 'ه');

  // إزالة الرموز
  str = str.replace(/[^\w\s\d\u0600-\u06FF]/g, ' ');

  // توحيد المسافات
  str = str.replace(/\s+/g, ' ').trim();

  return str;
}

export function stripWakeWord(rawText: string): string {
  let cleanText = rawText.trim();
  const normalized = normalizeArabicText(cleanText);

  for (const wake of WAKE_WORDS) {
    const normWake = normalizeArabicText(wake);
    if (normalized.startsWith(normWake)) {
      cleanText = cleanText.slice(wake.length).trim();
      break;
    }
  }
  return cleanText;
}

export function parseAndExecuteCommand(
  rawInput: string,
  devices: DeviceState[],
  setDevices: Dispatch<SetStateAction<DeviceState[]>>
): {
  success: boolean;
  responseMessage: string;
  action: 'turn_on' | 'turn_off' | 'status' | 'all_off' | 'all_on' | null;
  targetDeviceId: string | null;
  targetDeviceName: string | null;
  normalizedInput: string;
} {
  const rawCommand = rawInput.trim();
  if (!rawCommand) {
    return {
      success: false,
      responseMessage: 'أهلاً بك! تفضل، أنا عكوشي في خدمتك 🎙️',
      action: null,
      targetDeviceId: null,
      targetDeviceName: null,
      normalizedInput: '',
    };
  }

  const commandBody = stripWakeWord(rawCommand);
  const normBody = normalizeArabicText(commandBody);

  // 1. أمر إطفاء كل شيء
  for (const phrase of ALL_OFF_PHRASES) {
    if (normBody.includes(normalizeArabicText(phrase))) {
      setDevices(prev => prev.map(d => ({ ...d, isOn: false })));
      return {
        success: true,
        responseMessage: 'تم إطفاء كل شيء في الغرفة 🔒',
        action: 'all_off',
        targetDeviceId: null,
        targetDeviceName: null,
        normalizedInput: normBody,
      };
    }
  }

  // 2. أمر تشغيل كل شيء
  for (const phrase of ALL_ON_PHRASES) {
    if (normBody.includes(normalizeArabicText(phrase))) {
      setDevices(prev => prev.map(d => ({ ...d, isOn: true })));
      return {
        success: true,
        responseMessage: 'تم تشغيل جميع أجهزة الغرفة ⚡',
        action: 'all_on',
        targetDeviceId: null,
        targetDeviceName: null,
        normalizedInput: normBody,
      };
    }
  }

  // 3. أمر حالة الغرفة
  for (const phrase of STATUS_PHRASES) {
    if (normBody.includes(normalizeArabicText(phrase))) {
      const summaryLines = devices.map(d => {
        const isFeminine = d.name_ar.endsWith('ة') || d.name_ar.endsWith('ه') || d.name_ar.includes('مروحة');
        const stateWord = d.isOn ? (isFeminine ? 'شغالة' : 'شغال') : (isFeminine ? 'مطفية' : 'مطفي');
        return `${d.name_ar}: ${stateWord}`;
      });
      return {
        success: true,
        responseMessage: summaryLines.join('\n'),
        action: 'status',
        targetDeviceId: null,
        targetDeviceName: null,
        normalizedInput: normBody,
      };
    }
  }

  // 4. البحث عن الجهاز
  let targetDevice: DeviceState | null = null;
  let longestMatchLen = 0;

  for (const dev of devices) {
    const candidates = [dev.name_ar, ...dev.aliases];
    for (const cand of candidates) {
      const normCand = normalizeArabicText(cand);
      if (!normCand) continue;

      // تحقق من وجود الكلمة بدقة
      const regex = new RegExp(`(^|\\s)${normCand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|\\s)`);
      if (regex.test(normBody)) {
        if (normCand.length > longestMatchLen) {
          longestMatchLen = normCand.length;
          targetDevice = dev;
        }
      }
    }
  }

  // 5. تحديد الإجراء
  let action: 'turn_on' | 'turn_off' | null = null;

  for (const verb of TURN_OFF_VERBS) {
    const normVerb = normalizeArabicText(verb);
    const regex = new RegExp(`(^|\\s)${normVerb.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|\\s)`);
    if (regex.test(normBody)) {
      action = 'turn_off';
      break;
    }
  }

  if (!action) {
    for (const verb of TURN_ON_VERBS) {
      const normVerb = normalizeArabicText(verb);
      const regex = new RegExp(`(^|\\s)${normVerb.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|\\s)`);
      if (regex.test(normBody)) {
        action = 'turn_on';
        break;
      }
    }
  }

  // إذا لم يُفهم الجهاز
  if (!targetDevice) {
    return {
      success: false,
      responseMessage: 'ما فهمت الجهاز المقصود 🤔',
      action: null,
      targetDeviceId: null,
      targetDeviceName: null,
      normalizedInput: normBody,
    };
  }

  // إذا عُرف الجهاز ولكن الإجراء غير معروف
  if (!action) {
    return {
      success: false,
      responseMessage: 'فهمت الجهاز، لكن ما عرفت هل تريد تشغيله أو إطفاءه.',
      action: null,
      targetDeviceId: targetDevice.id,
      targetDeviceName: targetDevice.name_ar,
      normalizedInput: normBody,
    };
  }

  // تنفيذ التغيير
  const isTurnOn = action === 'turn_on';
  setDevices(prev => prev.map(d => d.id === targetDevice!.id ? { ...d, isOn: isTurnOn } : d));

  const isFeminine = targetDevice.name_ar.endsWith('ة') || targetDevice.name_ar.endsWith('ه') || targetDevice.name_ar.includes('مروحة');
  const icon = targetDevice.type === 'climate' ? '❄️' : (targetDevice.type === 'fan' ? '💨' : (targetDevice.type === 'heater' ? '🔥' : '💡'));

  let response: string;
  if (isTurnOn) {
    const verbPast = isFeminine ? 'اشتغلت' : 'اشتغل';
    response = `${targetDevice.name_ar} ${verbPast} ${icon}✅`;
  } else {
    const verbPast = isFeminine ? 'انطفت' : 'انطفأ';
    response = `${targetDevice.name_ar} ${verbPast} ${icon}❌`;
  }

  return {
    success: true,
    responseMessage: response,
    action: action,
    targetDeviceId: targetDevice.id,
    targetDeviceName: targetDevice.name_ar,
    normalizedInput: normBody,
  };
}

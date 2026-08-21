"""
Akooshi (عكوشي) - Arabic Natural Language Command Engine
محرك معالجة الأوامر باللغة العربية وفهم النوايا والتحكم في الأجهزة
"""

import re
from dataclasses import dataclass, field
from typing import Optional, Dict, Any, Tuple
from app.devices import DeviceManager, BaseDevice
from app.config import logger


# أنماط الكلمات المفتاحية
WAKE_WORDS = [
    "يا عكوشي", "عكوشي", "ياعكوشي", "يا عكوش", "عكوش", "ياعكوش",
    "akooshi", "akoshi", "hey akooshi", "ok akooshi"
]

TURN_ON_VERBS = [
    "شغل", "شغللي", "شغّل", "شغل لي", "افتح", "افتّح", "ولع", "ولّع",
    "ضوي", "ضوّي", "شعل", "شعل لي", "انير", "أنر", "دور", "دوّر",
    "turn on", "on", "enable", "start"
]

TURN_OFF_VERBS = [
    "طفي", "اطفي", "أطفئ", "اطفئ", "طفّي", "طفيء", "اقفل", "قفل",
    "سكر", "سكّر", "اغلق", "أغلق", "بند", "بنّد", "عطل", "وقّف", "وقف",
    "turn off", "off", "disable", "stop"
]

ALL_OFF_PHRASES = [
    "طفي كل شيء", "طفي كل شي", "اطفي كل شيء", "اطفي كل شي",
    "اطفئ كل شيء", "اطفئ كل شي", "أطفئ كل شيء", "أطفئ كل شي",
    "طفي الكل", "اطفي الكل", "اقفل كل شي", "اقفل كل شيء",
    "سكر كل شي", "سكر كل شيء", "اغلق كل شيء", "طفي الغرفة", "اطفي الغرفة",
    "اطفئ جميع الاجهزة", "اطفي كل الاجهزة", "turn off all", "all off"
]

ALL_ON_PHRASES = [
    "شغل كل شيء", "شغل كل شي", "شغل الكل", "افتح الكل", "افتح كل شي",
    "ولع الكل", "ولع كل شي", "شغل جميع الاجهزة", "شغل الغرفة", "all on"
]

STATUS_PHRASES = [
    "حالة الغرفة", "حاله الغرفه", "حالة", "الوضع", "وضع الغرفة",
    "تقرير الغرفة", "شو شغال", "ايش شغال", "ما هي الحالة",
    "الحالة", "استعلام", "status", "room status"
]


def normalize_arabic_text(text: str) -> str:
    """
    تنظيف وتطبيع النص العربي:
    - إزالة التشكيل (الحركات)
    - توحيد أشكال الألف (أ، إ، آ -> ا)
    - توحيد التاء المربوطة والهاء (ة -> ه) للمقارنة
    - توحيد الياء والألف المقصورة (ى -> ي)
    - إزالة علامات الترقيم والتطويل وتوحيد المسافات
    """
    if not text:
        return ""

    text = text.lower().strip()

    # إزالة التشكيل والتنوين
    tashkeel_regex = re.compile(r'[\u064B-\u0652\u0670\u0640]')
    text = tashkeel_regex.sub('', text)

    # توحيد الألف
    text = re.sub(r'[إأآٱ]', 'ا', text)

    # توحيد الياء
    text = re.sub(r'ى', 'ي', text)

    # توحيد التاء المربوطة إلى هاء لتسهيل المطابقة الدلالية
    text = re.sub(r'ة', 'ه', text)

    # إزالة علامات الترقيم والرموز غير النصية
    text = re.sub(r'[^\w\s\d]', ' ', text)

    # توحيد المسافات المتكررة
    text = re.sub(r'\s+', ' ', text).strip()

    return text


@dataclass
class CommandResult:
    """نتيجة تحليل وتنفيذ الأمر"""
    success: bool
    response_message: str
    action: Optional[str] = None         # 'turn_on', 'turn_off', 'status', 'all_off', 'all_on'
    device_id: Optional[str] = None
    device_name: Optional[str] = None
    raw_command: str = ""
    normalized_command: str = ""
    details: Dict[str, Any] = field(default_factory=dict)


class CommandEngine:
    """محرك تفسير وتنفيذ الأوامر الذكية لـ عكوشي"""

    def __init__(self, device_manager: DeviceManager):
        self.device_manager = device_manager

    def strip_wake_word(self, text: str) -> str:
        """إزالة كلمة التنبيه (يا عكوشي) من بداية الأمر إن وجدت"""
        clean_text = text.strip()
        normalized = normalize_arabic_text(clean_text)
        
        for wake in WAKE_WORDS:
            norm_wake = normalize_arabic_text(wake)
            if normalized.startswith(norm_wake):
                # إزالة الكلمة وتطبيع ما تبقى
                clean_text = clean_text[len(wake):].strip()
                normalized = normalized[len(norm_wake):].strip()
                break
                
        return clean_text

    def find_device(self, text: str) -> Optional[BaseDevice]:
        """
        البحث عن الجهاز المستهدف في نص الأمر باستخدام الأسماء والمرادفات (Aliases)
        """
        norm_text = normalize_arabic_text(text)
        
        # الترتيب حسب طول الاسم تنازلياً لتجنب تطابق "نور" قبل "نور الحمام"
        all_devices = self.device_manager.get_all_devices()
        
        # البحث الدقيق عن المرادفات الأطول أولاً
        best_match = None
        longest_match_len = 0

        for device in all_devices:
            # التحقق من الاسم الرسمي وجميع المرادفات
            candidates = [device.name_ar] + device.aliases
            for candidate in candidates:
                norm_cand = normalize_arabic_text(candidate)
                if not norm_cand:
                    continue
                    
                # تطابق كلمة أو عبارة كاملة داخل النص
                pattern = r'(^|\s)' + re.escape(norm_cand) + r'($|\s)'
                if re.search(pattern, norm_text):
                    if len(norm_cand) > longest_match_len:
                        longest_match_len = len(norm_cand)
                        best_match = device

        return best_match

    def detect_action(self, text: str) -> Optional[str]:
        """
        تحديد الإجراء المطلوب: تشغيل (turn_on) أو إطفاء (turn_off)
        """
        norm_text = normalize_arabic_text(text)

        # التحقق من أفعال الإطفاء أولاً
        for verb in TURN_OFF_VERBS:
            norm_verb = normalize_arabic_text(verb)
            pattern = r'(^|\s)' + re.escape(norm_verb) + r'($|\s)'
            if re.search(pattern, norm_text):
                return "turn_off"

        # التحقق من أفعال التشغيل
        for verb in TURN_ON_VERBS:
            norm_verb = normalize_arabic_text(verb)
            pattern = r'(^|\s)' + re.escape(norm_verb) + r'($|\s)'
            if re.search(pattern, norm_text):
                return "turn_on"

        return None

    def execute_command(self, raw_input: str) -> CommandResult:
        """
        معالجة وتنفيذ الأمر الصوتي أو النصي الكامل وإرجاع النتيجة باللغة العربية
        """
        if not raw_input or not raw_input.strip():
            return CommandResult(
                success=False,
                response_message="أهلاً بك! تفضل، أنا عكوشي في خدمتك 🎙️",
                raw_command=raw_input
            )

        raw_command = raw_input.strip()
        command_body = self.strip_wake_word(raw_command)
        norm_body = normalize_arabic_text(command_body)

        # 1. فحص أمر إطفاء كل شيء
        for phrase in ALL_OFF_PHRASES:
            if normalize_arabic_text(phrase) in norm_body:
                count = self.device_manager.turn_all_off()
                msg = "تم إطفاء كل شيء في الغرفة 🔒"
                logger.info(f"Command executed: ALL_OFF | Raw: '{raw_command}' | Result: {msg}")
                return CommandResult(
                    success=True,
                    response_message=msg,
                    action="all_off",
                    raw_command=raw_command,
                    normalized_command=norm_body,
                    details={"affected_count": count}
                )

        # 2. فحص أمر تشغيل كل شيء
        for phrase in ALL_ON_PHRASES:
            if normalize_arabic_text(phrase) in norm_body:
                count = self.device_manager.turn_all_on()
                msg = "تم تشغيل جميع أجهزة الغرفة ⚡"
                logger.info(f"Command executed: ALL_ON | Raw: '{raw_command}' | Result: {msg}")
                return CommandResult(
                    success=True,
                    response_message=msg,
                    action="all_on",
                    raw_command=raw_command,
                    normalized_command=norm_body,
                    details={"affected_count": count}
                )

        # 3. فحص أمر حالة الغرفة
        for phrase in STATUS_PHRASES:
            if normalize_arabic_text(phrase) in norm_body:
                summary = self.device_manager.get_room_status_summary()
                logger.info(f"Command executed: STATUS | Raw: '{raw_command}'")
                return CommandResult(
                    success=True,
                    response_message=summary,
                    action="status",
                    raw_command=raw_command,
                    normalized_command=norm_body
                )

        # 4. البحث عن الجهاز المستهدف
        target_device = self.find_device(command_body)

        # 5. تحديد الإجراء (تشغيل / إطفاء)
        action = self.detect_action(command_body)

        # حالة: لم يتم التعرف على الجهاز
        if not target_device:
            error_msg = "ما فهمت الجهاز المقصود 🤔"
            logger.warning(f"Device unknown for command: '{raw_command}' | Normalized: '{norm_body}'")
            return CommandResult(
                success=False,
                response_message=error_msg,
                raw_command=raw_command,
                normalized_command=norm_body
            )

        # حالة: تم التعرف على الجهاز لكن لم يتم تحديد التشغيل أو الإطفاء
        if not action:
            error_msg = "فهمت الجهاز، لكن ما عرفت هل تريد تشغيله أو إطفاءه."
            logger.warning(f"Action ambiguous for device: '{target_device.name_ar}' | Command: '{raw_command}'")
            return CommandResult(
                success=False,
                response_message=error_msg,
                device_id=target_device.device_id,
                device_name=target_device.name_ar,
                raw_command=raw_command,
                normalized_command=norm_body
            )

        # 6. تنفيذ الأمر على الجهاز
        is_feminine = target_device.name_ar.endswith("ة") or target_device.name_ar.endswith("ه") or "مروحة" in target_device.name_ar
        
        if action == "turn_on":
            target_device.turn_on()
            verb_past = "اشتغلت" if is_feminine else "اشتغل"
            icon = "❄️" if target_device.device_type == "ac" else ("💨" if target_device.device_type == "fan" else "💡")
            response = f"{target_device.name_ar} {verb_past} {icon}✅"
        else: # turn_off
            target_device.turn_off()
            verb_past = "انطفت" if is_feminine else "انطفأ"
            icon = "❄️" if target_device.device_type == "ac" else ("💨" if target_device.device_type == "fan" else "💡")
            response = f"{target_device.name_ar} {verb_past} {icon}❌"

        logger.info(f"Command success: {target_device.name_ar} -> {action} | Result: {response}")

        return CommandResult(
            success=True,
            response_message=response,
            action=action,
            device_id=target_device.device_id,
            device_name=target_device.name_ar,
            raw_command=raw_command,
            normalized_command=norm_body
        )

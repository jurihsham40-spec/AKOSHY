"""
Akooshi (عكوشي) - Main Application Entry Point
نقطة الدخول الرئيسية لتشغيل المساعد الصوتي عكوشي V0.1
"""

import sys
import os

# ضبط ترميز الطرفية لدعم اللغة العربية والرموز التعبيرية على Windows
if sys.platform.startswith("win"):
    try:
        os.system("chcp 65001 > nul 2>&1")
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8")
        if hasattr(sys.stdin, "reconfigure"):
            sys.stdin.reconfigure(encoding="utf-8")
    except Exception:
        pass

from app.config import logger, DEVICES_CONFIG_PATH
from app.devices import DeviceManager
from app.commands import CommandEngine
from app.voice import VoiceAssistantEngine, KeyboardVoiceInput, ConsoleVoiceOutput


BANNER = r"""
╔════════════════════════════════════════════════════════════════════════════╗
║                                                                            ║
║         █████╗ ██╗  ██╗ ██████╗  ██████╗ ███████╗██╗  ██╗██╗               ║
║        ██╔══██╗██║ ██╔╝██╔═══██╗██╔═══██╗██╔════╝██║  ██║██║               ║
║        ███████║█████╔╝ ██║   ██║██║   ██║███████╗███████║██║               ║
║        ██╔══██║██╔═██╗ ██║   ██║██║   ██║╚════██║██╔══██║██║               ║
║        ██║  ██║██║  ██╗╚██████╔╝╚██████╔╝███████║██║  ██║██║               ║
║        ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝  ╚═════╝ ╚══════╝╚═╝  ╚═╝╚═╝               ║
║                                                                            ║
║                    AKOOSHI — عكوشي (الإصدار V0.1)                          ║
║             المساعد الصوتي الذكي للتحكم في الغرفة (Simulation)             ║
╚════════════════════════════════════════════════════════════════════════════╝
"""

HELP_TEXT = """
💡 أمثلة على الأوامر التي يمكنك تجربتها:
  • "يا عكوشي شغل النور الأول"   أو   "طفي النور الأول"
  • "يا عكوشي شغل النور الثاني"  أو   "طفي النور الثاني"
  • "يا عكوشي شغل المروحة"       أو   "طفي المروحة"
  • "يا عكوشي شغل المكيف"        أو   "طفي المكيف"
  • "يا عكوشي شغل نور الحمام"    أو   "طفي نور الحمام"
  • "يا عكوشي طفي كل شيء"        أو   "يا عكوشي شغل كل شيء"
  • "يا عكوشي حالة الغرفة"

⚙️ أوامر سريعة:
  • status    - عرض حالة جميع الأجهزة الحالية
  • devices   - عرض قائمة الأجهزة المسجلة
  • clear     - مسح الشاشة
  • help      - عرض هذه المساعدة
  • exit / خروج - إنهاء البرنامج
"""


def print_devices_table(device_manager: DeviceManager):
    """طباعة جدول أنيق بحالة الأجهزة"""
    print("\n" + "=" * 55)
    print(f"🏠 حالة الأجهزة في: {device_manager.room_name}")
    print("=" * 55)
    for dev in device_manager.get_all_devices():
        icon = "💡" if "light" in dev.device_type else ("💨" if dev.device_type == "fan" else "❄️")
        status_icon = "🟢" if dev.is_on() else "⚪"
        print(f" {status_icon} {icon} {dev.name_ar:<16} | الحالة: {dev.get_status_ar():<8} ({'ON' if dev.is_on() else 'OFF'})")
    print("=" * 55 + "\n")


def main():
    """الدالة الرئيسية لتشغيل المساعد الذكي عكوشي"""
    # تهيئة الأجهزة ومحرك الأوامر
    try:
        device_manager = DeviceManager(use_simulation=True)
        command_engine = CommandEngine(device_manager=device_manager)
        assistant = VoiceAssistantEngine(
            command_engine=command_engine,
            voice_input=KeyboardVoiceInput(),
            voice_output=ConsoleVoiceOutput()
        )
    except Exception as e:
        print(f"❌ خطأ أثناء تهيئة النظام: {e}")
        logger.exception("Initialization failed")
        sys.exit(1)

    # في حال تم تمرير أمر مباشرة عبر سطر الأوامر (e.g. python main.py "شغل النور")
    if len(sys.argv) > 1:
        cli_command = " ".join(sys.argv[1:])
        assistant.process_next_command(custom_input=cli_command)
        sys.exit(0)

    # عرض الترحيب والواجهة التفاعلية
    print(BANNER)
    print(HELP_TEXT)
    print_devices_table(device_manager)
    print("جاهز لاستقبال أوامرك. اكتب الأمر واضغط Enter:\n")

    # حلقة الاستقبال التفاعلية (Interactive Loop)
    while True:
        try:
            user_input = input("عكوشي ❯ ").strip()
            
            if not user_input:
                continue

            # أوامر النظام الخاصة
            lower_input = user_input.lower()
            if lower_input in ["exit", "quit", "q", "خروج", "مع السلامة"]:
                print("\n👋 مع السلامة! عكوشي في أمان الله.\n")
                break
            elif lower_input in ["clear", "cls", "مسح"]:
                os.system("cls" if os.name == "nt" else "clear")
                print(BANNER)
                continue
            elif lower_input in ["help", "مساعدة", "تعليمات", "?"]:
                print(HELP_TEXT)
                continue
            elif lower_input in ["devices", "الأجهزة", "الاجهزة", "وضع"]:
                print_devices_table(device_manager)
                continue

            # معالجة الأمر عبر محرك عكوشي
            assistant.process_next_command(custom_input=user_input)

        except (KeyboardInterrupt, EOFError):
            print("\n\n👋 تم إنهاء البرنامج. مع السلامة!")
            break
        except Exception as err:
            print(f"\n⚠️ حدث خطأ أثناء المعالجة: {err}\n")
            logger.exception("Error in main loop")


if __name__ == "__main__":
    main()

"""
Akooshi (عكوشي) - Voice Input & Output Architecture
هيكل معالجة الصوت المفتوح للتوسع (STT, TTS, Wake Word)
"""

import sys
from abc import ABC, abstractmethod
from typing import Optional
from app.commands import CommandEngine, CommandResult
from app.config import logger


class VoiceInput(ABC):
    """
    الواجهة البرمجية الموحدة لاستقبال المدخلات الصوتية والنصية.
    تتيح استبدال لوحة المفاتيح بميكروفون (Speech Recognition) في الإصدارات القادمة.
    """

    @abstractmethod
    def listen(self, prompt: str = "عكوشي ❯ ") -> Optional[str]:
        """الاستماع للأمر الصوتي أو قراءة النص من المستخدم"""
        pass


class KeyboardVoiceInput(VoiceInput):
    """مدخلات لوحة المفاتيح للإصدار V0.1 (Simulation Mode)"""

    def listen(self, prompt: str = "عكوشي ❯ ") -> Optional[str]:
        try:
            user_input = input(prompt)
            return user_input.strip()
        except (KeyboardInterrupt, EOFError):
            return None


class MicrophoneVoiceInput(VoiceInput):
    """
    هيكل مدخلات الميكروفون الحقيقي للإصدارات القادمة.
    يمكن تفعيله بربط SpeechRecognition أو Whisper أو Vosk.
    """

    def __init__(self, language: str = "ar-SA"):
        self.language = language

    def listen(self, prompt: str = "عكوشي يستمع 🎙️ ") -> Optional[str]:
        # TODO: تفعيل مكتبة SpeechRecognition أو Vosk بدون تعديل باقي النظام
        print(prompt)
        logger.info("[STT] Listening for audio stream...")
        return None


class VoiceOutput(ABC):
    """
    الواجهة البرمجية الموحدة للردود الصوتية والنصية (Text-to-Speech).
    """

    @abstractmethod
    def speak(self, text: str) -> None:
        """نطق الرد صوتياً أو طباعته على الشاشة"""
        pass


class ConsoleVoiceOutput(VoiceOutput):
    """مخرجات الشاشة النصية للإصدار V0.1 مع تنسيق ملون وجميل"""

    def speak(self, text: str) -> None:
        print(f"\n📢 {text}\n")


class SystemTTSVoiceOutput(VoiceOutput):
    """
    هيكل تحويل النص إلى صوت (TTS) للإصدارات القادمة.
    يدعم pyttsx3 أو Edge-TTS أو Google TTS بدون كسر التوافقية.
    """

    def __init__(self, voice_name: Optional[str] = None):
        self.voice_name = voice_name

    def speak(self, text: str) -> None:
        # طباعة الرد أولاً
        print(f"\n📢 {text}\n")
        # TODO: تشغيل محرك النطق pyttsx3.init().say(text)
        logger.info(f"[TTS] Synthesized speech for: '{text}'")


class VoiceAssistantEngine:
    """
    المحرك المنسق الرئيسي للمساعد الصوتي عكوشي:
    يربط بين استقبال الصوت (VoiceInput) -> تحليل الأمر (CommandEngine) -> نطق الرد (VoiceOutput)
    """

    def __init__(
        self,
        command_engine: CommandEngine,
        voice_input: Optional[VoiceInput] = None,
        voice_output: Optional[VoiceOutput] = None
    ):
        self.command_engine = command_engine
        self.voice_input = voice_input or KeyboardVoiceInput()
        self.voice_output = voice_output or ConsoleVoiceOutput()

    def process_next_command(self, custom_input: Optional[str] = None) -> Optional[CommandResult]:
        """معالجة أمر واحد (سواء تم تمريره مباشرة أو تم الاستماع له)"""
        raw_text = custom_input
        if raw_text is None:
            raw_text = self.voice_input.listen()
            
        if raw_text is None:
            return None

        if not raw_text.strip():
            return None

        # تحليل وتنفيذ الأمر
        result = self.command_engine.execute_command(raw_text)
        
        # الرد على المستخدم
        self.voice_output.speak(result.response_message)
        
        return result

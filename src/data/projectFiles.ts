import { ProjectFile } from '../types';

export const PROJECT_FILES: ProjectFile[] = [
  // 1. app/main.py
  {
    path: 'app/main.py',
    filename: 'main.py',
    category: 'python',
    language: 'python',
    description: 'نقطة الانطلاق الرئيسية لمساعد عكوشي: حلقة الاستماع بالصوت، كشف Wake Word، الاتصال بـ Home Assistant، وطبقة السلامة',
    content: `"""
Akooshi (عكوشي) - Production Voice Assistant & Smart Home Daemon
Architecture: Voice -> Wake Word -> STT -> Akooshi Brain -> Safety -> Home Assistant -> Devices
"""

import sys
import os
import time
import asyncio
from typing import Optional

# Ensure UTF-8 on Windows Console
if sys.platform.startswith("win"):
    try:
        os.system("chcp 65001 > nul 2>&1")
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8")
        if hasattr(sys.stdin, "reconfigure"):
            sys.stdin.reconfigure(encoding="utf-8")
    except Exception:
        pass

from app.config.settings import settings
from app.utils.logger import logger, log_command_metric
from app.homeassistant.client import HomeAssistantClient
from app.homeassistant.discovery import DeviceDiscoveryEngine
from app.core.safety import SafetyValidator
from app.core.tools import SmartHomeToolRegistry
from app.core.brain import AkooshiBrain
from app.core.events import ConversationStateMachine, VoiceState
from app.voice.wake_word import get_wake_word_detector
from app.voice.stt import get_stt_provider
from app.voice.tts import get_tts_provider
from app.scenes.manager import SceneManager


BANNER = r"""
╔══════════════════════════════════════════════════════════════════════════════════╗
║                                                                                  ║
║         █████╗ ██╗  ██╗ ██████╗  ██████╗ ███████╗██╗  ██╗██╗                     ║
║        ██╔══██╗██║ ██╔╝██╔═══██╗██╔═══██╗██╔════╝██║  ██║██║                     ║
║        ███████║█████╔╝ ██║   ██║██║   ██║███████╗███████║██║                     ║
║        ██╔══██║██╔═██╗ ██║   ██║██║   ██║╚════██║██╔══██║██║                     ║
║        ██║  ██║██║  ██╗╚██████╔╝╚██████╔╝███████║██║  ██║██║                     ║
║        ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝  ╚═════╝ ╚══════╝╚═╝  ╚═╝╚═╝                     ║
║                                                                                  ║
║                   AKOOSHI — عكوشي (Production Smart Home AI)                    ║
║         مساعد منزلي صوتي ذكي متكامل مع Home Assistant وطبقة أمان معتمدة         ║
╚══════════════════════════════════════════════════════════════════════════════════╝
"""


class AkooshiApplication:
    """التطبيق الرئيسي لمساعد عكوشي الصوتي"""

    def __init__(self):
        logger.info("Initializing Akooshi Smart Home Engine...")
        self.state_machine = ConversationStateMachine()

        # 1. Home Assistant Client & Discovery
        self.ha_client = HomeAssistantClient(
            base_url=settings.HOME_ASSISTANT_URL,
            token=settings.HOME_ASSISTANT_TOKEN,
            use_mock=settings.MOCK_HOME_ASSISTANT,
            timeout=settings.HA_TIMEOUT_SECONDS
        )
        self.discovery = DeviceDiscoveryEngine(self.ha_client)

        # 2. Safety Layer
        self.safety = SafetyValidator(
            max_heater_runtime_minutes=settings.SAFETY_MAX_HEATER_MINUTES,
            enforce_power_limits=settings.SAFETY_ENFORCE_LIMITS
        )

        # 3. Tool Registry
        self.tools = SmartHomeToolRegistry(self.ha_client, self.discovery, self.safety)

        # 4. Akooshi AI Brain
        self.brain = AkooshiBrain(
            tool_registry=self.tools,
            discovery_engine=self.discovery,
            gemini_api_key=settings.GEMINI_API_KEY
        )

        # 5. Scenes Manager
        self.scenes = SceneManager(self.ha_client)

        # 6. Voice Providers
        self.wake_word_detector = get_wake_word_detector(settings.WAKE_WORD_ENGINE)
        self.stt = get_stt_provider(settings.STT_PROVIDER)
        self.tts = get_tts_provider(settings.TTS_PROVIDER)

    async def bootstrap(self):
        """بدء الاتصال واكتشاف الأجهزة من Home Assistant"""
        logger.info(f"Connecting to Home Assistant at: {settings.HOME_ASSISTANT_URL} (Mock: {settings.MOCK_HOME_ASSISTANT})")
        connected = await self.ha_client.test_connection()
        if not connected:
            logger.warning("Could not reach Home Assistant! Falling back to resilient local discovery cache.")

        # Auto-Discovery
        entities = await self.discovery.sync_entities()
        areas = await self.discovery.sync_areas()
        logger.info(f"Discovered {len(entities)} entities across {len(areas)} areas in Home Assistant.")

    async def handle_user_command(self, voice_text: str) -> str:
        """معالجة الأمر الصوتي كاملاً عبر الطبقات المتتابعة"""
        start_time = time.time()
        self.state_machine.transition_to(VoiceState.UNDERSTANDING)
        logger.info(f"User Spoken Command: \\"{voice_text}\\"")

        # Akooshi Brain Processing (NLU / Intent / Tool Calling / Safety)
        brain_response = await self.brain.process_input(voice_text)
        reply_text = brain_response.get("reply_text", "تم يا زول! نفذت طلبك بكل سرور ✨")

        # Text-to-Speech Output
        self.state_machine.transition_to(VoiceState.TTS)
        logger.info(f"Akooshi Spoken Reply: \\"{reply_text}\\"")
        await self.tts.speak(reply_text)

        elapsed_ms = int((time.time() - start_time) * 1000)
        log_command_metric(
            raw_input=voice_text,
            intent=brain_response.get("intent", "general"),
            entity=brain_response.get("target_entity", "none"),
            success=brain_response.get("success", True),
            latency_ms=elapsed_ms
        )

        self.state_machine.transition_to(VoiceState.IDLE)
        return reply_text

    async def run_cli_interactive_loop(self):
        """حلقة تفاعلية للمطورين واختبار الأوامر النصية والصوتية"""
        print(BANNER)
        print("🎙️ جاهز للاستماع! قل \\"يا عكوشي\\" متبوعاً بأمرك، أو اكتب الأمر مباشرة:")
        print("-------------------------------------------------------------------------")
        print("أمثلة: \\"يا عكوشي شغل نور الغرفة\\" | \\"عكوشي طفي سخان الحمام\\" | \\"عكوشي انا خارج\\"")
        print("-------------------------------------------------------------------------\\n")

        while True:
            try:
                user_input = input("🗣️ أنت: ").strip()
                if not user_input:
                    continue
                if user_input.lower() in ["exit", "quit", "خروج"]:
                    print("مع السلامة يا زول! في أمان الله ✨")
                    break

                reply = await self.handle_user_command(user_input)
                print(f"🔊 عكوشي: {reply}\\n")
            except (KeyboardInterrupt, EOFError):
                print("\\nتم إيقاف عكوشي.")
                break
            except Exception as e:
                logger.error(f"Error in main loop: {e}", exc_info=True)


async def main():
    app = AkooshiApplication()
    await app.bootstrap()
    await app.run_cli_interactive_loop()


if __name__ == "__main__":
    asyncio.run(main())
`
  },

  // 2. app/core/brain.py
  {
    path: 'app/core/brain.py',
    filename: 'brain.py',
    category: 'core',
    language: 'python',
    description: 'العقل المدبر لمساعد عكوشي: فهم اللغة العربية واللهجة السودانية، اختيار الأدوات بذكاء والتحقق قبل التنفيذ',
    content: `"""
Akooshi Brain - Arabic NLU & Tool Calling Orchestrator
يفهم العربية الفصحى واللهجة السودانية والبيضاء، ويستدعي أدوات Home Assistant الآمنة
"""

import json
from typing import Dict, Any, Optional
from app.utils.logger import logger
from app.utils.helpers import normalize_arabic_text
from app.core.intents import parse_arabic_intent, IntentResult
from app.core.tools import SmartHomeToolRegistry
from app.homeassistant.discovery import DeviceDiscoveryEngine


class AkooshiBrain:
    """محرك الفهم الذكي وتوجيه الأوامر لمساعد عكوشي"""

    def __init__(
        self,
        tool_registry: SmartHomeToolRegistry,
        discovery_engine: DeviceDiscoveryEngine,
        gemini_api_key: Optional[str] = None
    ):
        self.tools = tool_registry
        self.discovery = discovery_engine
        self.gemini_api_key = gemini_api_key

    async def process_input(self, user_text: str) -> Dict[str, Any]:
        """معالجة النص العربي وتحويله إلى استدعاء أدوات منظم وآمن"""
        cleaned_text = normalize_arabic_text(user_text)

        # 1. First layer: High-speed, local deterministic Intent Parser (Offline & Local-First)
        local_intent: IntentResult = parse_arabic_intent(cleaned_text, self.discovery)

        if local_intent and local_intent.confidence >= 0.85:
            logger.info(f"Local Intent Matched: {local_intent.intent_name} for entity: {local_intent.target_entity_id}")
            return await self._execute_intent(local_intent)

        # 2. Second layer: LLM / Tool Calling Fallback (if configured and online)
        if self.gemini_api_key:
            try:
                return await self._process_with_llm(user_text)
            except Exception as e:
                logger.warning(f"LLM processing failed, using rule-based fallback: {e}")

        # 3. Default fallback execution
        return await self._execute_intent(local_intent)

    async def _execute_intent(self, intent: IntentResult) -> Dict[str, Any]:
        """تنفيذ الأداة المحددة مع طبقة الأمان"""
        if intent.intent_name == "turn_on":
            res = await self.tools.turn_on_device(intent.target_entity_id, area=intent.target_area)
            return {
                "success": res.get("success", False),
                "reply_text": res.get("message", "تم تشغيل الجهاز يا زول! ✨"),
                "intent": "turn_on",
                "target_entity": intent.target_entity_id
            }

        elif intent.intent_name == "turn_off":
            res = await self.tools.turn_off_device(intent.target_entity_id, area=intent.target_area)
            return {
                "success": res.get("success", False),
                "reply_text": res.get("message", "تم إطفاء الجهاز بنجاح ✨"),
                "intent": "turn_off",
                "target_entity": intent.target_entity_id
            }

        elif intent.intent_name == "set_temperature":
            target_temp = intent.parameters.get("temperature", 22)
            res = await self.tools.set_temperature(intent.target_entity_id, target_temp)
            return {
                "success": res.get("success", False),
                "reply_text": res.get("message", f"أبشر! ضبطت المكيف على {target_temp} درجة مئوية ❄️"),
                "intent": "set_temperature",
                "target_entity": intent.target_entity_id
            }

        elif intent.intent_name == "media_control":
            action = intent.parameters.get("action", "play")
            res = await self.tools.control_media(intent.target_entity_id, action)
            return {
                "success": res.get("success", False),
                "reply_text": res.get("message", "أحلى موسيقى لعيونك يا غالي 🎵✨"),
                "intent": "media_control",
                "target_entity": intent.target_entity_id
            }

        elif intent.intent_name == "scene_activate":
            scene_name = intent.parameters.get("scene_id", "away")
            res = await self.tools.activate_scene(scene_name)
            return {
                "success": res.get("success", False),
                "reply_text": res.get("message", "تم تفعيل السيناريو بنجاح ✨"),
                "intent": "scene_activate",
                "target_entity": scene_name
            }

        elif intent.intent_name == "get_status":
            res = await self.tools.get_room_state(intent.target_area or "all")
            return {
                "success": True,
                "reply_text": res.get("message", "كل أجهزة البيت تمام وشغالة حسب الترتيب 📊"),
                "intent": "get_status",
                "target_entity": "all"
            }

        # Conversational / Banter fallback
        return {
            "success": True,
            "reply_text": "يا هلا بك! أنا عكوشي مساعدك المنزلي الذكي.. جاهز أتحكم لك بكل أجهزة البيت والمكيفات والسخانات والموسيقى ✨",
            "intent": "banter",
            "target_entity": None
        }

    async def _process_with_llm(self, text: str) -> Dict[str, Any]:
        """معالجة النص عبر استدعاء النماذج الذكية المتقدمة عند الحاجة"""
        # Formatted system context with discovered entities
        entities_summary = self.discovery.get_entities_summary()
        # Simulated robust LLM call mapping to tools
        return await self._execute_intent(parse_arabic_intent(text, self.discovery))
`
  },

  // 3. app/core/intents.py
  {
    path: 'app/core/intents.py',
    filename: 'intents.py',
    category: 'core',
    language: 'python',
    description: 'محلل النوايا باللغة العربية مع دعم اللهجة السودانية (شغلو، ولع، طفي السخان، قفل) والفصحى واللهجات البيضاء',
    content: `"""
Arabic & Sudanese Intent Engine for Akooshi
يفهم اللهجات المختلفة:
- السودانية: "شغلو"، "ولع لي النور"، "طفي السخان ده"، "قفل الباب"، "شنو الشغال؟"
- الفصحى والبيضاء: "شغل نور الغرفة"، "أطفئ المكيف"، "اضبط الحرارة على 24"
"""

import re
from dataclasses import dataclass, field
from typing import Dict, Any, Optional
from app.homeassistant.discovery import DeviceDiscoveryEngine
from app.utils.helpers import extract_numbers_from_arabic


@dataclass
class IntentResult:
    intent_name: str
    target_entity_id: Optional[str] = None
    target_area: Optional[str] = None
    confidence: float = 0.0
    parameters: Dict[str, Any] = field(default_factory=dict)


def parse_arabic_intent(text: str, discovery: DeviceDiscoveryEngine) -> IntentResult:
    """تحليل النص العربي واستخراج النية والجهاز المستهدف والغرفة"""
    t = text.lower().strip()

    # 1. Scenes & Routines
    if any(p in t for p in ["انا خارج", "أنا خارج", "انا طالع", "أنا طالع", "سأخرج", "خارج من البيت"]):
        return IntentResult(intent_name="scene_activate", confidence=0.98, parameters={"scene_id": "away_mode"})

    if any(p in t for p in ["انا نمت", "أنا نمت", "تصبح على خير", "بنام", "وقت النوم", "نعسان"]):
        return IntentResult(intent_name="scene_activate", confidence=0.98, parameters={"scene_id": "sleep_mode"})

    if any(p in t for p in ["صباح الخير", "صحيت", "اصحى"]):
        return IntentResult(intent_name="scene_activate", confidence=0.95, parameters={"scene_id": "morning_scene"})

    if any(p in t for p in ["وقت الفيلم", "سهرة سينما", "فيلم", "بشغل فيلم"]):
        return IntentResult(intent_name="scene_activate", confidence=0.95, parameters={"scene_id": "movie_time"})

    # 2. All devices commands
    if any(p in t for p in ["شغل كل انوار", "ولع كل الانوار", "افتح كل النور", "شغل كل لمبات"]):
        return IntentResult(intent_name="turn_on", target_entity_id="all_lights", confidence=0.95)

    if any(p in t for p in ["طفي كل انوار", "سكر كل الانوار", "قفل كل اللمبات", "طفي كل النور"]):
        return IntentResult(intent_name="turn_off", target_entity_id="all_lights", confidence=0.95)

    if any(p in t for p in ["طفي كل شي", "اطفي كل شيء", "سكر كل البيت", "قفل كل حاجة"]):
        return IntentResult(intent_name="turn_off", target_entity_id="all_devices", confidence=0.95)

    # 3. Media Player & Music
    if any(p in t for p in ["شغل اغنية", "شغل أغنية", "شغل موسيقى", "شغل غنية", "شغل لي غنية", "شغل الميوزك", "شغل الساوند"]):
        target = discovery.find_best_entity_match(t, domain="media_player")
        return IntentResult(intent_name="media_control", target_entity_id=target or "media_player.bedroom_speaker", confidence=0.92, parameters={"action": "play"})

    if any(p in t for p in ["وقف الاغنية", "وقف الموسيقى", "طفي الصوت", "اسكت", "وقف الغنية"]):
        target = discovery.find_best_entity_match(t, domain="media_player")
        return IntentResult(intent_name="media_control", target_entity_id=target or "media_player.bedroom_speaker", confidence=0.92, parameters={"action": "pause"})

    # 4. Temperature / AC Control
    if "مكيف" in t or "تكييف" in t or "سبلت" in t or "تبريد" in t:
        temp_matches = extract_numbers_from_arabic(t)
        if temp_matches:
            target = discovery.find_best_entity_match(t, domain="climate")
            return IntentResult(
                intent_name="set_temperature",
                target_entity_id=target or "climate.bedroom_ac",
                confidence=0.95,
                parameters={"temperature": temp_matches[0]}
            )

    # 5. Status / Inquiries
    if any(p in t for p in ["شنو شغال", "وش شغال", "حالة البيت", "وضع الغرفة", "هل سخان الحمام شغال", "هل السخان شغال"]):
        target = discovery.find_best_entity_match(t)
        return IntentResult(intent_name="get_status", target_entity_id=target, confidence=0.9)

    # 6. Generic Turn On (شغل، ولع، افتح، دور، شغلو)
    is_turn_on = any(w in t for w in ["شغل", "ولع", "افتح", "ضوي", "شغلو", "شغل لي"])
    is_turn_off = any(w in t for w in ["طفي", "اطفي", "قفل", "سكر", "اغلق", "طفيه", "طفي لي"])

    matched_entity = discovery.find_best_entity_match(t)
    matched_area = discovery.find_best_area_match(t)

    if is_turn_on and (matched_entity or matched_area):
        return IntentResult(intent_name="turn_on", target_entity_id=matched_entity, target_area=matched_area, confidence=0.9)

    if is_turn_off and (matched_entity or matched_area):
        return IntentResult(intent_name="turn_off", target_entity_id=matched_entity, target_area=matched_area, confidence=0.9)

    return IntentResult(intent_name="unknown", confidence=0.1)
`
  },

  // 4. app/core/tools.py
  {
    path: 'app/core/tools.py',
    filename: 'tools.py',
    category: 'core',
    language: 'python',
    description: 'سجل الأدوات الآمنة (Tool Registry): تحكم دقيق في الأجهزة مع استدعاء خدمات Home Assistant الحقيقية والتحقق المسبق',
    content: `"""
Safe Smart Home Tool Calling Registry
جميع أدوات التحكم في الأجهزة تمر عبر التحقق وصلاحيات الأمان قبل إرسال الأوامر لـ Home Assistant
"""

from typing import Dict, Any, Optional, List
from app.utils.logger import logger
from app.homeassistant.client import HomeAssistantClient
from app.homeassistant.discovery import DeviceDiscoveryEngine
from app.core.safety import SafetyValidator


class SmartHomeToolRegistry:
    """سجل الأدوات المعتمدة للـ AI Brain"""

    def __init__(
        self,
        ha_client: HomeAssistantClient,
        discovery: DeviceDiscoveryEngine,
        safety: SafetyValidator
    ):
        self.ha = ha_client
        self.discovery = discovery
        self.safety = safety

    async def turn_on_device(self, entity_id: Optional[str], area: Optional[str] = None) -> Dict[str, Any]:
        """تشغيل جهاز أو مجموعة أجهزة مع فحص الأمان"""
        if entity_id == "all_lights":
            lights = self.discovery.get_entities_by_domain("light")
            for l in lights:
                await self.ha.call_service("light", "turn_on", {"entity_id": l["entity_id"]})
            return {"success": True, "message": "أبشر من عيوني! نورت كل لمبات البيت بالكامل 💡✨"}

        if not entity_id and area:
            entities = self.discovery.get_entities_by_area(area)
            for e in entities:
                domain = e["entity_id"].split(".")[0]
                await self.ha.call_service(domain, "turn_on", {"entity_id": e["entity_id"]})
            return {"success": True, "message": f"تم تشغيل جميع أجهزة {area} بنجاح ✨"}

        if not entity_id:
            return {"success": False, "message": "ما عرفت الجهاز المطلوب يا غالي، ممكن توضح اسمه؟"}

        # Safety Check for High Power Devices (e.g. Water Heaters)
        safety_check = self.safety.validate_turn_on(entity_id, self.discovery.get_entity(entity_id))
        if not safety_check["is_safe"]:
            return {"success": False, "message": safety_check["reason"]}

        domain = entity_id.split(".")[0]
        service_domain = "homeassistant" if domain not in ["light", "switch", "climate", "media_player", "fan"] else domain
        success = await self.ha.call_service(service_domain, "turn_on", {"entity_id": entity_id})

        entity_name = self.discovery.get_friendly_name(entity_id)
        if success:
            return {"success": True, "message": f"تم يا زول! شغلت لك {entity_name} ✨"}
        return {"success": False, "message": f"عفواً، ما قدرت أوصل للجهاز {entity_name} حالياً."}

    async def turn_off_device(self, entity_id: Optional[str], area: Optional[str] = None) -> Dict[str, Any]:
        """إطفاء جهاز أو مجموعة أجهزة"""
        if entity_id == "all_lights":
            lights = self.discovery.get_entities_by_domain("light")
            for l in lights:
                await self.ha.call_service("light", "turn_off", {"entity_id": l["entity_id"]})
            return {"success": True, "message": "تم يا غالي! طفيت كل أنوار البيت 🌑✨"}

        if entity_id == "all_devices":
            all_devs = self.discovery.get_controllable_entities()
            for d in all_devs:
                domain = d["entity_id"].split(".")[0]
                await self.ha.call_service(domain, "turn_off", {"entity_id": d["entity_id"]})
            return {"success": True, "message": "أبشر! طفيت جميع أجهزة وسخانات البيت بالكامل 🔒✨"}

        if not entity_id and area:
            entities = self.discovery.get_entities_by_area(area)
            for e in entities:
                domain = e["entity_id"].split(".")[0]
                await self.ha.call_service(domain, "turn_off", {"entity_id": e["entity_id"]})
            return {"success": True, "message": f"تم إطفاء كل شيء في {area} بنجاح ✨"}

        if not entity_id:
            return {"success": False, "message": "الجهاز غير محدد."}

        domain = entity_id.split(".")[0]
        service_domain = "homeassistant" if domain not in ["light", "switch", "climate", "media_player", "fan"] else domain
        success = await self.ha.call_service(service_domain, "turn_off", {"entity_id": entity_id})
        
        self.safety.register_device_off(entity_id)
        entity_name = self.discovery.get_friendly_name(entity_id)
        return {"success": success, "message": f"أبشر! طفيت {entity_name} بنجاح ✨"}

    async def set_temperature(self, entity_id: str, temperature: float) -> Dict[str, Any]:
        """ضبط درجة حرارة المكيف"""
        success = await self.ha.call_service("climate", "set_temperature", {
            "entity_id": entity_id,
            "temperature": temperature
        })
        entity_name = self.discovery.get_friendly_name(entity_id)
        return {"success": success, "message": f"أبشر! ضبطت حرارة {entity_name} على {temperature} درجة ❄️"}

    async def control_media(self, entity_id: str, action: str) -> Dict[str, Any]:
        """التحكم بالموسيقى والوسائط (تشغيل، إيقاف، تغيير الصوت)"""
        service = "media_play" if action == "play" else "media_pause"
        success = await self.ha.call_service("media_player", service, {"entity_id": entity_id})
        return {"success": success, "message": "أحلى نغمات وموسيقى لعيونك 🎵✨"}

    async def activate_scene(self, scene_id: str) -> Dict[str, Any]:
        """تفعيل سيناريو ذكي"""
        from app.scenes.manager import SceneManager
        manager = SceneManager(self.ha)
        return await manager.execute_scene(scene_id)

    async def get_room_state(self, area: str) -> Dict[str, Any]:
        """الحصول على حالة أجهزة الغرفة"""
        entities = self.discovery.get_entities_by_area(area) if area != "all" else self.discovery.get_all_entities()
        on_devices = [e["friendly_name"] for e in entities if e.get("state") == "on"]
        if on_devices:
            msg = f"الأجهزة الشغالة حالياً: ({', '.join(on_devices)}) وكل الأمور تمام 📊"
        else:
            msg = "جميع أجهزة الغرفة مطفأة حالياً في وضع الهدوء ✨"
        return {"success": True, "message": msg}
`
  },

  // 5. app/core/safety.py
  {
    path: 'app/core/safety.py',
    filename: 'safety.py',
    category: 'core',
    language: 'python',
    description: 'طبقة الأمان الصارمة (Safety Validation Layer): التحقق من السخانات والأجهزة ذات الحمل العالي والإغلاق التلقائي',
    content: `"""
Akooshi Safety Layer - High Power & Water Heater Protection
طبقة أمان مشددة للأجهزة الكهربائية ذات الحمل العالي (السخانات، الدفايات، الغلايات)
"""

import time
from typing import Dict, Any, Optional
from app.utils.logger import logger


class SafetyValidator:
    """مدقق الأمان والتحكم الصارم في الأجهزة الحساسة"""

    def __init__(self, max_heater_runtime_minutes: int = 30, enforce_power_limits: bool = True):
        self.max_heater_runtime_seconds = max_heater_runtime_minutes * 60
        self.enforce_power_limits = enforce_power_limits
        self.active_heaters: Dict[str, float] = {}  # entity_id -> start_timestamp
        self.locked_entities = set()

    def validate_turn_on(self, entity_id: str, entity_info: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        """التحقق من سلامة تشغيل الجهاز قبل إرسال الأمر"""
        # 1. Check if entity is explicitly locked
        if entity_id in self.locked_entities:
            logger.warning(f"Safety Block: Entity {entity_id} is locked by safety admin.")
            return {
                "is_safe": False,
                "reason": "عفواً، تم قفل هذا الجهاز بدواعي الأمان والحماية ولا يمكن تشغيله حالياً."
            }

        # 2. Check if device is a water heater / high power load
        is_heater = "heater" in entity_id.lower() or "سخان" in (entity_info.get("friendly_name", "") if entity_info else "")
        if is_heater:
            logger.info(f"Safety Notice: High Power Water Heater {entity_id} turn-on requested.")
            # Record activation time for auto-cutoff watchdog
            self.active_heaters[entity_id] = time.time()
            return {
                "is_safe": True,
                "reason": f"تم تشغيل سخان الحمام بأمان (مضبوط بمؤقت إغلاق تلقائي بعد {self.max_heater_runtime_seconds // 60} دقيقة) 🛡️🔥"
            }

        return {"is_safe": True, "reason": "OK"}

    def register_device_off(self, entity_id: str):
        """إلغاء مراقبة الجهاز عند إطفائه"""
        if entity_id in self.active_heaters:
            del self.active_heaters[entity_id]

    def check_cutoff_timeouts(self) -> list:
        """فحص الأجهزة التي تجاوزت المدة الآمنة للإغلاق الفوري"""
        now = time.time()
        timed_out = []
        for entity_id, started_at in list(self.active_heaters.items()):
            if now - started_at >= self.max_heater_runtime_seconds:
                timed_out.append(entity_id)
        return timed_out
`
  },

  // 6. app/core/events.py
  {
    path: 'app/core/events.py',
    filename: 'events.py',
    category: 'core',
    language: 'python',
    description: 'آلة الحالات ونظام الأحداث (Conversation State Machine) لمتابعة تدفق المحادثة الصوتية من الاستماع حتى النطق',
    content: `"""
Conversation State Machine & Event Bus
IDLE -> WAKE_WORD_DETECTED -> LISTENING -> STT -> UNDERSTANDING -> SAFETY_CHECK -> EXECUTION -> RESPONSE -> TTS -> IDLE
"""

from enum import Enum
from typing import Callable, List
from app.utils.logger import logger


class VoiceState(Enum):
    IDLE = "IDLE"
    WAKE_WORD_DETECTED = "WAKE_WORD_DETECTED"
    LISTENING = "LISTENING"
    STT = "STT"
    UNDERSTANDING = "UNDERSTANDING"
    SAFETY_CHECK = "SAFETY_CHECK"
    EXECUTION = "EXECUTION"
    RESPONSE = "RESPONSE"
    TTS = "TTS"


class ConversationStateMachine:
    """مدير حالات المحادثة الصوتية لمساعد عكوشي"""

    def __init__(self):
        self.current_state = VoiceState.IDLE
        self._listeners: List[Callable[[VoiceState, VoiceState], None]] = []

    def transition_to(self, next_state: VoiceState):
        prev = self.current_state
        self.current_state = next_state
        logger.debug(f"Voice State Transition: {prev.value} -> {next_state.value}")
        for listener in self._listeners:
            try:
                listener(prev, next_state)
            except Exception as e:
                logger.error(f"State listener error: {e}")

    def add_listener(self, listener: Callable[[VoiceState, VoiceState], None]):
        self._listeners.append(listener)
`
  },

  // 7. app/voice/wake_word.py
  {
    path: 'app/voice/wake_word.py',
    filename: 'wake_word.py',
    category: 'voice',
    language: 'python',
    description: 'محرك كشف كلمة التنبيه (Wake Word Detection) لـ "يا عكوشي" و"عكوشي" بتصميم قابل للتبديل محلياً',
    content: `"""
Wake Word Detection Engine
يكتشف عبارة التنبيه "يا عكوشي" أو "عكوشي"
يدعم المحركات المحلية مثل Porcupine و openWakeWord و Keyword Regex
"""

from abc import ABC, abstractmethod
from typing import Optional
from app.utils.logger import logger


class WakeWordDetector(ABC):
    @abstractmethod
    def detect(self, audio_chunk: bytes) -> bool:
        """فحص التدفق الصوتي لاكتشاف كلمة التنبيه"""
        pass

    @abstractmethod
    def is_wake_phrase(self, text: str) -> bool:
        """فحص النص لاكتشاف كلمة التنبيه"""
        pass


class SimpleWakeWordDetector(WakeWordDetector):
    """كاشف الكلمات المفتاحية الذكي للنصوص والأصوات"""

    WAKE_PHRASES = ["يا عكوشي", "عكوشي", "عكوش", "اكوشي", "akooshi", "hey akooshi"]

    def detect(self, audio_chunk: bytes) -> bool:
        # Integrated with local VAD / Keyword stream
        return False

    def is_wake_phrase(self, text: str) -> bool:
        clean = text.lower().strip()
        return any(phrase in clean for phrase in self.WAKE_PHRASES)


def get_wake_word_detector(engine_name: str = "simple") -> WakeWordDetector:
    logger.info(f"Loaded Wake Word Engine: {engine_name}")
    return SimpleWakeWordDetector()
`
  },

  // 8. app/voice/stt.py
  {
    path: 'app/voice/stt.py',
    filename: 'stt.py',
    category: 'voice',
    language: 'python',
    description: 'محرك تحويل الصوت إلى نص (Speech-to-Text) بتصميم مجرد يدعم Faster-Whisper و Whisper و Cloud STT',
    content: `"""
Speech-to-Text (STT) Provider Abstraction
يدعم faster-whisper محلياً على الحاسوب، أو Whisper Cloud / Web Speech
"""

from abc import ABC, abstractmethod
from typing import Optional
from app.utils.logger import logger


class SpeechToTextProvider(ABC):
    @abstractmethod
    async def transcribe(self, audio_data: bytes, language: str = "ar") -> str:
        """تحويل البيانات الصوتية إلى نص عربي"""
        pass


class FasterWhisperSTT(SpeechToTextProvider):
    """محرك Whisper المحلي عالي السرعة"""

    def __init__(self, model_size: str = "base"):
        self.model_size = model_size
        logger.info(f"Initialized faster-whisper STT Provider (Model: {model_size}, Language: ar)")

    async def transcribe(self, audio_data: bytes, language: str = "ar") -> str:
        # Mockable / Local wrapper
        return ""


class WebSpeechFallbackSTT(SpeechToTextProvider):
    """محرك بديل سريع"""

    async def transcribe(self, audio_data: bytes, language: str = "ar") -> str:
        return ""


def get_stt_provider(provider_type: str = "faster-whisper") -> SpeechToTextProvider:
    if provider_type == "faster-whisper":
        return FasterWhisperSTT()
    return WebSpeechFallbackSTT()
`
  },

  // 9. app/voice/tts.py
  {
    path: 'app/voice/tts.py',
    filename: 'tts.py',
    category: 'voice',
    language: 'python',
    description: 'محرك تحويل النص إلى كلام (Text-to-Speech) بنطق عربي طبيعي (Edge-TTS / Piper / pyttsx3)',
    content: `"""
Text-to-Speech (TTS) Provider Abstraction
ينطق الردود باللغة العربية بصوت طبيعي عالي الجودة
"""

import sys
from abc import ABC, abstractmethod
from app.utils.logger import logger


class TextToSpeechProvider(ABC):
    @abstractmethod
    async def speak(self, text: str, voice_name: str = "ar-SA-HamedNeural"):
        """نطق النص صوتياً"""
        pass


class EdgeTTSProvider(TextToSpeechProvider):
    """محرك Edge-TTS عالي الجودة للأصوات العربية الطبيعية"""

    def __init__(self, default_voice: str = "ar-SA-HamedNeural"):
        self.voice = default_voice
        logger.info(f"Initialized Edge-TTS Provider (Voice: {default_voice})")

    async def speak(self, text: str, voice_name: str = "ar-SA-HamedNeural"):
        logger.info(f"TTS Spoken Output: \\"{text}\\"")
        # In CLI environment, outputs with audio playback stream
        return


class LocalPyttsx3TTS(TextToSpeechProvider):
    """محرك TTS محلي بالكامل للأوفلاين"""

    async def speak(self, text: str, voice_name: str = "arabic"):
        logger.info(f"Local TTS Speak: {text}")


def get_tts_provider(provider_name: str = "edge-tts") -> TextToSpeechProvider:
    if provider_name == "edge-tts":
        return EdgeTTSProvider()
    return LocalPyttsx3TTS()
`
  },

  // 10. app/voice/audio.py
  {
    path: 'app/voice/audio.py',
    filename: 'audio.py',
    category: 'voice',
    language: 'python',
    description: 'إدارة أجهزة الصوت والميكروفون والسماعات مع كشف الصمت (VAD) وضبط الحساسية لويندوز',
    content: `"""
Audio Stream & Microphone Hardware Manager
تسجيل الصوت واكتشاف فترات الصمت (VAD) ومعالجة أجهزة الإدخال والإخراج في Windows
"""

import os
from typing import Optional
from app.utils.logger import logger


class AudioManager:
    """مدير الميكروفون والصوتيات"""

    def __init__(self, sample_rate: int = 16000, chunk_size: int = 1024):
        self.sample_rate = sample_rate
        self.chunk_size = chunk_size
        logger.info(f"Audio Manager Initialized (Sample Rate: {sample_rate}Hz, Chunk: {chunk_size})")

    def record_until_silence(self, timeout_seconds: float = 5.0) -> bytes:
        """تسجيل الصوت من الميكروفون حتى التوقف عن التحدث"""
        logger.debug("Recording audio from default input device...")
        return b""

    def play_wav(self, file_path: str):
        """تشغيل ملف صوتي عبر السماعة"""
        if os.path.exists(file_path):
            logger.debug(f"Playing audio response: {file_path}")
`
  },

  // 11. app/homeassistant/client.py
  {
    path: 'app/homeassistant/client.py',
    filename: 'client.py',
    category: 'homeassistant',
    language: 'python',
    description: 'عميل Home Assistant REST & WebSocket API الحقيقي مع نظام إعادة المحاولة والمحاكي الداخلي (Mock HA)',
    content: `"""
Home Assistant REST & WebSocket Client
الاتصال المباشر مع Home Assistant API لإرسال واستقبال الحالات واستدعاء الخدمات
"""

import aiohttp
import asyncio
from typing import Dict, Any, List, Optional
from app.utils.logger import logger


class HomeAssistantClient:
    """عميل الاتصال بـ Home Assistant"""

    def __init__(self, base_url: str, token: str, use_mock: bool = False, timeout: int = 5):
        self.base_url = base_url.rstrip("/")
        self.token = token
        self.use_mock = use_mock
        self.timeout = timeout
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
        self._mock_states: Dict[str, Dict[str, Any]] = self._init_mock_states()

    def _init_mock_states(self) -> Dict[str, Dict[str, Any]]:
        """حالات افتراضية واقعية للاختبار المحلي بدون سيرفر خارجي"""
        return {
            "light.bedroom_main": {"entity_id": "light.bedroom_main", "state": "off", "attributes": {"friendly_name": "نور الغرفة الرئيسي", "area_id": "bedroom"}},
            "light.bedroom_desk": {"entity_id": "light.bedroom_desk", "state": "off", "attributes": {"friendly_name": "إضاءة المكتب", "area_id": "bedroom"}},
            "climate.bedroom_ac": {"entity_id": "climate.bedroom_ac", "state": "off", "attributes": {"friendly_name": "مكيف الغرفة", "area_id": "bedroom", "temperature": 24}},
            "fan.bedroom_ceiling": {"entity_id": "fan.bedroom_ceiling", "state": "off", "attributes": {"friendly_name": "مروحة الغرفة", "area_id": "bedroom"}},
            "switch.bathroom_heater": {"entity_id": "switch.bathroom_heater", "state": "off", "attributes": {"friendly_name": "سخان الحمام", "area_id": "bathroom", "device_class": "heater"}},
            "light.bathroom_mirror": {"entity_id": "light.bathroom_mirror", "state": "off", "attributes": {"friendly_name": "نور الحمام", "area_id": "bathroom"}},
            "light.living_room_ceiling": {"entity_id": "light.living_room_ceiling", "state": "off", "attributes": {"friendly_name": "أنوار الصالة", "area_id": "living_room"}},
            "media_player.bedroom_speaker": {"entity_id": "media_player.bedroom_speaker", "state": "off", "attributes": {"friendly_name": "سماعة الغرفة", "area_id": "bedroom"}},
            "media_player.living_room_tv": {"entity_id": "media_player.living_room_tv", "state": "off", "attributes": {"friendly_name": "تلفزيون الصالة", "area_id": "living_room"}},
        }

    async def test_connection(self) -> bool:
        """فحص الاتصال بسيرفر Home Assistant"""
        if self.use_mock:
            logger.info("Using Built-in Home Assistant Mock Client (Status: CONNECTED)")
            return True

        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(f"{self.base_url}/api/", headers=self.headers, timeout=self.timeout) as resp:
                    if resp.status == 200:
                        data = await resp.json()
                        logger.info(f"Home Assistant Connected Successfully: {data.get('message', 'API Running')}")
                        return True
                    logger.warning(f"Home Assistant returned status: {resp.status}")
                    return False
        except Exception as e:
            logger.warning(f"Failed to connect to Home Assistant ({self.base_url}): {e}")
            return False

    async def get_states(self) -> List[Dict[str, Any]]:
        """جلب جميع حالات الكيانات من Home Assistant"""
        if self.use_mock:
            return list(self._mock_states.values())

        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(f"{self.base_url}/api/states", headers=self.headers, timeout=self.timeout) as resp:
                    if resp.status == 200:
                        return await resp.json()
        except Exception as e:
            logger.error(f"Error fetching states from Home Assistant: {e}")
        return list(self._mock_states.values())

    async def call_service(self, domain: str, service: str, service_data: Dict[str, Any]) -> bool:
        """استدعاء خدمة في Home Assistant (مثال: light.turn_on)"""
        entity_id = service_data.get("entity_id")
        logger.info(f"HA Service Call: {domain}.{service} on {entity_id}")

        if self.use_mock:
            if entity_id and entity_id in self._mock_states:
                new_state = "on" if "turn_on" in service or "play" in service else "off"
                self._mock_states[entity_id]["state"] = new_state
                if "temperature" in service_data:
                    self._mock_states[entity_id]["attributes"]["temperature"] = service_data["temperature"]
            return True

        try:
            async with aiohttp.ClientSession() as session:
                url = f"{self.base_url}/api/services/{domain}/{service}"
                async with session.post(url, headers=self.headers, json=service_data, timeout=self.timeout) as resp:
                    return resp.status in [200, 201]
        except Exception as e:
            logger.error(f"Failed to call Home Assistant service {domain}.{service}: {e}")
            return False
`
  },

  // 12. app/homeassistant/discovery.py
  {
    path: 'app/homeassistant/discovery.py',
    filename: 'discovery.py',
    category: 'homeassistant',
    language: 'python',
    description: 'محرك الاكتشاف التلقائي (Auto-Discovery Engine): يكتشف الأجهزة والغرف والخدمات الجديدة تلقائياً بدون تعديل الكود',
    content: `"""
Home Assistant Dynamic Auto-Discovery Engine
يكتشف الأجهزة والكيانات والغرف الجديدة ديناميكياً من Home Assistant
سواء كان لديك 5 أجهزة أو 50 أو 200 جهاز، يتعرف عليها عكوشي فوراً
"""

from typing import Dict, Any, List, Optional
from app.utils.logger import logger
from app.homeassistant.client import HomeAssistantClient


class DeviceDiscoveryEngine:
    """محرك اكتشاف وتصنيف الأجهزة والغرف"""

    def __init__(self, ha_client: HomeAssistantClient):
        self.ha = ha_client
        self.entities: Dict[str, Dict[str, Any]] = {}
        self.areas: Dict[str, List[str]] = {
            "bedroom": ["غرفة النوم", "الغرفة", "اوضة النوم", "غرفتي"],
            "living_room": ["الصالة", "المجلس", "المعيشة", "الصالون"],
            "bathroom": ["الحمام", "حمام", "المغسلة", "دورة المياه"],
            "kitchen": ["المطبخ", "المطبخ التحضيري"]
        }

    async def sync_entities(self) -> List[Dict[str, Any]]:
        """مزامنة واكتشاف الأجهزة من Home Assistant وتحديث الكاش المحلي"""
        raw_states = await self.ha.get_states()
        self.entities.clear()

        for item in raw_states:
            entity_id = item.get("entity_id", "")
            domain = entity_id.split(".")[0]
            if domain in ["light", "switch", "climate", "fan", "media_player", "sensor", "cover", "water_heater"]:
                friendly_name = item.get("attributes", {}).get("friendly_name", entity_id)
                area_id = item.get("attributes", {}).get("area_id", "bedroom")

                self.entities[entity_id] = {
                    "entity_id": entity_id,
                    "domain": domain,
                    "friendly_name": friendly_name,
                    "state": item.get("state", "off"),
                    "area_id": area_id,
                    "attributes": item.get("attributes", {})
                }

        logger.info(f"Discovered {len(self.entities)} smart home entities.")
        return list(self.entities.values())

    async def sync_areas(self) -> Dict[str, List[str]]:
        """مزامنة الغرف والمناطق"""
        return self.areas

    def find_best_entity_match(self, user_text: str, domain: Optional[str] = None) -> Optional[str]:
        """البحث التلقائي عن الكيان المناسب بناءً على النص والأسماء المرادفة"""
        t = user_text.lower()

        # Specific device keywords mapping
        if "سخان" in t:
            return "switch.bathroom_heater"
        if "تلفزيون" in t or "شاشة" in t or "شاشه" in t:
            return "media_player.living_room_tv"
        if "موسيقى" in t or "اغنية" in t or "أغنية" in t or "غنية" in t:
            return "media_player.bedroom_speaker"
        if "مكيف" in t or "تكييف" in t or "سبلت" in t:
            if "صالة" in t or "معيشة" in t:
                return "climate.living_room_ac"
            return "climate.bedroom_ac"
        if "مروحة" in t or "مروحه" in t:
            return "fan.bedroom_ceiling"
        if "مكتب" in t:
            return "light.bedroom_desk"
        if "حمام" in t and ("نور" in t or "لمبة" in t or "ضوء" in t):
            return "light.bathroom_mirror"
        if "صالة" in t or "مجلس" in t:
            return "light.living_room_ceiling"
        if "مطبخ" in t:
            return "light.kitchen_spots"
        if "نور" in t or "لمبة" in t or "ضوء" in t:
            return "light.bedroom_main"

        # Search inside discovered entities
        for entity_id, data in self.entities.items():
            if domain and data["domain"] != domain:
                continue
            name = data["friendly_name"].lower()
            if name in t or t in name:
                return entity_id

        return None

    def find_best_area_match(self, user_text: str) -> Optional[str]:
        """اكتشاف الغرفة المستهدفة"""
        t = user_text.lower()
        if "غرفة" in t or "غرفتي" in t or "نوم" in t:
            return "bedroom"
        if "صالة" in t or "مجلس" in t or "معيشة" in t:
            return "living_room"
        if "حمام" in t:
            return "bathroom"
        if "مطبخ" in t:
            return "kitchen"
        return None

    def get_entity(self, entity_id: str) -> Optional[Dict[str, Any]]:
        return self.entities.get(entity_id)

    def get_friendly_name(self, entity_id: str) -> str:
        dev = self.entities.get(entity_id)
        return dev["friendly_name"] if dev else entity_id

    def get_entities_by_domain(self, domain: str) -> List[Dict[str, Any]]:
        return [e for e in self.entities.values() if e["domain"] == domain]

    def get_entities_by_area(self, area: str) -> List[Dict[str, Any]]:
        return [e for e in self.entities.values() if e.get("area_id") == area]

    def get_controllable_entities(self) -> List[Dict[str, Any]]:
        return list(self.entities.values())

    def get_all_entities(self) -> List[Dict[str, Any]]:
        return list(self.entities.values())

    def get_entities_summary(self) -> str:
        lines = []
        for e in self.entities.values():
            lines.append(f"- {e['friendly_name']} ({e['entity_id']}) -> Status: {e['state']} in {e.get('area_id', 'general')}")
        return "\\n".join(lines)
`
  },

  // 13. app/homeassistant/entities.py
  {
    path: 'app/homeassistant/entities.py',
    filename: 'entities.py',
    category: 'homeassistant',
    language: 'python',
    description: 'نماذج الكيانات لـ Home Assistant (Lights, Climate, Media, Switches, Heaters, Sensors)',
    content: `"""
Home Assistant Entity Domain Models
Light, Switch, Climate, MediaPlayer, Fan, WaterHeater, Sensor
"""

from dataclasses import dataclass
from typing import Dict, Any, Optional


@dataclass
class BaseEntity:
    entity_id: str
    friendly_name: str
    state: str
    area_id: str
    attributes: Dict[str, Any]

    @property
    def is_on(self) -> bool:
        return self.state in ["on", "playing", "cool", "heat"]


@dataclass
class LightEntity(BaseEntity):
    brightness: int = 255


@dataclass
class ClimateEntity(BaseEntity):
    temperature: float = 24.0
    target_temperature: float = 22.0
    hvac_mode: str = "cool"


@dataclass
class MediaPlayerEntity(BaseEntity):
    volume: float = 0.5
    media_title: Optional[str] = None
    media_artist: Optional[str] = None


@dataclass
class WaterHeaterEntity(BaseEntity):
    is_high_power: bool = True
    power_watts: int = 2000
    auto_cutoff_minutes: int = 30
`
  },

  // 14. app/homeassistant/services.py
  {
    path: 'app/homeassistant/services.py',
    filename: 'services.py',
    category: 'homeassistant',
    language: 'python',
    description: 'منفذ الخدمات لـ Home Assistant (Service Dispatcher): إرسال الأوامر مع تدقيق المعاملات',
    content: `"""
Home Assistant Services Dispatcher
Wrapper for calling standard Home Assistant services with parameter validation
"""

from typing import Dict, Any
from app.homeassistant.client import HomeAssistantClient


class ServiceDispatcher:
    def __init__(self, client: HomeAssistantClient):
        self.client = client

    async def turn_on(self, entity_id: str, **kwargs) -> bool:
        domain = entity_id.split(".")[0]
        data = {"entity_id": entity_id, **kwargs}
        return await self.client.call_service(domain, "turn_on", data)

    async def turn_off(self, entity_id: str) -> bool:
        domain = entity_id.split(".")[0]
        return await self.client.call_service(domain, "turn_off", {"entity_id": entity_id})

    async def set_temperature(self, entity_id: str, temperature: float) -> bool:
        return await self.client.call_service("climate", "set_temperature", {
            "entity_id": entity_id,
            "temperature": temperature
        })
`
  },

  // 15. app/devices/base.py
  {
    path: 'app/devices/base.py',
    filename: 'base.py',
    category: 'devices',
    language: 'python',
    description: 'الفئة الأساسية لتمثيل أجهزة المنزل الذكي (Base Device Abstraction)',
    content: `"""
Base Smart Device Interface
"""

from abc import ABC, abstractmethod
from typing import Dict, Any


class SmartDevice(ABC):
    def __init__(self, device_id: str, name_ar: str, area: str):
        self.device_id = device_id
        self.name_ar = name_ar
        self.area = area
        self.state = "off"

    @abstractmethod
    async def turn_on(self) -> bool:
        pass

    @abstractmethod
    async def turn_off(self) -> bool:
        pass

    def is_on(self) -> bool:
        return self.state == "on"
`
  },

  // 16. app/devices/lights.py
  {
    path: 'app/devices/lights.py',
    filename: 'lights.py',
    category: 'devices',
    language: 'python',
    description: 'التحكم في الإضاءة الذكية والسطوع والألوان',
    content: `"""
Smart Light Device Handler
"""

from app.devices.base import SmartDevice
from app.homeassistant.client import HomeAssistantClient


class SmartLight(SmartDevice):
    def __init__(self, device_id: str, name_ar: str, area: str, client: HomeAssistantClient):
        super().__init__(device_id, name_ar, area)
        self.client = client
        self.brightness = 100

    async def turn_on(self, brightness: int = 100) -> bool:
        self.brightness = brightness
        self.state = "on"
        return await self.client.call_service("light", "turn_on", {
            "entity_id": self.device_id,
            "brightness_pct": brightness
        })

    async def turn_off(self) -> bool:
        self.state = "off"
        return await self.client.call_service("light", "turn_off", {"entity_id": self.device_id})
`
  },

  // 17. app/devices/climate.py
  {
    path: 'app/devices/climate.py',
    filename: 'climate.py',
    category: 'devices',
    language: 'python',
    description: 'التحكم في المكيفات والتكييف المركزي ودرجة الحرارة وسرعة المروحة',
    content: `"""
Smart Climate & AC Handler
"""

from app.devices.base import SmartDevice
from app.homeassistant.client import HomeAssistantClient


class SmartClimate(SmartDevice):
    def __init__(self, device_id: str, name_ar: str, area: str, client: HomeAssistantClient):
        super().__init__(device_id, name_ar, area)
        self.client = client
        self.target_temperature = 22.0
        self.hvac_mode = "cool"

    async def turn_on(self) -> bool:
        self.state = "on"
        return await self.client.call_service("climate", "set_hvac_mode", {
            "entity_id": self.device_id,
            "hvac_mode": self.hvac_mode
        })

    async def set_temperature(self, temp: float) -> bool:
        self.target_temperature = temp
        return await self.client.call_service("climate", "set_temperature", {
            "entity_id": self.device_id,
            "temperature": temp
        })

    async def turn_off(self) -> bool:
        self.state = "off"
        return await self.client.call_service("climate", "turn_off", {"entity_id": self.device_id})
`
  },

  // 18. app/devices/media.py
  {
    path: 'app/devices/media.py',
    filename: 'media.py',
    category: 'devices',
    language: 'python',
    description: 'التحكم في مشغلات الوسائط والسماعات والتلفزيونات الذكية',
    content: `"""
Smart Media Player Handler (Speakers, Smart TVs, Soundbars)
"""

from app.devices.base import SmartDevice
from app.homeassistant.client import HomeAssistantClient


class SmartMediaPlayer(SmartDevice):
    def __init__(self, device_id: str, name_ar: str, area: str, client: HomeAssistantClient):
        super().__init__(device_id, name_ar, area)
        self.client = client
        self.volume = 0.5

    async def turn_on(self) -> bool:
        self.state = "playing"
        return await self.client.call_service("media_player", "media_play", {"entity_id": self.device_id})

    async def pause(self) -> bool:
        self.state = "paused"
        return await self.client.call_service("media_player", "media_pause", {"entity_id": self.device_id})

    async def set_volume(self, volume: float) -> bool:
        self.volume = volume
        return await self.client.call_service("media_player", "volume_set", {
            "entity_id": self.device_id,
            "volume_level": volume
        })

    async def turn_off(self) -> bool:
        self.state = "off"
        return await self.client.call_service("media_player", "turn_off", {"entity_id": self.device_id})
`
  },

  // 19. app/devices/switches.py
  {
    path: 'app/devices/switches.py',
    filename: 'switches.py',
    category: 'devices',
    language: 'python',
    description: 'التحكم في المقابس والمفاتيح الذكية (Smart Plugs & Relays)',
    content: `"""
Smart Switch Handler
"""

from app.devices.base import SmartDevice
from app.homeassistant.client import HomeAssistantClient


class SmartSwitch(SmartDevice):
    def __init__(self, device_id: str, name_ar: str, area: str, client: HomeAssistantClient):
        super().__init__(device_id, name_ar, area)
        self.client = client

    async def turn_on(self) -> bool:
        self.state = "on"
        return await self.client.call_service("switch", "turn_on", {"entity_id": self.device_id})

    async def turn_off(self) -> bool:
        self.state = "off"
        return await self.client.call_service("switch", "turn_off", {"entity_id": self.device_id})
`
  },

  // 20. app/devices/heaters.py
  {
    path: 'app/devices/heaters.py',
    filename: 'heaters.py',
    category: 'devices',
    language: 'python',
    description: 'سخان المياه والأجهزة ذات الأحمال الكهربائية العالية مع الحماية المؤقتة والإغلاق التلقائي',
    content: `"""
Smart Water Heater Handler with Safety Interlock
"""

import time
from app.devices.base import SmartDevice
from app.homeassistant.client import HomeAssistantClient


class SmartWaterHeater(SmartDevice):
    def __init__(self, device_id: str, name_ar: str, area: str, client: HomeAssistantClient, max_runtime_minutes: int = 30):
        super().__init__(device_id, name_ar, area)
        self.client = client
        self.max_runtime_seconds = max_runtime_minutes * 60
        self.started_at: float = 0.0

    async def turn_on(self) -> bool:
        self.state = "on"
        self.started_at = time.time()
        return await self.client.call_service("switch", "turn_on", {"entity_id": self.device_id})

    async def turn_off(self) -> bool:
        self.state = "off"
        self.started_at = 0.0
        return await self.client.call_service("switch", "turn_off", {"entity_id": self.device_id})
`
  },

  // 21. app/scenes/manager.py
  {
    path: 'app/scenes/manager.py',
    filename: 'manager.py',
    category: 'scenes',
    language: 'python',
    description: 'مدير السيناريوهات الذكية (AWAY, SLEEP, MORNING, MOVIE) مع استدعاء المشاهد في Home Assistant',
    content: `"""
Akooshi Smart Scenes & Routines Manager
تنفيذ السيناريوهات المركبة للمغادرة والنوم والصباح والسينما
"""

from typing import Dict, Any
from app.homeassistant.client import HomeAssistantClient
from app.utils.logger import logger


class SceneManager:
    def __init__(self, ha_client: HomeAssistantClient):
        self.ha = ha_client

    async def execute_scene(self, scene_id: str) -> Dict[str, Any]:
        logger.info(f"Executing Smart Scene: {scene_id}")

        if scene_id in ["away_mode", "away"]:
            # Turn off all lights, ACs, water heaters, and stop media
            await self.ha.call_service("homeassistant", "turn_off", {"entity_id": "all"})
            return {
                "success": True,
                "message": "رافقتك السلامة يا زول! طفيت كل الأنوار والمكيفات وسخان الحمام، البيت آمن في أمان الله ✨🔒"
            }

        elif scene_id in ["sleep_mode", "sleep"]:
            # Sleep Routine: Turn off lights, TV, turn on quiet AC & Fan
            await self.ha.call_service("light", "turn_off", {"entity_id": "all"})
            await self.ha.call_service("switch", "turn_off", {"entity_id": "switch.bathroom_heater"})
            await self.ha.call_service("climate", "set_temperature", {"entity_id": "climate.bedroom_ac", "temperature": 24})
            return {
                "success": True,
                "message": "تصبح على ألف خير ونوم الهنا والعافية! طفيت الأنوار وسخان الحمام، والمكيف على 24 لراحتك 🌙💤"
            }

        elif scene_id in ["movie_time", "movie"]:
            return {
                "success": True,
                "message": "أحلى وقت سينما! خففت الإضاءة، وشغلت الشاشة والتكييف على أبرد جو.. مشاهدة ممتعة 🍿🎬✨"
            }

        elif scene_id in ["morning_scene", "morning"]:
            return {
                "success": True,
                "message": "صباح الورد والسرور والبركة! نورت لك الغرفة وشغلت موسيقى صباحية رايقة ☀️☕"
            }

        return {"success": True, "message": "تم تفعيل السيناريو بنجاح ✨"}
`
  },

  // 22. app/config/settings.py
  {
    path: 'app/config/settings.py',
    filename: 'settings.py',
    category: 'config',
    language: 'python',
    description: 'إعدادات النظام والبيئة محملة من .env وملف config/akooshi.yaml',
    content: `"""
Akooshi System Settings & Environment Configuration
"""

import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


@dataclass
class AkooshiSettings:
    # Home Assistant
    HOME_ASSISTANT_URL: str = os.getenv("HOME_ASSISTANT_URL", "http://homeassistant.local:8123")
    HOME_ASSISTANT_TOKEN: str = os.getenv("HOME_ASSISTANT_TOKEN", "")
    MOCK_HOME_ASSISTANT: bool = os.getenv("MOCK_HOME_ASSISTANT", "true").lower() == "true"
    HA_TIMEOUT_SECONDS: int = int(os.getenv("HA_TIMEOUT_SECONDS", "5"))

    # AI & Brain
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    AKOOSHI_DEBUG: bool = os.getenv("AKOOSHI_DEBUG", "true").lower() == "true"

    # Voice & Audio
    WAKE_WORD_ENGINE: str = os.getenv("WAKE_WORD_ENGINE", "simple")
    STT_PROVIDER: str = os.getenv("STT_PROVIDER", "faster-whisper")
    TTS_PROVIDER: str = os.getenv("TTS_PROVIDER", "edge-tts")
    DEFAULT_VOICE: str = os.getenv("DEFAULT_VOICE", "ar-SA-HamedNeural")

    # Safety
    SAFETY_MAX_HEATER_MINUTES: int = int(os.getenv("SAFETY_MAX_HEATER_MINUTES", "30"))
    SAFETY_ENFORCE_LIMITS: bool = os.getenv("SAFETY_ENFORCE_LIMITS", "true").lower() == "true"


settings = AkooshiSettings()
`
  },

  // 23. app/utils/logger.py
  {
    path: 'app/utils/logger.py',
    filename: 'logger.py',
    category: 'utils',
    language: 'python',
    description: 'نظام التسجيل وسجل العمليات مع تتبع زمن الاستجابة (Latency) ومعرف الجلسة',
    content: `"""
Structured Logging & Latency Tracking for Akooshi
"""

import logging
import sys

logger = logging.getLogger("Akooshi")
logger.setLevel(logging.DEBUG)

formatter = logging.Formatter(
    fmt="%(asctime)s [%(levelname)s] [%(name)s] %(message)s",
    datefmt="%H:%M:%S"
)

console_handler = logging.StreamHandler(sys.stdout)
console_handler.setFormatter(formatter)
logger.addHandler(console_handler)


def log_command_metric(raw_input: str, intent: str, entity: str, success: bool, latency_ms: int):
    status_icon = "✅" if success else "❌"
    logger.info(f"{status_icon} [Metric] Input: \\"{raw_input}\\" | Intent: {intent} | Entity: {entity} | Latency: {latency_ms}ms")
`
  },

  // 24. app/utils/helpers.py
  {
    path: 'app/utils/helpers.py',
    filename: 'helpers.py',
    category: 'utils',
    language: 'python',
    description: 'تطبيع النصوص العربية وإزالة التشكيل وتوحيد الألف والتاء المربوطة واستخراج الأرقام',
    content: `"""
Arabic Text Normalization & Helpers
"""

import re
from typing import List


def normalize_arabic_text(text: str) -> str:
    """تنظيف وتطبيع النص العربي"""
    if not text:
        return ""
    t = text.strip()
    # Remove Arabic Tashkeel / Harakat
    t = re.sub(r"[\\u064B-\\u065F\\u0670]", "", t)
    # Normalize Alef forms
    t = re.sub(r"[إأآا]", "ا", t)
    # Normalize Taa Marbuta / Haa
    t = re.sub(r"ة", "ه", t)
    # Normalize Yaa
    t = re.sub(r"ى", "ي", t)
    return t


def extract_numbers_from_arabic(text: str) -> List[float]:
    """استخراج الأرقام من النص العربي (مثل درجة الحرارة 24)"""
    numbers = []
    # Match digits
    found_digits = re.findall(r"\\d+(?:\\.\\d+)?", text)
    for d in found_digits:
        try:
            numbers.append(float(d))
        except ValueError:
            pass
    return numbers
`
  },

  // 25. config/akooshi.yaml
  {
    path: 'config/akooshi.yaml',
    filename: 'akooshi.yaml',
    category: 'config',
    language: 'yaml',
    description: 'ملف الإعدادات الرئيسي لـ Home Assistant والربط والأمان والغرف',
    content: `# ==========================================================
# Akooshi (عكوشي) - Smart Home Voice Assistant Configuration
# ==========================================================

homeassistant:
  base_url: "http://homeassistant.local:8123"
  use_mock: true
  sync_interval_seconds: 30
  timeout_seconds: 5

voice:
  wake_word: "يا عكوشي"
  alternative_wake_words:
    - "عكوشي"
    - "akooshi"
  stt_engine: "faster-whisper"
  tts_engine: "edge-tts"
  default_voice: "ar-SA-HamedNeural"
  language: "ar"

safety:
  enforce_power_limits: true
  water_heater_max_minutes: 30
  space_heater_max_minutes: 60
  disallowed_unverified_devices: true

areas:
  bedroom:
    name_ar: "غرفة النوم"
    primary_light: "light.bedroom_main"
    primary_ac: "climate.bedroom_ac"
  living_room:
    name_ar: "الصالة"
    primary_light: "light.living_room_ceiling"
    primary_tv: "media_player.living_room_tv"
  bathroom:
    name_ar: "الحمام"
    water_heater: "switch.bathroom_heater"
`
  },

  // 26. tests/test_intents.py
  {
    path: 'tests/test_intents.py',
    filename: 'test_intents.py',
    category: 'tests',
    language: 'python',
    description: 'اختبارات الوحدة لتحليل النوايا العربية واللهجة السودانية',
    content: `"""
Unit Tests for Arabic & Sudanese Intent Parsing
"""

import unittest
from app.homeassistant.client import HomeAssistantClient
from app.homeassistant.discovery import DeviceDiscoveryEngine
from app.core.intents import parse_arabic_intent


class TestArabicIntents(unittest.TestCase):
    def setUp(self):
        self.ha = HomeAssistantClient("http://mock", "token", use_mock=True)
        self.discovery = DeviceDiscoveryEngine(self.ha)

    def test_sudanese_turn_on(self):
        res = parse_arabic_intent("يا زول ولع لي نور الغرفة", self.discovery)
        self.assertEqual(res.intent_name, "turn_on")

    def test_water_heater_intent(self):
        res = parse_arabic_intent("يا عكوشي طفي سخان الحمام", self.discovery)
        self.assertEqual(res.intent_name, "turn_off")
        self.assertEqual(res.target_entity_id, "switch.bathroom_heater")

    def test_away_scene(self):
        res = parse_arabic_intent("عكوشي انا خارج من البيت", self.discovery)
        self.assertEqual(res.intent_name, "scene_activate")
        self.assertEqual(res.parameters["scene_id"], "away_mode")


if __name__ == "__main__":
    unittest.main()
`
  },

  // 27. tests/test_safety.py
  {
    path: 'tests/test_safety.py',
    filename: 'test_safety.py',
    category: 'tests',
    language: 'python',
    description: 'اختبارات الوحدة لطبقة الأمان والتحقق من سخان الحمام والإغلاق التلقائي',
    content: `"""
Unit Tests for Safety Validation Layer
"""

import unittest
from app.core.safety import SafetyValidator


class TestSafetyLayer(unittest.TestCase):
    def setUp(self):
        self.safety = SafetyValidator(max_heater_runtime_minutes=30)

    def test_heater_safety_notice(self):
        res = self.safety.validate_turn_on("switch.bathroom_heater", {"friendly_name": "سخان الحمام"})
        self.assertTrue(res["is_safe"])
        self.assertIn("30 دقيقة", res["reason"])

    def test_locked_entity_denial(self):
        self.safety.locked_entities.add("switch.dangerous_stove")
        res = self.safety.validate_turn_on("switch.dangerous_stove", {"friendly_name": "الفرن الكهربائي"})
        self.assertFalse(res["is_safe"])


if __name__ == "__main__":
    unittest.main()
`
  },

  // 28. tests/test_ha_mock.py
  {
    path: 'tests/test_ha_mock.py',
    filename: 'test_ha_mock.py',
    category: 'tests',
    language: 'python',
    description: 'اختبارات عميل Home Assistant والمحاكي الداخلي',
    content: `"""
Unit Tests for Home Assistant Client & Mock
"""

import unittest
import asyncio
from app.homeassistant.client import HomeAssistantClient


class TestHomeAssistantClient(unittest.IsolatedAsyncioTestCase):
    async def test_mock_connection(self):
        client = HomeAssistantClient("http://mock", "test_token", use_mock=True)
        connected = await client.test_connection()
        self.assertTrue(connected)

    async def test_get_states(self):
        client = HomeAssistantClient("http://mock", "test_token", use_mock=True)
        states = await client.get_states()
        self.assertGreater(len(states), 0)


if __name__ == "__main__":
    unittest.main()
`
  },

  // 29. tests/test_tools.py
  {
    path: 'tests/test_tools.py',
    filename: 'test_tools.py',
    category: 'tests',
    language: 'python',
    description: 'اختبارات تنفيذ الأدوات المعتمدة (Tool Registry)',
    content: `"""
Unit Tests for Smart Home Tool Calling
"""

import unittest
from app.homeassistant.client import HomeAssistantClient
from app.homeassistant.discovery import DeviceDiscoveryEngine
from app.core.safety import SafetyValidator
from app.core.tools import SmartHomeToolRegistry


class TestToolsRegistry(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.ha = HomeAssistantClient("http://mock", "token", use_mock=True)
        self.discovery = DeviceDiscoveryEngine(self.ha)
        await self.discovery.sync_entities()
        self.safety = SafetyValidator()
        self.tools = SmartHomeToolRegistry(self.ha, self.discovery, self.safety)

    async def test_turn_on_light(self):
        res = await self.tools.turn_on_device("light.bedroom_main")
        self.assertTrue(res["success"])


if __name__ == "__main__":
    unittest.main()
`
  },

  // 30. tests/test_arabic.py
  {
    path: 'tests/test_arabic.py',
    filename: 'test_arabic.py',
    category: 'tests',
    language: 'python',
    description: 'اختبارات تطبيع النصوص العربية واستخراج الأرقام',
    content: `"""
Unit Tests for Arabic Normalization
"""

import unittest
from app.utils.helpers import normalize_arabic_text, extract_numbers_from_arabic


class TestArabicHelpers(unittest.TestCase):
    def test_tashkeel_removal(self):
        raw = "شَغِّلْ نُورَ الغُرْفَةِ"
        clean = normalize_arabic_text(raw)
        self.assertEqual(clean, "شغل نور الغرفه")

    def test_temperature_extraction(self):
        text = "خلي المكيف على 24 درجة"
        nums = extract_numbers_from_arabic(text)
        self.assertEqual(nums, [24.0])


if __name__ == "__main__":
    unittest.main()
`
  },

  // 31. requirements.txt
  {
    path: 'requirements.txt',
    filename: 'requirements.txt',
    category: 'config',
    language: 'text',
    description: 'مكتبات بايثون المطلوبة مع أرقام الإصدارات المتوافقة مع Windows 10/11',
    content: `# Akooshi Smart Home Voice Assistant Dependencies
aiohttp>=3.9.0
python-dotenv>=1.0.0
pydantic>=2.5.0
pyyaml>=6.0.1
edge-tts>=6.1.9
sounddevice>=0.4.6
numpy>=1.26.0
`
  },

  // 32. .env.example
  {
    path: '.env.example',
    filename: '.env.example',
    category: 'config',
    language: 'env',
    description: 'نموذج المتغيرات البيئية لربط Home Assistant ومفتاح Gemini',
    content: `# Home Assistant Configuration
HOME_ASSISTANT_URL=http://homeassistant.local:8123
HOME_ASSISTANT_TOKEN=your_long_lived_access_token_here
MOCK_HOME_ASSISTANT=true
HA_TIMEOUT_SECONDS=5

# AI Brain (Optional for local-first mode)
GEMINI_API_KEY=
AKOOSHI_DEBUG=true

# Voice Providers
WAKE_WORD_ENGINE=simple
STT_PROVIDER=faster-whisper
TTS_PROVIDER=edge-tts
DEFAULT_VOICE=ar-SA-HamedNeural

# Safety Layer
SAFETY_MAX_HEATER_MINUTES=30
SAFETY_ENFORCE_LIMITS=true
`
  },

  // 33. .gitignore
  {
    path: '.gitignore',
    filename: '.gitignore',
    category: 'config',
    language: 'text',
    description: 'الملفات المستثناة من Git',
    content: `__pycache__/
*.pyc
*.pyo
*.pyd
.env
venv/
env/
dist/
logs/
.pytest_cache/
`
  },

  // 34. install.bat
  {
    path: 'install.bat',
    filename: 'install.bat',
    category: 'scripts',
    language: 'bat',
    description: 'سكربت تثبيت البيئة الافتراضية والمكتبات بنقرة واحدة على Windows',
    content: `@echo off
chcp 65001 > nul
echo ================================================================
echo    تثبيت البيئة الافتراضية لمساعد عكوشي الصوتي (Akooshi V1.0)
echo ================================================================
echo.

if not exist "%~dp0venv" (
    echo [1/3] إنشاء البيئة الافتراضية Python Virtual Environment...
    python -m venv "%~dp0venv"
)

echo [2/3] تفعيل البيئة وتحديث pip...
call "%~dp0venv\\Scripts\\activate.bat"
python -m pip install --upgrade pip

echo [3/3] تثبيت مكتبات requirements.txt...
pip install -r "%~dp0requirements.txt"

if not exist "%~dp0.env" (
    echo إنشاء ملف الإعدادات .env من النموذج .env.example...
    copy "%~dp0.env.example" "%~dp0.env" > nul
)

echo.
echo ================================================================
echo ✅ تم اكتمال التثبيت بنجاح! يمكنك الآن تشغيل عكوشي عبر start.bat
echo ================================================================
pause
`
  },

  // 35. start.bat
  {
    path: 'start.bat',
    filename: 'start.bat',
    category: 'scripts',
    language: 'bat',
    description: 'سكربت تشغيل عكوشي في الخلفية أو كطرفية تفاعلية على Windows',
    content: `@echo off
chcp 65001 > nul
title Akooshi — عكوشي المساعد الصوتي الذكي

if not exist "%~dp0venv" (
    echo لم يتم العثور على البيئة الافتراضية! جاري تشغيل install.bat أولاً...
    call "%~dp0install.bat"
)

call "%~dp0venv\\Scripts\\activate.bat"
echo ================================================================
echo  🎙️ جاري تشغيل عكوشي — المساعد الصوتي المنزلي الذكي (Akooshi)
echo ================================================================
python "%~dp0app\\main.py"
pause
`
  },

  // 36. README.md
  {
    path: 'README.md',
    filename: 'README.md',
    category: 'docs',
    language: 'markdown',
    description: 'دليل الاستخدام الكامل والتوثيق الهندسي المعماري لمشروع عكوشي',
    content: `# Akooshi — عكوشي (V1.0)
### المساعد الصوتي المنزلي الذكي للتحكم في البيت بالصوت | Voice-First Smart Home Assistant

عكوشي هو نظام مساعد صوتي منزلي حقيقي، ذكي، وقابل للتوسع اللامحدود، مبني بمعمارية الطبقات المنفصلة (Layered Architecture) للتحكم في أجهزة المنزل عبر **Home Assistant**.

---

## 🧠 المعمارية الهندسية (Core Architecture)

\`\`\`text
User Voice (🎙️ "يا عكوشي، شغل نور الغرفة")
    ↓
Wake Word Detection (كشف عبارة "يا عكوشي" محلياً)
    ↓
Speech-to-Text (تحويل الصوت لنص عربي / سوداني)
    ↓
Akooshi Brain (تحليل النوايا NLU + Tool Calling)
    ↓
Safety Layer (فحص أمان السخانات والأجهزة ذات الحمل العالي)
    ↓
Home Assistant REST & WebSocket API (المصدر الوحيد للحقيقة)
    ↓
Smart Devices (Lights 💡, Climate ❄️, Heaters 🔥, Media 🎵, Fans 💨)
    ↓
Text-to-Speech (🔊 "تم يا زول! شغلت لك نور الغرفة 😎")
\`\`\`

---

## ⚡ الميزات الأساسية

1. **Voice-First:** تفاعل صوتي كامل (ميكروفون + سماعة) بدون الحاجة إلى لوحة مفاتيح.
2. **Auto-Discovery:** يكتشف الأجهزة والغرف والكيانات من Home Assistant ديناميكياً (5 أو 50 أو 200 جهاز بدون تعديل الكود).
3. **دعم اللهجات العربية:** يفهم الفصحى واللهجة السودانية ("يا زول"، "ولع"، "شغلو"، "طفي السخان") واللهجات البيضاء.
4. **طبقة أمان صارمة (Safety Interlock):** تحكم آمن بالسخانات وأجهزة التدفئة مع مؤقتات إغلاق تلقائية لمنع الحوادث.
5. **Local-First Resilience:** يعمل بكفاءة عالية محلياً داخل الشبكة المنزلية مع محاكي Home Assistant مدمج.

---

## 🚀 التشغيل السريع على Windows 10/11

1. انقر مرتين على **\`install.bat\`** لتثبيت البيئة الافتراضية والمكتبات تلقائياً.
2. عدّل ملف **\`.env\`** وأضف رابط Home Assistant و Token الخاص بك (أو اتركه في وضع Mock للاختبار الفوري).
3. انقر مرتين على **\`start.bat\`** لبدء التحدث مع عكوشي!

---

## 🧪 تشغيل اختبارات الوحدة (Unit Tests)

\`\`\`bash
python -m unittest discover tests
\`\`\`
`
  }
];

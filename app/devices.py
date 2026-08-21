"""
Akooshi (عكوشي) - Device Management Layer
طبقة إدارة الأجهزة ومحاكاة الأجهزة الذكية مع دعم التوسعة لـ Home Assistant
"""

from abc import ABC, abstractmethod
from typing import Dict, List, Optional, Any
from datetime import datetime
from app.config import load_devices_config, logger


class BaseDevice(ABC):
    """
    الواجهة الأساسية لأي جهاز ذكي (Interface Contract).
    تسمح باستبدال SimulationDevice بأي مزود حقيقي (Home Assistant, MQTT, Zigbee)
    بدون تعديل منطق محرك الأوامر (Command Engine).
    """

    def __init__(self, device_id: str, name_ar: str, device_type: str, initial_state: bool = False, aliases: Optional[List[str]] = None):
        self.device_id = device_id
        self.name_ar = name_ar
        self.device_type = device_type
        self.aliases = aliases or []
        self._is_on: bool = initial_state
        self.last_updated: datetime = datetime.now()

    @abstractmethod
    def turn_on(self) -> bool:
        """تشغيل الجهاز"""
        pass

    @abstractmethod
    def turn_off(self) -> bool:
        """إطفاء الجهاز"""
        pass

    @abstractmethod
    def toggle(self) -> bool:
        """عكس حالة الجهاز"""
        pass

    def is_on(self) -> bool:
        """هل الجهاز شغال حالياً؟"""
        return self._is_on

    def get_status_ar(self) -> str:
        """الحصول على وصف حالة الجهاز بالعربية (مؤنث ومذكر)"""
        is_feminine = self.name_ar.endswith("ة") or self.name_ar.endswith("ه") or "مروحة" in self.name_ar or "لمبة" in self.name_ar
        if self._is_on:
            return "شغالة" if is_feminine else "شغال"
        else:
            return "مطفية" if is_feminine else "مطفي"

    def to_dict(self) -> Dict[str, Any]:
        """تحويل حالة الجهاز لكائن قاموس"""
        return {
            "id": self.device_id,
            "name_ar": self.name_ar,
            "type": self.device_type,
            "is_on": self._is_on,
            "status_text": self.get_status_ar(),
            "last_updated": self.last_updated.isoformat()
        }


class SimulationDevice(BaseDevice):
    """
    جهاز محاكاة داخلي (Simulation Mode).
    يحافظ على الحالة داخل الذاكرة ويعرض التغييرات في السجلات والشاشة.
    """

    def turn_on(self) -> bool:
        self._is_on = True
        self.last_updated = datetime.now()
        logger.info(f"[SIMULATION] Device '{self.name_ar}' ({self.device_id}) -> Turned ON")
        return True

    def turn_off(self) -> bool:
        self._is_on = False
        self.last_updated = datetime.now()
        logger.info(f"[SIMULATION] Device '{self.name_ar}' ({self.device_id}) -> Turned OFF")
        return True

    def toggle(self) -> bool:
        if self._is_on:
            return not self.turn_off()
        else:
            return self.turn_on()


class HomeAssistantDevice(BaseDevice):
    """
    هيكل مستقبلي للربط المباشر مع Home Assistant API / WebSocket.
    سيتم استخدامه في الإصدارات القادمة دون تعديل محرك الأوامر.
    """

    def __init__(self, device_id: str, name_ar: str, device_type: str, entity_id: str, initial_state: bool = False, aliases: Optional[List[str]] = None):
        super().__init__(device_id, name_ar, device_type, initial_state, aliases)
        self.entity_id = entity_id

    def turn_on(self) -> bool:
        # TODO: إرسال استدعاء POST إلى /api/services/{domain}/turn_on في Home Assistant
        logger.info(f"[HOME ASSISTANT] Entity '{self.entity_id}' -> Calling turn_on service")
        self._is_on = True
        return True

    def turn_off(self) -> bool:
        # TODO: إرسال استدعاء POST إلى /api/services/{domain}/turn_off في Home Assistant
        logger.info(f"[HOME ASSISTANT] Entity '{self.entity_id}' -> Calling turn_off service")
        self._is_on = False
        return True

    def toggle(self) -> bool:
        if self._is_on:
            return self.turn_off()
        return self.turn_on()


class DeviceManager:
    """
    مدير الأجهزة: مسؤول عن تحميل إعدادات الأجهزة والبحث عنها بالأسماء والمرادفات وتنفيذ العمليات الجماعية.
    """

    def __init__(self, use_simulation: bool = True):
        self.use_simulation = use_simulation
        self.devices: Dict[str, BaseDevice] = {}
        self.room_name: str = "الغرفة"
        self._load_all_devices()

    def _load_all_devices(self):
        """تحميل الأجهزة من ملف devices.json"""
        config_data = load_devices_config()
        self.room_name = config_data.get("room_name", "الغرفة")
        
        for dev_info in config_data.get("devices", []):
            dev_id = dev_info["id"]
            name_ar = dev_info["name_ar"]
            dev_type = dev_info.get("type", "generic")
            init_state = dev_info.get("initial_state", False)
            aliases = dev_info.get("aliases", [])
            
            if self.use_simulation:
                device = SimulationDevice(
                    device_id=dev_id,
                    name_ar=name_ar,
                    device_type=dev_type,
                    initial_state=init_state,
                    aliases=aliases
                )
            else:
                # في حال تفعيل Home Assistant لاحقاً
                entity_id = dev_info.get("ha_entity_id", f"{dev_type}.{dev_id}")
                device = HomeAssistantDevice(
                    device_id=dev_id,
                    name_ar=name_ar,
                    device_type=dev_type,
                    entity_id=entity_id,
                    initial_state=init_state,
                    aliases=aliases
                )
                
            self.devices[dev_id] = device

    def get_device(self, device_id: str) -> Optional[BaseDevice]:
        """الحصول على جهاز بواسطة المعرف ID"""
        return self.devices.get(device_id)

    def get_all_devices(self) -> List[BaseDevice]:
        """الحصول على قائمة جميع الأجهزة"""
        return list(self.devices.values())

    def turn_all_off(self) -> int:
        """إطفاء جميع أجهزة الغرفة دفعة واحدة"""
        count = 0
        for dev in self.devices.values():
            dev.turn_off()
            count += 1
        logger.info(f"Turned OFF all {count} devices in {self.room_name}")
        return count

    def turn_all_on(self) -> int:
        """تشغيل جميع أجهزة الغرفة دفعة واحدة"""
        count = 0
        for dev in self.devices.values():
            dev.turn_on()
            count += 1
        logger.info(f"Turned ON all {count} devices in {self.room_name}")
        return count

    def get_room_status_summary(self) -> str:
        """
        عرض تقرير حالة الغرفة بتنسيق نظيف وواضح كما في المواصفات
        """
        lines = []
        for dev in self.devices.values():
            lines.append(f"{dev.name_ar}: {dev.get_status_ar()}")
        return "\n".join(lines)

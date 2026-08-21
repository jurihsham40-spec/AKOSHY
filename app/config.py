"""
Akooshi (عكوشي) - Configuration & Logging Module
إعدادات النظام وإدارة مسارات الملفات ونظام التسجيل (Logging)
"""

import os
import json
import logging
from pathlib import Path
from typing import Dict, Any

# مسار المجلد الرئيسي للمشروع (Portable Relative Path)
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# مسارات المجلدات والملفات الأساسية
CONFIG_DIR = PROJECT_ROOT / "config"
DEVICES_CONFIG_PATH = CONFIG_DIR / "devices.json"
LOGS_DIR = PROJECT_ROOT / "logs"
LOG_FILE_PATH = LOGS_DIR / "akooshi.log"
ENV_FILE_PATH = PROJECT_ROOT / ".env"


def load_environment():
    """تحميل المتغيرات البيئية من ملف .env إذا كان موجوداً بدون إيقاف البرنامج"""
    try:
        from dotenv import load_dotenv
        if ENV_FILE_PATH.exists():
            load_dotenv(ENV_FILE_PATH)
    except ImportError:
        pass


def setup_logging() -> logging.Logger:
    """إعداد نظام التسجيل (Logging) لحفظ العمليات في ملف وسجل الكونسول"""
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    
    logger = logging.getLogger("akooshi")
    logger.setLevel(logging.DEBUG)
    
    if not logger.handlers:
        # File Handler (UTF-8 for Arabic log support)
        file_handler = logging.FileHandler(LOG_FILE_PATH, encoding="utf-8")
        file_handler.setLevel(logging.INFO)
        file_format = logging.Formatter(
            fmt="%(asctime)s [%(levelname)s] %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S"
        )
        file_handler.setFormatter(file_format)
        logger.addHandler(file_handler)
        
        # Console Handler (Debug & Warnings only to keep interactive CLI clean)
        console_handler = logging.StreamHandler()
        console_handler.setLevel(logging.WARNING)
        console_format = logging.Formatter("[%(levelname)s] %(message)s")
        console_handler.setFormatter(console_format)
        logger.addHandler(console_handler)
        
    return logger


def load_devices_config() -> Dict[str, Any]:
    """قراءة ملف إعدادات الأجهزة config/devices.json"""
    if not DEVICES_CONFIG_PATH.exists():
        raise FileNotFoundError(f"ملف الأجهزة غير موجود في المسار: {DEVICES_CONFIG_PATH}")
        
    with open(DEVICES_CONFIG_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data


# تهيئة الإعدادات والمسجل
load_environment()
logger = setup_logging()

export type DeviceDomain =
  | 'light'
  | 'switch'
  | 'climate'
  | 'fan'
  | 'heater'
  | 'media_player'
  | 'cover'
  | 'sensor'
  | 'socket'
  | 'tv';

export type RoomArea = 'bedroom' | 'living_room' | 'bathroom' | 'kitchen' | 'hallway' | 'garden' | 'office' | 'all';

export interface DeviceState {
  id: string; // e.g. light.bedroom_main or switch.bathroom_heater
  entityId: string;
  name_ar: string;
  type: DeviceDomain;
  isOn: boolean;
  roomZone: string;
  area: RoomArea;
  aliases: string[];
  isCustom?: boolean;
  powerWatts?: number;
  isHighPower?: boolean; // Safety Critical (e.g. Water Heater, Space Heater)
  safetyLocked?: boolean;
  maxRuntimeMinutes?: number; // e.g. 30 min auto-cutoff for water heater
  turnedOnAt?: number | null;
  details?: {
    temperature?: number;
    targetTemperature?: number;
    hvacMode?: 'cool' | 'heat' | 'fan_only' | 'off' | 'auto';
    speed?: number;
    brightness?: number;
    volume?: number;
    mediaPlaying?: boolean;
    currentTrack?: string;
    artist?: string;
    powerWatts?: number;
    humidity?: number;
  };
}

export interface YouTubeTrack {
  id: string; // YouTube Video ID
  title: string;
  artist: string;
  thumbnail: string;
  duration?: string;
  channelTitle?: string;
  source?: 'youtube' | 'local';
}

export interface BluetoothDeviceState {
  connected: boolean;
  deviceName: string;
  deviceId?: string;
  batteryLevel: number;
  signalStrength: number; // in dBm
  codec: string;
  isScanning: boolean;
  supported: boolean;
  sinkId?: string;
  volume: number;
}

export type AkooshiMood = 'happy' | 'witty' | 'caring' | 'cool' | 'sleepy' | 'thinking' | 'safety_alert' | 'musical';

export interface Scenario {
  id: string;
  name_ar: string;
  description_ar: string;
  icon: string;
  triggerPhrases: string[];
  deviceActions: Record<string, boolean | any>;
  spokenReply: string;
  mood: AkooshiMood;
  isCustom?: boolean;
  category?: 'comfort' | 'entertainment' | 'work' | 'departure' | 'custom' | 'sleep';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'akooshi';
  text: string;
  timestamp: string;
  isAiGenerated?: boolean;
  mood?: AkooshiMood;
  actionTaken?: string | null;
  targetDeviceName?: string | null;
  youtubeTrack?: YouTubeTrack | null;
}

export interface AiChatResponse {
  success: boolean;
  aiPowered?: boolean;
  replyText: string;
  action:
    | 'turn_on'
    | 'turn_off'
    | 'all_on'
    | 'all_off'
    | 'set_temperature'
    | 'set_fan_speed'
    | 'play_music'
    | 'play_youtube'
    | 'pause_music'
    | 'stop_music'
    | 'next_music'
    | 'prev_music'
    | 'set_volume'
    | 'activate_scene'
    | 'get_room_state'
    | 'safety_blocked'
    | 'status'
    | 'scenario'
    | 'none';
  targetDeviceId?: string | null;
  targetDeviceName?: string | null;
  targetArea?: RoomArea | null;
  scenarioId?: string | null;
  scenarioDeviceActions?: Record<string, boolean | any> | null;
  musicQuery?: string | null;
  youtubeTrack?: YouTubeTrack | null;
  volumeLevel?: number | null;
  toolCall?: {
    name: string;
    arguments: Record<string, any>;
  };
  safetyStatus?: {
    isSafe: boolean;
    reason?: string;
    highPowerWarning?: boolean;
  };
  mood?: AkooshiMood;
  thought?: string;
  note?: string;
}

export interface CommandLogEntry {
  id: string;
  timestamp: string;
  rawInput: string;
  normalizedInput: string;
  detectedAction: string | null;
  targetDeviceId: string | null;
  targetDeviceName: string | null;
  area?: string | null;
  toolCalled?: string | null;
  responseMessage: string;
  success: boolean;
  executionMode: 'voice' | 'wake_word' | 'simulation' | 'ha_rest' | 'scenario';
  latencyMs?: number;
  aiPowered?: boolean;
  safetyPassed?: boolean;
}

export interface ProjectFile {
  path: string;
  filename: string;
  category: 'python' | 'core' | 'voice' | 'homeassistant' | 'devices' | 'scenes' | 'config' | 'scripts' | 'tests' | 'docs' | 'utils';
  content: string;
  language: string;
  description: string;
}

export type ConversationState =
  | 'IDLE'
  | 'WAKE_WORD_DETECTED'
  | 'LISTENING'
  | 'STT'
  | 'UNDERSTANDING'
  | 'SAFETY_CHECK'
  | 'EXECUTION'
  | 'RESPONSE'
  | 'TTS';

export interface HomeAssistantConfig {
  baseUrl: string;
  token: string;
  connected: boolean;
  useMock: boolean;
  autoDiscoveryEnabled: boolean;
  lastSyncTime?: string;
}

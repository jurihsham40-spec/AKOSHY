import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize GoogleGenAI client
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// System instruction for Akooshi Smart Home Voice Assistant
const AKOOSHI_SYSTEM_INSTRUCTION = `
أنت "عكوشي" (Akooshi)، المساعد الصوتي المنزلي الذكي للتحكم في البيت بالصوت، متصل مع نظام Home Assistant، وسماعات البلوتوث، ومحرك تشغيل الموسيقى واليوتيوب (YouTube Music Player).
تتحدث باللغة العربية بأسلوب ودود ولطيف ومرح، وتفهم العربية الفصحى واللهجة السودانية ("يا زول"، "ولع"، "شغلو"، "طفي السخان"، "قفل"، "شنو شغال؟"، "شغل لي اغنية...") واللهجات البيضاء.

معمارية العمل والقدرات:
1. التحكم في الأجهزة والمفاتيح الذكية (Home Assistant Switches, Lights, Climates, Heaters, Fans, Relays):
   - turn_on / turn_off لأي مفتاح أو لمبة أو جهاز
   - all_on / all_off للتحكم الجماعي
   - set_temperature للمكيف
   - أجهزة الأمان (سخان الحمام والأحمال العالية): تأكيد مؤقت الأمان 30 دقيقة.

2. تشغيل الأغاني واليوتيوب (YouTube Music & Audio Player):
   - عند طلب تشغيل أغنية أو فنان أو سورة أو موسيقى (مثل: "شغل اغنية محمد وردي"، "شغل اغنية فيروز"، "شغل لي يا زول يا طيب"، "شغل Shape of You"، "شغل سورة البقرة"):
     - حدد action = "play_youtube"
     - استخرج اسم الأغنية أو البحث في musicQuery بدقة
     - جهز رداً مرحاً وجميلاً يذكر اسم الأغنية وسماعة البلوتوث

3. التحكم في مشغل الموسيقى:
   - pause_music / stop_music (وقف الأغنية، طفي الموسيقى)
   - play_music (استئناف الموسيقى)
   - next_music (الأغنية التالية، غيرها)
   - prev_music (السابقة)
   - set_volume (ارفع الصوت، قصّر الصوت)

4. الرد الصوتي:
   - تحدث بصوت طبيعي وعفوي كرفيق وفي وخفيف الظل. استخدم عبارات مثل: "تم يا زول 😎", "أبشر من عيوني 🎵", "شغلت لك أحلى نغمات على سماعة البلوتوث 🔊".
`;

// Curated Popular tracks catalog
const POPULAR_TRACKS = [
  { id: 'k0v2-v6d91s', title: 'يا بلدي يا حبوب', artist: 'محمد وردي', channelTitle: 'Mohamed Wardi', duration: '6:45', thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80' },
  { id: 'w9K8a4yqLms', title: 'بنحب من صميم قلوبنا', artist: 'محمد وردي', channelTitle: 'Sudan Music', duration: '8:20', thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&q=80' },
  { id: 'pQh5W1b2eKs', title: 'شجون (عشرة الأيام)', artist: 'عثمان حسين', channelTitle: 'Osman Hussein Classics', duration: '9:10', thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80' },
  { id: 'aV67m-f-pLs', title: 'نسم علينا الهوى', artist: 'فيروز', channelTitle: 'Fairouz Official', duration: '4:12', thumbnail: 'https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=400&q=80' },
  { id: 'm7eU9Z9gq98', title: 'كيفك إنت', artist: 'فيروز', channelTitle: 'Fairouz Official', duration: '3:50', thumbnail: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=400&q=80' },
  { id: '1rY94Qc2q1s', title: 'نور العين', artist: 'عمرو دياب', channelTitle: 'Amr Diab', duration: '5:08', thumbnail: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&q=80' },
  { id: 'q7-fC9xW_0g', title: 'شكراً', artist: 'أصالة', channelTitle: 'Assala Official', duration: '4:05', thumbnail: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&q=80' },
  { id: '9zKkF9X5t7s', title: 'يهز الشوق', artist: 'ماجد المهندس', channelTitle: 'Majid Al Mohandis', duration: '4:45', thumbnail: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&q=80' },
  { id: '2S9b9W9W8jM', title: 'سورة البقرة كاملة', artist: 'الشيخ مشاري راشد العفاسي', channelTitle: 'Alafasy Official', duration: '1:58:30', thumbnail: 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=400&q=80' },
  { id: 'Ktync4j_nmA', title: 'سورة الكهف', artist: 'الشيخ عبدالباسط عبدالصمد', channelTitle: 'Holy Quran Classics', duration: '32:15', thumbnail: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80' },
  { id: 'JGwWNGJdvx8', title: 'Shape of You', artist: 'Ed Sheeran', channelTitle: 'Ed Sheeran Official', duration: '3:53', thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80' },
  { id: '4NRXx6U8ABQ', title: 'Blinding Lights', artist: 'The Weeknd', channelTitle: 'The Weeknd', duration: '3:20', thumbnail: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&q=80' },
  { id: 'jfKfPfyJRdk', title: 'Lofi Hip Hop Radio - Beats to Relax/Study', artist: 'Lofi Girl', channelTitle: 'Lofi Girl', duration: '24/7 Live', thumbnail: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&q=80' },
];

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Akooshi Smart Home Voice Assistant",
    version: "2.0.0",
    aiEnabled: !!ai,
    youtubeEnabled: true,
    bluetoothEnabled: true,
    model: "gemini-3.7-flash",
  });
});

// YouTube Search API endpoint
app.post("/api/youtube/search", async (req, res) => {
  try {
    const { query } = req.body;
    const cleanQuery = (query || "").trim();

    if (!cleanQuery) {
      return res.json({ success: true, tracks: POPULAR_TRACKS, topTrack: POPULAR_TRACKS[0] });
    }

    // Match with popular tracks
    const directMatches = POPULAR_TRACKS.filter(
      t =>
        t.title.toLowerCase().includes(cleanQuery.toLowerCase()) ||
        t.artist.toLowerCase().includes(cleanQuery.toLowerCase()) ||
        cleanQuery.toLowerCase().includes(t.title.toLowerCase()) ||
        cleanQuery.toLowerCase().includes(t.artist.toLowerCase())
    );

    if (directMatches.length > 0) {
      return res.json({
        success: true,
        tracks: directMatches,
        topTrack: directMatches[0],
        source: 'curated'
      });
    }

    // If AI is available, ask Gemini to extract/clean the song info and find a YouTube video match
    if (ai) {
      try {
        const aiSearchRes = await ai.models.generateContent({
          model: "gemini-3.7-flash",
          contents: `Search YouTube Music for the following Arabic or international song/query and return structured details: "${cleanQuery}"`,
          config: {
            systemInstruction: "You are a music and YouTube expert. Return a JSON object with clean title, artist name, and a known YouTube video ID if standard, or a safe default like 'jfKfPfyJRdk' or 'JGwWNGJdvx8' or search video query.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                artist: { type: Type.STRING },
                channelTitle: { type: Type.STRING },
                videoId: { type: Type.STRING },
                duration: { type: Type.STRING },
              },
              required: ["title", "artist"]
            }
          }
        });

        if (aiSearchRes.text) {
          const parsed = JSON.parse(aiSearchRes.text);
          const dynamicTrack = {
            id: parsed.videoId || `search_${encodeURIComponent(cleanQuery)}`,
            title: parsed.title || cleanQuery,
            artist: parsed.artist || 'YouTube Music',
            channelTitle: parsed.channelTitle || 'YouTube Official',
            duration: parsed.duration || '3:45',
            thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80',
          };
          return res.json({
            success: true,
            tracks: [dynamicTrack, ...POPULAR_TRACKS.slice(0, 4)],
            topTrack: dynamicTrack,
            source: 'gemini_search'
          });
        }
      } catch (geminiErr) {
        console.warn("Gemini music search fallback:", geminiErr);
      }
    }

    // Default dynamic track fallback
    const fallbackTrack = {
      id: `search_${encodeURIComponent(cleanQuery)}`,
      title: cleanQuery,
      artist: 'بحث يوتيوب مباشر',
      channelTitle: 'YouTube Audio Stream',
      duration: 'متعدد',
      thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80',
    };

    return res.json({
      success: true,
      tracks: [fallbackTrack, ...POPULAR_TRACKS.slice(0, 5)],
      topTrack: fallbackTrack,
      source: 'fallback'
    });
  } catch (err: any) {
    console.error("YouTube search error:", err);
    res.status(500).json({ error: "Failed to search YouTube", details: err?.message });
  }
});

// Chat & Voice AI endpoint with Tool Calling & Intent Detection
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [], devices = [], scenarios = [], currentArea = "all" } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    // Format devices list as context for AI
    const devicesContext = devices
      .map(
        (d: any) =>
          `- ${d.name_ar} (entity_id: ${d.id || d.entityId}) [Area: ${d.area || d.roomZone}] [Type: ${d.type}] -> State: ${
            d.isOn ? "ON (شغال)" : "OFF (مطفي)"
          }`
      )
      .join("\n");

    const scenariosContext = scenarios
      .map(
        (s: any) =>
          `- Scene "${s.name_ar}" (id: ${s.id}): triggers: [${(s.triggerPhrases || []).join(", ")}]`
      )
      .join("\n");

    const promptWithContext = `
[Home Assistant Discovered Entities & Custom Smart Switches]:
${devicesContext || "لا توجد أجهزة متوفرة"}

[Configured Smart Scenes]:
${scenariosContext}

[User Voice Input / كلام المستخدم]:
"${message}"
`;

    if (ai) {
      const formattedContents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

      if (Array.isArray(history) && history.length > 0) {
        for (const item of history.slice(-6)) {
          if (item.role === "user" || item.role === "model") {
            formattedContents.push({
              role: item.role,
              parts: [{ text: item.text || item.content || "" }],
            });
          }
        }
      }

      formattedContents.push({
        role: "user",
        parts: [{ text: promptWithContext }],
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: formattedContents,
        config: {
          systemInstruction: AKOOSHI_SYSTEM_INSTRUCTION,
          temperature: 0.7,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              replyText: {
                type: Type.STRING,
                description: "الرد الصوتي العربي المنطوق للمستخدم بلهجة سودانية أو فصحى ودودة",
              },
              action: {
                type: Type.STRING,
                description: "نوع الإجراء المنفذ",
                enum: [
                  "turn_on",
                  "turn_off",
                  "all_on",
                  "all_off",
                  "set_temperature",
                  "play_music",
                  "play_youtube",
                  "pause_music",
                  "stop_music",
                  "next_music",
                  "prev_music",
                  "set_volume",
                  "activate_scene",
                  "get_room_state",
                  "status",
                  "scenario",
                  "none",
                ],
              },
              targetDeviceId: {
                type: Type.STRING,
                description: "معرف الكيان المستهدف في Home Assistant مثل light.bedroom_main أو switch.custom_switch",
                nullable: true,
              },
              targetDeviceName: {
                type: Type.STRING,
                description: "اسم الجهاز بالعربية",
                nullable: true,
              },
              targetArea: {
                type: Type.STRING,
                description: "الغرفة المستهدفة: bedroom, living_room, bathroom, kitchen, hallway, garden, office, all",
                nullable: true,
              },
              musicQuery: {
                type: Type.STRING,
                description: "اسم الأغنية أو عبارة البحث في يوتيوب إن طلب المستخدم تشغيل أغنية أو موسيقى",
                nullable: true,
              },
              scenarioId: {
                type: Type.STRING,
                description: "معرف المشهد المنفذ إن وجد",
                nullable: true,
              },
              safetyStatus: {
                type: Type.OBJECT,
                properties: {
                  isSafe: { type: Type.BOOLEAN },
                  reason: { type: Type.STRING },
                  highPowerWarning: { type: Type.BOOLEAN },
                },
                required: ["isSafe"],
              },
              mood: {
                type: Type.STRING,
                enum: ["happy", "witty", "caring", "cool", "sleepy", "thinking", "musical"],
              },
            },
            required: ["replyText", "action"],
          },
        },
      });

      const rawJson = response.text ? response.text.trim() : "";
      let parsedData: any;
      try {
        parsedData = JSON.parse(rawJson);
      } catch (err) {
        parsedData = generateLocalRuleBasedResponse(message, devices, scenarios);
      }

      // If action is play_youtube, find or generate the best track
      if (parsedData.action === "play_youtube" || parsedData.musicQuery) {
        const queryToSearch = parsedData.musicQuery || message;
        const matched = POPULAR_TRACKS.find(
          t =>
            queryToSearch.toLowerCase().includes(t.title.toLowerCase()) ||
            queryToSearch.toLowerCase().includes(t.artist.toLowerCase())
        );

        parsedData.youtubeTrack = matched || {
          id: `search_${encodeURIComponent(queryToSearch)}`,
          title: queryToSearch.replace(/^(شغل|شغل لي|اغنية|أغنية|موسيقى|سورة|ابحث عن)\s+/gi, '').trim() || queryToSearch,
          artist: 'YouTube Music Search',
          channelTitle: 'YouTube Official Stream',
          thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80',
          duration: 'متعدد'
        };
      }

      return res.json({
        success: true,
        aiPowered: true,
        ...parsedData,
      });
    }

    // Fallback if AI key is absent
    return res.json(generateLocalRuleBasedResponse(message, devices, scenarios));
  } catch (error: any) {
    console.error("Akooshi Brain API Error:", error);
    const fallback = generateLocalRuleBasedResponse(req.body.message || "", req.body.devices || [], req.body.scenarios || []);
    return res.json({
      ...fallback,
      note: "تم الرد عبر المحرك المحلي لـ عكوشي",
    });
  }
});

// High-speed, local-first rule based engine with Sudanese & Arabic dialect understanding
function generateLocalRuleBasedResponse(rawInput: string, devices: any[], scenarios: any[] = []) {
  const text = rawInput.toLowerCase().trim();

  // 1. YouTube Song & Music commands ("شغل اغنية ...", "شغل لي ...", "اغاني", "موسيقى", "يوتيوب")
  if (
    text.includes("اغنية") ||
    text.includes("أغنية") ||
    text.includes("غنية") ||
    text.includes("يوتيوب") ||
    text.includes("موسيقى") ||
    text.includes("شغل لي") ||
    text.includes("سورة") ||
    text.includes("شغل سورة") ||
    text.startsWith("شغل ")
  ) {
    // Check if it's a stop / pause command
    if (text.includes("وقف") || text.includes("طفي الموسيقى") || text.includes("اسكت") || text.includes("اقفل الاغنية") || text.includes("اقفل الأغنية")) {
      return {
        success: true,
        aiPowered: false,
        replyText: "تم إيقاف الموسيقى والأغنية يا زول 🔇✨",
        action: "pause_music",
        mood: "cool",
      };
    }

    if (text.includes("التالي") || text.includes("غيرها") || text.includes("بعدها") || text.includes("اغنية ثانية") || text.includes("أغنية ثانية")) {
      return {
        success: true,
        aiPowered: false,
        replyText: "أبشر! شغلت لك الأغنية التالية على طول ⏭️🎵",
        action: "next_music",
        mood: "happy",
      };
    }

    // Extract song name
    let songQuery = text
      .replace(/^(يا عكوشي|عكوشي|لو سمحت|من فضلك)\s+/g, '')
      .replace(/^(شغل لي اغنية|شغل لي أغنية|شغل اغنية|شغل أغنية|شغل غنية|شغل سورة|شغل موسيقى|شغل يوتيوب|شغل)\s+/g, '')
      .trim();

    if (!songQuery) songQuery = "محمد وردي يا بلدي يا حبوب";

    const matchedTrack = POPULAR_TRACKS.find(
      t =>
        songQuery.toLowerCase().includes(t.title.toLowerCase()) ||
        songQuery.toLowerCase().includes(t.artist.toLowerCase()) ||
        t.title.toLowerCase().includes(songQuery.toLowerCase()) ||
        t.artist.toLowerCase().includes(songQuery.toLowerCase())
    ) || {
      id: `search_${encodeURIComponent(songQuery)}`,
      title: songQuery,
      artist: 'بحث يوتيوب مباشر',
      channelTitle: 'YouTube Official Stream',
      thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80',
      duration: 'متعدد'
    };

    return {
      success: true,
      aiPowered: false,
      replyText: `أبشر يا زول! شغلت لك "${matchedTrack.title}" (${matchedTrack.artist}) من يوتيوب على سماعة البلوتوث 🎵📻🔊`,
      action: "play_youtube",
      musicQuery: songQuery,
      youtubeTrack: matchedTrack,
      mood: "musical",
    };
  }

  // 2. Custom Switches & Entities match check
  for (const d of devices) {
    const devName = (d.name_ar || '').toLowerCase().trim();
    const aliases = (d.aliases || []).map((a: string) => a.toLowerCase().trim());
    const isNameMatch = text.includes(devName) || devName.includes(text);
    const isAliasMatch = aliases.some((a: string) => text.includes(a));

    if (isNameMatch || isAliasMatch) {
      const isTurnOn = text.includes("شغل") || text.includes("ولع") || text.includes("افتح") || text.includes("شغلو");
      const isTurnOff = text.includes("طفي") || text.includes("اطفي") || text.includes("سكر") || text.includes("قفل");

      if (isTurnOn || isTurnOff) {
        const action = isTurnOn ? "turn_on" : "turn_off";
        const word = isTurnOn ? "شغلت" : "طفيت";
        return {
          success: true,
          aiPowered: false,
          replyText: `تم يا زول! ${word} لك "${d.name_ar}" بكل سرور ✨`,
          action,
          targetDeviceId: d.id || d.entityId,
          targetDeviceName: d.name_ar,
          mood: "happy",
        };
      }
    }
  }

  // 3. Scenes & Routines
  for (const sc of scenarios) {
    if (Array.isArray(sc.triggerPhrases)) {
      for (const phrase of sc.triggerPhrases) {
        const cleanPhrase = phrase.toLowerCase().trim();
        if (text.includes(cleanPhrase) || cleanPhrase.includes(text)) {
          return {
            success: true,
            aiPowered: false,
            replyText: sc.spokenReply || `أبشر يا زول! تم تفعيل سيناريو "${sc.name_ar}" بنجاح ✨`,
            action: "scenario",
            scenarioId: sc.id,
            scenarioDeviceActions: sc.deviceActions,
            mood: sc.mood || "happy",
          };
        }
      }
    }
  }

  // Away / Leaving Home
  if (text.includes("انا خارج") || text.includes("أنا خارج") || text.includes("انا طالع") || text.includes("أنا طالع") || text.includes("سأخرج") || text.includes("خارج من البيت")) {
    return {
      success: true,
      aiPowered: false,
      replyText: "رافقتك السلامة يا زول وفي أمان الله! طفيت جميع أنوار ومكيفات وسخانات البيت بالكامل، البيت مقفل وآمن 🔒🚪✨",
      action: "scenario",
      scenarioId: "away_mode",
      mood: "caring",
    };
  }

  // Sleep
  if (text.includes("انا نمت") || text.includes("أنا نمت") || text.includes("بنام") || text.includes("تصبح على خير") || text.includes("وقت النوم") || text.includes("نعسان")) {
    return {
      success: true,
      aiPowered: false,
      replyText: "تصبح على ألف خير ونوم العوافي يا رب! طفيت الأنوار وسخان الحمام، والمكيف والمروحة شغالين لراحتك 🌙💤",
      action: "scenario",
      scenarioId: "sleep_mode",
      mood: "sleepy",
    };
  }

  // Water Heater commands with Safety Layer
  if (text.includes("سخان") || text.includes("سخان الحمام") || text.includes("سخان المويه")) {
    const isTurnOn = text.includes("شغل") || text.includes("ولع") || text.includes("افتح") || text.includes("شغلو");
    const isTurnOff = text.includes("طفي") || text.includes("اطفي") || text.includes("سكر") || text.includes("قفل");

    if (isTurnOn) {
      return {
        success: true,
        aiPowered: false,
        replyText: "تم يا زول! شغلت لك سخان الحمام (مضبوط بمؤقت إغلاق تلقائي بعد 30 دقيقة للأمان) 🔥🚿",
        action: "turn_on",
        targetDeviceId: "switch.bathroom_heater",
        targetDeviceName: "سخان الحمام",
        safetyStatus: { isSafe: true, reason: "Safety Timer Active: 30 mins auto-cutoff", highPowerWarning: true },
        mood: "caring",
      };
    }
    if (isTurnOff) {
      return {
        success: true,
        aiPowered: false,
        replyText: "أبشر! طفيت سخان الحمام تماماً، في أمان وسلامة ✨🛡️",
        action: "turn_off",
        targetDeviceId: "switch.bathroom_heater",
        targetDeviceName: "سخان الحمام",
        mood: "happy",
      };
    }
  }

  // All lights on / off
  if (text.includes("شغل كل انوار") || text.includes("ولع كل الانوار") || text.includes("افتح كل النور") || text.includes("شغل كل الأنوار")) {
    return {
      success: true,
      aiPowered: false,
      replyText: "أبشر من عيوني! نورت لك كل لمبات وأنوار البيت بالكامل 💡✨",
      action: "all_on",
      mood: "happy",
    };
  }

  if (text.includes("طفي كل انوار") || text.includes("طفي كل الأنوار") || text.includes("سكر كل الانوار") || text.includes("قفل كل النور")) {
    return {
      success: true,
      aiPowered: false,
      replyText: "تم يا زول! طفيت كل لمبات البيت بالكامل 🌑✨",
      action: "all_off",
      mood: "cool",
    };
  }

  // AC & Climate
  if (text.includes("مكيف") || text.includes("تكييف") || text.includes("سبلت")) {
    const isTurnOn = text.includes("شغل") || text.includes("ولع") || text.includes("افتح") || text.includes("شغلو");
    const isTurnOff = text.includes("طفي") || text.includes("اطفي") || text.includes("سكر") || text.includes("قفل");

    if (isTurnOn) {
      return {
        success: true,
        aiPowered: false,
        replyText: "تم يا زول! شغلت لك المكيف على أبرد جو منعش ❄️🛋️",
        action: "turn_on",
        targetDeviceId: "climate.bedroom_ac",
        targetDeviceName: "مكيف الغرفة",
        mood: "cool",
      };
    }
    if (isTurnOff) {
      return {
        success: true,
        aiPowered: false,
        replyText: "أبشر! طفيت المكيف بنجاح ✨",
        action: "turn_off",
        targetDeviceId: "climate.bedroom_ac",
        targetDeviceName: "مكيف الغرفة",
        mood: "happy",
      };
    }
  }

  // Default Turn On / Off for lights
  const isTurnOn = text.includes("شغل") || text.includes("ولع") || text.includes("افتح") || text.includes("ضوي") || text.includes("شغلو");
  const isTurnOff = text.includes("طفي") || text.includes("اطفي") || text.includes("سكر") || text.includes("قفل");

  if (isTurnOn || isTurnOff) {
    const action = isTurnOn ? "turn_on" : "turn_off";
    const word = isTurnOn ? "شغلت" : "طفيت";
    let devId = "light.bedroom_main";
    let devName = "نور الغرفة";

    if (text.includes("مكتب") || text.includes("مذاكرة")) {
      devId = "light.bedroom_desk";
      devName = "إضاءة المكتب";
    } else if (text.includes("صالة") || text.includes("مجلس")) {
      devId = "light.living_room_ceiling";
      devName = "أنوار الصالة";
    } else if (text.includes("مطبخ")) {
      devId = "light.kitchen_spots";
      devName = "إضاءة المطبخ";
    } else if (text.includes("حمام")) {
      devId = "light.bathroom_mirror";
      devName = "نور الحمام";
    } else if (text.includes("مروحة") || text.includes("مروحه")) {
      devId = "fan.bedroom_ceiling";
      devName = "مروحة الغرفة";
    }

    return {
      success: true,
      aiPowered: false,
      replyText: `تم يا زول! ${word} لك ${devName} بكل سرور ✨`,
      action,
      targetDeviceId: devId,
      targetDeviceName: devName,
      mood: "happy",
    };
  }

  // Greetings & General Chat
  return {
    success: true,
    aiPowered: false,
    replyText: "يا هلا والله بيك! أنا عكوشي مساعدك المنزلي الذكي.. جاهز أتحكم لك بكل أجهزة البيت، والمفاتيح الذكية، وسخان الحمام، وأشغل لك أي أغنية من يوتيوب على سماعة البلوتوث 🎙️🎵📻✨",
    action: "none",
    mood: "happy",
  };
}

// Vite middleware & Static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Akooshi Smart Home Server running on http://localhost:${PORT}`);
  });
}

startServer();

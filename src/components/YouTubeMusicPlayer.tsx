import React, { useState, useEffect, useRef } from 'react';
import { YouTubeTrack, BluetoothDeviceState } from '../types';
import { POPULAR_YOUTUBE_TRACKS, searchLocalYouTubeTracks } from '../data/youtubeDatabase';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  VolumeX, 
  Search, 
  Radio, 
  Bluetooth, 
  Repeat, 
  Shuffle, 
  Sparkles, 
  Youtube, 
  Music, 
  Maximize2, 
  Minimize2,
  ExternalLink,
  ListMusic
} from 'lucide-react';

interface YouTubeMusicPlayerProps {
  currentTrack: YouTubeTrack | null;
  setCurrentTrack: (track: YouTubeTrack) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  bluetoothState: BluetoothDeviceState;
  onVoiceSearch?: (query: string) => void;
  isMiniPlayer?: boolean;
  onToggleMiniPlayer?: () => void;
}

export const YouTubeMusicPlayer: React.FC<YouTubeMusicPlayerProps> = ({
  currentTrack,
  setCurrentTrack,
  isPlaying,
  setIsPlaying,
  bluetoothState,
  isMiniPlayer = false,
  onToggleMiniPlayer,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<YouTubeTrack[]>(POPULAR_YOUTUBE_TRACKS);
  const [isSearching, setIsSearching] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | 'sudan' | 'arabic' | 'quran' | 'chill'>('all');
  const [volume, setVolume] = useState(85);
  const [isMuted, setIsMuted] = useState(false);

  // If no track is selected yet, initialize with default
  const activeTrack: YouTubeTrack = currentTrack || POPULAR_YOUTUBE_TRACKS[0];

  // Perform search
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      setSearchResults(POPULAR_YOUTUBE_TRACKS);
      return;
    }

    setIsSearching(true);
    try {
      const res = await fetch('/api/youtube/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (data.tracks && data.tracks.length > 0) {
        setSearchResults(data.tracks);
      } else {
        setSearchResults(searchLocalYouTubeTracks(query));
      }
    } catch (err) {
      console.warn('YouTube search API error, using local catalog:', err);
      setSearchResults(searchLocalYouTubeTracks(query));
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectTrack = (track: YouTubeTrack) => {
    setCurrentTrack(track);
    setIsPlaying(true);
  };

  const handleNext = () => {
    const currentIndex = searchResults.findIndex((t) => t.id === activeTrack.id);
    let nextIndex = (currentIndex + 1) % searchResults.length;
    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * searchResults.length);
    }
    setCurrentTrack(searchResults[nextIndex]);
    setIsPlaying(true);
  };

  const handlePrevious = () => {
    const currentIndex = searchResults.findIndex((t) => t.id === activeTrack.id);
    const prevIndex = (currentIndex - 1 + searchResults.length) % searchResults.length;
    setCurrentTrack(searchResults[prevIndex]);
    setIsPlaying(true);
  };

  // Filter categories
  const filteredTracks = searchResults.filter((track) => {
    if (activeCategory === 'all') return true;
    if (activeCategory === 'sudan') {
      return (
        track.artist.includes('وردي') ||
        track.artist.includes('عثمان') ||
        track.artist.includes('مصطفى') ||
        track.artist.includes('ندى') ||
        track.artist.includes('إيمان') ||
        track.artist.includes('طه')
      );
    }
    if (activeCategory === 'arabic') {
      return (
        track.artist.includes('فيروز') ||
        track.artist.includes('عمرو') ||
        track.artist.includes('أصالة') ||
        track.artist.includes('المهندس') ||
        track.artist.includes('الجسمي') ||
        track.artist.includes('كلثوم')
      );
    }
    if (activeCategory === 'quran') {
      return track.title.includes('سورة') || track.artist.includes('العفاسي') || track.artist.includes('عبدالباسط');
    }
    if (activeCategory === 'chill') {
      return track.artist.includes('Ed Sheeran') || track.artist.includes('Lofi') || track.artist.includes('Weeknd');
    }
    return true;
  });

  // Extract clean video embed URL
  const getEmbedUrl = (track: YouTubeTrack) => {
    if (track.id.startsWith('search_')) {
      // If it's a search string query, use search embed query or fallback
      const q = track.id.replace('search_', '');
      return `https://www.youtube-nocookie.com/embed?listType=search&list=${encodeURIComponent(decodeURIComponent(q))}&autoplay=1&enablejsapi=1`;
    }
    return `https://www.youtube-nocookie.com/embed/${track.id}?autoplay=1&enablejsapi=1&rel=0&playsinline=1`;
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-red-950/40 via-rose-950/30 to-slate-900 border border-red-500/30 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-80 h-80 bg-red-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-500 text-white shadow-lg shadow-red-950/50">
              <Youtube className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">استوديو يوتيوب والموسيقى (YouTube Music)</h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 flex items-center gap-1">
                  <Radio className="w-3 h-3 text-red-400 animate-pulse" />
                  مباشر بالصوت
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                اطلب من عكوشي بالصوت: «يا عكوشي شغل اغنية محمد وردي» أو ابحث وشغل أي أغنية وفيديو مباشرة
              </p>
            </div>
          </div>

          {/* Bluetooth routing indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-850 border border-slate-700/80 text-xs">
            <Bluetooth className={`w-4 h-4 ${bluetoothState.connected ? 'text-blue-400 animate-pulse' : 'text-slate-500'}`} />
            <span className="text-slate-300">
              مخرج الصوت: <strong className="text-white">{bluetoothState.connected ? bluetoothState.deviceName : 'مكبر الصوت الداخلي'}</strong>
            </span>
          </div>
        </div>

        {/* Live Search Input Bar */}
        <form onSubmit={handleSearch} className="mt-5 relative z-10">
          <div className="relative flex items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في يوتيوب عن أي أغنية، فنان، أو سورة... (مثال: محمد وردي، فيروز، Shape of You، سورة الكهف)"
              className="w-full bg-slate-950/90 border border-slate-700/80 focus:border-red-500 rounded-xl py-3 pr-11 pl-28 text-sm text-white placeholder-slate-500 focus:outline-none shadow-inner transition-colors"
            />
            <Search className="w-5 h-5 text-slate-400 absolute right-3.5 pointer-events-none" />
            <button
              type="submit"
              disabled={isSearching}
              className="absolute left-2 px-4 py-1.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold rounded-lg shadow transition-all active:scale-95 disabled:opacity-50"
            >
              {isSearching ? 'جارٍ البحث...' : 'بحث في يوتيوب'}
            </button>
          </div>
        </form>
      </div>

      {/* Main Grid: YouTube Video Player + Playlist / Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left/Main Column: YouTube Video Embed & Player Deck */}
        <div className="lg:col-span-7 space-y-4">
          {/* Video IFrame Container */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative aspect-video bg-black flex items-center justify-center">
            {isPlaying ? (
              <iframe
                key={activeTrack.id}
                src={getEmbedUrl(activeTrack)}
                title={activeTrack.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              ></iframe>
            ) : (
              <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center group">
                <img
                  src={activeTrack.thumbnail}
                  alt={activeTrack.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-30 filter blur-sm group-hover:scale-105 transition-transform duration-700"
                />
                <div className="relative z-10 flex flex-col items-center gap-3">
                  <button
                    onClick={() => setIsPlaying(true)}
                    className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-xl shadow-red-900/60 transform hover:scale-110 transition-all active:scale-95"
                  >
                    <Play className="w-8 h-8 mr-1 fill-current" />
                  </button>
                  <div>
                    <h3 className="text-lg font-bold text-white line-clamp-1">{activeTrack.title}</h3>
                    <p className="text-xs text-red-300 font-medium">{activeTrack.artist}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Current Playing Track Banner & Media Controls */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={activeTrack.thumbnail}
                  alt={activeTrack.title}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-700 shadow-md shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-red-400 flex items-center gap-1">
                    <Music className="w-3 h-3" />
                    شغال الآن عبر عكوشي
                  </span>
                  <h4 className="text-sm sm:text-base font-bold text-white truncate">{activeTrack.title}</h4>
                  <p className="text-xs text-slate-400 truncate">
                    {activeTrack.artist} • <span className="text-slate-500">{activeTrack.channelTitle || 'YouTube'}</span>
                  </p>
                </div>
              </div>

              {/* Animated Equalizer Waves */}
              {isPlaying && (
                <div className="flex items-end gap-1 h-6 px-2 py-1 bg-slate-950 rounded-lg border border-slate-800 shrink-0">
                  <span className="w-1 bg-red-500 rounded-full animate-bounce" style={{ height: '70%', animationDuration: '0.6s' }}></span>
                  <span className="w-1 bg-rose-400 rounded-full animate-bounce" style={{ height: '100%', animationDuration: '0.4s' }}></span>
                  <span className="w-1 bg-red-400 rounded-full animate-bounce" style={{ height: '40%', animationDuration: '0.8s' }}></span>
                  <span className="w-1 bg-amber-400 rounded-full animate-bounce" style={{ height: '85%', animationDuration: '0.5s' }}></span>
                </div>
              )}
            </div>

            {/* Playback Controls Row */}
            <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsShuffle(!isShuffle)}
                  className={`p-2 rounded-lg text-xs transition-colors ${
                    isShuffle ? 'text-red-400 bg-red-500/10' : 'text-slate-500 hover:text-slate-300'
                  }`}
                  title="تشغيل عشوائي"
                >
                  <Shuffle className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsRepeat(!isRepeat)}
                  className={`p-2 rounded-lg text-xs transition-colors ${
                    isRepeat ? 'text-red-400 bg-red-500/10' : 'text-slate-500 hover:text-slate-300'
                  }`}
                  title="تكرار الأغنية"
                >
                  <Repeat className="w-4 h-4" />
                </button>
              </div>

              {/* Center Play/Pause/Skip Controls */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handlePrevious}
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
                  title="الأغنية السابقة"
                >
                  <SkipBack className="w-5 h-5" />
                </button>

                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-11 h-11 rounded-xl bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-lg shadow-red-950/60 transition-all active:scale-95"
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 mr-0.5 fill-current" />}
                </button>

                <button
                  onClick={handleNext}
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
                  title="الأغنية التالية"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>

              {/* Volume Slider */}
              <div className="flex items-center gap-2 w-28 sm:w-36">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-red-400" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    setVolume(parseInt(e.target.value) || 0);
                    if (isMuted) setIsMuted(false);
                  }}
                  className="w-full accent-red-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Categories & Track Playlist */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ListMusic className="w-4 h-4 text-red-400" />
                <span>قائمة الأغاني واليوتيوب</span>
              </h3>
              <span className="text-[11px] text-slate-400">{filteredTracks.length} مسار</span>
            </div>

            {/* Category Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none mb-3">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'sudan', label: '🇸🇩 سوداني كلاسيك' },
                { id: 'arabic', label: '🎵 طرب وفيروز' },
                { id: 'quran', label: '📖 قرآن كريم' },
                { id: 'chill', label: '🎧 هدوء و Lo-Fi' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id as any)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    activeCategory === cat.id
                      ? 'bg-red-600 text-white font-bold shadow-sm'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Scrollable Track Items */}
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {filteredTracks.map((track) => {
                const isCurrent = activeTrack.id === track.id;
                return (
                  <div
                    key={track.id}
                    onClick={() => handleSelectTrack(track)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                      isCurrent
                        ? 'bg-red-600/15 border-red-500/60 shadow-sm'
                        : 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-850'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={track.thumbnail}
                          alt={track.title}
                          className="w-11 h-11 rounded-lg object-cover border border-slate-700"
                        />
                        {isCurrent && isPlaying && (
                          <span className="absolute inset-0 bg-red-600/40 rounded-lg flex items-center justify-center">
                            <Play className="w-4 h-4 text-white fill-current animate-pulse" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h5 className={`text-xs font-bold truncate ${isCurrent ? 'text-red-300' : 'text-white'}`}>
                          {track.title}
                        </h5>
                        <p className="text-[11px] text-slate-400 truncate">{track.artist}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-mono text-slate-400 block">{track.duration}</span>
                      {isCurrent && (
                        <span className="text-[10px] text-red-400 font-bold">نشط 🔊</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Voice Suggestions Pill Box */}
          <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-xs text-slate-300 space-y-1">
            <div className="font-semibold text-red-400 flex items-center gap-1 text-[11px]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>جرب قل لعكوشي بالصوت:</span>
            </div>
            <div className="text-[11px] text-slate-400 flex flex-wrap gap-1 pt-1">
              <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800">«شغل اغنية محمد وردي»</span>
              <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800">«شغل اغنية فيروز»</span>
              <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800">«شغل سورة البقرة»</span>
              <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800">«وقف الموسيقى»</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

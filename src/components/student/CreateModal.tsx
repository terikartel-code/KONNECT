import React, { useRef, useState } from 'react';
import { Film, Globe, Image as ImageIcon, Sparkles, Star, Upload, X } from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { CAMPUS_IMAGES } from '../../data/seedData';
import { ExploreCategory, MediaAsset, MediaFilter, Story } from '../../types/hallpass';
import { compressImageFileToDataUrl } from '../../utils/mediaStorage';
import { CloseFriendsModal } from '../common/CloseFriendsModal';
import { MediaRenderer } from '../common/MediaRenderer';

interface CreateModalProps {
  initialMode?: 'post' | 'story' | 'reel';
  onClose: () => void;
}

const SAMPLE_MEDIA_OPTIONS: { label: string; asset: MediaAsset }[] = [
  {
    label: 'Main Quad',
    asset: { id: 'sm_quad', type: 'image', url: CAMPUS_IMAGES.quadSunset },
  },
  {
    label: 'Friday Lights',
    asset: { id: 'sm_fb', type: 'image', url: CAMPUS_IMAGES.footballNight },
  },
  {
    label: 'Gym Game',
    asset: { id: 'sm_bb', type: 'image', url: CAMPUS_IMAGES.basketballGym },
  },
  {
    label: 'Robotics Lab',
    asset: { id: 'sm_rb', type: 'image', url: CAMPUS_IMAGES.roboticsLab },
  },
  {
    label: 'Library Desk',
    asset: { id: 'sm_art', type: 'image', url: CAMPUS_IMAGES.artSketchbook },
  },
  {
    label: 'Spirit Poster',
    asset: {
      id: 'sm_sp',
      type: 'poster',
      posterTheme: 'spirit_week',
      posterTitle: 'Wildcat Spirit Day',
      posterSubtitle: 'Show your maroon & gold across campus today!',
      posterBadge: 'Campus Highlight',
    },
  },
  {
    label: 'Study Card',
    asset: {
      id: 'sm_ap',
      type: 'poster',
      posterTheme: 'ap_bio',
      posterTitle: 'Library Study Session',
      posterSubtitle: '2nd floor tables · Finals prep squad',
      posterBadge: 'Study Grind',
    },
  },
];

const FILTERS: { id: MediaFilter; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Cool' },
  { id: 'vivid', label: 'Vivid' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'bw', label: 'B&W' },
];

const LOCATIONS = [
  'Main Quad',
  'Gymnasium',
  'Cafeteria',
  'Library',
  'Football Stadium',
  'Robotics Lab',
  'Track Field',
  'Auditorium',
];

const STICKERS: NonNullable<Story['sticker']>[] = [
  'Spirit Week',
  'Game Day',
  'Study Grind',
  'Prom 2026',
  'Go Wildcats!',
];

export const CreateModal: React.FC<CreateModalProps> = ({
  initialMode = 'post',
  onClose,
}) => {
  const { state, currentUser, createPost, createStory, createReel } = useHallPass();
  const [mode, setMode] = useState<'post' | 'story' | 'reel'>(initialMode);
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset>(SAMPLE_MEDIA_OPTIONS[0].asset);
  const [filter, setFilter] = useState<MediaFilter>('normal');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('Main Quad');
  const [category, setCategory] = useState<Exclude<ExploreCategory, 'All'>>('Events');
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);

  // Story specific
  const [storyText, setStoryText] = useState('');
  const [sticker, setSticker] = useState<Story['sticker'] | undefined>('Spirit Week');
  const [storyAudience, setStoryAudience] = useState<'everyone' | 'close_friends'>('everyone');
  const [closeFriendsOpen, setCloseFriendsOpen] = useState(false);
  const [includePoll, setIncludePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('Who’s going to Friday’s game?');
  const [pollOptionA, setPollOptionA] = useState('Front row!');
  const [pollOptionB, setPollOptionB] = useState('Watching highlights');

  // Reel specific
  const [audioTrack, setAudioTrack] = useState('Original Audio · Campus Sound');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!currentUser) return null;

  const previewMedia: MediaAsset = {
    ...selectedAsset,
    id: `m_${Date.now()}`,
    filter,
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 720, 0.72);
      setSelectedAsset({
        id: `up_${Date.now()}`,
        type: 'image',
        url: compressed,
      });
    } catch {
      // Ignore malformed file
    } finally {
      e.target.value = '';
    }
  };

  const toggleTagUser = (id: string) => {
    setTaggedUserIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const appendToCaption = (snippet: string) => {
    setCaption((prev) => (prev ? `${prev.trim()} ${snippet} ` : `${snippet} `));
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'post') {
      createPost({
        media: [previewMedia],
        caption: caption || 'Another day at Central High! #SpiritWeek',
        location,
        category,
        taggedUserIds,
      });
    } else if (mode === 'story') {
      createStory({
        media: previewMedia,
        textOverlay: storyText,
        sticker,
        audience: storyAudience,
        pollQuestion: includePoll ? pollQuestion : undefined,
        pollOptionA: includePoll ? pollOptionA : undefined,
        pollOptionB: includePoll ? pollOptionB : undefined,
      });
    } else {
      createReel({
        media: previewMedia,
        caption: caption || 'Campus highlight reel! #FridayNightLights',
        audioTrack,
        category,
      });
    }
    onClose();
  };

  const classmates = state.users.filter(
    (u) => u.id !== currentUser.id && u.role !== 'admin' && u.status === 'active'
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setMode('post')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'post'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Post</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('story')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'story'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Story</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('reel')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'reel'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Reel</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Close creator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePublish} className="grid grid-cols-1 md:grid-cols-2">
          {/* Left Preview + Media Picker */}
          <div className="p-5 bg-zinc-50 dark:bg-zinc-950 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 space-y-4">
            <div
              className={`relative rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-200 dark:bg-zinc-900 mx-auto ${
                mode === 'post' ? 'aspect-square max-w-[320px]' : 'aspect-[9/14] max-w-[240px]'
              }`}
            >
              <MediaRenderer media={previewMedia} isReelAnimated={mode === 'reel'} />
              {mode === 'story' && (
                <div className="absolute inset-x-4 bottom-6 flex flex-col items-center gap-2 pointer-events-none">
                  {sticker && (
                    <span className="px-3 py-1 rounded-lg bg-white text-zinc-950 font-display font-bold text-xs shadow">
                      {sticker}
                    </span>
                  )}
                  {storyText && (
                    <span className="px-3 py-1.5 rounded-xl bg-black/65 text-white text-xs text-center">
                      {storyText}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Upload or Sample Media */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  Choose Campus Media
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload File</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                />
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {SAMPLE_MEDIA_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSelectedAsset(opt.asset)}
                    className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selectedAsset.id === opt.asset.id
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter Picker */}
            <div>
              <span className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                Filter
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                      filter === f.id
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 border-transparent'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Form Controls */}
          <div className="p-5 space-y-4 flex flex-col justify-between max-h-[75vh] overflow-y-auto">
            {mode === 'story' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Story Text Overlay
                  </label>
                  <input
                    type="text"
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                    placeholder="What's happening on campus right now?"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Campus Sticker
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSticker(undefined)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        !sticker
                          ? 'border-rose-500 text-rose-600'
                          : 'border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      None
                    </button>
                    {STICKERS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSticker(s)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          sticker === s
                            ? 'bg-rose-600 text-white border-transparent'
                            : 'border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Story Audience (Everyone vs Close Friends) */}
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                      Story Audience
                    </span>
                    <button
                      type="button"
                      onClick={() => setCloseFriendsOpen(true)}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Manage Close Friends ({(currentUser.closeFriends || []).length})
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setStoryAudience('everyone')}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        storyAudience === 'everyone'
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 border-transparent'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Everyone</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoryAudience('close_friends')}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        storyAudience === 'close_friends'
                          ? 'bg-emerald-600 text-white border-transparent'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>Close Friends</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-sm font-semibold">Add Interactive Poll</span>
                    <input
                      type="checkbox"
                      checked={includePoll}
                      onChange={(e) => setIncludePoll(e.target.checked)}
                      className="w-4 h-4 accent-rose-600"
                    />
                  </label>
                  {includePoll && (
                    <div className="mt-3 space-y-2.5">
                      <input
                        type="text"
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        placeholder="Ask a question..."
                        className="w-full h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={pollOptionA}
                          onChange={(e) => setPollOptionA(e.target.value)}
                          placeholder="Option 1"
                          className="w-full h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                        />
                        <input
                          type="text"
                          value={pollOptionB}
                          onChange={(e) => setPollOptionB(e.target.value)}
                          placeholder="Option 2"
                          className="w-full h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Caption (@mentions & #hashtags)
                  </label>
                  <textarea
                    rows={3}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Write a caption for your classmates..."
                    className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40 resize-none"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {state.settings.trendingHashtags.slice(0, 4).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => appendToCaption(tag)}
                        className="px-2 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as Exclude<ExploreCategory, 'All'>)
                      }
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                    >
                      <option value="Events">Events</option>
                      <option value="Sports">Sports</option>
                      <option value="Clubs">Clubs</option>
                      <option value="Memes">Memes</option>
                    </select>
                  </div>

                  {mode === 'post' ? (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                        Location
                      </label>
                      <select
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                      >
                        {LOCATIONS.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                        Audio Track
                      </label>
                      <input
                        type="text"
                        value={audioTrack}
                        onChange={(e) => setAudioTrack(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                      />
                    </div>
                  )}
                </div>

                {mode === 'post' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                      Tag Classmates
                    </label>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {classmates.map((u) => {
                        const selected = taggedUserIds.includes(u.id);
                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => toggleTagUser(u.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                              selected
                                ? 'bg-sky-600 text-white border-transparent'
                                : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            @{u.username}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Share {mode === 'post' ? 'Post' : mode === 'story' ? 'Story' : 'Reel'}
              </button>
            </div>
          </div>
        </form>
      </div>
      {closeFriendsOpen && (
        <CloseFriendsModal onClose={() => setCloseFriendsOpen(false)} />
      )}
    </div>
  );
};

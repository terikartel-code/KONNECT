import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { MarketCategory, MarketListing } from '../../types/hallpass';
import { compressImageFileToDataUrl } from '../../utils/mediaStorage';
import { formatRelativeTime } from '../../utils/time';
import { Avatar } from '../common/Avatar';
import { VerifiedBadge } from '../common/VerifiedBadge';

interface CampusMarketplaceProps {
  onOpenProfile: (userId: string) => void;
  onMessageSeller: (sellerId: string) => void;
  onOpenBoostShop: (listingId: string) => void;
}

const MARKET_CATEGORIES: ('All' | MarketCategory)[] = [
  'All',
  'Snacks & Drinks',
  'Books & Notes',
  'Fashion & Kicks',
  'Tech & Gear',
  'Services',
];

export const CampusMarketplace: React.FC<CampusMarketplaceProps> = ({
  onOpenProfile,
  onMessageSeller,
  onOpenBoostShop,
}) => {
  const {
    state,
    currentUser,
    createMarketListing,
    toggleMarketListingSold,
    deleteMarketListing,
    startOrGetChat,
    sendMessage,
    showToast,
  } = useHallPass();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | MarketCategory>('All');
  const [createOpen, setCreateOpen] = useState(false);

  // New listing state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceUgx, setPriceUgx] = useState('');
  const [itemCategory, setItemCategory] = useState<MarketCategory>('Snacks & Drinks');
  const [condition, setCondition] = useState<MarketListing['condition']>('New');
  const [contactNote, setContactNote] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!currentUser) return null;

  const q = query.trim().toLowerCase();
  const filtered = [...state.marketListings]
    .filter((item) => {
      const seller = state.users.find((u) => u.id === item.sellerId);
      if (!seller || seller.status !== 'active') return false;
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        seller.username.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (a.status === 'active' && b.status !== 'active') return -1;
      if (a.status !== 'active' && b.status === 'active') return 1;
      if (a.isBoosted && !b.isBoosted) return -1;
      if (!a.isBoosted && b.isBoosted) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 960, 0.78);
      setImageUrl(dataUrl);
    } catch {
      showToast('Could not process that image');
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = parseInt(priceUgx.replace(/[^0-9]/g, ''), 10);
    if (!title.trim() || !description.trim() || Number.isNaN(numericPrice)) {
      showToast('Please enter item title, price in UGX, and description.');
      return;
    }
    createMarketListing({
      title,
      description,
      priceUgx: numericPrice,
      category: itemCategory,
      condition,
      imageUrl,
      contactNote,
    });
    setTitle('');
    setDescription('');
    setPriceUgx('');
    setContactNote('');
    setImageUrl(undefined);
    setCreateOpen(false);
  };

  const handleContactSeller = (item: MarketListing) => {
    if (item.sellerId === currentUser.id) return;
    const chatId = startOrGetChat([item.sellerId]);
    if (chatId) {
      sendMessage(
        chatId,
        `Hi! Is "${item.title}" (UGX ${item.priceUgx.toLocaleString()}) still available on School Plug?`
      );
      onMessageSeller(item.sellerId);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <ShoppingBag className="w-4 h-4" />
            <span>School Plug · Campus Marketplace</span>
          </div>
          <h2 className="font-display font-bold text-lg mt-0.5">
            Buy & Sell Around School
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Snacks, revision notes, sneakers, photography, and student hustles in UGX.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-11 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Sell Item</span>
        </button>
      </div>

      {/* Search + Category Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search snacks, notes, calculators, services..."
            className="w-full h-11 pl-11 pr-10 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/35"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4 text-zinc-500" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {MARKET_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                category === cat
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center">
          <ShoppingBag className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <p className="font-display font-bold text-base">No listings match right now</p>
          <p className="text-sm text-zinc-500 mt-1">
            Be the first to post an item or service for your classmates!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const seller = state.users.find((u) => u.id === item.sellerId);
            if (!seller) return null;
            const isMine = seller.id === currentUser.id;
            const isSold = item.status === 'sold';

            return (
              <div
                key={item.id}
                className={`bg-white dark:bg-zinc-900 border rounded-2xl overflow-hidden flex flex-col justify-between transition-transform ${
                  item.isBoosted && !isSold
                    ? 'border-amber-400/80 dark:border-amber-500/60'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div>
                  {/* 4:3 Media or Fallback */}
                  <div className="relative aspect-[4/3] bg-zinc-100 dark:bg-zinc-950 overflow-hidden">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${isSold ? 'opacity-50 grayscale' : ''}`}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-sky-50 to-zinc-100 dark:from-slate-900 dark:to-zinc-950">
                        <ShoppingBag className="w-8 h-8 text-zinc-400 mb-2" />
                        <span className="text-xs font-semibold text-zinc-500 line-clamp-2">
                          {item.title}
                        </span>
                      </div>
                    )}
                    {isSold && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <span className="px-3 py-1 rounded-lg bg-zinc-950 text-white text-xs font-bold uppercase tracking-wider">
                          Sold Out
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                      <span className="truncate">
                        {item.category} · {item.condition}
                      </span>
                      {item.isBoosted && !isSold && (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold shrink-0">
                          Featured
                        </span>
                      )}
                    </div>

                    <h3 className="font-display font-bold text-base leading-snug line-clamp-2">
                      {item.title}
                    </h3>

                    <div className="font-mono-num font-extrabold text-base text-rose-600 dark:text-rose-400">
                      UGX {item.priceUgx.toLocaleString()}
                    </div>

                    <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    {item.contactNote && (
                      <div className="text-xs text-zinc-500 truncate">
                        Pickup: {item.contactNote}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Seller + Actions */}
                <div className="px-4 pb-4 pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(seller.id)}
                    className="w-full flex items-center justify-between text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Avatar user={seller} size="xs" />
                      <span className="text-xs font-semibold truncate">@{seller.username}</span>
                      {seller.isVerified && <VerifiedBadge size="xs" />}
                    </span>
                    <span className="text-[11px] text-zinc-400 shrink-0">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </button>

                  {isMine ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleMarketListingSold(item.id)}
                        className="flex-1 h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isSold ? 'Relist' : 'Mark Sold'}</span>
                      </button>
                      {!item.isBoosted && !isSold && (
                        <button
                          type="button"
                          onClick={() => onOpenBoostShop(item.id)}
                          className="h-10 px-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-zinc-950 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>Boost</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteMarketListing(item.id)}
                        className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 text-rose-600 flex items-center justify-center hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        aria-label="Delete listing"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isSold}
                      onClick={() => handleContactSeller(item)}
                      className="w-full h-11 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{isSold ? 'Sold Out' : 'Message Seller'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sell Item Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Post on School Plug</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">
                What are you selling?
              </label>
              <input
                type="text"
                required
                maxLength={90}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fresh Rolex, Casio Calculator, Math Tutoring"
                className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Price (UGX)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={500}
                  value={priceUgx}
                  onChange={(e) => setPriceUgx(e.target.value)}
                  placeholder="5000"
                  className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Category
                </label>
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value as MarketCategory)}
                  className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                >
                  {MARKET_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Condition
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as MarketListing['condition'])}
                  className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                >
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Service">Service</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Pickup Spot
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={contactNote}
                  onChange={(e) => setContactNote(e.target.value)}
                  placeholder="e.g. Canteen at break"
                  className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                required
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell classmates about your item or service..."
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
              />
            </div>

            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
              {imageUrl ? (
                <div className="relative rounded-xl overflow-hidden aspect-[4/3] border border-zinc-200 dark:border-zinc-800">
                  <img src={imageUrl} alt="Item preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageUrl(undefined)}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full h-11 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300 inline-flex items-center justify-center gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Add Photo (Optional)</span>
                </button>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
              >
                Post Item
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

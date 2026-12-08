import React, { useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  Copy,
  Megaphone,
  Smartphone,
  Sparkles,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { MobileMoneyProvider, PaymentProductType } from '../../types/hallpass';
import { formatRelativeTime } from '../../utils/time';

interface KonnectShopModalProps {
  initialProduct?: PaymentProductType;
  initialListingId?: string;
  onClose: () => void;
}

export const KonnectShopModal: React.FC<KonnectShopModalProps> = ({
  initialProduct = 'blue_tick',
  initialListingId = '',
  onClose,
}) => {
  const { state, currentUser, submitPaymentOrder, showToast } = useHallPass();
  const [productType, setProductType] = useState<PaymentProductType>(initialProduct);
  const [provider, setProvider] = useState<MobileMoneyProvider>('mtn_momo');
  const [transactionId, setTransactionId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [details, setDetails] = useState('');
  const [targetListingId, setTargetListingId] = useState(initialListingId);
  const [error, setError] = useState('');

  if (!currentUser) return null;

  const s = state.settings;
  const myListings = state.marketListings.filter(
    (m) => m.sellerId === currentUser.id && m.status === 'active' && !m.isBoosted
  );
  const myOrders = state.paymentOrders
    .filter((o) => o.buyerId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const products: {
    id: PaymentProductType;
    title: string;
    subtitle: string;
    priceUgx: number;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'blue_tick',
      title: 'Verified Blue Tick',
      subtitle: 'Official verified badge on your profile & posts',
      priceUgx: s.vipBadgePriceUgx,
      Icon: BadgeCheck,
    },
    {
      id: 'vip_flair',
      title: 'Custom VIP Flair',
      subtitle: 'Pick your own campus title (e.g. Campus VIP)',
      priceUgx: s.vipBadgePriceUgx,
      Icon: Sparkles,
    },
    {
      id: 'pinned_shoutout',
      title: 'Pinned Feed Shoutout',
      subtitle: 'Pin your event, birthday, or hustle banner at top',
      priceUgx: s.shoutoutPriceUgx,
      Icon: Megaphone,
    },
    {
      id: 'market_boost',
      title: 'Boost School Plug Item',
      subtitle: 'Pin your marketplace item at #1 on School Plug',
      priceUgx: s.marketBoostPriceUgx,
      Icon: TrendingUp,
    },
  ];

  const selectedProduct = products.find((p) => p.id === productType) || products[0];
  const receiverNumber =
    provider === 'mtn_momo' ? s.mtnMomoNumber.trim() : s.airtelMoneyNumber.trim();

  const handleCopyNumber = async () => {
    if (!receiverNumber) return;
    try {
      await navigator.clipboard.writeText(receiverNumber);
      showToast('Mobile Money number copied');
    } catch {
      showToast('Copy failed — please dial manually');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (productType === 'vip_flair' && !details.trim()) {
      setError('Enter the custom flair badge title you want.');
      return;
    }
    if (productType === 'pinned_shoutout' && details.trim().length < 5) {
      setError('Write your shoutout message first.');
      return;
    }
    if (productType === 'market_boost' && !targetListingId) {
      setError('Select one of your active School Plug listings to boost.');
      return;
    }
    const res = submitPaymentOrder({
      provider,
      productType,
      transactionId,
      senderPhone,
      details,
      targetListingId: productType === 'market_boost' ? targetListingId : undefined,
    });
    if (!res.ok) {
      setError(res.error || 'Could not submit payment.');
      return;
    }
    setTransactionId('');
    setDetails('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base">KONNECT Boosts & Shop</h2>
            <p className="text-xs text-zinc-500">
              Pay easily with MTN MoMo or Airtel Money
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Close shop"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* 1. Pick Perk */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-zinc-500">1. Choose what to unlock</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {products.map((item) => {
                const active = productType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProductType(item.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <item.Icon
                        className={`w-4 h-4 ${
                          active ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'
                        }`}
                      />
                      <span className="text-xs font-bold font-mono-num text-zinc-900 dark:text-zinc-100">
                        UGX {item.priceUgx.toLocaleString()}
                      </span>
                    </div>
                    <div className="font-semibold text-sm mt-2">{item.title}</div>
                    <div className="text-xs text-zinc-500 mt-0.5 leading-snug">
                      {item.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Choose MTN MoMo or Airtel Money */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-zinc-500">2. Send Mobile Money</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProvider('mtn_momo')}
                className={`h-11 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  provider === 'mtn_momo'
                    ? 'bg-amber-400 text-zinc-950 border-amber-500'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>MTN MoMo</span>
              </button>
              <button
                type="button"
                onClick={() => setProvider('airtel_money')}
                className={`h-11 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  provider === 'airtel_money'
                    ? 'bg-red-600 text-white border-red-700'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Airtel Money</span>
              </button>
            </div>

            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>
                  Send <strong className="text-zinc-900 dark:text-zinc-100 font-mono-num">UGX {selectedProduct.priceUgx.toLocaleString()}</strong> to:
                </span>
                <span>{s.momoRecipientName || 'TERI KONNECT'}</span>
              </div>

              {receiverNumber ? (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-mono-num text-lg font-bold tracking-wide text-zinc-950 dark:text-zinc-50">
                    {receiverNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyNumber}
                    className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Admin hasn&apos;t set a {provider === 'mtn_momo' ? 'MTN MoMo' : 'Airtel Money'} number yet—ask TERI Admin at school or set it in Admin → Payments & Updates.
                </p>
              )}
            </div>
          </div>

          {/* 3. Confirm Transaction ID */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="text-xs font-semibold text-zinc-500">
              3. Paste your SMS Transaction ID
            </div>

            {productType === 'vip_flair' && (
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Custom Flair Title
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="e.g. Campus Legend, Varsity #10, Photographer"
                  className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                />
              </div>
            )}

            {productType === 'pinned_shoutout' && (
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Shoutout / Promo Message
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="e.g. Fresh Rolex & chapati by the hostel gate every break! DM @..."
                  className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
                />
              </div>
            )}

            {productType === 'market_boost' && (
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Select Item to Boost
                </label>
                {myListings.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    Post an item on School Plug first, then come back to boost it!
                  </p>
                ) : (
                  <select
                    value={targetListingId}
                    onChange={(e) => setTargetListingId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  >
                    <option value="">Choose your listing...</option>
                    {myListings.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} · UGX {m.priceUgx.toLocaleString()}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  Your Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="e.g. 0772 123 456"
                  className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  MoMo / Airtel Transaction ID
                </label>
                <input
                  type="text"
                  required
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. MP261208.1142.A9"
                  className="w-full h-11 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
            >
              Submit UGX {selectedProduct.priceUgx.toLocaleString()} Order
            </button>
          </form>

          {/* My Orders */}
          {myOrders.length > 0 && (
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="text-xs font-semibold text-zinc-500">Your Payment Requests</div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {myOrders.slice(0, 5).map((ord) => (
                  <div key={ord.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold capitalize truncate">
                        {ord.productType.replace('_', ' ')} · UGX {ord.amountUgx.toLocaleString()}
                      </div>
                      <div className="text-zinc-500 font-mono-num truncate">
                        {ord.provider === 'mtn_momo' ? 'MTN MoMo' : 'Airtel Money'} · TX {ord.transactionId} · {formatRelativeTime(ord.createdAt)}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                        ord.status === 'approved'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : ord.status === 'rejected'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {ord.status === 'approved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : ord.status === 'rejected' ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span className="capitalize">{ord.status}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

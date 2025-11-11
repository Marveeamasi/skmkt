'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/context/UserContext';
import { MdGroup, MdShare, MdCheckCircle } from 'react-icons/md';
import type { Toast } from '@/types/index';
import { logError } from '@/utils/logError';

interface GroupBuy {
  id: string;
  offer_id: string;
  creator_id: string;
  num_members: number;
  price_per_member: number;
  currency: string;
  status: 'open' | 'complete' | 'cancelled';
  members_count: number;
}

interface GroupBuyBtnProps {
  offerId: string;
  offerTitle: string;
  offerPrice: number;
  offerCurrency: string;
  vendorId: string;
  setToast: (toast: Toast | null) => void;
  mutate?: () => void;
}

export default function GroupBuyBtn({
  offerId,
  offerTitle,
  offerPrice,
  offerCurrency,
  vendorId,
  setToast,
  mutate,
}: GroupBuyBtnProps) {
  const { user } = useUser();
  const currentUserId = user?.id;
  const [groupBuy, setGroupBuy] = useState<GroupBuy | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [numMembers, setNumMembers] = useState(2);
  const [pricePerMember, setPricePerMember] = useState(offerPrice * 0.8);
  const [isLoading, setIsLoading] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [showJoinConfirm, setShowJoinConfirm] = useState(false);

  // Fetch group buy + join status
  const fetchGroupBuy = useCallback(async () => {
    if (!currentUserId) return;

    const { data, error } = await supabase
      .from('group_buys')
      .select('*')
      .eq('offer_id', offerId)
      .eq('status', 'open')
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching group buy:', error);
      return;
    }

    setGroupBuy(data);

    if (data) {
      const { count } = await supabase
        .from('signed_contracts')
        .select('*', { count: 'exact', head: true })
        .eq('contract_id', data.id)
        .eq('buyer_id', currentUserId)
        .eq('step', 'buy');

      setIsJoined(!!count && count > 0);
    }
  }, [offerId, currentUserId]);

  useEffect(() => {
    fetchGroupBuy();
  }, [fetchGroupBuy]);

  const totalOriginal = offerPrice * numMembers;
  const totalGroup = pricePerMember * numMembers;
  const savings = totalOriginal - totalGroup;

  const handleCreate = async () => {
    if (!currentUserId) {
      setToast({ message: 'Please log in', type: 'info' });
      return;
    }

    setIsLoading(true);
    try {
      const { data: groupId, error } = await supabase.rpc('create_group_buy', {
        p_offer_id: offerId,
        p_num_members: numMembers,
        p_price_per_member: pricePerMember,
        p_currency: offerCurrency,
        p_creator_id: currentUserId,
      });

      if (error) throw error;

      // If not vendor, they auto-join → insert signed_contracts with groupId
      if (currentUserId !== vendorId) {
        await supabase.rpc('join_group_buy', {
          p_group_id: groupId,
          p_user_id: currentUserId,
          p_amount: pricePerMember,
          p_currency: offerCurrency,
        });
      }

      setToast({ message: 'Group buy created!', type: 'success' });
      mutate?.();
      setIsOpen(false);
    } catch (err) {
      setToast({ message: 'Failed to create group buy', type: 'error' });
      logError(err, {context: 'handleCreate group buy from groupbuy btn'})
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!groupBuy || !currentUserId) return;
    setIsLoading(true);
    try {
      await supabase.rpc('join_group_buy', {
        p_group_id: groupBuy.id,
        p_user_id: currentUserId,
        p_amount: groupBuy.price_per_member,
        p_currency: groupBuy.currency,
      });

      setIsJoined(true);
      setShowJoinConfirm(false);
      setToast({ message: 'Joined! Payment in escrow.', type: 'success' });
      mutate?.();
    } catch (err) {
      setToast({ message: 'Failed to join', type: 'error' });
      logError(err, {context: 'handle join from groupbuy btn'})
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = () => {
    const url = `${window.location.origin}/offer/${offerId}`;
    if (navigator.share) {
      navigator.share({ title: `Group Buy: ${offerTitle}`, url });
    } else {
      navigator.clipboard.writeText(url);
      setToast({ message: 'Link copied!', type: 'info' });
    }
  };

  const isVendor = currentUserId === vendorId;
  const isCreator = groupBuy?.creator_id === currentUserId;
  const canShare = isJoined || isCreator || isVendor;

  // === UI States ===
  if (!groupBuy) {
    return (
      <>
        <button
          onClick={() => setIsOpen(true)}
          className="mt-2 w-fit text-xs bg-[var(--light)] text-[var(--black)] px-3 py-1.5 rounded-full flex items-center justify-center gap-1"
        >
          <MdGroup className='text-2xl'/> Create Group Buy to {isVendor ? 'Offer in Bulk' : 'Buy in Bulk'}
        </button>

        {/* Create Modal */}
        {isOpen && (
          <div className="fixed inset-0 bg-[#88888823] backdrop-blur-[1px] z-[1111] flex items-center justify-center p-4">
            <div className="bg-[var(--white)] shadow-lg rounded-xl p-6 max-w-sm w-full space-y-4">
              <h3 className="text-lg font-bold text-[var(--primary)]">Create Group Buy</h3>

              <div className="text-sm space-y-2">
                <p>Original: {offerPrice} {offerCurrency}</p>
                <p>Total: {totalOriginal.toFixed(2)} {offerCurrency}</p>
                <p className="text-[var(--accent)] font-medium">
                  Group Price: {totalGroup.toFixed(2)} {offerCurrency} (Save {savings.toFixed(2)})
                </p>
              </div>

              <div className="space-y-3">
                <label className="block">
                  <span className="text-xs">Members (min 2)</span>
                  <input
                    type="number"
                    min={2}
                    value={numMembers}
                    onChange={(e) => setNumMembers(Math.max(2, Number(e.target.value)))}
                    className="w-full mt-1 p-2 border rounded text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs">Price per Member</span>
                  <input
                    type="number"
                    step="0.01"
                    value={pricePerMember}
                    onChange={(e) => setPricePerMember(Number(e.target.value))}
                    className="w-full mt-1 p-2 border rounded text-sm"
                  />
                </label>
              </div>

              {!isVendor && (
                <p className="text-xs text-orange-600">
                  You’ll pay {pricePerMember} {offerCurrency} as the first member.
                </p>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => setIsOpen(false)}
                  className="flex-1 py-2 border rounded-full text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={isLoading || pricePerMember <= 0}
                  className="flex-1 py-2 bg-[var(--primary)] text-white rounded-full text-sm disabled:opacity-50"
                >
                  {isLoading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // === Group Buy Exists ===
  return (
    <>
      <div className="mt-2 space-y-1">
        {canShare ? (
          <button
            onClick={handleShare}
            className="w-fit text-xs bg-[var(--light)] text-[var(--black)] px-3 py-1.5 rounded-full flex items-center justify-center gap-1"
          >
            <MdShare className='text-2xl'/> Share group buy({groupBuy.members_count}/{groupBuy.num_members})
          </button>
        ) : (
          <button
            onClick={() => setShowJoinConfirm(true)}
            className="w-fit text-xs bg-[var(--light)] text-[var(--black)] px-3 py-1.5 rounded-full flex items-center justify-center gap-1"
          >
            <MdGroup className='text-2xl'/> Join & Pay {groupBuy.price_per_member} {groupBuy.currency}
            <span className="ml-1 text-[10px]">
              ({groupBuy.members_count}/{groupBuy.num_members})
            </span>
          </button>
        )}
      </div>

      {/* Join Confirmation */}
      {showJoinConfirm && !isJoined && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--white)] rounded-xl p-6 max-w-sm w-full text-center space-y-4">
            <MdCheckCircle className="mx-auto text-5xl text-[var(--accent)]" />
            <h3 className="text-lg font-bold">Join Group Buy?</h3>
            <p className="text-sm text-[var(--dark)]">
              Pay <strong>{groupBuy.price_per_member} {groupBuy.currency}</strong> to escrow.
              <br />
              Refundable if group doesn&apos;t complete.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowJoinConfirm(false)}
                className="flex-1 py-2 border rounded-full text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleJoin}
                disabled={isLoading}
                className="flex-1 py-2 bg-[var(--primary)] text-white rounded-full text-sm disabled:opacity-50"
              >
                {isLoading ? 'Joining...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
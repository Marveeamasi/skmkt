"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/context/UserContext";
import { useRouter } from "next/navigation";
import {
  MdGroup,
  MdSearch,
  MdExitToApp,
  MdCheckCircle,
  MdHourglassEmpty,
  MdLink,
} from "react-icons/md";
import moment from "moment";
import Image from "next/image";
import Link from "next/link";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { logError } from "@/utils/logError";
import { Toast } from "@/types";
import Confirm from "@/components/Confirm";

export type GroupBuyWithOffer = {
  id: string;
  offer_id: string;
  creator_id: string;
  num_members: number;
  price_per_member: number;
  currency: string;
  status: 'open' | 'complete' | 'cancelled';
  members_count: number;
  created_at: string;
  updated_at: string;
  offer: {
    id: string;
    title: string;
    media: string[];
    vendorid: string;
    price: number;
    priceunit: string;
  };
  signed_contracts: Array<{
    buyer_id: string;
    step: string;
  }>;
};

interface GroupBuysProps {
  setToast: (toast: Toast | null) => void;
}

const GroupBuys = ({ setToast }: GroupBuysProps) => {
  const { user } = useUser();
  const currentUserId = user?.id || "";
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isConfirmExit, setIsConfirmExit] = useState(false);
  const [groupToExit, setGroupToExit] = useState<string | null>(null);
  const [isExiting, setIsExiting] = useState(false);

  const getFirstMediaUrl = (media: string[] | undefined): string | undefined =>
    media?.[0];

  const {
  data: groupBuys = [],
  error,
  mutate,
} = useSupabaseQuery<GroupBuyWithOffer[]>(
  `group_buys:user_${currentUserId}`,
  async (): Promise<GroupBuyWithOffer[]> => {
    if (!currentUserId) return [];

    // 1. As Creator
    const { data: creatorData, error: creatorError } = await supabase
      .from('group_buys')
      .select(`
        id,
        offer_id,
        creator_id,
        num_members,
        price_per_member,
        currency,
        status,
        members_count,
        created_at,
        updated_at,
        offer:offers!offer_id (
          id, title, media, vendorid, price, priceunit
        )
      `)
      .eq('creator_id', currentUserId)
      .order('updated_at', { ascending: false });

    if (creatorError) throw creatorError;

    // 2. As Member – now works because FK exists
    const { data: memberData, error: memberError } = await supabase
      .from('signed_contracts')
      .select(`
        group_buys!contract_id (
          id,
          offer_id,
          creator_id,
          num_members,
          price_per_member,
          currency,
          status,
          members_count,
          created_at,
          updated_at,
          offer:offers!offer_id (
            id, title, media, vendorid, price, priceunit
          )
        )
      `)
      .eq('buyer_id', currentUserId)
      .eq('item_type', 'offer')
      .eq('step', 'buy');

    if (memberError) throw memberError;
const asCreator: GroupBuyWithOffer[] = (creatorData ?? []).map((g) => ({
  ...g,
  offer: g.offer[0],
  signed_contracts: [],
}));

const asMember: GroupBuyWithOffer[] = (memberData ?? []).map((row) => {
  const group = row.group_buys[0]; // Fix: take [0] from group_buys array
  return {
    ...group,
    offer: group.offer[0],           // Fix: take [0] from offer array
    signed_contracts: [{ buyer_id: currentUserId, step: 'buy' }],
  };
});

    // Deduplicate + fetch full contracts
    const seen = new Set<string>();
    const result: GroupBuyWithOffer[] = [];

    for (const group of [...asCreator, ...asMember]) {
      if (seen.has(group.id)) continue;
      seen.add(group.id);

      const { data: contracts } = await supabase
        .from('signed_contracts')
        .select('buyer_id, step')
        .eq('contract_id', group.id)
        .eq('step', 'buy');

      result.push({
        ...group,
        signed_contracts: contracts ?? [],
      });
    }

    return result;
  },
  {
    enabled: !!currentUserId,
    subscription: { table: 'group_buys', event: '*' },
  }
);

  useEffect(() => {
    if (!user) {
      const timer = setTimeout(() => router.push("/login?groupbuys"), 500);
      return () => clearTimeout(timer);
    }
  }, [user, router]);

  useEffect(() => {
    if (error) {
      logError(error, { context: "Failed to load group buys" });
      setToast({ message: "Failed to load group buys.", type: "error" });
    }
  }, [error, setToast]);

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groupBuys;
    const query = searchQuery.toLowerCase();
    return groupBuys.filter((gb) =>
      gb.offer?.title?.toLowerCase().includes(query)
    );
  }, [groupBuys, searchQuery]);

  const handleExitGroup = async () => {
    if (!groupToExit || !currentUserId) return;

    setIsExiting(true);
    try {
      // Refund via deleting 'buy' step and refunding wallet
      const { error: deleteError } = await supabase
        .from("signed_contracts")
        .delete()
        .eq("contract_id", groupToExit)
        .eq("buyer_id", currentUserId)
        .eq("step", "buy");

      if (deleteError) throw deleteError;

      // Refund wallet
      const { data: group } = await supabase
        .from("group_buys")
        .select("price_per_member, currency")
        .eq("id", groupToExit)
        .single();

      if (group) {
        const { error: refundError } = await supabase.rpc("refund_wallet", {
          p_user_id: currentUserId,
          p_amount: group.price_per_member,
          p_currency: group.currency,
          p_description: "Group buy exit refund",
        });
        if (refundError) throw refundError;
      }

      // Decrement members
      await supabase.rpc("decrement_group_members", {
        p_group_id: groupToExit,
      });

      setToast({ message: "Exited group buy. Refunded.", type: "success" });
      mutate();
    } catch (err) {
      setToast({ message: "Failed to exit", type: "error" });
      logError(err, { context: "handle exit group from group buys" });
    } finally {
      setIsExiting(false);
      setIsConfirmExit(false);
      setGroupToExit(null);
    }
  };

  const getUserRole = (gb: GroupBuyWithOffer) => {
    if (gb.creator_id === currentUserId)
      return { label: "Creator", color: "text-[var(--accent)]" };
    if (gb.offer.vendorid === currentUserId)
      return { label: "Vendor", color: "text-[var(--primary)]" };
    return { label: "Member", color: "text-[var(--dark)]" };
  };

  const getProgress = (gb: GroupBuyWithOffer) => {
    const filled = gb.members_count;
    const total = gb.num_members;
    const percent = (filled / total) * 100;
    return { filled, total, percent };
  };

  const canSignContract = (gb: GroupBuyWithOffer) => {
    return (
      gb.status === "complete" &&
      gb.signed_contracts.some(
        (sc) => sc.buyer_id === currentUserId && sc.step === "buy"
      )
    );
  };

  const copyLink = (offerId: string) => {
    const url = `${window.location.origin}/offer/${offerId}`;
    navigator.clipboard.writeText(url);
    setToast({ message: "Link copied!", type: "info" });
  };

  if (!user) return null;

  return (
    <section className="bg-[var(--white)] rounded-lg sm:border sm:border-[var(--light)] p-6 max-sm:px-0">
      <h2 className="text-xl font-bold text-[var(--primary)] mb-6 max-sm:text-center">
        My Group Buys
      </h2>

      {/* Search Bar */}
      <div className="mb-6 relative">
        <MdSearch
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dark)]"
          size={20}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by offer name..."
          className="w-full pl-10 pr-4 py-3 border border-[var(--light)] bg-[var(--white)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
        />
      </div>

      {/* Group Buy Cards */}
      <div className="space-y-6">
        {filteredGroups.length > 0 ? (
          filteredGroups.map((gb) => {
            const role = getUserRole(gb);
            const progress = getProgress(gb);
            const isMember = gb.signed_contracts.some(
              (sc) => sc.buyer_id === currentUserId
            );
            const hasDelivered = gb.signed_contracts.some(
              (sc) => sc.buyer_id === currentUserId && sc.step === "offered"
            );
            const hasReceived = gb.signed_contracts.some(
              (sc) => sc.buyer_id === currentUserId && sc.step === "bought"
            );

            return (
              <div
                key={gb.id}
                className="block w-full p-5 bg-[var(--secondary)] rounded-xl border border-[var(--light)] hover:shadow-md transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <MdGroup className="text-[var(--primary)]" size={20} />
                    <span className={`text-sm font-medium ${role.color}`}>
                      {role.label}
                    </span>
                  </div>
                  <span className="text-xs text-[var(--dark)]">
                    {moment(gb.updated_at).fromNow()}
                  </span>
                </div>

                {/* Offer Info */}
                <Link href={`/offer/${gb.offer_id}`} className="block mb-3">
                  <div className="flex gap-3">
                    {gb.offer.media?.[0] && (
                      <Image
                        src={
                          getFirstMediaUrl(gb.offer.media) ?? "/dummy.webp"
                        }
                        alt={gb.offer.title}
                        width={80}
                        height={80}
                        className="rounded-lg object-cover flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-[var(--black)] truncate">
                        {gb.offer.title}
                      </h3>
                      <p className="text-sm text-[var(--dark)]">
                        {gb.price_per_member} {gb.currency} × {gb.num_members}{" "}
                        members
                      </p>
                      <p className="text-xs text-[var(--dark)] mt-1">
                        Total:{" "}
                        {(gb.price_per_member * gb.num_members).toFixed(2)}{" "}
                        {gb.currency}
                      </p>
                    </div>
                  </div>
                </Link>

                {/* Progress */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span>Progress</span>
                    <span>
                      {progress.filled}/{progress.total}
                    </span>
                  </div>
                  <div className="w-full bg-[var(--light)] rounded-full h-2">
                    <div
                      className="bg-[var(--primary)] h-2 rounded-full transition-all"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                  {progress.percent === 100 ? (
                    <p className="text-xs text-[var(--accent)] mt-1 flex items-center gap-1">
                      <MdCheckCircle size={14} /> Group Full!
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--dark)] mt-1 flex items-center gap-1">
                      <MdHourglassEmpty size={14} /> Waiting for{" "}
                      {progress.total - progress.filled} more
                    </p>
                  )}
                </div>

                {/* Status Indicators */}
                <div className="flex flex-wrap gap-2 text-xs mb-3">
                  {isMember && !hasDelivered && (
                    <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full">
                      Paid
                    </span>
                  )}
                  {hasDelivered && !hasReceived && (
                    <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                      Delivered
                    </span>
                  )}
                  {hasReceived && (
                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full">
                      Received
                    </span>
                  )}
                  {gb.status === "cancelled" && (
                    <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full">
                      Cancelled
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  {canSignContract(gb) && (
                    <Link
                      href={`/chat?contract=${gb.id}`}
                      className="flex items-center gap-1 px-3 py-1.5 bg-[var(--primary)] text-white text-xs rounded-full hover:bg-[var(--accent)] transition-colors"
                    >
                      <MdLink size={14} /> Sign Contract
                    </Link>
                  )}

                  {isMember && gb.status === "open" && !hasDelivered && (
                    <button
                      onClick={() => {
                        setGroupToExit(gb.id);
                        setIsConfirmExit(true);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-[var(--danger)] text-white text-xs rounded-full hover:opacity-90 transition-opacity"
                    >
                      <MdExitToApp size={14} /> Exit & Refund
                    </button>
                  )}

                  <button
                    onClick={() => copyLink(gb.offer_id)}
                    className="flex items-center gap-1 px-3 py-1.5 border border-[var(--light)] text-[var(--dark)] text-xs rounded-full hover:bg-[var(--light)] transition-colors"
                  >
                    <MdLink size={14} /> Copy Link
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-center text-[var(--dark)] py-8">
            {searchQuery
              ? "No group buys found."
              : "You haven't joined or created any group buys yet."}
          </p>
        )}
      </div>

      {/* Exit Confirmation */}
      <Confirm
        isOpen={isConfirmExit}
        message="Exit group buy and get a full refund?"
        onCancel={() => {
          setIsConfirmExit(false);
          setGroupToExit(null);
        }}
        loading={isExiting}
        onContinue={handleExitGroup}
      />
    </section>
  );
};

export default GroupBuys;

'use client';

import { useState, useRef, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/context/UserContext";
import moment from "moment";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { emailToName } from "@/utils/charFormatter";
import Link from "next/link";

interface Support {
  id: string;
  offer_id: string;
  supporter_id: string;
  vendor_id: string;
  amount: number;
  percentage: number;
  offer_title: string;
  supporter_title: string | null;
  supporter_email: string;
  created_at: string;
}

interface LeaderboardUser {
  user_id: string;
  title: string | null;
  email: string;
  total_supported: number;
  support_count: number;
  avg_percentage: number;
  rank: number;
}

interface SupportStats {
  total: number;
  count: number;
  percentages: number[];
}

export default function SupportFeed() {
  const { user } = useUser();
  const currentUserId = user?.id || "";
  const [search, setSearch] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);

  // Real-time supports
  const { data: supports = [] } = useSupabaseQuery<Support[]>(
    "supports:all",
    async () => {
      const { data, error } = await supabase
        .from("supports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
    {
      subscription: { table: "supports", event: "INSERT" },
    }
  );

  // Fetch user profiles for leaderboard
  const userIds = useMemo(() => {
    return Array.from(new Set(supports.map(s => s.supporter_id)));
  }, [supports]);

  const { data: users = {} } = useSupabaseQuery<Record<string, { title: string | null; email: string }>>(
    `users:leaderboard:${userIds.join(",")}`,
    async () => {
      if (userIds.length === 0) return {};
      const { data, error } = await supabase
        .from("users")
        .select("id, title, email")
        .in("id", userIds);
      if (error) throw error;
      return Object.fromEntries(data.map(u => [u.id, { title: u.title, email: u.email }]));
    },
    { enabled: userIds.length > 0 }
  );

  // Calculate leaderboard in-memory
  const leaderboard = useMemo((): LeaderboardUser[] => {
    if (supports.length === 0) return [];

 const stats = new Map<string, SupportStats>();

    supports.forEach(s => {
      const entry = stats.get(s.supporter_id) || {
        total: 0,
        count: 0,
        percentages: [],
      };
      entry.total += s.amount;
      entry.count += 1;
      entry.percentages.push(s.percentage);
      stats.set(s.supporter_id, entry);
    });

    return Array.from(stats.entries())
      .map(([user_id, { total, count, percentages }]) => {
        const avg = percentages.reduce((a, b) => a + b, 0) / percentages.length;
        return {
          user_id,
          title: users[user_id]?.title || null,
          email: users[user_id]?.email || "unknown@user.com",
          total_supported: total,
          support_count: count,
          avg_percentage: avg,
        };
      })
      .sort((a, b) => b.total_supported * b.avg_percentage - a.total_supported * a.avg_percentage)
      .slice(0, 10)
      .map((u, i) => ({ ...u, rank: i + 1 }));
  }, [supports, users]);

  // Flexible search
  const filteredSupports = useMemo(() => {
    if (!search.trim()) return supports;

    const lower = search.toLowerCase();
    return supports.filter(s => {
      const time = moment(s.created_at);

      // Time-based
      if (lower.includes("am") || lower.includes("pm")) {
        return time.format("h:mm A").toLowerCase().includes(lower);
      }
      if (lower.includes("last week")) return time.isAfter(moment().subtract(7, "days"));
      if (lower.includes("yesterday")) return time.isSame(moment().subtract(1, "day"), "day");
      if (lower.includes("today")) return time.isSame(moment(), "day");

      // Date parsing
      try {
        const parsed = moment(lower, ["D MMMM YYYY", "MMMM D YYYY", "DD/MM/YYYY", "MM/DD/YYYY"], true);
        if (parsed.isValid()) return time.isSame(parsed, "day");
      } catch {}
      return false;
    });
  }, [supports, search]);

  return (
    <section className="bg-[var(--white)] rounded-lg border border-[var(--light)] p-6">
      {/* TOP 10 GIANTS */}
      <div className="mb-6 p-4 bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] rounded-xl text-white">
        <h2 className="text-lg font-bold mb-3">Top 10 Support Giants</h2>
        {leaderboard.length === 0 ? (
          <p className="text-sm opacity-80">No support giants yet – be the first!</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            {leaderboard.map(u => (
              <Link
                key={u.user_id}
                href={u.title ? `/${u.title}` : "#"}
                className="bg-white/20 p-2 rounded-lg text-center hover:bg-white/30 transition"
              >
                <div className="font-bold text-lg">#{u.rank}</div>
                <div className="truncate">{u.title || emailToName(u.email)}</div>
                <div className="text-xs opacity-80">{u.support_count} supports</div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* SEARCH */}
      <input
        type="text"
        placeholder="Search: 1am, last week, 23rd June 2024..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full p-3 mb-4 border border-[var(--light)] rounded-full text-sm focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
      />

      {/* FEED */}
      <div ref={feedRef} className="max-h-[600px] overflow-y-auto space-y-4">
        {filteredSupports.length === 0 ? (
          <p className="text-center text-[var(--dark)]">
            {search ? "No supports match your search." : "No supports yet. Be the first!"}
          </p>
        ) : (
          filteredSupports.map((s) => {
            const isMe = s.supporter_id === currentUserId;
            const name = s.supporter_title || emailToName(s.supporter_email);
            return (
              <div
                key={s.id}
                className={`flex ${isMe ? "justify-end" : "justify-start"} animate-fade-in`}
              >
                <div
                  className={`max-w-[70%] p-3 rounded-2xl shadow-sm ${
                    isMe
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--light-gray)] text-[var(--black)]"
                  }`}
                >
                  <p className="font-bold text-sm">
                    {isMe ? "You" : name}{" "}
                    <span className="font-normal">supported</span>
                  </p>
                  <p className="text-xs opacity-90 truncate">&quot;{s.offer_title}&quot;</p>
                  <p className="text-xs font-bold">
                    {s.percentage}% → {s.amount.toFixed(2)}
                  </p>
                  <p className="text-[10px] opacity-70">
                    {moment(s.created_at).fromNow()}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
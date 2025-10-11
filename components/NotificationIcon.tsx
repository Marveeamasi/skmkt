'use client'

import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { supabase } from "@/lib/supabase";
import { logError } from "@/utils/logError";
import { useMotionValue, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MdNotifications } from "react-icons/md";

export const NotificationIcon = ({ userId }: { userId: string | null }) => {
  const router = useRouter();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [isDragging, setIsDragging] = useState(false);

  const { data: notifications, error: notificationsError } = useSupabaseQuery<number>(
    userId ? `notifications_unread_${userId}` : '',
    async () => {
      const { count, error } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('userid', userId!)
        .eq('isread', false);
      if (error) throw error;
      return count ?? 0;
    },
    {
      enabled: !!userId,
      subscription: {
        table: 'notifications',
        event: 'INSERT',
        filter: `userid=eq.${userId}`,
      },
    }
  );

  if (notificationsError) {
    logError(notificationsError, { context: 'NotificationIcon', action: 'fetch_unread_notifications' });
  }

  const handleDragStart = () => setIsDragging(true);
  const handleDragEnd = () => setTimeout(() => setIsDragging(false), 0); // Ensure click works after drag
  const handleClick = () => {
    if (!isDragging) router.push('/notifications');
  };

  return (
    <motion.div
      drag
      dragMomentum={false}
      dragConstraints={{ left: -10000, right: 1000, top: -1000, bottom: 1000 }}
      style={{ x, y }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      className="fixed z-50 bottom-20 right-5 p-1 text-[var(--white)] rounded-full bg-[var(--white)] border border-[var(--dark)] cursor-pointer touch-action-none"
    >
      <div className="relative">
        <MdNotifications className="text-3xl text-[var(--black)]" />
         {notifications !== 0 && <span className="absolute -top-2 -right-2 bg-[var(--accent)] text-xs rounded-full h-5 w-5 flex items-center justify-center font-semibold">
            {notifications && notifications > 9 ? '9+' : notifications }
          </span>
}
      </div>
    </motion.div>
  );
};

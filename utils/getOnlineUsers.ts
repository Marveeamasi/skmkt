import { supabase } from "@/lib/supabase";

export const getOnlineUsers = async (): Promise<Set<string>> => {
  return new Promise((resolve, reject) => {
    const channel = supabase.channel("presence-channel");
    let resolved = false;

    // Set a timeout to avoid hanging forever
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        channel.unsubscribe();
        resolve(new Set()); // Return empty set on timeout
      }
    }, 5000);

    channel
      .on("presence", { event: "sync" }, () => {
        if (!resolved) {
          try {
            const state = channel.presenceState();
            const onlineUsers = new Set(Object.keys(state));
            resolved = true;
            clearTimeout(timeout);
            channel.unsubscribe();
            resolve(onlineUsers);
          } catch (error) {
            if (!resolved) {
              resolved = true;
              clearTimeout(timeout);
              channel.unsubscribe();
              reject(error);
            }
          }
        }
      })
      .subscribe((status, err) => {
        if (status !== "SUBSCRIBED" && !resolved) {
          resolved = true;
          clearTimeout(timeout);
          channel.unsubscribe();
          reject(err || new Error("Subscription failed"));
        }
      });
  });
};

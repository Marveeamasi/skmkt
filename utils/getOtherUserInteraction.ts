import { supabase } from "@/lib/supabase";
import { logError } from "./logError";

export const getOtherUserInteraction = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('user_insights')
      .select('recent_category, recent_price, recent_location, recent_tags')
      .eq('user_id', userId)
      .single();

    if (error) throw error;

    return {
      recentCategory: data?.recent_category ?? null,
      recentPrice: data?.recent_price ?? null,
      recentLocation: data?.recent_location ?? null,
      recentTags: data?.recent_tags ?? [],
    };
  } catch (error) {
    logError(error, { context: 'UserContext', action: 'get_other_user_interaction', userId });
    return {
      recentCategory: null,
      recentPrice: null,
      recentLocation: null,
      recentTags: [],
    };
  }
};
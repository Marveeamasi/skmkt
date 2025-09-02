import { supabase } from '@/lib/supabase';

interface ParticipantData {
  userid: string; // userid
  stake: number; // stake amount
  itemprice: number; // offer price
  itemid: string; // offer id
  vendorid: string; // offer vendorid
}

export async function handleStakeItem(data: ParticipantData) {
  const { error } = await supabase
    .from('participants')
    .insert([data]);

  if (error) {
    console.error('Error inserting participant:', error);
    throw error;
  }
}

// Additional function to delete all participants (call this when the game ends)
export async function deleteAllParticipants() {
  const { error } = await supabase
    .from('participants')
    .delete()
    .neq('id', 'non-existent-id'); // Trick to delete all rows (Supabase requires a filter)

  if (error) {
    console.error('Error deleting all participants:', error);
    throw error;
  }
}
import Fuse from 'fuse.js';
import { supabase } from '@/lib/supabase';
import { logError } from './logError'; // Ensure you have a proper logging utility

const badWords = [
  'offensive',
  'inappropriate',
  'explicit',
  'sex',
  'porn',
  'suck',
  'adult',
  '**',
  'xxx',
];

const groupTags = {
  'food': ['food', 'meal', 'cuisine', 'grocery', 'snack'],
  'fashion & beauty': ['fashion', 'clothing', 'makeup', 'hair', 'style', 'accessory', 'barb'],
  'tech & electronic repair': ['tech', 'electronic', 'repair', 'gadget', 'device', 'phone', 'laptop'],
};

export async function checkAndUpdateCategory(category: string, isService: boolean): Promise<boolean> {
  if (!category || category.trim() === '') {
    logError('Empty or null category provided', { context: 'checkAndUpdateCategory' });
    return false;
  }

  const lowerCategory = category.trim().toLowerCase();

  // Check for bad words
  if (badWords.some(word => lowerCategory.includes(word))) {
    logError(`Category contains bad word: ${lowerCategory}`, { context: 'checkAndUpdateCategory' });
    return false;
  }

  try {
    // Fetch current categories
    const { data: categories, error: fetchError } = await supabase
      .from('categories')
      .select('group_name, services, products');

    if (fetchError || !categories) {
      logError('Error fetching categories', { context: 'checkAndUpdateCategory', error: fetchError });
      return false;
    }

    // Check if category already exists
    const allCategories = categories.flatMap(cat => [
      ...cat.services.map((s: string) => ({ name: s, type: 'services', group: cat.group_name })),
      ...cat.products.map((p: string) => ({ name: p, type: 'products', group: cat.group_name })),
    ]);

    const fuse = new Fuse(allCategories, {
      keys: ['name'],
      threshold: 0.4, // Lowered threshold for stricter matching
    });

    const result = fuse.search(lowerCategory);
    if (result.length > 0 && result[0].score && result[0].score < 0.4) {
      // Category exists, no update needed
      return true;
    }

    // Find matching group
    let targetGroup = null;
    for (const [group, tags] of Object.entries(groupTags)) {
      const tagFuse = new Fuse(tags, { threshold: 0.4 });
      if (tagFuse.search(lowerCategory).length > 0) {
        targetGroup = group;
        break;
      }
    }

    if (targetGroup) {
      // Update existing group
      const lowercaseGroup = targetGroup.toLowerCase();
      const { data: groupData, error: groupError } = await supabase
        .from('categories')
        .select('services, products')
        .eq('group_name', lowercaseGroup)
        .single();

      if (groupError || !groupData) {
        logError(`Error fetching group ${lowercaseGroup}`, { context: 'checkAndUpdateCategory', error: groupError });
        return false;
      }

      const updateField = isService ? 'services' : 'products';
      const currentItems = groupData[updateField] || [];
      if (!currentItems.includes(lowerCategory)) {
        const { error: updateError } = await supabase
          .from('categories')
          .update({ [updateField]: [...currentItems, lowerCategory] })
          .eq('group_name', lowercaseGroup);

        if (updateError) {
          logError(`Error updating category for group ${lowercaseGroup}`, { context: 'checkAndUpdateCategory', error: updateError });
          return false;
        }
        return true;
      }
      return true; // Category already exists in group
    } else {
      // Create new group
      const { error: insertError } = await supabase
        .from('categories')
        .insert({
          group_name: lowerCategory,
          [isService ? 'services' : 'products']: [lowerCategory],
          [isService ? 'products' : 'services']: [], // Initialize the other field as empty
        });

      if (insertError) {
        logError(`Error inserting new category group ${lowerCategory}`, { context: 'checkAndUpdateCategory', error: insertError });
        return false;
      }
      return true;
    }
  } catch (error) {
    logError('Unexpected error in checkAndUpdateCategory', { context: 'checkAndUpdateCategory', error });
    return false;
  }
}
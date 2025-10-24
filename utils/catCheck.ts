import Fuse from 'fuse.js';
import { supabase } from '@/lib/supabase';
import { logError } from './logError';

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
  'food': ['food', 'meal', 'cuisine', 'grocery', 'snack', 'meals', 'cooking', 'recipe'],
  'fashion & beauty': ['fashion', 'clothing', 'makeup', 'hair', 'style', 'accessory', 'barb', 'wear', 'apparel', 'dress'],
  'tech & electronic repair': ['tech', 'electronic', 'repair', 'gadget', 'device', 'phone', 'laptop', 'computer'],
};

export async function checkAndUpdateCategory(category: string, isService: boolean): Promise<boolean> {
  if (!category || category.trim() === '') {
    logError('Empty or null category provided', { context: 'checkAndUpdateCategory' });
    return false;
  }

  const lowerCategory = category.trim().toLowerCase();

  // Check for bad words (case-insensitive)
  if (badWords.some(word => lowerCategory.includes(word.toLowerCase()))) {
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

    // Check if category or group_name already exists
    const allCategories = categories.flatMap(cat => [
      ...cat.services.map((s: string) => ({ name: s, type: 'services', group: cat.group_name })),
      ...cat.products.map((p: string) => ({ name: p, type: 'products', group: cat.group_name })),
      { name: cat.group_name, type: 'group_name', group: cat.group_name }, // Include group_name for matching
    ]);

    const fuse = new Fuse(allCategories, {
      keys: ['name'],
      threshold: 0.3, // Stricter threshold for better matching
      includeScore: true,
    });

    const result = fuse.search(lowerCategory);
    if (result.length > 0 && result[0].score && result[0].score < 0.3) {
      // Category or group_name exists, no update needed
      return true;
    }

    // Find matching group based on groupTags
    let targetGroup: string | null = null;
    for (const [group, tags] of Object.entries(groupTags)) {
      const tagFuse = new Fuse(tags, { threshold: 0.3 });
      if (tagFuse.search(lowerCategory).length > 0) {
        targetGroup = group;
        break;
      }
    }

    // If no group match, check if lowerCategory matches an existing group_name
    if (!targetGroup) {
      const groupFuse = new Fuse(categories.map(cat => ({ name: cat.group_name })), {
        keys: ['name'],
        threshold: 0.3,
      });
      const groupResult = groupFuse.search(lowerCategory);
      if (groupResult.length > 0 && groupResult[0].score && groupResult[0].score < 0.3) {
        targetGroup = groupResult[0].item.name;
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
      // Create new group only if no similar group_name exists
      const { error: insertError } = await supabase
        .from('categories')
        .upsert({
          group_name: lowerCategory,
          [isService ? 'services' : 'products']: [lowerCategory],
          [isService ? 'products' : 'services']: [],
        }, {
          onConflict: 'group_name', // Prevent duplicates
          ignoreDuplicates: true,   // Ignore if group_name already exists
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
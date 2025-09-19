import Fuse from 'fuse.js';
import { supabase } from '@/lib/supabase';

interface CategoryData {
  group_name: string;
  services: string[];
  products: string[];
}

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
  'Food': ['food', 'meal', 'cuisine', 'grocery', 'snack'],
  'Fashion & Beauty': ['fashion', 'clothing', 'makeup', 'hair', 'style', 'accessory','barb'],
  'Tech & Electronic Repair': ['tech', 'electronic', 'repair', 'gadget', 'device', 'phone', 'laptop'],
};

export async function checkAndUpdateCategory(category: string, isService: boolean): Promise<boolean> {
  // Check for bad words
  const lowerCategory = category.toLowerCase();
  if (badWords.some(word => lowerCategory.includes(word))) {
    return false;
  }

  // Fetch current categories
  const { data: categories, error } = await supabase
    .from('categories')
    .select('group_name, services, products');

  if (error || !categories) {
    return false;
  }

  // Fuzzy match existing categories
  const allCategories = categories.flatMap(cat => [
    ...cat.services.map((s: string) => ({ name: s, type: 'services', group: cat.group_name })),
    ...cat.products.map((p: string) => ({ name: p, type: 'products', group: cat.group_name })),
  ]);

  const fuse = new Fuse(allCategories, {
    keys: ['name'],
    threshold: 0.3,
  });

  const result = fuse.search(category);
  if (result.length > 0 && result[0].score && result[0].score < 0.3) {
    return false; // Similar category exists
  }

  // Find matching group
  let targetGroup = null;
  for (const [group, tags] of Object.entries(groupTags)) {
    const tagFuse = new Fuse(tags, { threshold: 0.3 });
    if (tagFuse.search(lowerCategory).length > 0) {
      targetGroup = group;
      break;
    }
  }

  if (targetGroup) {
    // Update existing group
    const { data: groupData } = await supabase
      .from('categories')
      .select('services, products')
      .eq('group_name', targetGroup)
      .single();

    if (groupData) {
      const updateField = isService ? 'services' : 'products';
      const currentItems = groupData[updateField] || [];
      if (!currentItems.includes(category)) {
        const { error } = await supabase
          .from('categories')
          .update({ [updateField]: [...currentItems, category] })
          .eq('group_name', targetGroup);
        return !error;
      }
    }
  } else {
    // Create new group
    const { error } = await supabase
      .from('categories')
      .insert({
        group_name: category,
        [isService ? 'services' : 'products']: [category],
      });
    return !error;
  }

  return true;
}
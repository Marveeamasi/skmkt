import Fuse from 'fuse.js';
import { logError } from './logError';

interface Suggestion {
  title: string;
  description: string;
}

interface SuggestionsData {
  [category: string]: {
    general: Suggestion[];
    tags: { [tag: string]: Suggestion[] };
  };
}

const suggestionsCache = new Map<'offer' | 'need', SuggestionsData>();

export const loadSuggestions = async (context: 'offer' | 'need'): Promise<SuggestionsData | null> => {
  if (suggestionsCache.has(context)) {
    return suggestionsCache.get(context)!;
  }

  try {
    const response = await fetch(`/${context}_suggestions.json`);
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    suggestionsCache.set(context, data as SuggestionsData);
    return suggestionsCache.get(context)!;
  } catch (error) {
    logError(error, {context: 'error from setting suggestion'})
    return null; 
  }
};

const getRandomSuggestion = (suggestions: Suggestion[] | undefined): Suggestion | null => {
  if (!suggestions?.length) return null;
  const randomIndex = Math.floor(Math.random() * suggestions.length);
  return suggestions[randomIndex];
};

const findClosestTag = (inputTag: string, availableTags: string[]): string | null => {
  if (!inputTag || availableTags.length === 0) return null;

  const fuse = new Fuse(availableTags, {
    threshold: 0.3,
    includeScore: true,
    ignoreLocation: true,
  });

  const result = fuse.search(inputTag);
  if (result.length > 0 && result[0].score !== undefined && result[0].score <= 0.3) {
    return result[0].item;
  }

  return null;
};

export const findClosestCategory = (inputCategory: string, availableCategories: string[]): string | null => {
  if (!inputCategory || availableCategories.length === 0) return null;

  const fuse = new Fuse(availableCategories, {
    threshold: 0.3,
    includeScore: true,
    ignoreLocation: true,
  });

  const result = fuse.search(inputCategory);
  if (result.length > 0 && result[0].score !== undefined && result[0].score <= 0.3) {
    return result[0].item;
  }

  return null;
};

export const getSuggestions = async (
  context: 'offer' | 'need',
  category: string | null,
  tags: string[] | string | null,
  currentTitle: string | undefined,
  currentDescription: string | undefined,
  previousSuggestion: Suggestion | null
): Promise<Suggestion | null> => {
  if (!category) {
    return null;
  }

  const suggestionsData = await loadSuggestions(context);
  if (!suggestionsData) {
    return null;
  }

  // Find the closest matching category
  const availableCategories = Object.keys(suggestionsData);
  const matchedCategory = findClosestCategory(category, availableCategories);
  if (!matchedCategory || !suggestionsData[matchedCategory]) {
    return null;
  }

  let tagArray: string[] = [];
  if (typeof tags === 'string' && tags.trim()) {
    tagArray = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
  } else if (Array.isArray(tags)) {
    tagArray = tags.filter(tag => tag);
  }

  const isUnchanged = (
    (!currentTitle || currentTitle === 'New Offer') &&
    (!currentDescription || currentDescription === 'New offer description') ||
    (previousSuggestion &&
      currentTitle === previousSuggestion.title &&
      currentDescription === previousSuggestion.description)
  );

  if (tagArray.length > 0 && isUnchanged) {
    const availableTags = Object.keys(suggestionsData[matchedCategory].tags);
    for (const inputTag of tagArray) {
      const matchedTag = findClosestTag(inputTag, availableTags);
      if (matchedTag && suggestionsData[matchedCategory].tags[matchedTag]?.length > 0) {
        return getRandomSuggestion(suggestionsData[matchedCategory].tags[matchedTag]);
      }
    }
  }

  if (isUnchanged) {
    return getRandomSuggestion(suggestionsData[matchedCategory].general);
  }

  return null;
};
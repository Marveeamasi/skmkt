import { supabase } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import { MediaSchema } from '../types';
import { logError } from './logger';
import imageCompression from 'browser-image-compression';

export async function uploadMedia(file: File): Promise<string> {
  try {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      throw new Error('Only image or video files are supported');
    }

    const fileExt = isImage ? 'webp' : file.type.split('/')[1];
    const fileName = `${uuidv4()}.${fileExt}`;
    const filePath = `public/${fileName}`;

    const fileToUpload = isImage ? await compressImageToWebP(file) : file;
    const { error } = await supabase.storage
      .from('media')
      .upload(filePath, fileToUpload, {
        contentType: isImage ? 'image/webp' : file.type,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage.from('media').getPublicUrl(filePath);
    MediaSchema.parse({ type: isImage ? 'image' : 'video', url: data.publicUrl });
    return data.publicUrl;
  } catch (error) {
    logError(error, { context: 'uploadMedia', fileName: file.name });
    throw new Error(`Failed to upload ${file.type.split('/')[0]}`);
  }
}

export async function compressImageToWebP(file: File): Promise<Blob> {
  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/webp',
    initialQuality: 0.8,
  };

  try {
    const compressedFile = await imageCompression(file, options);
    return compressedFile;
  } catch (error) {
    logError(error, { context: 'compressImageToWebP', fileName: file.name });
    throw new Error('Image compression failed: ' + (error as Error).message);
  }
}

export async function removeMediaFromStorage(url: string): Promise<void> {
  try {
    // Extract the file path from the public URL
    const urlParts = url.split('/storage/v1/object/public/media/');
    if (urlParts.length < 2) {
      throw new Error('Invalid media URL');
    }
    const filePath = urlParts[1];
    
    const { error } = await supabase.storage
      .from('media')
      .remove([filePath]);

    if (error) throw error;
  } catch (error) {
    logError(error, { context: 'removeMedia', url });
    throw new Error('Failed to remove media from storage');
  }
}


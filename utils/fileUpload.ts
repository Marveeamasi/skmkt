"use server";
import { supabase } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import { MediaSchema } from '../types';
import sharp from 'sharp';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

// Configure Cloudinary (server-side only)
const USE_CLOUDINARY = process.env.USE_CLOUDINARY === 'true';

if (USE_CLOUDINARY && typeof window === 'undefined') {
  cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function uploadMedia(file: File): Promise<string> {
  try {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      throw new Error('Only image or video files are supported');
    }

    const originalExt = file.name.split('.').pop()?.toLowerCase();
    const fileExt = isImage ? 'webp' : originalExt || file.type.split('/')[1];
    const fileName = `${uuidv4()}.${fileExt}`;
    const fileToUpload = isImage ? await compressImageToWebP(file) : file;
    const mimeType = isImage ? 'image/webp' : file.type;

    // Attempt Cloudinary upload if enabled and running server-side
    if (USE_CLOUDINARY && typeof window === 'undefined') {
      try {
        const arrayBuffer = await fileToUpload.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const uploadResult = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'media',
              public_id: fileName,
              resource_type: isImage ? 'image' : 'video',
              upload_preset: process.env.NEXT_PUBLIC_CLOUDINARY_PRESET_NAME,
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          Readable.from(buffer).pipe(stream);
        });

        const publicUrl = (uploadResult as any).secure_url;
        if (!publicUrl) throw new Error('Cloudinary upload failed: No URL returned');

        MediaSchema.parse({ type: isImage ? 'image' : 'video', url: publicUrl });
        return publicUrl;
      } catch (cError) {
        console.warn('Cloudinary upload failed, falling back to Supabase', {
          context: 'uploadMedia',
          error: cError,
          fileName: file.name,
        });
      }
    }

    // Fallback to Supabase upload
    return await uploadToSupabase(fileToUpload, fileName, mimeType, isImage);
  } catch (error) {
    console.error('Upload failed', { context: 'uploadMedia', fileName: file.name, error });
    throw new Error(`Failed to upload ${file.type.split('/')[0]}`);
  }
}

async function uploadToSupabase(fileToUpload: File | Blob, fileName: string, mimeType: string, isImage: boolean): Promise<string> {
  try {
    const filePath = `public/${fileName}`;
    const { error } = await supabase.storage
      .from('media')
      .upload(filePath, fileToUpload, {
        contentType: mimeType,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) throw new Error(`Supabase upload failed: ${error.message}`);

    const { data } = supabase.storage.from('media').getPublicUrl(filePath);
    if (!data.publicUrl) throw new Error('Supabase URL generation failed');

    MediaSchema.parse({ type: isImage ? 'image' : 'video', url: data.publicUrl });
    return data.publicUrl;
  } catch (error) {
    console.error('Supabase upload failed', { context: 'uploadToSupabase', fileName, error });
    throw error;
  }
}

async function compressImageToWebP(file: File): Promise<Blob> {
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(buffer).metadata();
    const { width = 1920, height = 1920, format } = metadata;

    const isLowQuality = (width < 800 || height < 800) || ['gif', 'png'].includes(format || '');
    let image = sharp(buffer);

    if (width > 1920 || height > 1920) {
      image = image.resize({
        width: 1920,
        height: 1920,
        fit: 'inside',
        withoutEnlargement: true,
      });
    }

    if (isLowQuality) {
      image = image.sharpen({ sigma: 1, m1: 0, m2: 0.5 });
    }

    const targetSizeBytes = 1 * 1024 * 1024; // 1MB
    let quality = isLowQuality ? 90 : 85;
    const minQuality = isLowQuality ? 75 : 50;
    let compressedBuffer: Buffer;
    let attempts = 0;
    const maxAttempts = 5;

    do {
      compressedBuffer = await image
        .webp({
          quality,
          effort: isLowQuality ? 2 : 4,
          smartSubsample: true,
          nearLossless: false,
        })
        .toBuffer();

      if (compressedBuffer.length > targetSizeBytes && quality > minQuality) {
        quality -= 5;
        attempts++;
      } else {
        break;
      }
    } while (attempts < maxAttempts && quality >= minQuality);

    return new Blob([new Uint8Array(compressedBuffer)], { type: 'image/webp' });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Image compression failed', {
      context: 'compressImageToWebP',
      fileName: file.name,
      error,
    });
    throw new Error(`Image compression failed: ${errorMessage}`);
  }
}

export async function removeMediaFromStorage(url: string): Promise<void> {
  try {
    let cloudinaryAttempted = false;
    let supabaseAttempted = false;

    // Try Cloudinary first if USE_CLOUDINARY is true
    if (USE_CLOUDINARY && typeof window === 'undefined') {
      try {
        const match = url.match(/\/media\/([^/.]+)(?:\.[a-z0-9]+)+$/i);
        if (match) {
          const publicId = `media/${match[1]}`;
          await cloudinary.uploader.destroy(publicId, {
            resource_type: url.includes('.webp') ? 'image' : 'video',
          });
          return;
        }
        console.log("Delete attempt", { url, match });
      } catch (cError) {
        console.warn('Cloudinary deletion failed, attempting Supabase', {
          context: 'removeMedia',
          url,
          error: cError,
        });
        cloudinaryAttempted = true;
      }
    }

    // Try Supabase
    try {
      const urlParts = url.split('/storage/v1/object/public/media/');
      if (urlParts.length > 1) {
        const filePath = urlParts[1];
        const { error } = await supabase.storage.from('media').remove([filePath]);
        if (error) throw new Error(`Supabase deletion failed: ${error.message}`);
        return; // Success
      }
    } catch (sError) {
      console.warn('Supabase deletion failed', { context: 'removeMedia', url, error: sError });
      supabaseAttempted = true;
    }

    // If Cloudinary wasn't attempted and Supabase failed, try Cloudinary
    if (!cloudinaryAttempted && typeof window === 'undefined') {
      try {
        const match = url.match(/\/media\/(.+?)\.(webp|mp4|avi|mov)/i);
        if (match) {
          const publicId = `media/${match[1]}`;
          await cloudinary.uploader.destroy(publicId, {
            resource_type: url.includes('.webp') ? 'image' : 'video',
          });
          return; // Success
        }
      } catch (cError) {
        console.warn('Cloudinary fallback deletion failed', {
          context: 'removeMedia',
          url,
          error: cError,
        });
      }
    }

    // If Supabase wasn't attempted and Cloudinary failed, try Supabase
    if (!supabaseAttempted) {
      try {
        const urlParts = url.split('/storage/v1/object/public/media/');
        if (urlParts.length > 1) {
          const filePath = urlParts[1];
          const { error } = await supabase.storage.from('media').remove([filePath]);
          if (error) throw new Error(`Supabase deletion failed: ${error.message}`);
          return; // Success
        }
      } catch (sError) {
        console.warn('Supabase fallback deletion failed', {
          context: 'removeMedia',
          url,
          error: sError,
        });
      }
    }

    throw new Error('Media not found in Cloudinary or Supabase');
  } catch (error) {
    console.error('Failed to remove media', { context: 'removeMedia', url, error });
    throw new Error('Failed to remove media from storage');
  }
}
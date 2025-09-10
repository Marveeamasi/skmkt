"use server";
import { supabase } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import { MediaSchema } from '../types';
import sharp from 'sharp';
import { google } from 'googleapis';
import { Readable } from 'stream';

const FOLDER_ID = '1PAso0lk3t-7XzEc7oUKO9rNq4F-K3fOO'; // Replace with your Google Drive folder ID
const USE_GOOGLE_DRIVE = process.env.USE_GOOGLE_DRIVE === 'true';

// Initialize Google Drive (server-side only)
const auth =
  typeof window === 'undefined' && USE_GOOGLE_DRIVE
    ? new google.auth.GoogleAuth({
        scopes: ['https://www.googleapis.com/auth/drive'],
        // Uses GOOGLE_APPLICATION_CREDENTIALS or GOOGLE_CREDENTIALS from env
      })
    : null;
const drive = auth ? google.drive({ version: 'v3', auth }) : null;

export async function uploadMedia(file: File): Promise<string> {
  try {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      throw new Error('Only image or video files are supported');
    }

    const fileExt = isImage ? 'webp' : file.type.split('/')[1];
    const fileName = `${uuidv4()}.${fileExt}`;
    const fileToUpload = isImage ? await compressImageToWebP(file) : file;
    const mimeType = isImage ? 'image/webp' : file.type;

    // Attempt Google Drive upload if enabled and running server-side
    if (
      USE_GOOGLE_DRIVE &&
      typeof window === 'undefined' &&
      drive &&
      (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_CREDENTIALS)
    ) {
      try {
        const stream = await blobToStream(fileToUpload);
        const response = await drive.files.create({
          requestBody: {
            name: fileName,
            parents: [FOLDER_ID],
          },
          media: {
            mimeType,
            body: stream,
          },
          fields: 'id',
        });

        const fileId = response.data.id;
        if (!fileId) throw new Error('Upload failed: No file ID returned');

        await drive.permissions.create({
          fileId,
          requestBody: {
            role: 'reader',
            type: 'anyone',
          },
        });

        const { data: fileDetails } = await drive.files.get({
          fileId,
          fields: 'webViewLink',
        });
        const publicUrl = fileDetails.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;

        MediaSchema.parse({ type: isImage ? 'image' : 'video', url: publicUrl });
        return publicUrl;
      } catch (gError) {
        console.warn('Google Drive upload failed, falling back to Supabase', {
          context: 'uploadMedia',
          error: gError,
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

async function blobToStream(blob: Blob | File): Promise<Readable> {
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return Readable.from(buffer);
  } catch (error) {
    console.error('Failed to convert blob to stream', { context: 'blobToStream', type: blob.type, error });
    throw new Error('Failed to convert blob to stream');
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
    if (USE_GOOGLE_DRIVE && typeof window === 'undefined' && drive) {
      try {
        const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
        if (!match) throw new Error('Invalid Google Drive media URL');
        const fileId = match[1];

        await drive.files.delete({ fileId });
        return;
      } catch (gError) {
        console.warn('Google Drive deletion failed, attempting Supabase', { context: 'removeMedia', url, error: gError });
      }
    }

    // Fallback to Supabase deletion
    const urlParts = url.split('/storage/v1/object/public/media/');
    if (urlParts.length < 2) throw new Error('Invalid Supabase media URL');
    const filePath = urlParts[1];

    const { error } = await supabase.storage.from('media').remove([filePath]);
    if (error) throw new Error(`Supabase deletion failed: ${error.message}`);
  } catch (error) {
    console.error('Failed to remove media', { context: 'removeMedia', url, error });
    throw new Error('Failed to remove media from storage');
  }
}
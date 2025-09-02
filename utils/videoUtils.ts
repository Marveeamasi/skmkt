declare global {
  interface HTMLVideoElement {
    captureStream(frameRate?: number): MediaStream;
  }
}

export const processVideo = async (file: File): Promise<File> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);

    video.onloadedmetadata = async () => {
      const duration = video.duration;
      const maxDuration = 15; // Max duration in seconds

      try {
        // If duration <= 15 seconds, convert to WebM without trimming
        if (duration <= maxDuration) {
          const stream = video.captureStream();
          const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
          const chunks: Blob[] = [];

          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
          };

          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            const convertedFile = new File([blob], `${file.name.split('.')[0]}.webm`, { type: 'video/webm' });
            URL.revokeObjectURL(video.src);
            resolve(convertedFile);
          };

          recorder.start();
          video.play();
          setTimeout(() => {
            recorder.stop();
            video.pause();
          }, duration * 1000);
        } else {
          // Trim video to 15 seconds and convert to WebM
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          const stream = canvas.captureStream();
          const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
          const chunks: Blob[] = [];

          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
          };

          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            const trimmedFile = new File([blob], `${file.name.split('.')[0]}_trimmed.webm`, { type: 'video/webm' });
            URL.revokeObjectURL(video.src);
            resolve(trimmedFile);
          };

          recorder.start();
          video.currentTime = 0;
          video.play();

          const drawFrame = () => {
            if (video.currentTime < maxDuration) {
              ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
              requestAnimationFrame(drawFrame);
            } else {
              recorder.stop();
              video.pause();
            }
          };

          drawFrame();
        }
      } catch (error) {
        URL.revokeObjectURL(video.src);
        reject(error);
      }
    };

    video.onerror = () => {
      URL.revokeObjectURL(video.src);
      reject(new Error('Error loading video metadata.'));
    };
  });
};
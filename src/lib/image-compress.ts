"use client";

/**
 * Compresses image files on the client before uploading to Firebase Storage
 * to save bandwidth for field workers and keep storage lean.
 */
export async function compressImageIfNeeded(
  file: File,
  maxWidth = 1400,
  quality = 0.78
): Promise<{ file: File; sizeLabel: string }> {
  const formatSize = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  if (!file.type.startsWith("image/") || file.size < 180 * 1024) {
    return { file, sizeLabel: formatSize(file.size) };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxWidth / img.width);
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ file, sizeLabel: formatSize(file.size) });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve({ file, sizeLabel: formatSize(file.size) });
            return;
          }
          const compressed = new File([blob], file.name, {
            type: "image/jpeg",
            lastModified: Date.now(),
          });
          resolve({ file: compressed, sizeLabel: formatSize(compressed.size) });
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ file, sizeLabel: formatSize(file.size) });
    };

    img.src = url;
  });
}

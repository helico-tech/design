/** Integer pixels in the decoded, EXIF-oriented picture. The origin is at its top left. */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type CropShape = 'free' | 'square' | 'circle';

export interface CropImageOptions {
  shape?: CropShape;
  /** A MIME type supported by canvas. PNG preserves transparency for a circular crop. */
  type?: string;
  quality?: number;
}

/** Encodes a crop in the browser. A remote address must allow CORS; use a File or Blob for local images. */
export async function cropImage(source: string | Blob, rect: CropRect, options: CropImageOptions = {}): Promise<Blob> {
  const { x, y, width, height } = rect;
  if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 || height < 1) {
    throw new RangeError('Expected a non-empty crop in integer image pixels.');
  }
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  const image = new Image();
  if (typeof source === 'string' && !/^(data:|blob:)/i.test(source)) image.crossOrigin = 'anonymous';
  try {
    image.src = url;
    await image.decode();
    if (x + width > image.naturalWidth || y + height > image.naturalHeight) {
      throw new RangeError('The crop is outside the picture.');
    }
    const canvas = image.ownerDocument.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create an image canvas.');
    if (options.shape === 'circle') {
      context.beginPath();
      context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
      context.clip();
    }
    // Decoding an HTML image uses orientation from the file, as does the preview.
    context.drawImage(image, x, y, width, height, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the cropped image.'))),
        options.type,
        options.quality,
      );
    });
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}

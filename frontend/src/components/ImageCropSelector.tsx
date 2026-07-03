import { useEffect, useRef, useState } from 'react';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import type { SelectedRegion } from '../types/image';

interface ImageCropSelectorProps {
  imageUrl: string;
  selectedRegion: SelectedRegion | null;
  onRegionChange: (region: SelectedRegion) => void;
}

export default function ImageCropSelector({ imageUrl, selectedRegion, onRegionChange }: ImageCropSelectorProps) {
  const [crop, setCrop] = useState<Crop>();
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!selectedRegion) setCrop(undefined);
  }, [selectedRegion]);

  const commitCrop = (completedCrop: PixelCrop, image: HTMLImageElement | null) => {
    if (!image || completedCrop.width < 1 || completedCrop.height < 1) return;
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    onRegionChange({
      x: Math.max(0, Math.round(completedCrop.x * scaleX)),
      y: Math.max(0, Math.round(completedCrop.y * scaleY)),
      width: Math.max(1, Math.round(completedCrop.width * scaleX)),
      height: Math.max(1, Math.round(completedCrop.height * scaleY)),
    });
  };

  return (
    <div className="crop-shell">
      <ReactCrop
        crop={crop}
        onChange={(nextCrop) => setCrop(nextCrop)}
        onComplete={(completedCrop) => commitCrop(completedCrop, imageRef.current)}
        minWidth={8}
        minHeight={8}
        ruleOfThirds
      >
        <img
          src={imageUrl}
          alt="Original uploaded image; drag to select an editing region"
          className="block max-h-[520px] max-w-full object-contain"
          ref={imageRef}
          draggable={false}
        />
      </ReactCrop>
    </div>
  );
}

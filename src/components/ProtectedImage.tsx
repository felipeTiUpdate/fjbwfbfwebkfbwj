import React, { useState, useEffect } from 'react';
import { getPhotoHeaders } from '../lib/sync-services';

interface ProtectedImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
}

export const ProtectedImage: React.FC<ProtectedImageProps> = ({ 
  src, 
  alt, 
  className = '',
  fallbackSrc = '/default-avatar.png'
}) => {
  const [imageUrl, setImageUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadImage = async () => {
      if (!src) {
        setImageUrl(fallbackSrc);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(false);

        const response = await fetch(src, {
          headers: getPhotoHeaders()
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.status}`);
        }

        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        setImageUrl(objectUrl);
      } catch (err) {
        console.warn('Error loading protected image:', err);
        setError(true);
        setImageUrl(fallbackSrc);
      } finally {
        setLoading(false);
      }
    };

    loadImage();

    // Cleanup object URL when component unmounts or src changes
    return () => {
      if (imageUrl && imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [src]);

  if (loading) {
    return (
      <div className={`${className} bg-gray-200 animate-pulse flex items-center justify-center`}>
        <span className="text-gray-400 text-xs">...</span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl || fallbackSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (!error) {
          setImageUrl(fallbackSrc);
          setError(true);
        }
      }}
    />
  );
};

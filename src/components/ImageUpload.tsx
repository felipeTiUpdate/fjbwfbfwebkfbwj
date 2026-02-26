import React, { useCallback } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { Upload } from 'lucide-react';

interface ImageUploadProps {
  onUploadComplete: (url: string) => void;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ onUploadComplete }) => {
  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione um arquivo de imagem');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('O tamanho da imagem deve ser menor que 2MB');
      return;
    }

    try {
      // Show loading toast
      const loadingToast = toast.loading('Processando imagem...');
      
      // Convert the file to a base64 string for persistence
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64String = e.target?.result as string;
        
        // Use the base64 string as the image URL for persistence
        onUploadComplete(base64String);
        toast.dismiss(loadingToast);
        toast.success('Imagem atualizada com sucesso');
      };
      
      reader.onerror = () => {
        toast.dismiss(loadingToast);
        toast.error('Erro ao processar imagem');
        
        // If there's an error, use a fallback image
        const placeholderUrl = `https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&random=${Date.now()}`;
        onUploadComplete(placeholderUrl);
      };
      
      // Read the file as a data URL (base64)
      reader.readAsDataURL(file);
      
    } catch (error: any) {
      console.error('Erro ao processar imagem:', error);
      
      // If there's an error, use a fallback image
      const placeholderUrl = `https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&random=${Date.now()}`;
      onUploadComplete(placeholderUrl);
      
      toast.error('Erro ao processar imagem. Usando imagem padrão.');
    }
  }, [onUploadComplete]);

  return (
    <div className="relative">
      <input
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <button
        type="button"
        className="flex items-center gap-2 px-3 py-1 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors text-sm"
      >
        <Upload size={14} />
        Enviar Imagem
      </button>
    </div>
  );
};
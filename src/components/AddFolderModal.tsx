import React, { useState, useRef } from 'react';
import { FolderPlus, Camera, Image as ImageIcon, X, Folder } from 'lucide-react';
import { compressImageFile } from '../utils/imageCompressor';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface AddFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  onFolderCreated?: () => void;
}

export default function AddFolderModal({ isOpen, onClose, selectedDate }: AddFolderModalProps) {
  const [folderName, setFolderName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      try {
        const fileList = Array.from(e.target.files);
        const compressedImages = await Promise.all(
          fileList.map((file: File) => compressImageFile(file, 800, 800, 0.75))
        );
        setImageUrls(prev => {
          const newUnique = compressedImages.filter(img => !prev.includes(img));
          return [...prev, ...newUnique];
        });
      } catch (err) {
        console.error('Failed to compress image:', err);
      }
    }
  };

  const handleSaveFolder = () => {
    if (!folderName.trim()) {
      alert("Please enter a folder name.");
      return;
    }

    const folderId = `folder_${Date.now()}`;
    const folderData = {
      id: folderId,
      name: folderName.trim(),
      description: description.trim(),
      date: selectedDate,
      imageUrls: imageUrls,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Fire-and-forget write to Firestore so the UI updates instantaneously (<10ms)
    setDoc(doc(db, 'gallery_folders', folderId), folderData).catch(err => {
      console.error('Failed to save folder in Firestore:', err);
    });

    // Reset & Close modal instantly
    setFolderName('');
    setDescription('');
    setImageUrls([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl relative z-10 flex flex-col max-h-[90vh] border border-[#ded7c8] animate-fadeIn">
        <div className="flex justify-between items-center p-5 sm:p-6 border-b border-[#ded7c8] bg-[#f7f4ec] rounded-t-3xl">
          <h2 className="text-lg sm:text-xl font-black text-[#1e2a1f] flex items-center gap-2">
            <FolderPlus className="text-amber-600" size={24} />
            Create New Folder
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full transition text-gray-500 cursor-pointer">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-black text-gray-700 mb-1">Folder Name *</label>
            <div className="relative">
              <input 
                type="text" 
                value={folderName}
                onChange={e => setFolderName(e.target.value)}
                placeholder="e.g. Safety Hazards, Line 3 Inspection, Fabric Defects..."
                className="w-full bg-[#faf8f5] border border-[#ded7c8] p-3 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black text-gray-700 mb-1">Folder Description / Notes (Optional)</label>
            <textarea 
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add details about what photos belong in this folder..."
              rows={2}
              className="w-full bg-[#faf8f5] border border-[#ded7c8] p-3 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            />
          </div>
          
          <div>
            <label className="block text-xs font-black text-gray-700 mb-2">Initial Photos for Folder (Optional)</label>
            
            <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleImageUpload} className="hidden" />
            <input type="file" accept="image/*" multiple ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
            
            <div className="flex gap-2 mb-3">
              <button 
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl font-bold text-xs border border-blue-200 transition cursor-pointer"
              >
                <Camera size={16} /> Take Photo
              </button>
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-gray-50 text-gray-700 hover:bg-gray-100 rounded-xl font-bold text-xs border border-gray-200 transition cursor-pointer"
              >
                <ImageIcon size={16} /> Upload Image
              </button>
            </div>
            
            {imageUrls.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                {imageUrls.map((url, i) => (
                  <div key={i} className="relative w-20 h-20 shrink-0 group">
                    <img 
                      src={url} 
                      alt="folder preview" 
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover rounded-xl border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrls(urls => urls.filter((_, idx) => idx !== i))}
                      className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md scale-0 group-hover:scale-100 transition-transform cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
        <div className="p-4 sm:p-5 border-t border-[#ded7c8] flex justify-end gap-3 bg-[#faf8f5] rounded-b-3xl">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-5 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
          <button 
            type="button" 
            onClick={handleSaveFolder} 
            disabled={isSubmitting || !folderName.trim()}
            className="px-6 py-2.5 bg-[#3c4e3f] hover:bg-[#222a23] text-white text-sm font-black rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer flex items-center gap-2"
          >
            <Folder size={16} />
            {isSubmitting ? 'Creating...' : 'Create Folder'}
          </button>
        </div>
      </div>
    </div>
  );
}

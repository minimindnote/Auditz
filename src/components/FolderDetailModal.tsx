import React, { useState, useRef, useEffect } from 'react';
import { Folder, Camera, Image as ImageIcon, X, Trash2, Calendar, Plus, Edit3, MessageSquare, Maximize2, Check, FileText } from 'lucide-react';
import { compressImageFile } from '../utils/imageCompressor';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import ImageViewerModal from './ImageViewerModal';
import ImageEditorModal from './ImageEditorModal';

export interface FolderData {
  id: string;
  name: string;
  description?: string;
  date: string;
  imageUrls: string[];
  imageNotes?: Record<number | string, string>;
  createdAt?: string;
  updatedAt?: string;
}

interface FolderDetailModalProps {
  folder: FolderData | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function FolderDetailModal({ folder: initialFolder, isOpen, onClose }: FolderDetailModalProps) {
  const [folder, setFolder] = useState<FolderData | null>(initialFolder);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [editingImageIndex, setEditingImageIndex] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [localNotes, setLocalNotes] = useState<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Sync internal folder state when prop changes
  useEffect(() => {
    setFolder(initialFolder);
    if (initialFolder?.imageNotes) {
      setLocalNotes({ ...initialFolder.imageNotes });
    } else {
      setLocalNotes({});
    }
  }, [initialFolder]);

  if (!isOpen || !folder) return null;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsUploading(true);
      try {
        const fileList = Array.from(e.target.files);
        const compressedImages = await Promise.all(
          fileList.map((file: File) => compressImageFile(file, 800, 800, 0.75))
        );

        const updatedImages = [...(folder.imageUrls || []), ...compressedImages];
        
        // Optimistic UI update
        setFolder(prev => prev ? { ...prev, imageUrls: updatedImages } : prev);

        // Non-blocking Firestore update for instant UX
        updateDoc(doc(db, 'gallery_folders', folder.id), {
          imageUrls: updatedImages,
          updatedAt: new Date().toISOString()
        }).catch(err => console.error('Failed to update folder images in Firestore:', err));

      } catch (err) {
        console.error('Failed to add photos to folder:', err);
        alert('Failed to upload images.');
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleSaveNote = (index: number, newNote: string) => {
    const updatedNotes = { ...localNotes, [index]: newNote };
    setLocalNotes(updatedNotes);

    // Optimistic UI update
    setFolder(prev => prev ? { ...prev, imageNotes: updatedNotes } : prev);

    // Non-blocking background save to Firestore
    updateDoc(doc(db, 'gallery_folders', folder.id), {
      imageNotes: updatedNotes,
      updatedAt: new Date().toISOString()
    }).catch(err => console.error('Failed to save image note to Firestore:', err));
  };

  const handleSaveEditedImages = (newImageUrls: string[]) => {
    // Optimistic UI update
    setFolder(prev => prev ? { ...prev, imageUrls: newImageUrls } : prev);

    // Non-blocking background save to Firestore
    updateDoc(doc(db, 'gallery_folders', folder.id), {
      imageUrls: newImageUrls,
      updatedAt: new Date().toISOString()
    }).catch(err => console.error('Failed to save edited images in Firestore:', err));

    setEditingImageIndex(null);
  };

  const handleDeleteImage = (indexToDelete: number) => {
    if (!window.confirm('Are you sure you want to delete this photo from the folder?')) return;
    
    const updatedImages = (folder.imageUrls || []).filter((_, idx) => idx !== indexToDelete);
    const updatedNotes: Record<string, string> = {};
    
    // Shift notes map keys
    Object.keys(localNotes).forEach(key => {
      const k = Number(key);
      if (k < indexToDelete) {
        updatedNotes[k] = localNotes[k];
      } else if (k > indexToDelete) {
        updatedNotes[k - 1] = localNotes[k];
      }
    });

    setLocalNotes(updatedNotes);
    setFolder(prev => prev ? { ...prev, imageUrls: updatedImages, imageNotes: updatedNotes } : prev);

    // Non-blocking background deletion in Firestore
    updateDoc(doc(db, 'gallery_folders', folder.id), {
      imageUrls: updatedImages,
      imageNotes: updatedNotes,
      updatedAt: new Date().toISOString()
    }).catch(err => console.error('Failed to delete image in Firestore:', err));
  };

  const handleDeleteFolder = () => {
    if (!window.confirm(`Are you sure you want to delete folder "${folder.name}" and all its photos?`)) return;
    
    // Non-blocking deletion
    deleteDoc(doc(db, 'gallery_folders', folder.id)).catch(err => console.error('Failed to delete folder in Firestore:', err));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="bg-white rounded-3xl w-full max-w-5xl shadow-2xl relative z-10 flex flex-col max-h-[92vh] border border-[#ded7c8] overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-[#ded7c8] bg-[#f7f4ec] flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500 text-white rounded-2xl shadow-sm">
              <Folder size={22} />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#1e2a1f] leading-tight flex items-center gap-2">
                {folder.name}
              </h2>
              {folder.description && (
                <p className="text-xs font-semibold text-gray-600 mt-0.5">{folder.description}</p>
              )}
              <div className="flex items-center gap-2 text-[10px] font-extrabold text-gray-400 mt-1">
                <span className="flex items-center gap-1">
                  <Calendar size={10} /> {folder.date}
                </span>
                <span>•</span>
                <span className="text-amber-700 font-black">
                  {folder.imageUrls?.length || 0} {folder.imageUrls?.length === 1 ? 'Photo' : 'Photos'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDeleteFolder}
              className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
              title="Delete Folder"
            >
              <Trash2 size={18} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:bg-black/5 rounded-full transition cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content / Upload Actions */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#faf8f5] p-3 rounded-2xl border border-[#ded7c8]">
            <div>
              <span className="text-xs font-black text-[#222a23] block">
                Folder Image Collection
              </span>
              <span className="text-[10px] font-semibold text-gray-500">
                Click any image to open full Image Editor (Tags, Text Overlays, Drawings, Adjustments).
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                ref={cameraInputRef}
                onChange={handleImageUpload}
                className="hidden"
              />
              <input
                type="file"
                accept="image/*"
                multiple
                ref={fileInputRef}
                onChange={handleImageUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isUploading}
                className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold border border-blue-200 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Camera size={14} /> Take Photo
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="px-3 py-1.5 bg-[#3c4e3f] text-white hover:bg-[#222a23] rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Plus size={14} /> Add Images
              </button>
            </div>
          </div>

          {/* Grid of Images in this folder */}
          {(!folder.imageUrls || folder.imageUrls.length === 0) ? (
            <div className="py-16 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              <Folder size={32} className="mx-auto text-amber-400 mb-2" />
              <p className="text-sm font-bold text-gray-700">This folder is currently empty.</p>
              <p className="text-xs text-gray-400 mt-1">Click "Add Images" or "Take Photo" to upload photos into this folder.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {folder.imageUrls.map((imgUrl, idx) => {
                const currentNote = localNotes[idx] || '';

                return (
                  <div key={idx} className="bg-white rounded-2xl border border-[#ded7c8] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between group">
                    {/* Image Area with Quick Action Badges */}
                    <div className="relative aspect-4/3 bg-gray-100 overflow-hidden cursor-pointer">
                      <img
                        src={imgUrl}
                        alt={`Folder photo ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        onClick={() => setEditingImageIndex(idx)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      
                      {/* Top Action Overlay Bar */}
                      <div className="absolute top-2 left-2 right-2 flex justify-between items-center opacity-90 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => setEditingImageIndex(idx)}
                          className="px-2.5 py-1 bg-black/70 hover:bg-purple-600 text-white rounded-lg text-[10px] font-black backdrop-blur flex items-center gap-1 shadow-sm cursor-pointer transition"
                          title="Open Full Image Editor"
                        >
                          <Edit3 size={11} /> Edit Photo
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedImageIndex(idx)}
                            className="p-1.5 bg-black/70 hover:bg-black/90 text-white rounded-lg text-[10px] backdrop-blur shadow-sm cursor-pointer transition"
                            title="Fullscreen View"
                          >
                            <Maximize2 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteImage(idx)}
                            className="p-1.5 bg-red-600/90 hover:bg-red-700 text-white rounded-lg text-[10px] shadow-sm cursor-pointer transition"
                            title="Delete photo"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Note Box per Image */}
                    <div className="p-3 bg-[#faf8f5] border-t border-[#ded7c8] space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-black text-gray-700">
                        <span className="flex items-center gap-1 text-amber-800">
                          <MessageSquare size={12} /> Image Note / Caption
                        </span>
                        {currentNote && (
                          <span className="text-[10px] font-extrabold text-emerald-700 flex items-center gap-0.5">
                            <Check size={10} /> Saved
                          </span>
                        )}
                      </div>
                      <textarea
                        value={currentNote}
                        onChange={(e) => handleSaveNote(idx, e.target.value)}
                        placeholder="Add a note or observation for this photo..."
                        rows={2}
                        className="w-full bg-white border border-[#ded7c8] p-2 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 resize-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full Audit Image Editor Modal when editing photo */}
      {editingImageIndex !== null && (
        <ImageEditorModal
          imageUrls={folder.imageUrls || []}
          initialIndex={editingImageIndex}
          question={`Folder: ${folder.name}`}
          suggestions={[
            'Stitching Defect',
            'Oil Stain',
            'Fabric Defect',
            'Missing Label',
            'Color Shade Difference',
            'Loose Thread',
            'Incorrect Measurement',
            'Safety Hazard',
            'Cleanliness Issue'
          ]}
          onClose={() => setEditingImageIndex(null)}
          onSaveImages={handleSaveEditedImages}
        />
      )}

      {/* Fullscreen Image Viewer */}
      {selectedImageIndex !== null && (
        <ImageViewerModal
          isOpen={selectedImageIndex !== null}
          images={folder.imageUrls || []}
          initialIndex={selectedImageIndex}
          onClose={() => setSelectedImageIndex(null)}
        />
      )}
    </div>
  );
}


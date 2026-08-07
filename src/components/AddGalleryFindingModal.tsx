import React, { useState, useRef } from 'react';
import { Camera, Image as ImageIcon, X, AlertTriangle } from 'lucide-react';
import { compressImageFile } from '../utils/imageCompressor';
import ImageEditorModal from './ImageEditorModal';
import { saveAudit } from '../firebase';

interface AddGalleryFindingModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
}

export default function AddGalleryFindingModal({ isOpen, onClose, selectedDate }: AddGalleryFindingModalProps) {
  const [section, setSection] = useState('');
  const [question, setQuestion] = useState('');
  const [observation, setObservation] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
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

  const handleSave = async () => {
    if (!section || !question || imageUrls.length === 0) {
      alert("Please provide a Section name, Finding description, and at least one image.");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const docId = `${selectedDate}_${section}_Gallery_AdHoc_${Date.now()}`;
      const pointId = `point_${Date.now()}`;
      
      const submissionData = {
        date: selectedDate,
        section: section,
        floor: 'Gallery',
        line: 'Custom',
        target: 1,
        achieved: 0,
        score: 0,
        data: {
          [pointId]: {
            question: question,
            value: 'Not Ok',
            observation: observation,
            imageUrls: imageUrls
          }
        },
        timestamp: new Date().toISOString()
      };
      
      await saveAudit(selectedDate, docId, submissionData);
      onClose();
    } catch (e) {
      console.error(e);
      alert('Failed to save finding.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl relative z-10 flex flex-col max-h-[90vh] border border-[#ded7c8]">
        <div className="flex justify-between items-center p-5 sm:p-6 border-b border-[#ded7c8] bg-[#f7f4ec] rounded-t-3xl">
          <h2 className="text-lg sm:text-xl font-black text-[#1e2a1f] flex items-center gap-2">
            <AlertTriangle className="text-amber-500" />
            Add Custom Finding
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full transition text-gray-500">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-black text-gray-700 mb-1">Section Name</label>
            <input 
              type="text" 
              value={section}
              onChange={e => setSection(e.target.value)}
              placeholder="e.g. Health & Safety, Fabric Quality..."
              className="w-full bg-[#faf8f5] border border-[#ded7c8] p-3 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-black text-gray-700 mb-1">Finding Description</label>
            <input 
              type="text" 
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="What is the issue?"
              className="w-full bg-[#faf8f5] border border-[#ded7c8] p-3 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-black text-gray-700 mb-1">Observation (Optional)</label>
            <textarea 
              value={observation}
              onChange={e => setObservation(e.target.value)}
              placeholder="Additional notes..."
              rows={2}
              className="w-full bg-[#faf8f5] border border-[#ded7c8] p-3 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          
          <div>
            <label className="block text-xs font-black text-gray-700 mb-2">Photographic Evidence</label>
            
            <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleImageUpload} className="hidden" />
            <input type="file" accept="image/*" multiple ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
            
            <div className="flex gap-2 mb-3">
              <button 
                onClick={() => cameraInputRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl font-bold text-xs border border-blue-200 transition"
              >
                <Camera size={16} /> Take Photo
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-gray-50 text-gray-700 hover:bg-gray-100 rounded-xl font-bold text-xs border border-gray-200 transition"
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
                      alt="finding" 
                      className="w-full h-full object-cover rounded-xl border border-gray-200 cursor-pointer hover:opacity-80 transition"
                      onClick={() => setSelectedImageIndex(i)}
                    />
                    <button
                      onClick={() => setImageUrls(urls => urls.filter((_, idx) => idx !== i))}
                      className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md scale-0 group-hover:scale-100 transition-transform"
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
          <button onClick={onClose} className="px-5 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition">
            Cancel
          </button>
          <button 
            onClick={handleSave} 
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-[#3c4e3f] hover:bg-[#222a23] text-white text-sm font-black rounded-xl shadow-md transition disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : 'Save Finding'}
          </button>
        </div>
      </div>
      
      {selectedImageIndex !== null && (
        <ImageEditorModal
          imageUrls={imageUrls}
          initialIndex={selectedImageIndex}
          question={question || 'Custom Finding'}
          lineNumber="Gallery"
          onClose={() => setSelectedImageIndex(null)}
          onSaveImages={(newUrls) => setImageUrls(newUrls)}
        />
      )}
    </div>
  );
}

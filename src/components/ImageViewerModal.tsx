import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { downloadSingleImage } from '../utils/imageDownloadUtils';

interface ImageViewerModalProps {
    isOpen: boolean;
    images: string[];
    initialIndex?: number;
    section?: string;
    floor?: string;
    line?: string;
    onClose: () => void;
}

export default function ImageViewerModal({ isOpen, images, initialIndex = 0, section, floor, line, onClose }: ImageViewerModalProps) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);

    useEffect(() => {
        if (isOpen) {
            setCurrentIndex(initialIndex);
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isOpen, initialIndex]);

    if (!isOpen || !images || images.length === 0) return null;

    const handlePrev = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    };

    const handleNext = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    };

    const handleDownload = (e: React.MouseEvent) => {
        e.stopPropagation();
        downloadSingleImage(images[currentIndex], section, floor, line);
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
                onClick={onClose}
            >
                <div className="absolute top-4 right-4 flex items-center gap-2 z-50">
                    <button
                        onClick={handleDownload}
                        className="flex items-center gap-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-full transition shadow-md cursor-pointer"
                        title="Download Image"
                    >
                        <Download size={16} />
                        <span>Download</span>
                    </button>
                    <button
                        onClick={onClose}
                        className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition cursor-pointer"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="relative w-full max-w-5xl max-h-screen flex items-center justify-center" onClick={e => e.stopPropagation()}>
                    {images.length > 1 && (
                        <button
                            onClick={handlePrev}
                            className="absolute left-4 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition z-50"
                        >
                            <ChevronLeft size={32} />
                        </button>
                    )}

                    <img
                        src={images[currentIndex]}
                        alt={`Evidence ${currentIndex + 1}`}
                        className="max-w-full max-h-[85vh] object-contain rounded-lg"
                    />

                    {images.length > 1 && (
                        <button
                            onClick={handleNext}
                            className="absolute right-4 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition z-50"
                        >
                            <ChevronRight size={32} />
                        </button>
                    )}

                    {images.length > 1 && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 px-3 py-1.5 rounded-full z-50">
                            {images.map((_, idx) => (
                                <button
                                    key={idx}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setCurrentIndex(idx);
                                    }}
                                    className={`w-2 h-2 rounded-full transition-all ${
                                        idx === currentIndex ? 'bg-white scale-125' : 'bg-white/40 hover:bg-white/60'
                                    }`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </motion.div>
        </AnimatePresence>
    );
}

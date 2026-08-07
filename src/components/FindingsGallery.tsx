import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Camera, Calendar, Filter, MapPin, Layers, FolderPlus, Folder, Images, Plus, ChevronRight, Download, Loader2 } from 'lucide-react';
import ImageViewerModal from './ImageViewerModal';
import AddFolderModal from './AddFolderModal';
import FolderDetailModal, { FolderData } from './FolderDetailModal';
import { downloadSingleImage, downloadSectionImagesZip } from '../utils/imageDownloadUtils';

export default function FindingsGallery({ selectedDate }: { selectedDate: string }) {
    const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
    const [galleryDate, setGalleryDate] = useState<string>(selectedDate);
    const [loading, setLoading] = useState(false);
    const [downloadingSectionMap, setDownloadingSectionMap] = useState<Record<string, { completed: number; total: number } | boolean>>({});
    
    // Viewer state
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const [viewerImages, setViewerImages] = useState<string[]>([]);
    const [viewerInitialIndex, setViewerInitialIndex] = useState(0);

    // Folder Modals state
    const [isAddFolderModalOpen, setIsAddFolderModalOpen] = useState(false);
    const [selectedFolder, setSelectedFolder] = useState<FolderData | null>(null);

    // Sync galleryDate if selectedDate prop changes
    useEffect(() => {
        if (selectedDate) {
            setGalleryDate(selectedDate);
        }
    }, [selectedDate]);

    const openViewer = (images: string[], index: number = 0) => {
        setViewerImages(images);
        setViewerInitialIndex(index);
        setIsViewerOpen(true);
    };
    
    const [filterSection, setFilterSection] = useState<string>('All');
    const [filterFloor, setFilterFloor] = useState<string>('All');
    const [filterLine, setFilterLine] = useState<string>('All');

    const [allRawAudits, setAllRawAudits] = useState<any[]>([]);
    const [allRawFolders, setAllRawFolders] = useState<FolderData[]>([]);

    // Fetch Audits and Folders cleanly once with real-time sync
    useEffect(() => {
        setLoading(true);
        const unsubscribeAudits = onSnapshot(
            collection(db, 'audits'),
            (querySnapshot) => {
                const loaded = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setAllRawAudits(loaded);
                setLoading(false);
            },
            (err) => {
                console.error("Error fetching gallery audits:", err);
                setLoading(false);
            }
        );

        const unsubscribeFolders = onSnapshot(
            collection(db, 'gallery_folders'),
            (querySnapshot) => {
                const loaded = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FolderData));
                setAllRawFolders(loaded);
            },
            (err) => {
                console.error("Error fetching gallery folders:", err);
            }
        );

        return () => {
            unsubscribeAudits();
            unsubscribeFolders();
        };
    }, []);

    // Instant in-memory filtering for selected date & timeframe
    const audits = useMemo(() => {
        const currentDateStr = galleryDate || selectedDate;
        if (!currentDateStr) return allRawAudits;
        if (timeframe === 'daily') {
            return allRawAudits.filter(a => a.date === currentDateStr);
        }
        const daysBack = timeframe === 'weekly' ? 7 : 30;
        const endDateObj = new Date(currentDateStr);
        const startDateObj = new Date(currentDateStr);
        startDateObj.setDate(startDateObj.getDate() - daysBack);
        const startDateStr = startDateObj.toISOString().split('T')[0];
        const endDateStr = endDateObj.toISOString().split('T')[0];
        return allRawAudits.filter(a => a.date && a.date >= startDateStr && a.date <= endDateStr);
    }, [allRawAudits, galleryDate, selectedDate, timeframe]);

    const folders = useMemo(() => {
        const currentDateStr = galleryDate || selectedDate;
        if (!currentDateStr) return allRawFolders;
        if (timeframe === 'daily') {
            return allRawFolders.filter(f => f.date === currentDateStr);
        }
        const daysBack = timeframe === 'weekly' ? 7 : 30;
        const endDateObj = new Date(currentDateStr);
        const startDateObj = new Date(currentDateStr);
        startDateObj.setDate(startDateObj.getDate() - daysBack);
        const startDateStr = startDateObj.toISOString().split('T')[0];
        const endDateStr = endDateObj.toISOString().split('T')[0];
        return allRawFolders.filter(f => f.date && f.date >= startDateStr && f.date <= endDateStr);
    }, [allRawFolders, galleryDate, selectedDate, timeframe]);

    // Keep selectedFolder state updated when folders list changes in real-time
    useEffect(() => {
        if (selectedFolder) {
            const updated = folders.find(f => f.id === selectedFolder.id);
            if (updated) {
                setSelectedFolder(updated);
            }
        }
    }, [folders]);

    // Extract all findings with images efficiently
    const allFindings = useMemo(() => {
        return audits.flatMap(audit => {
            const parts = audit.id.split('_');
            const isSewing = parts.length > 2;
            let section = isSewing ? 'Sewing' : (parts[1] || 'Unknown');
            let floor = isSewing ? parts[2] : null;
            let line = isSewing ? parts[3] : null;

            const findings: any[] = [];
            const dataObj = audit.data || audit;
            
            Object.keys(dataObj).forEach(key => {
                if (key === 'date' || key === 'updatedAt' || key === 'id' || key === 'timestamp') return;
                const pt = dataObj[key];
                if (pt && pt.imageUrls && pt.imageUrls.length > 0) {
                    findings.push({
                        id: `${audit.id}_${key}`,
                        auditId: audit.id,
                        date: audit.date,
                        section: audit.section || section,
                        floor: audit.floor || floor,
                        line: audit.line || line,
                        question: pt.question || key,
                        value: pt.value,
                        observation: pt.observation || '',
                        imageUrls: pt.imageUrls
                    });
                }
            });
            
            return findings;
        });
    }, [audits]);

    const filteredFindings = useMemo(() => {
        return allFindings.filter(f => {
            if (filterSection !== 'All' && f.section !== filterSection) return false;
            if (filterFloor !== 'All' && f.floor !== filterFloor) return false;
            if (filterLine !== 'All' && f.line !== filterLine) return false;
            return true;
        });
    }, [allFindings, filterSection, filterFloor, filterLine]);

    const uniqueSectionsArray = useMemo(() => {
        const uniqueSections = ['All', 'Sewing', 'Fabric', 'Cutting', 'Finishing', ...Array.from(new Set(allFindings.map(f => f.section))).filter(Boolean)];
        return Array.from(new Set(uniqueSections));
    }, [allFindings]);

    const uniqueFloors = useMemo(() => ['All', ...Array.from(new Set(allFindings.map(f => f.floor))).filter(Boolean)], [allFindings]);
    const uniqueLines = useMemo(() => ['All', ...Array.from(new Set(allFindings.map(f => f.line))).filter(Boolean)], [allFindings]);

    const sectionNames = useMemo(() => Array.from(new Set(filteredFindings.map(f => f.section || 'General'))), [filteredFindings]);

    return (
        <div className="p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 animate-fadeIn">
            {/* Header */}
            <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#ded7c8]">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-black text-[#222a23] tracking-tight flex items-center gap-2">
                            <Camera className="text-emerald-600 shrink-0" size={22} />
                            Findings Gallery
                        </h2>
                        <p className="text-xs sm:text-sm font-bold text-[#687769] mt-0.5">
                            Visual evidence & custom image folders
                        </p>
                    </div>
                    
                    <div className="flex items-center gap-2 self-stretch sm:self-auto w-full sm:w-auto">
                        <div className="flex bg-[#f4f1ea] p-1 rounded-xl border border-[#ded7c8] flex-1 sm:flex-initial justify-around sm:justify-start">
                            {(['daily', 'weekly', 'monthly'] as const).map(tf => (
                                <button
                                    key={tf}
                                    onClick={() => setTimeframe(tf)}
                                    className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-black transition capitalize flex-1 sm:flex-initial text-center cursor-pointer ${
                                        timeframe === tf 
                                            ? 'bg-[#3c4e3f] text-white shadow-md' 
                                            : 'text-[#687769] hover:bg-[#ded7c8]'
                                    }`}
                                >
                                    {tf}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl shadow-sm border border-[#ded7c8] flex flex-wrap items-center gap-2.5 sm:gap-4">
                <div className="flex items-center gap-1.5">
                    <Filter size={15} className="text-gray-400" />
                    <span className="text-xs sm:text-sm font-black text-gray-700">Filters:</span>
                </div>

                {/* Calendar Date Selector */}
                <div className="flex items-center gap-1.5 bg-[#faf8f5] border border-[#ded7c8] px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl">
                    <Calendar size={13} className="text-[#3c4e3f]" />
                    <span className="text-[11px] sm:text-xs font-black text-gray-700">Date:</span>
                    <input 
                        type="date" 
                        value={galleryDate}
                        onChange={(e) => setGalleryDate(e.target.value)}
                        className="bg-white text-gray-800 font-bold rounded-lg px-1.5 py-0.5 text-xs border border-[#ded7c8] outline-none cursor-pointer"
                    />
                </div>
                
                <select 
                    value={filterSection}
                    onChange={(e) => setFilterSection(e.target.value)}
                    className="bg-[#faf8f5] border border-[#ded7c8] text-gray-800 font-bold rounded-xl px-2.5 py-1.5 outline-none text-xs"
                >
                    {uniqueSectionsArray.map(s => (
                        <option key={s} value={s}>{s === 'All' ? 'All Sections' : s}</option>
                    ))}
                </select>

                {filterSection === 'Sewing' && (
                    <>
                        <select 
                            value={filterFloor}
                            onChange={(e) => setFilterFloor(e.target.value)}
                            className="bg-[#faf8f5] border border-[#ded7c8] text-gray-800 font-bold rounded-xl px-2.5 py-1.5 outline-none text-xs"
                        >
                            {uniqueFloors.map(s => (
                                <option key={s} value={s}>{s === 'All' ? 'All Floors' : s}</option>
                            ))}
                        </select>
                        <select 
                            value={filterLine}
                            onChange={(e) => setFilterLine(e.target.value)}
                            className="bg-[#faf8f5] border border-[#ded7c8] text-gray-800 font-bold rounded-xl px-2.5 py-1.5 outline-none text-xs"
                        >
                            {uniqueLines.map(s => (
                                <option key={s} value={s}>{s === 'All' ? 'All Lines' : s}</option>
                            ))}
                        </select>
                    </>
                )}
            </div>

            {/* Gallery Section Grids */}
            {loading ? (
                <div className="flex justify-center items-center py-20">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                </div>
            ) : (
                <div className="space-y-8">
                    {/* 1. All Audit Section Images */}
                    {filteredFindings.length === 0 ? (
                        <div className="bg-white p-8 rounded-3xl border border-[#ded7c8] text-center shadow-sm">
                            <Camera size={28} className="mx-auto text-gray-300 mb-2" />
                            <h3 className="text-base font-black text-gray-800 mb-1">No Section Audit Images</h3>
                            <p className="text-xs font-bold text-gray-500">
                                There are no checklist findings with images for the selected filters.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {sectionNames.map((sectionName) => {
                                const sectionFindings = filteredFindings.filter(f => (f.section || 'General') === sectionName);
                                const sectionTotalImages = sectionFindings.reduce((acc, f) => acc + (f.imageUrls?.length || 0), 0);
                                const isDownloading = downloadingSectionMap[sectionName];

                                const handleDownloadFullSection = async () => {
                                    setDownloadingSectionMap(prev => ({ ...prev, [sectionName]: { completed: 0, total: sectionTotalImages } }));
                                    try {
                                        await downloadSectionImagesZip(sectionName, sectionFindings, (completed, total) => {
                                            setDownloadingSectionMap(prev => ({ ...prev, [sectionName]: { completed, total } }));
                                        });
                                    } catch (err) {
                                        console.error("Error downloading section images zip:", err);
                                    } finally {
                                        setDownloadingSectionMap(prev => ({ ...prev, [sectionName]: false }));
                                    }
                                };

                                return (
                                    <div key={sectionName} className="space-y-3">
                                        {/* Section Header Separator */}
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-[#f7f4ec] border border-[#ded7c8] px-4 py-2.5 rounded-2xl shadow-2xs gap-2">
                                            <div className="flex items-center gap-2">
                                                <div className="p-1.5 bg-[#3c4e3f] text-white rounded-xl shadow-2xs">
                                                    <Layers size={16} />
                                                </div>
                                                <div>
                                                    <h3 className="text-sm sm:text-base font-black text-[#222a23] tracking-tight">
                                                        {sectionName} Section
                                                    </h3>
                                                </div>
                                                <span className="bg-[#3c4e3f]/10 text-[#3c4e3f] font-black text-xs px-2.5 py-0.5 rounded-full border border-[#3c4e3f]/20 ml-1">
                                                    {sectionFindings.length} {sectionFindings.length === 1 ? 'Finding' : 'Findings'} ({sectionTotalImages} {sectionTotalImages === 1 ? 'Pic' : 'Pics'})
                                                </span>
                                            </div>

                                            {/* Download Full Section Images Button */}
                                            <button
                                                type="button"
                                                onClick={handleDownloadFullSection}
                                                disabled={!!isDownloading || sectionTotalImages === 0}
                                                className="px-3 py-1.5 bg-[#3c4e3f] hover:bg-[#2d3b30] text-amber-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50 self-end sm:self-auto"
                                                title={`Download all ${sectionTotalImages} images in ${sectionName} section`}
                                            >
                                                {isDownloading ? (
                                                    <>
                                                        <Loader2 size={14} className="animate-spin" />
                                                        <span>
                                                            Zipping {typeof isDownloading === 'object' ? `${isDownloading.completed}/${isDownloading.total}` : '...'}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Download size={14} />
                                                        <span>Download Full Section ({sectionTotalImages})</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        {/* Section Image Grid with fast lazy decoding */}
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-4">
                                            {sectionFindings.map((finding) => (
                                                <div key={finding.id} className="bg-white rounded-2xl border border-[#ded7c8] overflow-hidden shadow-2xs hover:shadow-md transition-shadow group flex flex-col relative">
                                                    <div className="relative aspect-square bg-gray-100 overflow-hidden">
                                                        <img 
                                                            src={finding.imageUrls[0]} 
                                                            alt="Finding Evidence" 
                                                            loading="lazy"
                                                            decoding="async"
                                                            onClick={() => openViewer(finding.imageUrls, 0)}
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                                                        />
                                                        {finding.imageUrls.length > 1 && (
                                                            <span className="absolute bottom-1 left-1 bg-black/70 backdrop-blur text-white text-[9px] font-black px-1.5 py-0.5 rounded-md">
                                                                +{finding.imageUrls.length - 1}
                                                            </span>
                                                        )}

                                                        {/* Top Right Quick Download Button */}
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                downloadSingleImage(
                                                                    finding.imageUrls[0],
                                                                    finding.section,
                                                                    finding.floor,
                                                                    finding.line
                                                                );
                                                            }}
                                                            className="absolute top-1.5 right-1.5 p-1.5 bg-black/60 hover:bg-emerald-700 text-white rounded-lg backdrop-blur-xs transition shadow-sm cursor-pointer opacity-90 sm:opacity-0 group-hover:opacity-100"
                                                            title="Download Image (Custom Naming)"
                                                        >
                                                            <Download size={13} />
                                                        </button>
                                                    </div>
                                                    
                                                    <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1">
                                                        <div>
                                                            <p className="text-xs font-extrabold text-gray-900 line-clamp-2 leading-tight">
                                                                {finding.question}
                                                            </p>
                                                        </div>
                                                        <div className="pt-1.5 border-t border-gray-100 flex justify-between items-center text-[10px] font-black text-gray-400">
                                                            <span className="truncate flex items-center gap-1">
                                                                <MapPin size={10} className="shrink-0 text-emerald-700" /> {finding.line || finding.section}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => downloadSingleImage(
                                                                    finding.imageUrls[0],
                                                                    finding.section,
                                                                    finding.floor,
                                                                    finding.line
                                                                )}
                                                                className="text-[#3c4e3f] hover:text-emerald-700 font-extrabold flex items-center gap-0.5 hover:underline cursor-pointer"
                                                            >
                                                                <Download size={11} /> Save
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* 2. CUSTOM FOLDERS SECTION - ALWAYS LAST */}
                    <div className="pt-6 border-t-2 border-dashed border-[#ded7c8] space-y-4">
                        <div className="flex items-center justify-between bg-gradient-to-r from-amber-500/10 to-amber-100/30 border border-amber-200 px-4 py-3 rounded-2xl">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-amber-500 text-white rounded-xl shadow-sm">
                                    <Folder size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base sm:text-lg font-black text-[#222a23] tracking-tight">
                                        Custom Image Folders
                                    </h3>
                                    <p className="text-xs font-bold text-gray-500">
                                        User created albums & photo collections
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="bg-amber-100 text-amber-800 font-black text-xs px-3 py-1 rounded-full border border-amber-200">
                                    {folders.length} {folders.length === 1 ? 'Folder' : 'Folders'}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setIsAddFolderModalOpen(true)}
                                    className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-black px-3 py-1.5 rounded-xl flex items-center gap-1 transition shadow-sm cursor-pointer"
                                >
                                    <Plus size={14} /> New Folder
                                </button>
                            </div>
                        </div>

                        {folders.length === 0 ? (
                            <div className="bg-amber-50/50 border border-amber-200/60 p-8 rounded-3xl text-center">
                                <Folder size={32} className="mx-auto text-amber-400 mb-2" />
                                <h4 className="text-sm font-black text-amber-900 mb-1">No Custom Folders Yet</h4>
                                <p className="text-xs font-bold text-amber-700/80 mb-3 max-w-sm mx-auto">
                                    Create folders to organize special inspection photos, issue albums, or floor photos.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setIsAddFolderModalOpen(true)}
                                    className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl text-xs font-black shadow-sm transition cursor-pointer"
                                >
                                    <FolderPlus size={16} /> Create First Folder
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {folders.map((folder) => {
                                    const imageCount = folder.imageUrls?.length || 0;
                                    const coverImage = imageCount > 0 ? folder.imageUrls[0] : null;

                                    return (
                                        <div
                                            key={folder.id}
                                            onClick={() => setSelectedFolder(folder)}
                                            className="bg-white rounded-2xl border border-[#ded7c8] hover:border-amber-400 p-4 shadow-sm hover:shadow-md transition cursor-pointer group flex flex-col justify-between space-y-3 relative overflow-hidden"
                                        >
                                            <div className="space-y-2">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <div className="p-2 bg-amber-100 text-amber-700 rounded-xl group-hover:bg-amber-500 group-hover:text-white transition-colors">
                                                            <Folder size={18} />
                                                        </div>
                                                        <div>
                                                            <h4 className="text-sm font-black text-gray-900 line-clamp-1 group-hover:text-amber-700 transition-colors">
                                                                {folder.name}
                                                            </h4>
                                                            <p className="text-[10px] font-extrabold text-gray-400">
                                                                {folder.date}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <span className="bg-gray-100 text-gray-600 font-extrabold text-[10px] px-2 py-0.5 rounded-full shrink-0">
                                                        {imageCount} {imageCount === 1 ? 'pic' : 'pics'}
                                                    </span>
                                                </div>

                                                {folder.description && (
                                                    <p className="text-xs font-semibold text-gray-500 line-clamp-2">
                                                        {folder.description}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Folder Cover / Preview */}
                                            {coverImage ? (
                                                <div className="relative h-28 bg-gray-100 rounded-xl overflow-hidden border border-gray-100">
                                                    <img
                                                        src={coverImage}
                                                        alt={folder.name}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                    />
                                                    {imageCount > 1 && (
                                                        <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px] flex items-center justify-center">
                                                            <span className="bg-black/70 text-white text-xs font-black px-2.5 py-1 rounded-lg flex items-center gap-1">
                                                                <Images size={12} /> +{imageCount - 1} more
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="h-24 bg-amber-50/50 rounded-xl border border-dashed border-amber-200/80 flex items-center justify-center text-amber-600 text-xs font-bold gap-1">
                                                    <Plus size={14} /> Add photos
                                                </div>
                                            )}

                                            <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs font-black text-amber-700 group-hover:text-amber-800">
                                                <span>Open Folder</span>
                                                <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Modals */}
            <ImageViewerModal
                isOpen={isViewerOpen}
                images={viewerImages}
                initialIndex={viewerInitialIndex}
                onClose={() => setIsViewerOpen(false)}
            />

            <AddFolderModal
                isOpen={isAddFolderModalOpen}
                onClose={() => setIsAddFolderModalOpen(false)}
                selectedDate={galleryDate || selectedDate}
            />

            <FolderDetailModal
                folder={selectedFolder}
                isOpen={!!selectedFolder}
                onClose={() => setSelectedFolder(null)}
            />
        </div>
    );
}

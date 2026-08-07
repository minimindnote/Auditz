import fs from 'fs';

let code = fs.readFileSync('src/components/FindingsGallery.tsx', 'utf-8');

// Add import
const importStr = "import ImageViewerModal from './ImageViewerModal';\n";
code = code.replace(
    `import { Camera, Calendar, Filter, X, Search, MapPin, Building2, AlertTriangle } from 'lucide-react';`,
    `import { Camera, Calendar, Filter, X, Search, MapPin, Building2, AlertTriangle } from 'lucide-react';\n${importStr}`
);

// Add state
const stateStr = `    const [loading, setLoading] = useState(false);
    
    // Viewer state
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const [viewerImages, setViewerImages] = useState<string[]>([]);
    const [viewerInitialIndex, setViewerInitialIndex] = useState(0);

    const openViewer = (images: string[], index: number = 0) => {
        setViewerImages(images);
        setViewerInitialIndex(index);
        setIsViewerOpen(true);
    };`;
code = code.replace(`    const [loading, setLoading] = useState(false);`, stateStr);

// Attach onClick to image
code = code.replace(
    `<img \n                                    src={finding.imageUrls[0]} \n                                    alt="Finding Evidence" \n                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"\n                                />`,
    `<img \n                                    src={finding.imageUrls[0]} \n                                    alt="Finding Evidence" \n                                    onClick={() => openViewer(finding.imageUrls, 0)}\n                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"\n                                />`
);

// Add the modal component at the end
code = code.replace(
    `        </div>\n    );\n}`,
    `            <ImageViewerModal\n                isOpen={isViewerOpen}\n                images={viewerImages}\n                initialIndex={viewerInitialIndex}\n                onClose={() => setIsViewerOpen(false)}\n            />\n        </div>\n    );\n}`
);

fs.writeFileSync('src/components/FindingsGallery.tsx', code);
console.log("FindingsGallery patched");

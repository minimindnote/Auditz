import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf-8');

// add state
const stateStr = `  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewerState, setViewerState] = useState({ isOpen: false, images: [] as string[], index: 0 });`;
code = code.replace(`  const [isAddModalOpen, setIsAddModalOpen] = useState(false);`, stateStr);

// attach to img
code = code.replace(
    `                                                                    <img \n                                                                        key={iIdx} \n                                                                        src={img} \n                                                                        alt="Evidence" \n                                                                        className="w-10 h-10 object-cover rounded-lg border border-gray-300 shadow-2xs" \n                                                                    />`,
    `                                                                    <img \n                                                                        key={iIdx} \n                                                                        src={img} \n                                                                        alt="Evidence" \n                                                                        onClick={() => setViewerState({ isOpen: true, images: pt.imageUrls, index: iIdx })}\n                                                                        className="w-10 h-10 object-cover rounded-lg border border-gray-300 shadow-2xs cursor-pointer hover:opacity-80 transition" \n                                                                    />`
);

// also look for image in ChecklistCard?
// maybe not, the user asked for RESULTS SECTION and FINDINGS GALLERY
// Let's add ImageViewerModal component rendering to App.tsx
const renderModalStr = `      {/* Global Modals */}
      <ImageViewerModal 
        isOpen={viewerState.isOpen}
        images={viewerState.images}
        initialIndex={viewerState.index}
        onClose={() => setViewerState({ ...viewerState, isOpen: false })}
      />`;
code = code.replace(`      {/* Global Modals */}`, renderModalStr);

fs.writeFileSync('src/App.tsx', code);
console.log("App.tsx modal patched");

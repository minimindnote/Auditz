import React, { useState, useEffect } from 'react';
import { Layers, Plus, X, FolderPlus, Building2, Trash2, CheckCircle2 } from 'lucide-react';
import { sortSections } from '../utils/sectionUtils';

interface AddSectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (
    name: string,
    type: 'section' | 'subsection',
    parentSection?: string,
    floorsConfig?: Record<string, string[]>,
    initialPoints?: string[]
  ) => void;
  sections: { key: string; name: string }[];
}

export default function AddSectionModal({
  isOpen,
  onClose,
  onAdd,
  sections,
}: AddSectionModalProps) {
  const sortedSections = sortSections(sections);

  const [type, setType] = useState<'section' | 'subsection'>('section');
  const [sectionName, setSectionName] = useState('');
  const [parentSection, setParentSection] = useState('');
  
  // Custom floors / sub-sections state
  const [hasSubsections, setHasSubsections] = useState(false);
  const [floors, setFloors] = useState<{ name: string; linesText: string }[]>([
    { name: 'Modhumoti', linesText: 'Mdmt-1, Mdmt-2, Mdmt-3, Mdmt-4' },
    { name: 'Ichamoti', linesText: 'Icmt-1, Icmt-2, Icmt-3, Icmt-4' },
  ]);

  // Initial Checkpoints State
  const [checkpointsText, setCheckpointsText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setType('section');
      setSectionName('');
      setParentSection(sortedSections[0]?.key || 'Sewing');
      setHasSubsections(false);
      setFloors([
        { name: 'Modhumoti', linesText: 'Mdmt-1, Mdmt-2, Mdmt-3, Mdmt-4' },
        { name: 'Ichamoti', linesText: 'Icmt-1, Icmt-2, Icmt-3, Icmt-4' },
      ]);
      setCheckpointsText('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddFloorRow = () => {
    setFloors([...floors, { name: `Floor ${floors.length + 1}`, linesText: 'Line 1, Line 2' }]);
  };

  const handleRemoveFloorRow = (index: number) => {
    if (floors.length <= 1) return;
    setFloors(floors.filter((_, i) => i !== index));
  };

  const handleFloorChange = (index: number, field: 'name' | 'linesText', value: string) => {
    const updated = [...floors];
    updated[index][field] = value;
    setFloors(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionName.trim()) {
      alert('Please enter a section or sub-section name.');
      return;
    }

    if (type === 'subsection' && !parentSection) {
      alert('Please select a parent department section.');
      return;
    }

    let floorsObj: Record<string, string[]> | undefined = undefined;

    if (type === 'section' && hasSubsections) {
      floorsObj = {};
      floors.forEach((f) => {
        const floorName = f.name.trim();
        if (floorName) {
          const lines = f.linesText
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean);
          floorsObj![floorName] = lines.length > 0 ? lines : [`${floorName}-1`];
        }
      });
    }

    const pointsList = checkpointsText
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);

    onAdd(
      sectionName.trim(),
      type,
      type === 'subsection' ? parentSection : undefined,
      floorsObj,
      pointsList.length > 0 ? pointsList : undefined
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-[#faf8f5] w-full max-w-xl rounded-3xl shadow-2xl border border-[#ded7c8] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#ded7c8] flex items-center justify-between bg-white shrink-0">
          <h2 className="text-lg sm:text-xl font-black text-[#222a23] flex items-center gap-2">
            <FolderPlus size={22} className="text-[#3c4e3f]" />
            Add New Department Section or Sub-section
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Section Type Toggle */}
          <div>
            <label className="block text-xs font-bold text-[#687769] uppercase tracking-wider mb-2">
              Select Creation Type
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#eae5d9] rounded-xl">
              <button
                type="button"
                onClick={() => setType('section')}
                className={`py-2 px-3 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  type === 'section'
                    ? 'bg-white text-[#222a23] shadow-sm'
                    : 'text-[#687769] hover:text-[#222a23]'
                }`}
              >
                <Layers size={14} /> Main Section
              </button>
              <button
                type="button"
                onClick={() => setType('subsection')}
                className={`py-2 px-3 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  type === 'subsection'
                    ? 'bg-white text-[#222a23] shadow-sm'
                    : 'text-[#687769] hover:text-[#222a23]'
                }`}
              >
                <Plus size={14} /> Sub-section / Floor
              </button>
            </div>
          </div>

          {/* Sub-section Parent Selection */}
          {type === 'subsection' && (
            <div>
              <label className="block text-xs font-bold text-[#687769] uppercase tracking-wider mb-1.5">
                Parent Department Section *
              </label>
              <select
                value={parentSection}
                onChange={(e) => setParentSection(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#ded7c8] rounded-xl text-sm font-bold text-[#222a23] focus:outline-none focus:border-[#3c4e3f]"
              >
                {sortedSections.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Section Name Input */}
          <div>
            <label className="block text-xs font-bold text-[#687769] uppercase tracking-wider mb-1.5">
              {type === 'section' ? 'Main Section Name *' : 'Sub-section / Floor Name *'}
            </label>
            <input
              type="text"
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
              placeholder={
                type === 'section'
                  ? 'e.g. Embroidery, Sample Room, Packing'
                  : 'e.g. Meghna Floor, Floor 3, Line 12'
              }
              className="w-full px-3 py-2.5 bg-white border border-[#ded7c8] rounded-xl text-sm font-bold text-[#222a23] placeholder-gray-400 focus:outline-none focus:border-[#3c4e3f]"
              autoFocus
            />
          </div>

          {/* Configure Sub-sections / Floors for Main Section */}
          {type === 'section' && (
            <div className="bg-white p-4 rounded-2xl border border-[#ded7c8] space-y-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-extrabold text-[#222a23] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasSubsections}
                    onChange={(e) => setHasSubsections(e.target.checked)}
                    className="w-4 h-4 rounded text-[#3c4e3f]"
                  />
                  Configure Sub-sections & Floors for this Section?
                </label>
              </div>

              {hasSubsections && (
                <div className="space-y-3 pt-2">
                  <p className="text-[11px] text-[#687769] font-medium">
                    Add floor names and comma-separated lines (e.g. Modhumoti first, Ichamoti second).
                  </p>

                  {floors.map((f, idx) => (
                    <div key={idx} className="p-3 bg-[#faf8f5] rounded-xl border border-[#ded7c8] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={f.name}
                          onChange={(e) => handleFloorChange(idx, 'name', e.target.value)}
                          placeholder="Floor / Sub-section Name (e.g. Modhumoti)"
                          className="w-1/2 px-2.5 py-1.5 text-xs font-bold bg-white border border-[#ded7c8] rounded-lg focus:outline-none focus:border-[#3c4e3f]"
                        />
                        {floors.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveFloorRow(idx)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded-md transition"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={f.linesText}
                        onChange={(e) => handleFloorChange(idx, 'linesText', e.target.value)}
                        placeholder="Lines/Units (comma separated, e.g. Line 1, Line 2)"
                        className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#ded7c8] rounded-lg focus:outline-none focus:border-[#3c4e3f]"
                      />
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddFloorRow}
                    className="w-full py-2 bg-[#eae5d9] hover:bg-[#ded7c8] text-[#222a23] rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={14} /> Add Another Floor / Sub-section
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Initial Checkpoints Input */}
          <div>
            <label className="block text-xs font-bold text-[#687769] uppercase tracking-wider mb-1.5">
              Initial Audit Checkpoint Questions (1 per line, optional)
            </label>
            <textarea
              rows={3}
              value={checkpointsText}
              onChange={(e) => setCheckpointsText(e.target.value)}
              placeholder="e.g. Is the work area 5S maintained properly?&#10;Are quality inspection SOP charts displayed?"
              className="w-full p-3 bg-white border border-[#ded7c8] rounded-xl text-xs font-medium text-[#222a23] placeholder-gray-400 focus:outline-none focus:border-[#3c4e3f]"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-white hover:bg-gray-100 text-[#687769] border border-[#ded7c8] rounded-xl font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#3c4e3f] hover:bg-[#2c3a2e] text-amber-300 rounded-xl font-black text-xs transition cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
            >
              <CheckCircle2 size={16} /> Save New Section
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

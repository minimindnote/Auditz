export const SECTION_SERIAL_ORDER = [
  'Sewing',
  'Cutting',
  'Fusing',
  'Template',
  'Finishing',
  'Accessories',
  'Fabric',
  'General',
  'Maintenance'
];

export function sortSections<T extends { key?: string; name?: string } | string>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const keyA = typeof a === 'string' ? a : (a.name || a.key || '');
    const keyB = typeof b === 'string' ? b : (b.name || b.key || '');

    const idxA = SECTION_SERIAL_ORDER.findIndex(
      (s) => s.toLowerCase() === keyA.toLowerCase()
    );
    const idxB = SECTION_SERIAL_ORDER.findIndex(
      (s) => s.toLowerCase() === keyB.toLowerCase()
    );

    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return keyA.localeCompare(keyB);
  });
}

export function sortFloors(floors: string[]): string[] {
  const getFloorRank = (f: string) => {
    const l = f.toLowerCase();
    if (l.includes('mod') || l.includes('mad')) return 1;
    if (l.includes('ich') || l.includes('ica')) return 2;
    if (l.includes('mgh') || l.includes('meg')) return 3;
    return 99;
  };

  return [...floors].sort((a, b) => {
    const rankA = getFloorRank(a);
    const rankB = getFloorRank(b);
    if (rankA !== rankB) return rankA - rankB;
    return a.localeCompare(b);
  });
}

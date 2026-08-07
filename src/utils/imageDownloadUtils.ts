import JSZip from 'jszip';

/**
 * Generate customized image filename following naming rules:
 * Format: [Short Section]-[Short Floor][Line]-[4-char Unique Code].jpg
 * Example: sewing-mdmt1-8f3a.jpg or sewing-icmt1-a4b2.jpg
 */
export function generateImageFilename(
  section?: string,
  floor?: string,
  line?: string,
  customCode?: string
): string {
  const code = customCode || Math.random().toString(36).substring(2, 6);

  // 1. Short Section
  const sec = (section || 'gen').toLowerCase().trim();
  let shortSec = 'gen';
  if (sec.includes('sew')) shortSec = 'sewing';
  else if (sec.includes('cut')) shortSec = 'cutting';
  else if (sec.includes('fin')) shortSec = 'finishing';
  else if (sec.includes('fab')) shortSec = 'fabric';
  else if (sec.includes('tem')) shortSec = 'template';
  else if (sec.includes('fus')) shortSec = 'fusing';
  else if (sec.includes('acc')) shortSec = 'acc';
  else if (sec.includes('maint')) shortSec = 'maint';
  else shortSec = sec.replace(/[^a-z0-9]/g, '').substring(0, 8) || 'sec';

  // 2. Short Floor & Line
  const flr = (floor || '').toLowerCase().trim();
  const ln = (line || '').toLowerCase().trim();

  let shortFlr = '';
  if (flr.includes('mod') || flr.includes('mad')) shortFlr = 'mdmt';
  else if (flr.includes('ich') || flr.includes('ica')) shortFlr = 'icmt';
  else if (flr.includes('mgh') || flr.includes('meg')) shortFlr = 'mghn';
  else if (flr) shortFlr = flr.replace(/[^a-z0-9]/g, '').substring(0, 5);

  let shortLn = '';
  const lineNumMatch = ln.match(/\d+/);
  if (lineNumMatch) {
    shortLn = lineNumMatch[0];
  } else if (ln) {
    shortLn = ln.replace(/[^a-z0-9]/g, '').substring(0, 4);
  }

  let locationPart = '';
  if (shortFlr && shortLn) {
    locationPart = `${shortFlr}${shortLn}`;
  } else if (shortFlr) {
    locationPart = shortFlr;
  } else if (shortLn) {
    locationPart = `l${shortLn}`;
  }

  if (locationPart) {
    return `${shortSec}-${locationPart}-${code}.jpg`;
  } else {
    return `${shortSec}-${code}.jpg`;
  }
}

/**
 * Download a single image with custom filename
 */
export async function downloadSingleImage(
  imageUrl: string,
  section?: string,
  floor?: string,
  line?: string
): Promise<void> {
  const filename = generateImageFilename(section, floor, line);
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Direct blob download failed, triggering fallback download", err);
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = filename;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}

/**
 * Download full section images packaged as a ZIP archive
 */
export async function downloadSectionImagesZip(
  sectionName: string,
  findings: Array<{
    imageUrls: string[];
    section?: string;
    floor?: string;
    line?: string;
  }>,
  onProgress?: (completed: number, total: number) => void
): Promise<void> {
  const zip = new JSZip();

  const imageItems: Array<{ url: string; section?: string; floor?: string; line?: string }> = [];
  findings.forEach(f => {
    (f.imageUrls || []).forEach(url => {
      imageItems.push({
        url,
        section: f.section || sectionName,
        floor: f.floor,
        line: f.line
      });
    });
  });

  if (imageItems.length === 0) {
    alert(`No images found in section: ${sectionName}`);
    return;
  }

  const folderName = `${sectionName.toLowerCase().replace(/\s+/g, '_')}_images`;
  const folder = zip.folder(folderName) || zip;

  for (let i = 0; i < imageItems.length; i++) {
    const item = imageItems[i];
    const filename = generateImageFilename(item.section, item.floor, item.line);

    try {
      const resp = await fetch(item.url);
      const blob = await resp.blob();
      folder.file(filename, blob);
    } catch (e) {
      console.error(`Failed to fetch image ${item.url}`, e);
    }

    if (onProgress) {
      onProgress(i + 1, imageItems.length);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipUrl = window.URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = zipUrl;
  a.download = `${folderName}_${new Date().toISOString().split('T')[0]}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(zipUrl);
}

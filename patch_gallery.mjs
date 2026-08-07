import fs from 'fs';

let code = fs.readFileSync('src/components/FindingsGallery.tsx', 'utf-8');

const replacement1 = `
        const findings: any[] = [];
        
        // Correctly handle the new audit structure where points data is in audit.data
        const dataObj = audit.data || audit; // fallback for older formats
        
        Object.keys(dataObj).forEach(key => {
            if (key === 'date' || key === 'updatedAt' || key === 'id' || key === 'timestamp') return;
            const pt = dataObj[key];
            if (pt && pt.imageUrls && pt.imageUrls.length > 0) {
                findings.push({
                    id: \`\${audit.id}_\${key}\`,
                    auditId: audit.id,
                    date: audit.date,
                    section: audit.section || section, // use saved section if available
                    floor: audit.floor || floor,
                    line: audit.line || line,
                    question: pt.question || key, // use question text if available
                    value: pt.value,
                    observation: pt.observation || '',
                    imageUrls: pt.imageUrls
                });
            }
        });
        
        return findings;
`;

// we need to replace the old findings logic.
const startReplace = code.indexOf(`const findings: any[] = [];`);
const endReplace = code.indexOf(`return findings;`, startReplace) + `return findings;`.length;

code = code.slice(0, startReplace) + replacement1 + code.slice(endReplace);

// add hardcoded sections
const startSections = code.indexOf(`const uniqueSections = ['All', ...Array.from(new Set(allFindings.map(f => f.section))).filter(Boolean)];`);
if (startSections !== -1) {
    code = code.replace(
        `const uniqueSections = ['All', ...Array.from(new Set(allFindings.map(f => f.section))).filter(Boolean)];`,
        `const uniqueSections = ['All', 'Sewing', 'Fabric', 'Cutting', 'Finishing', ...Array.from(new Set(allFindings.map(f => f.section))).filter(Boolean)];
    const uniqueSectionsArray = Array.from(new Set(uniqueSections));`
    );
    
    // update the map
    code = code.replace(
        `{uniqueSections.map(s => (`,
        `{uniqueSectionsArray.map(s => (`
    );
}

fs.writeFileSync('src/components/FindingsGallery.tsx', code);
console.log("Gallery patched!");

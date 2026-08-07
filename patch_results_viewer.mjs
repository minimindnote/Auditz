import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf-8');

// 1. Pass setViewerState to Results component
code = code.replace(
    `{activeView === 'results' && <Results auditData={auditData} checklistState={checklistState} />}`,
    `{activeView === 'results' && <Results auditData={auditData} checklistState={checklistState} setViewerState={setViewerState} />}`
);

// 2. Add setViewerState prop to Results
code = code.replace(
    `function Results({ auditData, checklistState }: { auditData: Record<string, Record<string, any>>; checklistState?: any }) {`,
    `function Results({ auditData, checklistState, setViewerState }: { auditData: Record<string, Record<string, any>>; checklistState?: any; setViewerState?: any }) {`
);

fs.writeFileSync('src/App.tsx', code);
console.log("Results patched");

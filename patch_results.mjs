import fs from 'fs';

let code = fs.readFileSync('src/App.tsx', 'utf-8');

// 1. Extract the filter body from Results component
const startFilter = code.indexOf(`const filteredCheckpoints = allCheckpoints.filter((pt: any) => {`);
const endFilter = code.indexOf(`                                )}
                            </div>
                        </div>
                    );
                })()}`);

if (startFilter === -1 || endFilter === -1) {
    console.log("Could not find start or end bounds for extraction");
    console.log({ startFilter, endFilter });
    process.exit(1);
}

// 2. We will create `renderFilterableChecklist` function
const originalRenderBlock = code.substring(startFilter, endFilter);

// The block has hardcoded `{selectedSectionFilter} Checklist Items` inside the h4 tag.
// Let's replace it so it uses `headerTitle` parameter.
let paramRenderBlock = originalRenderBlock.replace(
    `{selectedSectionFilter} Checklist Items`,
    `{headerTitle}`
);

const functionDef = `
    const renderFilterableChecklist = (allCheckpoints: any[], headerTitle: string) => {
        ${paramRenderBlock}
                                )}
                            </div>
                        </div>
        );
    };
`;

// Insert the function right before the return statement of Results (or top of Results).
// Finding a good insertion point inside Results:
const resetFiltersIdx = code.indexOf(`const resetAllResultsFilters = () => {`);
if (resetFiltersIdx === -1) process.exit(1);

const insertionPoint = code.indexOf(`}`, code.indexOf(`}`, resetFiltersIdx) + 1) + 1; // End of resetAllResultsFilters

code = code.slice(0, insertionPoint) + '\n' + functionDef + code.slice(insertionPoint);

// 3. Replace the original usage at bottom
const newStartFilter = code.indexOf(`const filteredCheckpoints = allCheckpoints.filter((pt: any) => {`, insertionPoint + functionDef.length);
const newEndFilter = code.indexOf(`                                )}
                            </div>
                        </div>
                    );
                })()}`, newStartFilter);

const originalUsageStart = code.lastIndexOf(`const allCheckpoints =`, newStartFilter);
const endOfOriginalUsage = newEndFilter + `                                )}
                            </div>
                        </div>
                    );
                })()}`.length;

code = code.slice(0, originalUsageStart) + 
`const allCheckpoints = Object.keys(dataObj).filter(k => k !== 'timestamp').map(q => {
                                const valObj = dataObj[q];
                                return {
                                    id: q,
                                    question: q,
                                    value: valObj.value || 'NOT_CHECKED',
                                    observation: valObj.observation || '',
                                    imageUrls: valObj.imageUrls || []
                                };
                            });
                            return renderFilterableChecklist(allCheckpoints, \`\${selectedSectionFilter} Checklist Items\`);
                })()}` +
code.slice(endOfOriginalUsage);

// 4. Replace the Sewing Detail logic
const sewingDetailStart = code.indexOf(`{detailViewTab === 'checklist' ? (`);
const sewingDetailEnd = code.indexOf(`) : (\n                                    <div className="bg-white rounded-2xl border border-[#ded7c8] shadow-xs overflow-hidden">`, sewingDetailStart);

if (sewingDetailStart !== -1 && sewingDetailEnd !== -1) {
    const replacement = `{detailViewTab === 'checklist' ? (
                                    renderFilterableChecklist(
                                        detailData.points.map((pt: any, i: number) => ({
                                            ...pt,
                                            id: pt.id || i.toString(),
                                            value: pt.value || 'NOT_CHECKED'
                                        })),
                                        \`Checkpoint Details for \${detailData.section} \${detailData.line ? \`(Line \${detailData.line})\` : ''}\`
                                    )
                                `;
    code = code.slice(0, sewingDetailStart) + replacement + code.slice(sewingDetailEnd);
} else {
    console.log("Could not find Sewing detail bounds");
    process.exit(1);
}

fs.writeFileSync('src/App.tsx', code);
console.log("Success");

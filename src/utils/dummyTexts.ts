const CUSTOM_SUGGESTIONS_KEY = 'qms_custom_user_suggestions';

export function getCustomUserSuggestions(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SUGGESTIONS_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error("Failed to read custom suggestions", e);
  }
  return [];
}

export function addCustomUserSuggestion(text: string): void {
  const trimmed = text.trim();
  if (!trimmed) return;
  
  const current = getCustomUserSuggestions();
  if (!current.some(item => item.toLowerCase() === trimmed.toLowerCase())) {
    const updated = [trimmed, ...current];
    try {
      localStorage.setItem(CUSTOM_SUGGESTIONS_KEY, JSON.stringify(updated.slice(0, 30))); // Keep top 30
    } catch (e) {
      console.error("Failed to save custom suggestion", e);
    }
  }
}

export function getDummyTextsForQuestion(question: string): string[] {
  if (!question) {
    const base = ["Defect identified", "Not as per standard", "Necessary document missing", "Action required"];
    return Array.from(new Set(base));
  }

  const q = question.toLowerCase().trim();
  const suggestions: string[] = [];

  // 1. Duplicate counter sample
  if (q.includes("duplicate counter sample")) {
    suggestions.push('Duplicate counter sample missing', 'Necessary documents missing', 'Approval signature missing', 'Buyer comments missing', 'Sample not matching bulk production', 'Counter sample not displayed');
  }
  // 2. Quality report timely / SOP
  else if (q.includes("quality report timely") || (q.includes("quality report") && q.includes("sop"))) {
    suggestions.push('Quality report missing', 'Report not updated timely', 'Signature missing in report', 'Report preparation procedure is wrong', 'SOP not followed', 'Records incomplete');
  }
  // 3. Mock-up sample / needle size
  else if (q.includes("mock-up sample") || (q.includes("mock-up") && q.includes("needle"))) {
    suggestions.push('Mock-up sample missing', 'Critical process mock-up not available', 'Operator does not know needle size', 'Needle size chart missing');
  }
  // 4. PP meeting record
  else if (q.includes("pp meeting")) {
    suggestions.push('PP meeting record missing', 'Signature missing', 'Attendance missing', 'Meeting communication not ensured', 'Action plan not recorded');
  }
  // 5. SPI check report / tension
  else if (q.includes("spi check report") || (q.includes("spi") && q.includes("tension"))) {
    suggestions.push('SPI report missing', 'Signature missing', 'Report not updated', 'Machine tension check not done', 'Machine setting not according to standard');
  }
  // 6. Employee policy, goal & JD
  else if (q.includes("factory policy,goal & jd") || (q.includes("factory policy") && q.includes("jd"))) {
    suggestions.push('Employees unaware of factory policy', 'Goal not communicated', 'JD missing', 'Training not conducted');
  }
  // 7. Goal follow up
  else if (q.includes("goal follow up")) {
    suggestions.push('Goal follow-up data missing', 'Record not updated', 'Performance board not updated');
  }
  // 8. Sectional Organogram
  else if (q.includes("sectional organogram") || q.includes("organogram")) {
    suggestions.push('Organogram not updated', 'JD missing', 'Employee picture missing', 'Wrong reporting line displayed');
  }
  // 9. Organized file (master & buyer)
  else if (q.includes("organized file") || q.includes("master & buyer")) {
    suggestions.push('Master file missing', 'Buyer file missing', 'Files not organized', 'Required documents not traceable');
  }
  // 10. Stitch monitoring report
  else if (q.includes("stitch monitoring")) {
    suggestions.push('Stitch monitoring report missing', 'Signature missing', 'Report not updated twice daily', 'Records incomplete');
  }
  // 11. Bingo card
  else if (q.includes("bingo card")) {
    suggestions.push('Bingo card missing', 'Record not updated', 'Signature missing', 'Button attach monitoring not maintained');
  }
  // 12. Styling check report
  else if (q.includes("styling check")) {
    suggestions.push('Styling check report missing', 'Signature missing', 'Report not updated twice daily', 'Functional check incomplete');
  }
  // 13. Quality check instruction in QI table
  else if (q.includes("quality check instruction") || (q.includes("instruction") && q.includes("qi table"))) {
    suggestions.push('Quality check instruction missing', 'Outdated instruction displayed', 'QI not following instruction');
  }
  // 14. Clock wise check
  else if (q.includes("clock wise")) {
    suggestions.push('Clock-wise inspection not followed', 'Clock-wise poster missing', 'Inspection sequence incorrect');
  }
  // 15. Critical to quality & risk assessment
  else if (q.includes("critical to quality") || q.includes("risk asssesment") || q.includes("risk assessment")) {
    suggestions.push('CTQ record missing', 'Risk assessment report missing', 'Signature missing', 'Record not displayed');
  }
  // 16. Traceability keeping area
  else if (q.includes("ok/not ok/rejected") || (q.includes("traceability") && q.includes("inspection table"))) {
    suggestions.push('Goods not segregated', 'Traceability missing', 'Identification tag missing', 'Mixed OK & Reject garments found');
  }
  // 17. Label Control procedure
  else if (q.includes("label control")) {
    suggestions.push('Label register missing', 'Signature missing', 'Register not updated', 'Label balance mismatch');
  }
  // 18. Trims issue check report
  else if (q.includes("trims issue")) {
    suggestions.push('Trims issue report missing', 'Signature missing', 'Report not updated', 'Trims verification incomplete');
  }
  // 19. Functional check (button . Zipper, valcro)
  else if (q.includes("functional check") && (q.includes("zipper") || q.includes("button"))) {
    suggestions.push('Functional check not done', 'Functional report missing', 'Signature missing', 'Button/Zipper/Velcro not tested');
  }
  // 20. TLS system
  else if (q.includes("tls system") || q.includes("tls summary")) {
    suggestions.push('TLS summary missing', 'CAP missing for Red Mark', 'Report not updated', 'Signature missing', 'Follow-up not done');
  }
  // 21. RCA-CAPA functional
  else if (q.includes("rca-capa") || q.includes("top 3 defects") || q.includes("top3 defects")) {
    suggestions.push('RCA report missing', 'CAPA missing', 'Signature missing', 'Top 3 defects not updated', 'Line team not aware of action plan');
  }
  // 22. Pattern approved
  else if (q.includes("pattern are approved") || (q.includes("pattern") && q.includes("technical team"))) {
    suggestions.push('Approved pattern missing', 'Technical approval missing', 'Quality approval missing', 'Unapproved pattern found in production');
  }
  // 23. QMS Dash board
  else if (q.includes("qms dash board") || q.includes("qms dashboard")) {
    suggestions.push('Dashboard not updated', 'Required documents missing', 'KPI not updated');
  }
  // 24. Input box well organized
  else if (q.includes("input box")) {
    suggestions.push('Previous style item found', 'Input box not organized', 'Style identification missing');
  }
  // 25. Measurement tape calibrated
  else if (q.includes("measurement tape")) {
    suggestions.push('Calibration report missing', 'Signature missing', 'Measurement report not updated', 'Calibration sticker expired');
  }
  // 26. Hand gloves in light color garments
  else if (q.includes("hand gloves")) {
    suggestions.push('Operators not using hand gloves', 'Dirty gloves used', 'Glove policy not followed');
  }
  // 27. Seam sealing & heat seal procedure
  else if (q.includes("seam sealing & heat seal procedure")) {
    suggestions.push('SOP missing', 'Procedure not followed', 'Machine parameter not maintained', 'Operator not trained');
  }
  // 28. Data sheet snap button / button pull test
  else if (q.includes("snap button") || q.includes("button pull test")) {
    suggestions.push('Data sheet missing', 'Button pull test report missing', 'Signature missing', 'Report not updated', 'Machine not isolated');
  }
  // 29. SOP for seam sealing, bonding
  else if (q.includes("sop  for seam sealing") || q.includes("sop for seam sealing") || q.includes("bonding")) {
    suggestions.push('SOP missing', 'Machine setup not according to SOP', 'Operator not following SOP');
  }
  // 30. Machine adjust procedure / celebrated (nozel + paper burning)
  else if (q.includes("machine adjust procedure") || q.includes("celebrated") || q.includes("nozel")) {
    suggestions.push('Machine adjustment procedure missing', 'Calibration record missing', 'Signature missing', 'Daily check not done', 'Nozzle/Paper burning test not conducted');
  }
  // 31. Mock up preparation & testing procedure
  else if (q.includes("mock up preparation & testing")) {
    suggestions.push('Mock-up preparation missing', 'Testing report missing', 'Signature missing', 'Approval missing before bulk');
  }
  // 32. Daily test & sutter test
  else if (q.includes("sutter test") || q.includes("daily test & sutter")) {
    suggestions.push('Daily test report missing', 'Sutter test report missing', 'Signature missing', 'Records not updated');
  }
  // 33. Sharp tools control system
  else if (q.includes("sharp tools control")) {
    suggestions.push('Sharp tools report missing', 'Signature missing', 'Register incomplete', 'Broken blade control not maintained');
  }
  // 34. Needle Control Policy
  else if (q.includes("needle control policy")) {
    suggestions.push('Needle control record missing', 'Signature missing', 'Policy not followed', 'Broken needle pieces not verified');
  }
  // 35. Needle change Policy
  else if (q.includes("needle change")) {
    suggestions.push('Needle change record missing', 'Signature missing', 'Policy not followed', 'Needle replacement record incomplete');
  }
  // 36. Oil check report
  else if (q.includes("oil check")) {
    suggestions.push('Oil check report missing', 'Signature missing', 'Report not updated', 'Oil leakage found');
  }
  // 37. 5s in the sewing line
  else if (q.includes("5s in the sewing line")) {
    suggestions.push('5S record missing', 'Signature missing', 'Record not updated', 'Workplace not organized');
  }
  // 38. Reject control policy
  else if (q.includes("reject control policy")) {
    suggestions.push('Reject control record missing', 'Reject garments not segregated', 'Rework status missing');
  }
  // 39. Housekeeping neat and clean
  else if (q.includes("housekeeping")) {
    suggestions.push('Poor housekeeping', 'Dust found', 'Waste not removed', 'Aisle blocked', 'Cleaning not maintained');
  }
  // 40. Training with records
  else if (q.includes("training with records")) {
    suggestions.push('Training record missing', 'Signature missing', 'Attendance missing', 'Training not conducted');
  }
  // 41. Daily machine check
  else if (q.includes("daily machine check")) {
    suggestions.push('Daily machine check report missing', 'Signature missing', 'Report not updated', 'Machine checklist incomplete', 'Mechanic verification missing');
  }
  // Generic fallbacks by keyword
  else {
    if (q.includes("duplicate") || q.includes("counter sample")) {
      suggestions.push('Duplicate counter sample missing', 'Necessary documents missing', 'Approval signature missing');
    }
    if (q.includes("report") || q.includes("sop")) {
      suggestions.push('Quality report missing', 'SOP not followed', 'Signature missing');
    }
    if (q.includes("needle")) {
      suggestions.push('Needle control record missing', 'Operator does not know needle size', 'Needle change record missing');
    }
    if (q.includes("pattern")) {
      suggestions.push('Approved pattern missing', 'Technical approval missing');
    }
    if (q.includes("button")) {
      suggestions.push('Button pull test report missing', 'Bingo card missing');
    }
    if (q.includes("machine")) {
      suggestions.push('Daily machine check report missing', 'Machine adjustment procedure missing');
    }
  }

  if (suggestions.length === 0) {
    suggestions.push("Defect identified", "Not as per standard", "Necessary document missing", "Action required");
  }

  return Array.from(new Set(suggestions));
}


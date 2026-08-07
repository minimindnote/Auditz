export const checklistData = {
  Sewing: {
    id: 'sewing',
    name: 'Sewing',
    floors: {
      'Modhumoti': ['Mdmt-1', 'Mdmt-2', 'Mdmt-3', 'Mdmt-4', 'Mdmt-5', 'Mdmt-6', 'Mdmt-7'],
      'Ichamoti': ['Icmt-1', 'Icmt-2', 'Icmt-3', 'Icmt-4', 'Icmt-5', 'Icmt-6', 'Icmt-7']
    },
    points: [
      {
        id: 's1',
        question: 'Does the factory have duplicate counter sample with necessary documents?',
        suggestions: ['Duplicate counter sample missing', 'Necessary documents missing', 'Approval signature missing', 'Buyer comments missing', 'Sample not matching bulk production', 'Counter sample not displayed']
      },
      {
        id: 's2',
        question: 'To ensure the all quality report timely in each sewing line and maintain their work SOP?',
        suggestions: ['Quality report missing', 'Report not updated timely', 'Signature missing in report', 'Report preparation procedure is wrong', 'SOP not followed', 'Records incomplete']
      },
      {
        id: 's3',
        question: 'Does the factory have mock-up sample in sewing line on critical process? And operator know the needle size ?',
        suggestions: ['Mock-up sample missing', 'Critical process mock-up not available', 'Operator does not know needle size', 'Needle size chart missing']
      },
      {
        id: 's4',
        question: 'Does the factory maintain PP meeting record in each sewing line and meeting information is communicated to S/V,L/V & QC.',
        suggestions: ['PP meeting record missing', 'Signature missing', 'Attendance missing', 'Meeting communication not ensured', 'Action plan not recorded']
      },
      {
        id: 's5',
        question: 'To ensure the SPI check report according to standards as well as machine tension check .',
        suggestions: ['SPI report missing', 'Signature missing', 'Report not updated', 'Machine tension check not done', 'Machine setting not according to standard']
      },
      {
        id: 's6',
        question: 'All employee are know the factory policy,Goal & JD ?',
        suggestions: ['Employees unaware of factory policy', 'Goal not communicated', 'JD missing', 'Training not conducted']
      },
      {
        id: 's7',
        question: 'Are fty maintian goal follow up data?',
        suggestions: ['Goal follow-up data missing', 'Record not updated', 'Performance board not updated']
      },
      {
        id: 's8',
        question: 'Sectional Organogram are updated with JD & Picture?',
        suggestions: ['Organogram not updated', 'JD missing', 'Employee picture missing', 'Wrong reporting line displayed']
      },
      {
        id: 's9',
        question: 'Are fty maintian organized file (master & buyer) ?',
        suggestions: ['Master file missing', 'Buyer file missing', 'Files not organized', 'Required documents not traceable']
      },
      {
        id: 's10',
        question: 'Are they make daily basis stitch monitoring report daily 2 times ?',
        suggestions: ['Stitch monitoring report missing', 'Signature missing', 'Report not updated twice daily', 'Records incomplete']
      },
      {
        id: 's11',
        question: 'Are fty maintian bingo card for regular button attach?',
        suggestions: ['Bingo card missing', 'Record not updated', 'Signature missing', 'Button attach monitoring not maintained']
      },
      {
        id: 's12',
        question: 'Are they maintain styling check report in 2 times with Funtionally?',
        suggestions: ['Styling check report missing', 'Signature missing', 'Report not updated twice daily', 'Functional check incomplete']
      },
      {
        id: 's13',
        question: 'Have Quality check Instruction available in QI table?',
        suggestions: ['Quality check instruction missing', 'Outdated instruction displayed', 'QI not following instruction']
      },
      {
        id: 's14',
        question: 'Are QI maintian clock wise check ? clock wise check poster should be visible',
        suggestions: ['Clock-wise inspection not followed', 'Clock-wise poster missing', 'Inspection sequence incorrect']
      },
      {
        id: 's15',
        question: 'Are fty maintian critical to quality & risk asssesment ? Those records should be visible at output table.',
        suggestions: ['CTQ record missing', 'Risk assessment report missing', 'Signature missing', 'Record not displayed']
      },
      {
        id: 's16',
        question: 'In quality inspection table ok/not ok/rejected goods keeping area are traceability?',
        suggestions: ['Goods not segregated', 'Traceability missing', 'Identification tag missing', 'Mixed OK & Reject garments found']
      },
      {
        id: 's17',
        question: 'Are Factory maintain the Label Control procedure properly and match the balance with register?',
        suggestions: ['Label register missing', 'Signature missing', 'Register not updated', 'Label balance mismatch']
      },
      {
        id: 's18',
        question: 'Are Trims issue check report maintain functionally',
        suggestions: ['Trims issue report missing', 'Signature missing', 'Report not updated', 'Trims verification incomplete']
      },
      {
        id: 's19',
        question: 'Are QI maintian functional check (button . Zipper, valcro)',
        suggestions: ['Functional check not done', 'Functional report missing', 'Signature missing', 'Button/Zipper/Velcro not tested']
      },
      {
        id: 's20',
        question: 'Are factory maintain the TLS system properly and have CAP on Red mark? TLS summary required .',
        suggestions: ['TLS summary missing', 'CAP missing for Red Mark', 'Report not updated', 'Signature missing', 'Follow-up not done']
      },
      {
        id: 's21',
        question: 'RCA-CAPA functional based on top 3 defects and line management are align with top3 defects & action plan?',
        suggestions: ['RCA report missing', 'CAPA missing', 'Signature missing', 'Top 3 defects not updated', 'Line team not aware of action plan']
      },
      {
        id: 's22',
        question: 'All pattern are approved by technical team and Quality team? And people are using approved pattern?',
        suggestions: ['Approved pattern missing', 'Technical approval missing', 'Quality approval missing', 'Unapproved pattern found in production']
      },
      {
        id: 's23',
        question: 'QMS Dash board are updated with necessary documents?',
        suggestions: ['Dashboard not updated', 'Required documents missing', 'KPI not updated']
      },
      {
        id: 's24',
        question: 'Input box are well organized and did not have any previous style item?',
        suggestions: ['Previous style item found', 'Input box not organized', 'Style identification missing']
      },
      {
        id: 's25',
        question: 'Measurement tape is calibrated and Quality team maintaining measurement report functionally?',
        suggestions: ['Calibration report missing', 'Signature missing', 'Measurement report not updated', 'Calibration sticker expired']
      },
      {
        id: 's26',
        question: 'Factory use the hand gloves in light color garments?',
        suggestions: ['Operators not using hand gloves', 'Dirty gloves used', 'Glove policy not followed']
      },
      {
        id: 's27',
        question: 'Are factory maintain the Seam sealing & heat seal procedure properly ?',
        suggestions: ['SOP missing', 'Procedure not followed', 'Machine parameter not maintained', 'Operator not trained']
      },
      {
        id: 's28',
        question: 'Data sheet must be ensured all snap button ,seam sealing machine and heat seal machine and also must be hanged with machine. Does the factory maintain button pull test report ? Button attach machine should be isolated.',
        suggestions: ['Data sheet missing', 'Button pull test report missing', 'Signature missing', 'Report not updated', 'Machine not isolated']
      },
      {
        id: 's29',
        question: 'Is there any SOP for seam sealing, bonding to correct the machine set up for bulk stage?',
        suggestions: ['SOP missing', 'Machine setup not according to SOP', 'Operator not following SOP']
      },
      {
        id: 's30',
        question: 'Is there any machine adjust procedure ? Seam sealing machine celebrated (nozel + paper burning) daily 2 times with records?',
        suggestions: ['Machine adjustment procedure missing', 'Calibration record missing', 'Signature missing', 'Daily check not done', 'Nozzle/Paper burning test not conducted']
      },
      {
        id: 's31',
        question: 'Is there any mock up preparation & testing procedure during bulk & b4 bulk stage?',
        suggestions: ['Mock-up preparation missing', 'Testing report missing', 'Signature missing', 'Approval missing before bulk']
      },
      {
        id: 's32',
        question: 'Are they maintian daily test & sutter test with records?',
        suggestions: ['Daily test report missing', 'Sutter test report missing', 'Signature missing', 'Records not updated']
      },
      {
        id: 's33',
        question: 'Are sharp tools control system maintain properly with report ?',
        suggestions: ['Sharp tools report missing', 'Signature missing', 'Register incomplete', 'Broken blade control not maintained']
      },
      {
        id: 's34',
        question: 'Are the maintain Needle Control Policy ?',
        suggestions: ['Needle control record missing', 'Signature missing', 'Policy not followed', 'Broken needle pieces not verified']
      },
      {
        id: 's35',
        question: 'Are the maintain needle change Policy ?',
        suggestions: ['Needle change record missing', 'Signature missing', 'Policy not followed', 'Needle replacement record incomplete']
      },
      {
        id: 's36',
        question: 'Are fty maintain oil check report?',
        suggestions: ['Oil check report missing', 'Signature missing', 'Report not updated', 'Oil leakage found']
      },
      {
        id: 's37',
        question: 'Are fty maintian 5s in the sewing line with records?',
        suggestions: ['5S record missing', 'Signature missing', 'Record not updated', 'Workplace not organized']
      },
      {
        id: 's38',
        question: 'Are fty maintian reject control policy in the sewing line ?',
        suggestions: ['Reject control record missing', 'Reject garments not segregated', 'Rework status missing']
      },
      {
        id: 's39',
        question: 'Housekeeping neat and clean?',
        suggestions: ['Poor housekeeping', 'Dust found', 'Waste not removed', 'Aisle blocked', 'Cleaning not maintained']
      },
      {
        id: 's40',
        question: 'Are maintian the training with records.',
        suggestions: ['Training record missing', 'Signature missing', 'Attendance missing', 'Training not conducted']
      },
      {
        id: 's41',
        question: 'Are fty maintian daily machine check with report?',
        suggestions: ['Daily machine check report missing', 'Signature missing', 'Report not updated', 'Machine checklist incomplete', 'Mechanic verification missing']
      }
    ]
  },
  Fabric: {
    id: 'fabric',
    name: 'Fabric',
    points: [
      { id: 'f1', question: 'Fabric shade band report and shirnkage test are made properly?' },
      { id: 'f2', question: 'Fabric inspection report summary and after fabric inspection cap flow chart follow up?' },
      { id: 'f3', question: 'The color continuity records/Shade control are made in the correct way?' },
      { id: 'f4', question: 'Visual twisting checking summary and visual fabric inspection /roll follow up?' },
      { id: 'f5', question: 'G.S.M check report and Rib inspection report must be followed?' },
      { id: 'f6', question: 'Are the maintain Goal follow data ?' },
      { id: 'f7', question: 'Dark room functionality are ok?' },
      { id: 'f8', question: 'Fabric inspection system ok ?' },
      { id: 'f9', question: 'Rejected fabric are kept separately and maintain data?' },
      { id: 'f10', question: 'Housekeeping neat and clean?' }
    ]
  },
  General: {
    id: 'general',
    name: 'General',
    points: [
      { id: 'g1', question: 'The lighting level must be acceptable?' },
      { id: 'g2', question: 'Implement 5S & housekeeping in work place?' },
      { id: 'g3', question: 'Train up all quality inspector?' },
      { id: 'g4', question: 'Develop quality sop?' },
      { id: 'g5', question: 'SOP and organogram must follow up?' },
      { id: 'g6', question: 'Does the factory maintain sharp tools policy records?' },
      { id: 'g7', question: 'Does the factory have broken needle procedure?' },
      { id: 'g8', question: 'Does the factory keep missing needle record?' },
      { id: 'g9', question: 'Does the factory have measurement and defects analysis report in places?' },
      { id: 'g10', question: 'Is the factory shade light box available in places?' },
      { id: 'g11', question: 'Data transference are ok?' },
      { id: 'g12', question: 'There is a functioning quality team?' },
      { id: 'g13', question: 'Factory has maintain RA(Risk Analysis) properly?' },
      { id: 'g14', question: 'Are the maintain BIN procedure in MCD area ?' }
    ]
  },
  Maintenance: {
    id: 'maintenance',
    name: 'Maintenance',
    points: [
      { id: 'm1', question: 'Is there any machine history card available in places?' },
      { id: 'm2', question: 'Ensure idle machine area without previous accessories and needle.' },
      { id: 'm3', question: 'Are factory maintain the Preventive machine maintenance check list in functionally?' },
      { id: 'm4', question: 'Are maintain mould life cycle properly with record?' },
      { id: 'm5', question: 'Ensure all over lock machine fixed guide and eye guard must be ensured.' },
      { id: 'm6', question: 'Idle machine should be kept on desiganted place without needle and data?' },
      { id: 'm7', question: 'Are you found needle on idle machine?' }
    ]
  },
  Cutting: {
    id: 'cutting',
    name: 'Cutting',
    points: [
      { id: 'c1', question: 'Without metal hand gloves machine can not be operated?' },
      { id: 'c2', question: 'Light color cut panel should be kept in poly bag?' },
      { id: 'c3', question: 'All remnants parts should be registered?' },
      { id: 'c4', question: 'Preventive machine maintenance check list is functional?' },
      { id: 'c5', question: 'Cutting table broken and totally damage not allow?' },
      { id: 'c6', question: 'ensure input rack and kinvan card must be updated?' },
      { id: 'c7', question: 'Cut panel check and cut panel replacement record follow up?' },
      { id: 'c8', question: 'Top, middle and bottom check with hard pattern?' },
      { id: 'c9', question: 'Fabric relaxation sop and report follow up?' }
    ]
  },
  Fusing: {
    id: 'fusing',
    name: 'Fusing',
    points: [
      { id: 'fu1', question: 'Fusing machine calibration & Pressure check report?' },
      { id: 'fu2', question: 'Does the factory maintain bond test report?' },
      { id: 'fu3', question: 'Are the maintain glue line temperature check report properly?' },
      { id: 'fu4', question: 'Are the maintain fuse line temperature check report properly?' },
      { id: 'fu5', question: 'Are the maintain goal follow up data?' }
    ]
  },
  Accessories: {
    id: 'accessories',
    name: 'Accessories',
    points: [
      { id: 'a1', question: 'Accessories Inspection Report system Ok?' },
      { id: 'a2', question: 'Rejected Accessories Item are kept separately?' },
      { id: 'a3', question: 'Housekeeping neat and clean?' },
      { id: 'a4', question: 'Are the maintain Goal follow data ?' },
      { id: 'a5', question: 'Supplier Evaluation report are maintain?' },
      { id: 'a6', question: 'Does the maintain label management system?' },
      { id: 'a7', question: 'Nickel Test Ferrous test procedure are functional?' },
      { id: 'a8', question: 'Are the maintain Goal follow data ?' },
      { id: 'a9', question: 'Are maintain sharp tools control procedure properly?' },
      { id: 'a10', question: 'Are maintain Metal detection procedure properly?' },
      { id: 'a11', question: 'Are maintian the moisture check procedure during inspection for each item?' },
      { id: 'a12', question: 'Are maintian the top 3 defects with parato chart?' },
      { id: 'a13', question: 'Are maintian the training with records.' },
      { id: 'a14', question: 'Are maintian FIFO system ?' }
    ]
  },
  Template: {
    id: 'template',
    name: 'Template',
    points: [
      { id: 't1', question: 'Are the maintain down received procedure with report at Down warehouse?' },
      { id: 't2', question: 'Are the maintain report and check the down before & after crushing?' },
      { id: 't3', question: 'Are the maintain busting & balanacing report?' },
      { id: 't4', question: 'Are the maintain full panel (Quality inspection report) check?' },
      { id: 't5', question: 'Are the maintain Goal follow UP data ?' },
      { id: 't6', question: 'Rejected panel are kept separately and maintain data?' },
      { id: 't7', question: 'Housekeeping neat and clean?' },
      { id: 't8', question: 'Maintain metal detection procedure properly?' },
      { id: 't9', question: 'Are factory maintain the TLS system properly and have CAP on Red mark?' },
      { id: 't10', question: 'Are the maintain Machine servicing card regular basis?' },
      { id: 't11', question: 'Are maintain sharp tools control procedure properly?' },
      { id: 't12', question: 'Are there any cross check system between Tamplate ptn check?' },
      { id: 't13', question: 'Are they maintain apprvoal mock up in check points?' },
      { id: 't14', question: 'Are they maintian SPI & tension check with report' },
      { id: 't15', question: 'Are they maintian down WT check at after & b4 filling with report' },
      { id: 't16', question: 'Are they maintian lab test report at initial stage?' },
      { id: 't17', question: 'Are maintain Needle control procedure properly?' },
      { id: 't18', question: 'Are maintian the training with records.' }
    ]
  },
  Finishing: {
    id: 'finishing',
    name: 'Finishing',
    points: [
      { id: 'fi1', question: 'Are factory maintain the register properly on finishing accessories?' },
      { id: 'fi2', question: 'Factory maintain the Dry room procedure properly?' },
      { id: 'fi3', question: 'Factory maintain the Spot room procedure properly?' },
      { id: 'fi4', question: 'Factory maintain the register on carton handover in finishing warehouse?' },
      { id: 'fi5', question: 'Have factory folding approved standards?' },
      { id: 'fi6', question: 'Factory maintain the GDC & IBC check properly ?' },
      { id: 'fi7', question: 'Are packing auditor maintain the moisture check funtionally?' },
      { id: 'fi8', question: 'Are factory maintain the 1 hour Quarentine after metal pass the garments?' },
      { id: 'fi9', question: 'Are factory maintain the metal detection procedure in 24 points system?' },
      { id: 'fi10', question: 'Are factory maintain the shade segregation procedure properly?' },
      { id: 'fi11', question: 'Factory maintain the housekeeping and 5S properly in all working area?' },
      { id: 'fi12', question: 'Are sharp tools control system maintain properly with report ?' },
      { id: 'fi13', question: 'All finishing accessoriess keep in lock box?' },
      { id: 'fi14', question: 'Rejection accessories keep on reject control room with responsible signature.' },
      { id: 'fi15', question: 'Iron table are neat & clean, dry?' },
      { id: 'fi16', question: 'Are fty maintain hourly SKU check with report ?' },
      { id: 'fi17', question: 'Are maintian the training with records.' }
    ]
  }
};

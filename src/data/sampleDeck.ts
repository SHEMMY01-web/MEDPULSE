import type { StudyPack } from "../types/study";

export const SAMPLE_PACK: StudyPack = {
  id: "sample-antimicrobial-pharma",
  title: "Antimicrobial & Hypertension Pharmacology — High-Yield MBBS Review",
  createdAt: new Date().toISOString(),
  sourceType: "sample",
  hasPdf: false,
  slides: [
    {
      id: "sample-slide-1",
      slide_number: 1,
      topic: "Beta-Lactam Antibiotics — Penicillins & Dosing",
      keywords: ["penicillin", "amoxicillin", "clavulanate", "PBP", "cell wall"],
      summary:
        "Beta-lactams (penicillins, cephalosporins, carbapenems) inhibit transpeptidase (PBP) → block peptidoglycan cross-linking → osmotic lysis. Amoxicillin: oral dose 500 mg PO TID or 875 mg PO BID. Augmentin adds clavulanic acid (beta-lactamase inhibitor). Cross-reactivity with cephalosporins ~2%. Toxicity: hypersensitivity (Type I–IV), drug rash, C. difficile colitis.",
      raw_text:
        "LECTURE SLIDE 1: PENICILLINS & CELL WALL INHIBITORS\n- Mechanism: Transpeptidase inhibition (PBPs) preventing cross-linking of peptidoglycan.\n- Amoxicillin Dosing: Adults 500 mg PO q8h (TID) or 875 mg PO q12h (BID). Children: 25-45 mg/kg/day divided q12h.\n- Amoxicillin/Clavulanate (Augmentin): 875/125 mg tablets. Clavulanate irreversibly inactivates bacterial beta-lactamases.\n- Allergy & Cross-reactivity: True IgE-mediated anaphylaxis in 0.05%. Cross-reactivity with cephalosporins is approximately 1-2%.\n- Elimination: Renal tubular secretion (inhibited by probenecid). Dose adjustment required if CrCl < 30 mL/min.",
    },
    {
      id: "sample-slide-2",
      slide_number: 2,
      topic: "Cephalosporins — Generations & Dosing Guidelines",
      keywords: ["cephalosporin", "ceftriaxone", "cefazolin", "ESBL", "meningitis"],
      summary:
        "1st-gen (cefazolin 1-2 g IV pre-op): Gram+ cocci, surgical prophylaxis. 2nd-gen (cefuroxime): add H. influenzae. 3rd-gen (ceftriaxone 2 g IV q12h for bacterial meningitis, 250-500 mg IM single dose for gonorrhea): high CSF penetration. 4th-gen (cefepime): Pseudomonas. 5th-gen (ceftaroline): MRSA active.",
      raw_text:
        "LECTURE SLIDE 2: CEPHALOSPORIN SPECTRUM & DOSING\n- 1st Gen: Cefazolin 1-2 g IV 30-60 min prior to surgical incision.\n- 3rd Gen: Ceftriaxone (Rocephin) - 2 g IV q12h for adult bacterial meningitis (CSF penetration > 15%). Neisseria gonorrhoeae: Ceftriaxone 500 mg IM single dose (for body weight < 150 kg; 1 g if >= 150 kg).\n- Renal Safety: Ceftriaxone undergoes dual biliary and renal excretion; no dosage adjustment required in renal failure.\n- Contraindication: Hyperbilirubinemic neonates and co-administration with IV calcium solutions (biliary sludge/precipitates).",
    },
    {
      id: "sample-slide-3",
      slide_number: 3,
      topic: "Aminoglycosides — Monitoring & Therapeutic Windows",
      keywords: ["gentamicin", "amikacin", "30S ribosome", "nephrotoxicity", "therapeutic monitoring"],
      summary:
        "Gentamicin binds 30S ribosomal subunit → bactericidal. High-dose extended-interval dosing: 5 to 7 mg/kg IV once daily. Goal peak: 16-24 mcg/mL; goal trough: < 1 mcg/mL before next dose to prevent nephrotoxicity and irreversible ototoxicity. Synergistic with beta-lactams.",
      raw_text:
        "LECTURE SLIDE 3: AMINOGLYCOSIDES THERAPEUTIC DRUG MONITORING\n- Mechanism: Irreversible binding to bacterial 30S ribosomal subunit causing mRNA misreading.\n- Once-Daily (Consolidated) Dosing: Gentamicin 5 to 7 mg/kg IV once daily (Hartford Nomogram).\n- Target Serum Levels: Peak level 16-24 mcg/mL (concentration-dependent killing), Trough level < 1 mcg/mL (drawn 30 min before next dose).\n- If Trough >= 1 mcg/mL: Extend dosing interval from q24h to q36h or q48h.\n- Adverse Effects: Non-oliguric acute tubular necrosis in 8-26% (reversible), Vestibulocochlear ototoxicity in 2-10% (permanent damage to outer hair cells).",
    },
    {
      id: "sample-slide-4",
      slide_number: 4,
      topic: "Fluoroquinolones — Ciprofloxacin & Levofloxacin Dosing",
      keywords: ["ciprofloxacin", "levofloxacin", "DNA gyrase", "QT prolongation", "tendonitis"],
      summary:
        "Inhibit DNA gyrase (topoisomerase II) and topoisomerase IV. Ciprofloxacin: 500 mg PO BID or 400 mg IV q12h for complicated UTI and Pseudomonas. Levofloxacin: 750 mg daily for CAP. Black box warnings: tendon rupture (Achilles), QT prolongation > 450-500 ms, myasthenia gravis exacerbation.",
      raw_text:
        "LECTURE SLIDE 4: FLUOROQUINOLONES\n- Mechanism: Inhibit DNA gyrase in Gram-negatives and Topoisomerase IV in Gram-positives.\n- Ciprofloxacin: 500 mg PO BID for 7-14 days in complicated pyelonephritis/UTI. Inhalation anthrax post-exposure: 500 mg PO q12h for 60 days.\n- Levofloxacin: 750 mg PO/IV once daily for 5 days in community-acquired pneumonia.\n- FDA Black Box Warning: Tendonitis and Achilles tendon rupture (risk increased > 60 years old and with concurrent systemic corticosteroid therapy).\n- Cardiac Toxicity: Prolongs QTc interval; contraindicated if baseline QTc > 500 ms or with Class IA/III antiarrhythmics.",
    },
    {
      id: "sample-slide-5",
      slide_number: 5,
      topic: "Hypertension Guidelines — JNC 7 & JNC 8 Blood Pressure Targets",
      keywords: ["JNC 8", "JNC 7", "blood pressure", "hypertension", "150/90", "140/90"],
      summary:
        "JNC 8 Guidelines: In patients Age >= 60 years, initiate pharmacotherapy when SBP >= 150 mmHg or DBP >= 90 mmHg, with BP treatment target < 150/90 mmHg. In patients Age < 60 years (or any age with Diabetes or CKD), initiate when SBP >= 140 mmHg or DBP >= 90 mmHg, with treatment target < 140/90 mmHg. First-line: thiazide diuretic, CCB, ACEI, or ARB. In black population: initial therapy should include thiazide or CCB.",
      raw_text:
        "LECTURE SLIDE 5: HYPERTENSION THRESHOLDS & GOALS (JNC 7 vs JNC 8)\n- JNC 8 Evidence-Based Guideline Thresholds:\n  * Age 60 years & older (without DM/CKD): Initiate therapy at SBP >= 150 mmHg or DBP >= 90 mmHg. Treatment Goal = < 150/90 mmHg.\n  * Age < 60 years: Initiate therapy at SBP >= 140 mmHg or DBP >= 90 mmHg. Treatment Goal = < 140/90 mmHg.\n  * Diabetes or Chronic Kidney Disease (CKD) all ages: Initiate therapy at SBP >= 140 mmHg or DBP >= 90 mmHg. Treatment Goal = < 140/90 mmHg.\n- Initial Drug Selection:\n  * Non-black population: Thiazide diuretic, CCB, ACE inhibitor (e.g. Lisinopril 10-40 mg), or ARB.\n  * Black population (including those with diabetes): Initial treatment should include a Calcium Channel Blocker (Amlodipine 5-10 mg) or Thiazide Diuretic (Chlorthalidone 12.5-25 mg or HCTZ).\n  * CKD with proteinuria: Initial therapy must include ACEI or ARB regardless of race.",
    },
    {
      id: "sample-slide-6",
      slide_number: 6,
      topic: "Anti-Tubercular Therapy — RIPE Regimen Exact Dosages",
      keywords: ["RIPE", "isoniazid", "rifampicin", "pyrazinamide", "ethambutol"],
      summary:
        "Standard TB therapy: 2 months RIPE intensive phase followed by 4 months RI continuation phase. Daily dosages: Isoniazid 5 mg/kg (max 300 mg) + Pyridoxine 25-50 mg; Rifampicin 10 mg/kg (max 600 mg); Pyrazinamide 25 mg/kg (1.5-2 g); Ethambutol 15-20 mg/kg. Stop drugs if AST/ALT > 3x normal with symptoms or > 5x normal asymptomatic.",
      raw_text:
        "LECTURE SLIDE 6: FIRST-LINE TUBERCULOSIS (TB) TREATMENT REGIMEN\n- Intensive Phase (2 months / 8 weeks): 4 drugs (RIPE) daily.\n  * Rifampicin (RIF): 10 mg/kg PO daily (max 600 mg). Potent CYP3A4 inducer; orange urine/tears.\n  * Isoniazid (INH): 5 mg/kg PO daily (max 300 mg). Co-prescribe Pyridoxine (Vitamin B6) 25-50 mg daily to prevent peripheral neuropathy.\n  * Pyrazinamide (PZA): 25 mg/kg PO daily (1.5 - 2.0 g/day). Hyperuricemia and hepatotoxicity.\n  * Ethambutol (EMB): 15-20 mg/kg PO daily (max 1.6 g). Optic neuritis (test visual acuity and red-green discrimination).\n- Continuation Phase (4 months / 18 weeks): INH + RIF daily.\n- Liver Function Monitoring: Baseline LFTs. Discontinue regimen if ALT/AST exceeds 3x upper limit of normal with jaundice/abdominal pain, or exceeds 5x upper limit of normal if asymptomatic.",
    },
    {
      id: "sample-slide-7",
      slide_number: 7,
      topic: "Antifungals — Fluconazole & Amphotericin B Dosages",
      keywords: ["fluconazole", "amphotericin B", "cryptococcal", "ergosterol"],
      summary:
        "Cryptococcal meningitis: Amphotericin B deoxycholate 0.7-1.0 mg/kg/day IV (or Liposomal Amphotericin 3-4 mg/kg/day) + Flucytosine 100 mg/kg/day for 2 weeks, followed by Fluconazole 400 mg daily for 8 weeks consolidation, then 200 mg daily maintenance. Premedicate with normal saline 500 mL IV.",
      raw_text:
        "LECTURE SLIDE 7: SYSTEMIC ANTIFUNGAL MANAGEMENT\n- Cryptococcal Meningitis Induction Regimen (Gold Standard):\n  * Liposomal Amphotericin B 3 to 4 mg/kg IV daily PLUS Flucytosine 25 mg/kg PO q6h (100 mg/kg/day) for 14 days.\n  * Alternative: Amphotericin B deoxycholate 0.7 to 1.0 mg/kg IV daily.\n  * Pre-hydration Protocol: 500-1000 mL 0.9% Normal Saline before infusion to minimize nephrotoxicity.\n- Consolidation Phase: Fluconazole 400-800 mg PO daily for 8 weeks.\n- Secondary Prophylaxis / Maintenance: Fluconazole 200 mg PO daily until CD4 count > 100 cells/uL for > 3 months on ART.",
    },
    {
      id: "sample-slide-8",
      slide_number: 8,
      topic: "Antimalarials — ACT & Primaquine Dosing Protocols",
      keywords: ["artemether", "lumefantrine", "primaquine", "G6PD", "malaria"],
      summary:
        "Uncomplicated P. falciparum: Artemether-Lumefantrine (Coartem) standard 6-dose regimen over 3 days (1 dose = 4 tablets of 20/120 mg at 0, 8, 24, 36, 48, and 60 hours with fatty food). Severe malaria: IV Artesunate 2.4 mg/kg at 0, 12, 24 hours. Radical cure P. vivax: Chloroquine 25 mg base/kg over 3 days + Primaquine 0.25-0.5 mg/kg daily for 14 days after G6PD testing.",
      raw_text:
        "LECTURE SLIDE 8: ANTIMALARIAL CLINICAL PROTOCOLS\n- Uncomplicated Plasmodium falciparum (WHO First-line):\n  * Artemether-Lumefantrine (20 mg / 120 mg tablets): 6-dose regimen over 3 days.\n  * Schedule: 4 tablets at 0h, 8h, 24h, 36h, 48h, and 60h. Must administer with fatty meals or milk for adequate lumefantrine absorption (> 90% bioavailability increase).\n- Severe / Cerebral Malaria:\n  * IV Artesunate 2.4 mg/kg IV at 0, 12, and 24 hours, then once daily until oral therapy can be tolerated.\n- P. vivax & P. ovale Radical Cure (Liver Hypnozoites):\n  * Primaquine 0.5 mg base/kg/day PO for 14 days.\n  * MANDATORY: Qualitative or quantitative G6PD test before primaquine. If G6PD deficient, primaquine precipitates life-threatening acute intravascular hemolysis.",
    },
    {
      id: "sample-slide-9",
      slide_number: 9,
      topic: "Antiretroviral Therapy (ART) — WHO First-Line Regimens",
      keywords: ["tenofovir", "lamivudine", "dolutegravir", "TLD", "CD4 count"],
      summary:
        "Preferred 1st-line adult ART: TLD = Tenofovir Disoproxil Fumarate (TDF 300 mg) + Lamivudine (3TC 300 mg) + Dolutegravir (DTG 50 mg) once daily at bedtime. Monitor serum creatinine and urine dipstick for TDF nephrotoxicity / Fanconi syndrome. Viral suppression defined as HIV RNA < 50 copies/mL at 6 months.",
      raw_text:
        "LECTURE SLIDE 9: HIV / ANTIRETROVIRAL THERAPY (ART)\n- Preferred WHO Adult First-Line Regimen (TLD):\n  * Fixed-dose combination: Tenofovir Disoproxil Fumarate (TDF) 300 mg + Lamivudine (3TC) 300 mg + Dolutegravir (DTG) 50 mg PO once daily.\n  * Dolutegravir (Integrase Strand Transfer Inhibitor): High genetic barrier to resistance, rapid viral load suppression (> 70% undetectable < 50 copies/mL by week 12).\n- Renal Safety with TDF:\n  * Calculate baseline creatinine clearance (CrCl). Avoid TDF if CrCl < 50 mL/min; substitute with Abacavir (ABC 600 mg) after negative HLA-B*5701 screen or Tenofovir Alafenamide (TAF 25 mg).\n  * Monitor for Fanconi syndrome (glycosuria with normal blood sugar, hypophosphatemia, proteinuria).",
    },
    {
      id: "sample-slide-10",
      slide_number: 10,
      topic: "Resistant Pathogens — Vancomycin & Linezolid Dosing",
      keywords: ["MRSA", "vancomycin", "linezolid", "trough", "serotonin syndrome"],
      summary:
        "MRSA bacteremia: Vancomycin 15-20 mg/kg IV q8-12h (target AUC/MIC 400-600 or trough 15-20 mcg/mL). Infusion rate: <= 10 mg/min (max 1 g over 60 min) to prevent Red Man Syndrome. Linezolid: 600 mg PO/IV q12h. Toxicities of linezolid: myelosuppression (thrombocytopenia after > 14 days) and serotonin syndrome when combined with SSRIs.",
      raw_text:
        "LECTURE SLIDE 10: MULTIDRUG-RESISTANT BACTERIAL INFECTIONS\n- Methicillin-Resistant Staphylococcus aureus (MRSA):\n  * Vancomycin Dosing: 15 to 20 mg/kg IV q8h to q12h (actual body weight). Loading dose of 25-30 mg/kg in critically ill septic patients.\n  * Therapeutic Monitoring: Target 24h AUC/MIC ratio 400 to 600 (assuming MIC <= 1 mg/L). Trough serum concentration: 15 to 20 mcg/mL for pneumonia, endocarditis, and osteomyelitis.\n  * Red Man Syndrome: Histamine-mediated reaction (not true allergy). Prevent by infusing at <= 1 g over at least 60 minutes (rate <= 10 mg/min).\n- Linezolid (Oxazolidinone):\n  * Dosing: 600 mg PO or IV every 12 hours (100% oral bioavailability).\n  * Duration Warnings: CBC monitoring weekly. Thrombocytopenia and anemia typically arise after > 14 days of therapy. Weak non-selective MAO inhibitor; strict washout with SSRIs/SNRIs to avoid serotonin syndrome.",
    },
  ],
};

/**
 * Shared starter Master Catalog for common Indian pharmacy medicines & cosmetics/OTC items.
 * Stored globally (store-agnostic) without private purchase rates or store customer data.
 * Auto-seeded once on boot when `master_catalog` is empty and grows safely as stores verify products.
 */

const STARTER_MASTER_CATALOG = [
  // --- Analgesics, Antipyretics & Anti-inflammatory ---
  { name: 'Dolo 650mg', company: 'Micro Labs', category: 'medicine', type: 'Tablet', salt: 'Paracetamol 650mg', hsn_code: '3004', gst_rate: 12, mrp: 33.76 },
  { name: 'Crocin Advance 500mg', company: 'GSK', category: 'medicine', type: 'Tablet', salt: 'Paracetamol 500mg', hsn_code: '3004', gst_rate: 12, mrp: 20.00 },
  { name: 'Crocin 650', company: 'GSK', category: 'medicine', type: 'Tablet', salt: 'Paracetamol 650mg', hsn_code: '3004', gst_rate: 12, mrp: 32.00 },
  { name: 'Calpol 500mg', company: 'GSK', category: 'medicine', type: 'Tablet', salt: 'Paracetamol 500mg', hsn_code: '3004', gst_rate: 12, mrp: 15.00 },
  { name: 'Calpol 650mg', company: 'GSK', category: 'medicine', type: 'Tablet', salt: 'Paracetamol 650mg', hsn_code: '3004', gst_rate: 12, mrp: 31.00 },
  { name: 'Paracetamol 500mg', company: 'Cipla', category: 'medicine', type: 'Tablet', salt: 'Paracetamol 500mg', hsn_code: '3004', gst_rate: 12, mrp: 12.00 },
  { name: 'Combiflam Tablet', company: 'Sanofi', category: 'medicine', type: 'Tablet', salt: 'Ibuprofen 400mg + Paracetamol 325mg', hsn_code: '3004', gst_rate: 12, mrp: 45.00 },
  { name: 'Zerodol-P', company: 'Ipca Laboratories', category: 'medicine', type: 'Tablet', salt: 'Aceclofenac 100mg + Paracetamol 325mg', hsn_code: '3004', gst_rate: 12, mrp: 68.00 },
  { name: 'Zerodol-SP', company: 'Ipca Laboratories', category: 'medicine', type: 'Tablet', salt: 'Aceclofenac + Paracetamol + Serratiopeptidase', hsn_code: '3004', gst_rate: 12, mrp: 128.00 },
  { name: 'Voveran SR 100', company: 'Novartis', category: 'medicine', type: 'Tablet', salt: 'Diclofenac 100mg', hsn_code: '3004', gst_rate: 12, mrp: 95.00 },
  { name: 'Flexon Tablet', company: 'Aristo', category: 'medicine', type: 'Tablet', salt: 'Ibuprofen 400mg + Paracetamol 325mg', hsn_code: '3004', gst_rate: 12, mrp: 28.00 },
  { name: 'Meftal-Spas Tablet', company: 'Blue Cross', category: 'medicine', type: 'Tablet', salt: 'Mefenamic Acid 250mg + Dicyclomine 10mg', hsn_code: '3004', gst_rate: 12, mrp: 52.00 },
  { name: 'Saridon Tablet', company: 'Bayer', category: 'medicine', type: 'Tablet', salt: 'Propyphenazone + Paracetamol + Caffeine', hsn_code: '3004', gst_rate: 12, mrp: 44.00 },
  { name: 'Disprin Regular', company: 'Reckitt', category: 'medicine', type: 'Tablet', salt: 'Aspirin 350mg', hsn_code: '3004', gst_rate: 12, mrp: 14.00 },

  // --- Antibiotics ---
  { name: 'Augmentin 625 Duo', company: 'GSK', category: 'medicine', type: 'Tablet', salt: 'Amoxicillin 500mg + Clavulanic Acid 125mg', hsn_code: '3004', gst_rate: 12, mrp: 205.00 },
  { name: 'Moxikind-CV 625', company: 'Mankind Pharma', category: 'medicine', type: 'Tablet', salt: 'Amoxicillin 500mg + Clavulanic Acid 125mg', hsn_code: '3004', gst_rate: 12, mrp: 185.00 },
  { name: 'Clavam 625', company: 'Alkem Laboratories', category: 'medicine', type: 'Tablet', salt: 'Amoxicillin 500mg + Clavulanic Acid 125mg', hsn_code: '3004', gst_rate: 12, mrp: 202.00 },
  { name: 'Azithral 500mg', company: 'Alembic', category: 'medicine', type: 'Tablet', salt: 'Azithromycin 500mg', hsn_code: '3004', gst_rate: 12, mrp: 132.00 },
  { name: 'Azee 500mg', company: 'Cipla', category: 'medicine', type: 'Tablet', salt: 'Azithromycin 500mg', hsn_code: '3004', gst_rate: 12, mrp: 130.00 },
  { name: 'Taxim-O 200', company: 'Alkem Laboratories', category: 'medicine', type: 'Tablet', salt: 'Cefixime 200mg', hsn_code: '3004', gst_rate: 12, mrp: 118.00 },
  { name: 'Zifi 200', company: 'FDC', category: 'medicine', type: 'Tablet', salt: 'Cefixime 200mg', hsn_code: '3004', gst_rate: 12, mrp: 112.00 },
  { name: 'Ciplox 500', company: 'Cipla', category: 'medicine', type: 'Tablet', salt: 'Ciprofloxacin 500mg', hsn_code: '3004', gst_rate: 12, mrp: 48.00 },
  { name: 'Norflox-TZ', company: 'Cipla', category: 'medicine', type: 'Tablet', salt: 'Norfloxacin 400mg + Tinidazole 600mg', hsn_code: '3004', gst_rate: 12, mrp: 98.00 },
  { name: 'Oflox-OZ', company: 'Cipla', category: 'medicine', type: 'Tablet', salt: 'Ofloxacin 200mg + Ornidazole 500mg', hsn_code: '3004', gst_rate: 12, mrp: 124.00 },
  { name: 'Metrogyl 400', company: 'JB Chemicals', category: 'medicine', type: 'Tablet', salt: 'Metronidazole 400mg', hsn_code: '3004', gst_rate: 12, mrp: 24.00 },
  { name: 'Mox 500 Capsule', company: 'Sun Pharma', category: 'medicine', type: 'Capsule', salt: 'Amoxicillin 500mg', hsn_code: '3004', gst_rate: 12, mrp: 108.00 },

  // --- Gastro, Acidity & Digestive ---
  { name: 'Pan 40', company: 'Alkem Laboratories', category: 'medicine', type: 'Tablet', salt: 'Pantoprazole 40mg', hsn_code: '3004', gst_rate: 12, mrp: 155.00 },
  { name: 'Pan-D Capsule', company: 'Alkem Laboratories', category: 'medicine', type: 'Capsule', salt: 'Pantoprazole 40mg + Domperidone 30mg', hsn_code: '3004', gst_rate: 12, mrp: 199.00 },
  { name: 'Pantop 40mg', company: 'Aristo', category: 'medicine', type: 'Tablet', salt: 'Pantoprazole 40mg', hsn_code: '3004', gst_rate: 12, mrp: 148.00 },
  { name: 'Pantop-D SR', company: 'Aristo', category: 'medicine', type: 'Capsule', salt: 'Pantoprazole 40mg + Domperidone 30mg', hsn_code: '3004', gst_rate: 12, mrp: 195.00 },
  { name: 'Rantac 150', company: 'JB Chemicals', category: 'medicine', type: 'Tablet', salt: 'Ranitidine 150mg', hsn_code: '3004', gst_rate: 12, mrp: 45.00 },
  { name: 'Aciloc 150', company: 'Cadila Pharmaceuticals', category: 'medicine', type: 'Tablet', salt: 'Ranitidine 150mg', hsn_code: '3004', gst_rate: 12, mrp: 42.00 },
  { name: 'Omez 20mg Capsule', company: "Dr. Reddy's Laboratories", category: 'medicine', type: 'Capsule', salt: 'Omeprazole 20mg', hsn_code: '3004', gst_rate: 12, mrp: 62.00 },
  { name: 'Omez-D Capsule', company: "Dr. Reddy's Laboratories", category: 'medicine', type: 'Capsule', salt: 'Omeprazole 20mg + Domperidone 10mg', hsn_code: '3004', gst_rate: 12, mrp: 145.00 },
  { name: 'Razo-D Capsule', company: "Dr. Reddy's Laboratories", category: 'medicine', type: 'Capsule', salt: 'Rabeprazole 20mg + Domperidone 30mg', hsn_code: '3004', gst_rate: 12, mrp: 198.00 },
  { name: 'Digene Gel Mint 200ml', company: 'Abbott', category: 'medicine', type: 'Syrup', salt: 'Magnesium Hydroxide + Simethicone + Aluminium Hydroxide', hsn_code: '3004', gst_rate: 12, mrp: 158.00 },
  { name: 'Gelusil MPS 200ml', company: 'Pfizer', category: 'medicine', type: 'Syrup', salt: 'Aluminium Hydroxide + Magnesium Hydroxide + Simethicone', hsn_code: '3004', gst_rate: 12, mrp: 148.00 },
  { name: 'Mucaine Gel Mint 200ml', company: 'Pfizer', category: 'medicine', type: 'Syrup', salt: 'Oxetacaine + Aluminium Hydroxide + Magnesium', hsn_code: '3004', gst_rate: 12, mrp: 225.00 },
  { name: 'Cremaffin Plus 225ml', company: 'Abbott', category: 'medicine', type: 'Syrup', salt: 'Liquid Paraffin + Milk of Magnesia + Sodium Picosulfate', hsn_code: '3004', gst_rate: 12, mrp: 256.00 },
  { name: 'Duphalac Solution 150ml', company: 'Abbott', category: 'medicine', type: 'Syrup', salt: 'Lactulose 10g/15ml', hsn_code: '3004', gst_rate: 12, mrp: 205.00 },
  { name: 'Eno Regular Sachet', company: 'GSK', category: 'otc', type: 'Powder', salt: 'Svarjiksara + Nimbukamlam', hsn_code: '3004', gst_rate: 12, mrp: 9.00 },
  { name: 'Electral ORS Powder', company: 'FDC', category: 'otc', type: 'Powder', salt: 'WHO Oral Rehydration Salts', hsn_code: '3004', gst_rate: 5, mrp: 22.00 },
  { name: 'Econorm Sachet', company: "Dr. Reddy's Laboratories", category: 'medicine', type: 'Powder', salt: 'Saccharomyces boulardii 250mg', hsn_code: '3004', gst_rate: 12, mrp: 52.00 },

  // --- Cough, Cold, Allergy & Respiratory ---
  { name: 'Allegra 120mg', company: 'Sanofi', category: 'medicine', type: 'Tablet', salt: 'Fexofenadine 120mg', hsn_code: '3004', gst_rate: 12, mrp: 220.00 },
  { name: 'Allegra 180mg', company: 'Sanofi', category: 'medicine', type: 'Tablet', salt: 'Fexofenadine 180mg', hsn_code: '3004', gst_rate: 12, mrp: 255.00 },
  { name: 'Montair LC', company: 'Cipla', category: 'medicine', type: 'Tablet', salt: 'Montelukast 10mg + Levocetirizine 5mg', hsn_code: '3004', gst_rate: 12, mrp: 215.00 },
  { name: 'Montek LC', company: 'Sun Pharma', category: 'medicine', type: 'Tablet', salt: 'Montelukast 10mg + Levocetirizine 5mg', hsn_code: '3004', gst_rate: 12, mrp: 210.00 },
  { name: 'Cetzine 10mg', company: "Dr. Reddy's Laboratories", category: 'medicine', type: 'Tablet', salt: 'Cetirizine 10mg', hsn_code: '3004', gst_rate: 12, mrp: 22.00 },
  { name: 'Avil 25mg', company: 'Sanofi', category: 'medicine', type: 'Tablet', salt: 'Pheniramine 25mg', hsn_code: '3004', gst_rate: 12, mrp: 12.00 },
  { name: 'Sinarest New Tablet', company: 'Centaur', category: 'medicine', type: 'Tablet', salt: 'Paracetamol + Phenylephrine + Chlorpheniramine', hsn_code: '3004', gst_rate: 12, mrp: 72.00 },
  { name: 'Cheston Cold', company: 'Cipla', category: 'medicine', type: 'Tablet', salt: 'Cetirizine + Phenylephrine + Paracetamol', hsn_code: '3004', gst_rate: 12, mrp: 56.00 },
  { name: 'D-Cold Total', company: 'Reckitt', category: 'otc', type: 'Tablet', salt: 'Paracetamol + Phenylephrine + Caffeine', hsn_code: '3004', gst_rate: 12, mrp: 48.00 },
  { name: 'Benadryl Cough Syrup 100ml', company: 'Johnson & Johnson', category: 'medicine', type: 'Syrup', salt: 'Diphenhydramine + Ammonium Chloride', hsn_code: '3004', gst_rate: 12, mrp: 132.00 },
  { name: 'Benadryl Syrup 150ml', company: 'Johnson & Johnson', category: 'medicine', type: 'Syrup', salt: 'Diphenhydramine + Ammonium Chloride', hsn_code: '3004', gst_rate: 12, mrp: 165.00 },
  { name: 'Ascoril LS Syrup 100ml', company: 'Glenmark', category: 'medicine', type: 'Syrup', salt: 'Ambroxol + Levosalbutamol + Guaiphenesin', hsn_code: '3004', gst_rate: 12, mrp: 126.00 },
  { name: 'Ascoril D Plus Syrup 100ml', company: 'Glenmark', category: 'medicine', type: 'Syrup', salt: 'Phenylephrine + Chlorpheniramine + Dextromethorphan', hsn_code: '3004', gst_rate: 12, mrp: 135.00 },
  { name: 'Grilinctus Syrup 100ml', company: 'Franco-Indian', category: 'medicine', type: 'Syrup', salt: 'Dextromethorphan + Chlorpheniramine + Guaiphenesin', hsn_code: '3004', gst_rate: 12, mrp: 128.00 },
  { name: 'Honitus Cough Syrup 100ml', company: 'Dabur', category: 'otc', type: 'Syrup', salt: 'Herbal Tulsi + Mulethi + Honey', hsn_code: '3004', gst_rate: 12, mrp: 110.00 },
  { name: 'Otrivin Oxy Nasal Spray 10ml', company: 'GSK', category: 'otc', type: 'Drops', salt: 'Oxymetazoline 0.05%', hsn_code: '3004', gst_rate: 12, mrp: 112.00 },
  { name: 'Asthalin Inhaler', company: 'Cipla', category: 'medicine', type: 'Other', salt: 'Salbutamol 100mcg', hsn_code: '3004', gst_rate: 12, mrp: 168.00 },

  // --- Chronic Care: Cardiac, BP, Diabetes, Thyroid ---
  { name: 'Telma 40mg', company: 'Glenmark', category: 'medicine', type: 'Tablet', salt: 'Telmisartan 40mg', hsn_code: '3004', gst_rate: 12, mrp: 224.00 },
  { name: 'Telma-AM', company: 'Glenmark', category: 'medicine', type: 'Tablet', salt: 'Telmisartan 40mg + Amlodipine 5mg', hsn_code: '3004', gst_rate: 12, mrp: 285.00 },
  { name: 'Amlokind-AT', company: 'Mankind Pharma', category: 'medicine', type: 'Tablet', salt: 'Amlodipine 5mg + Atenolol 50mg', hsn_code: '3004', gst_rate: 12, mrp: 58.00 },
  { name: 'Ecosprin 75mg', company: 'USV', category: 'medicine', type: 'Tablet', salt: 'Aspirin 75mg', hsn_code: '3004', gst_rate: 12, mrp: 5.50 },
  { name: 'Ecosprin AV 75', company: 'USV', category: 'medicine', type: 'Capsule', salt: 'Atorvastatin 10mg + Aspirin 75mg', hsn_code: '3004', gst_rate: 12, mrp: 68.00 },
  { name: 'Atorva 10mg', company: 'Zydus Lifesciences', category: 'medicine', type: 'Tablet', salt: 'Atorvastatin 10mg', hsn_code: '3004', gst_rate: 12, mrp: 105.00 },
  { name: 'Glycomet-GP 1', company: 'USV', category: 'medicine', type: 'Tablet', salt: 'Glimepiride 1mg + Metformin 500mg SR', hsn_code: '3004', gst_rate: 12, mrp: 145.00 },
  { name: 'Glycomet-GP 2', company: 'USV', category: 'medicine', type: 'Tablet', salt: 'Glimepiride 2mg + Metformin 500mg SR', hsn_code: '3004', gst_rate: 12, mrp: 185.00 },
  { name: 'Glycomet 500 SR', company: 'USV', category: 'medicine', type: 'Tablet', salt: 'Metformin 500mg Sustained Release', hsn_code: '3004', gst_rate: 12, mrp: 48.00 },
  { name: 'Thyronorm 50mcg', company: 'Abbott', category: 'medicine', type: 'Tablet', salt: 'Levothyroxine 50mcg', hsn_code: '3004', gst_rate: 5, mrp: 195.00 },
  { name: 'Eltroxin 50mcg', company: 'GSK', category: 'medicine', type: 'Tablet', salt: 'Levothyroxine 50mcg', hsn_code: '3004', gst_rate: 5, mrp: 185.00 },
  { name: 'Insulin Glargine 100IU', company: 'Biocon', category: 'medicine', type: 'Injection', salt: 'Insulin Glargine 100IU/ml', hsn_code: '3004', gst_rate: 5, mrp: 495.00 },

  // --- Vitamins, Minerals & Supplements ---
  { name: 'Shelcal 500', company: 'Torrent', category: 'medicine', type: 'Tablet', salt: 'Elemental Calcium 500mg + Vitamin D3 250IU', hsn_code: '3004', gst_rate: 12, mrp: 144.00 },
  { name: 'Becosules Capsule', company: 'Pfizer', category: 'medicine', type: 'Capsule', salt: 'Vitamin B-Complex + Vitamin C', hsn_code: '3004', gst_rate: 12, mrp: 54.00 },
  { name: 'Neurobion Forte Tablet', company: 'Procter & Gamble', category: 'medicine', type: 'Tablet', salt: 'Vitamin B1 + B6 + B12', hsn_code: '3004', gst_rate: 12, mrp: 42.00 },
  { name: 'Limcee 500mg Chewable', company: 'Abbott', category: 'medicine', type: 'Tablet', salt: 'Vitamin C 500mg', hsn_code: '3004', gst_rate: 12, mrp: 25.00 },
  { name: 'Evion 400mg Capsule', company: 'Merck', category: 'medicine', type: 'Capsule', salt: 'Vitamin E 400mg', hsn_code: '3004', gst_rate: 12, mrp: 38.00 },
  { name: 'D-Rise 60K Capsule', company: 'USV', category: 'medicine', type: 'Capsule', salt: 'Cholecalciferol (Vitamin D3) 60000 IU', hsn_code: '3004', gst_rate: 12, mrp: 150.00 },
  { name: 'Zincovit Tablet', company: 'Apex', category: 'medicine', type: 'Tablet', salt: 'Multivitamin + Multimineral + Grape Seed Extract', hsn_code: '2106', gst_rate: 18, mrp: 105.00 },
  { name: 'Revital H Capsule', company: 'Sun Pharma', category: 'otc', type: 'Capsule', salt: 'Ginseng + Multivitamins + Minerals', hsn_code: '2106', gst_rate: 18, mrp: 330.00 },
  { name: 'Dexorange Syrup 200ml', company: 'Franco-Indian', category: 'medicine', type: 'Syrup', salt: 'Ferric Ammonium Citrate + Folic Acid + Vitamin B12', hsn_code: '3004', gst_rate: 12, mrp: 165.00 },
  { name: 'Liv.52 DS Tablet', company: 'Himalaya Wellness', category: 'otc', type: 'Tablet', salt: 'Himsra + Kasani Herbal Hepatoprotective', hsn_code: '3004', gst_rate: 12, mrp: 195.00 },

  // --- Topical Ointments, Antiseptics, Sprays & Eye/Ear Drops ---
  { name: 'Betadine Ointment 20g', company: 'Win-Medicare', category: 'medicine', type: 'Ointment', salt: 'Povidone-Iodine 5%', hsn_code: '3004', gst_rate: 12, mrp: 128.00 },
  { name: 'Soframycin Skin Cream 30g', company: 'Sanofi', category: 'medicine', type: 'Ointment', salt: 'Framycetin 1%', hsn_code: '3004', gst_rate: 12, mrp: 58.00 },
  { name: 'Neosporin Powder 10g', company: 'GSK', category: 'medicine', type: 'Powder', salt: 'Neomycin + Polymyxin B + Bacitracin', hsn_code: '3004', gst_rate: 12, mrp: 98.00 },
  { name: 'Candid-B Cream 20g', company: 'Glenmark', category: 'medicine', type: 'Ointment', salt: 'Clotrimazole 1% + Beclometasone', hsn_code: '3004', gst_rate: 12, mrp: 160.00 },
  { name: 'Itch Guard Cream 20g', company: 'Reckitt', category: 'otc', type: 'Ointment', salt: 'Terbinafine Hydrochloride 1%', hsn_code: '3004', gst_rate: 12, mrp: 105.00 },
  { name: 'Volini Pain Relief Gel 30g', company: 'Sun Pharma', category: 'otc', type: 'Ointment', salt: 'Diclofenac + Linseed Oil + Methyl Salicylate', hsn_code: '3004', gst_rate: 12, mrp: 145.00 },
  { name: 'Volini Spray 60g', company: 'Sun Pharma', category: 'otc', type: 'Other', salt: 'Diclofenac Diethylamine + Menthol Spray', hsn_code: '3004', gst_rate: 12, mrp: 225.00 },
  { name: 'Moov Pain Relief Cream 50g', company: 'Reckitt', category: 'otc', type: 'Ointment', salt: 'Wintergreen Oil + Menthol + Turpentine', hsn_code: '3004', gst_rate: 12, mrp: 205.00 },
  { name: 'Burnol Cream 20g', company: 'Morepen Laboratories', category: 'otc', type: 'Ointment', salt: 'Aminacrine + Cetrimide', hsn_code: '3004', gst_rate: 12, mrp: 92.00 },
  { name: 'Dettol Antiseptic Liquid 250ml', company: 'Reckitt', category: 'otc', type: 'Other', salt: 'Chloroxylenol 4.8%', hsn_code: '3004', gst_rate: 12, mrp: 175.00 },
  { name: 'Savlon Antiseptic Liquid 200ml', company: 'ITC', category: 'otc', type: 'Other', salt: 'Chlorhexidine Gluconate + Cetrimide', hsn_code: '3004', gst_rate: 12, mrp: 135.00 },
  { name: 'Ciplox Eye/Ear Drops 10ml', company: 'Cipla', category: 'medicine', type: 'Drops', salt: 'Ciprofloxacin 0.3%', hsn_code: '3004', gst_rate: 12, mrp: 19.00 },
  { name: 'Refresh Tears Eye Drops 10ml', company: 'Allergan', category: 'medicine', type: 'Drops', salt: 'Carboxymethylcellulose 0.5%', hsn_code: '3004', gst_rate: 12, mrp: 158.00 },

  // --- Cosmetics, Skincare, Haircare & Personal Care ---
  { name: 'Himalaya Purifying Neem Face Wash 150ml', company: 'Himalaya Wellness', category: 'cosmetic', type: 'Other', salt: 'Neem + Turmeric', hsn_code: '3304', gst_rate: 18, mrp: 199.00, barcode: '8901138513030' },
  { name: 'Himalaya Purifying Neem Face Wash 100ml', company: 'Himalaya Wellness', category: 'cosmetic', type: 'Other', salt: 'Neem + Turmeric', hsn_code: '3304', gst_rate: 18, mrp: 140.00, barcode: '8901138512125' },
  { name: 'Cetaphil Gentle Skin Cleanser 125ml', company: 'Galderma', category: 'cosmetic', type: 'Other', salt: 'Niacinamide + Panthenol Gentle Cleanser', hsn_code: '3304', gst_rate: 18, mrp: 399.00, barcode: '3499320005920' },
  { name: 'Cetaphil Moisturising Cream 80g', company: 'Galderma', category: 'cosmetic', type: 'Ointment', salt: 'Sweet Almond Oil + Vitamin E', hsn_code: '3304', gst_rate: 18, mrp: 545.00 },
  { name: 'Cetaphil Moisturising Lotion 100ml', company: 'Galderma', category: 'cosmetic', type: 'Other', salt: 'Avocado Oil + Niacinamide', hsn_code: '3304', gst_rate: 18, mrp: 595.00 },
  { name: 'Nivea Soft Light Moisturising Cream 100ml', company: 'Nivea', category: 'cosmetic', type: 'Ointment', salt: 'Jojoba Oil + Vitamin E', hsn_code: '3304', gst_rate: 18, mrp: 225.00, barcode: '4005808677825' },
  { name: 'Nivea Creme All-Purpose 100ml', company: 'Nivea', category: 'cosmetic', type: 'Ointment', salt: 'Eucerit Moisturising Formula', hsn_code: '3304', gst_rate: 18, mrp: 199.00 },
  { name: 'Vaseline Intensive Care Deep Moisture 400ml', company: 'Hindustan Unilever', category: 'cosmetic', type: 'Other', salt: 'Pure Oat Extract + Micro-droplets of Petroleum Jelly', hsn_code: '3304', gst_rate: 18, mrp: 375.00 },
  { name: 'Vaseline Original Pure Skin Jelly 50g', company: 'Hindustan Unilever', category: 'cosmetic', type: 'Ointment', salt: '100% Pure Petroleum Jelly', hsn_code: '3304', gst_rate: 18, mrp: 95.00 },
  { name: 'Boroline Antiseptic Ayurvedic Cream 40g', company: 'GD Pharmaceuticals', category: 'cosmetic', type: 'Ointment', salt: 'Boric Acid + Zinc Oxide + Lanolin', hsn_code: '3004', gst_rate: 12, mrp: 95.00 },
  { name: 'BoroPlus Antiseptic Cream 40ml', company: 'Emami', category: 'cosmetic', type: 'Ointment', salt: 'Aloe Vera + Neem + Tulsi', hsn_code: '3004', gst_rate: 12, mrp: 95.00 },
  { name: 'Pond\'s Super Light Gel Oil-Free Moisturizer 100g', company: 'Hindustan Unilever', category: 'cosmetic', type: 'Ointment', salt: 'Hyaluronic Acid + Vitamin E', hsn_code: '3304', gst_rate: 18, mrp: 299.00 },
  { name: 'Lakme Sun Expert SPF 50 Gel Sunscreen 50g', company: 'Hindustan Unilever', category: 'cosmetic', type: 'Ointment', salt: 'SPF 50 PA+++ UV Filter', hsn_code: '3304', gst_rate: 18, mrp: 349.00 },
  { name: 'La Shield Sunscreen Gel SPF 40 50g', company: 'Glenmark', category: 'cosmetic', type: 'Ointment', salt: 'Oil-Free Broad Spectrum SPF 40', hsn_code: '3304', gst_rate: 18, mrp: 750.00 },
  { name: 'UV Doux Silicone Sunscreen Gel SPF 50 50g', company: 'Brinton', category: 'cosmetic', type: 'Ointment', salt: 'SPF 50 PA+++ Matte Silicone', hsn_code: '3304', gst_rate: 18, mrp: 699.00 },
  { name: 'Garnier Micellar Cleansing Water 125ml', company: 'Loreal', category: 'cosmetic', type: 'Other', salt: 'Gentle Micellar Cleansers', hsn_code: '3304', gst_rate: 18, mrp: 225.00 },
  { name: 'Scalpe Plus Anti-Dandruff Shampoo 75ml', company: 'Glenmark', category: 'cosmetic', type: 'Other', salt: 'Ketoconazole 2% + Zinc Pyrithione', hsn_code: '3305', gst_rate: 18, mrp: 295.00 },
  { name: 'Sebamed Clear Face Cleansing Foam 150ml', company: 'Sebamed', category: 'cosmetic', type: 'Other', salt: 'Montaline C40 pH 5.5', hsn_code: '3304', gst_rate: 18, mrp: 630.00 },
  { name: 'Venusia Max Intensive Moisturizing Cream 150g', company: 'Dr. Reddy\'s Laboratories', category: 'cosmetic', type: 'Ointment', salt: 'Shea + Aloe + Mango + Cocoa Butter', hsn_code: '3304', gst_rate: 18, mrp: 615.00 },
  { name: 'Johnson\'s Baby Powder 200g', company: 'Johnson & Johnson', category: 'cosmetic', type: 'Powder', salt: 'Gentle Baby Care Powder', hsn_code: '3304', gst_rate: 18, mrp: 165.00 },
  { name: 'Johnson\'s Baby Oil 200ml', company: 'Johnson & Johnson', category: 'cosmetic', type: 'Other', salt: 'Vitamin E Mineral Oil', hsn_code: '3304', gst_rate: 18, mrp: 225.00 },
  { name: 'Mamaearth Onion Hair Oil 150ml', company: 'Honasa', category: 'cosmetic', type: 'Other', salt: 'Onion Seed Oil + Redensyl', hsn_code: '3305', gst_rate: 18, mrp: 419.00 },
  { name: 'Minimalist Salicylic Acid 2% Serum 30ml', company: 'Minimalist', category: 'cosmetic', type: 'Drops', salt: 'Salicylic Acid 2% + LHA', hsn_code: '3304', gst_rate: 18, mrp: 549.00 },
  { name: 'Minimalist Niacinamide 10% Serum 30ml', company: 'Minimalist', category: 'cosmetic', type: 'Drops', salt: 'Niacinamide 10% + Zinc', hsn_code: '3304', gst_rate: 18, mrp: 599.00 },
  { name: 'Nizral Shampoo 50ml', company: 'Johnson & Johnson', category: 'medicine', type: 'Other', salt: 'Ketoconazole 2%', hsn_code: '3004', gst_rate: 12, mrp: 215.00 },
  { name: 'Dettol Original Soap 125g', company: 'Reckitt', category: 'cosmetic', type: 'Other', salt: 'Antibacterial Bathing Bar', hsn_code: '3401', gst_rate: 18, mrp: 62.00 },
  { name: 'Pears Pure & Gentle Soap 125g', company: 'Hindustan Unilever', category: 'cosmetic', type: 'Other', salt: 'Pure Glycerin + Natural Oils', hsn_code: '3401', gst_rate: 18, mrp: 72.00 },

  // --- Diagnostics, Surgicals & Consumables ---
  { name: 'Accu-Chek Active Test Strips 50s', company: 'Roche', category: 'surgical', type: 'Other', salt: 'Blood Glucose Test Strips', hsn_code: '3822', gst_rate: 12, mrp: 1099.00 },
  { name: 'OneTouch Select Plus Strips 50s', company: 'LifeScan', category: 'surgical', type: 'Other', salt: 'Blood Glucose Test Strips', hsn_code: '3822', gst_rate: 12, mrp: 1245.00 },
  { name: 'Prega News Pregnancy Test Kit', company: 'Mankind Pharma', category: 'surgical', type: 'Other', salt: 'hCG Urine Rapid Detection Card', hsn_code: '3822', gst_rate: 12, mrp: 60.00 },
  { name: 'Hansaplast Washproof Bandages 20s', company: 'Beiersdorf', category: 'surgical', type: 'Other', salt: 'First Aid Adhesive Bandages', hsn_code: '3005', gst_rate: 12, mrp: 65.00 },
  { name: 'Surgical Face Mask 3-Ply', company: '3M', category: 'surgical', type: 'Other', salt: '3-Ply Meltblown Protective Mask', hsn_code: '6307', gst_rate: 5, mrp: 100.00 },
  { name: 'Face Mask (pack of 10)', company: 'Generic', category: 'surgical', type: 'Other', salt: 'Protective 3-Ply Disposable Mask', hsn_code: '6307', gst_rate: 5, mrp: 100.00 },
];

function guessCategoryFromMedicine({ name, type, hsn_code }) {
  const hsn = String(hsn_code || '').trim();
  if (/^(3303|3304|3305|3306|3307|3401)/.test(hsn)) return 'cosmetic';
  if (/^(3005|3822|9018)/.test(hsn)) return 'surgical';
  const s = String(name || '').toLowerCase();
  if (/(face\s*wash|moistur|sunscreen|spf|serum|shampoo|conditioner|lotion|cleanser|micellar|soap|kajal|lipstick|baby\s*oil|baby\s*powder|cold\s*cream|deodorant)/i.test(s)) {
    return 'cosmetic';
  }
  if (/(strip|bandage|syringe|gloves|mask|gauze|catheter|pregnancy|thermometer|oximeter)/i.test(s)) {
    return 'surgical';
  }
  return 'medicine';
}

async function seedStarterMasterCatalog(pool, { syncNew = false } = {}) {
  if (!syncNew) {
    const { rows } = await pool.query('SELECT COUNT(*)::int AS c FROM master_catalog');
    if (rows[0].c > 0) return 0;
  }

  const names = [];
  const companies = [];
  const categories = [];
  const types = [];
  const salts = [];
  const hsns = [];
  const gsts = [];
  const mrps = [];
  const barcodes = [];

  for (const item of STARTER_MASTER_CATALOG) {
    names.push(item.name);
    companies.push(item.company || '');
    categories.push(item.category || 'medicine');
    types.push(item.type || 'Tablet');
    salts.push(item.salt || '');
    hsns.push(item.hsn_code || '');
    gsts.push(Number(item.gst_rate ?? 12));
    mrps.push(Number(item.mrp || 0));
    barcodes.push(item.barcode || '');
  }

  const r = await pool.query(
    `INSERT INTO master_catalog (name, company, category, type, salt, hsn_code, gst_rate, mrp, barcode, source)
     SELECT n, c, cat, t, s, h, g, m, b, 'system'
     FROM unnest(
       $1::text[], $2::text[], $3::varchar[], $4::varchar[],
       $5::varchar[], $6::varchar[], $7::numeric[], $8::numeric[], $9::varchar[]
     ) AS t(n, c, cat, t, s, h, g, m, b)
     ON CONFLICT (lower(name), lower(company)) DO NOTHING`,
    [names, companies, categories, types, salts, hsns, gsts, mrps, barcodes]
  );
  return r.rowCount || 0;
}

async function upsertMasterCatalogItem(pool, item = {}) {
  const name = String(item.name || '').trim();
  const company = String(item.company || '').trim();
  if (!name) return;
  const category = item.category || guessCategoryFromMedicine(item);
  const type = String(item.type || 'Tablet').trim().slice(0, 40) || 'Tablet';
  const salt = String(item.salt || '').trim().slice(0, 255);
  const hsn = String(item.hsn_code || item.hsn || '').trim().slice(0, 20);
  const gst = Number(item.gst_rate ?? 12);
  const mrp = Number(item.mrp ?? item.sell_price ?? 0) || 0;
  const barcode = String(item.barcode || '').trim().slice(0, 100);
  const source = String(item.source || 'crowd').slice(0, 30);

  await pool.query(
    `INSERT INTO master_catalog (name, company, category, type, salt, hsn_code, gst_rate, mrp, barcode, source, usage_count)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 1)
     ON CONFLICT (lower(name), lower(company)) DO UPDATE SET
       usage_count = master_catalog.usage_count + 1,
       salt = CASE WHEN master_catalog.salt = '' THEN EXCLUDED.salt ELSE master_catalog.salt END,
       hsn_code = CASE WHEN master_catalog.hsn_code = '' THEN EXCLUDED.hsn_code ELSE master_catalog.hsn_code END,
       barcode = CASE WHEN master_catalog.barcode = '' THEN EXCLUDED.barcode ELSE master_catalog.barcode END,
       mrp = CASE WHEN master_catalog.mrp = 0 THEN EXCLUDED.mrp ELSE master_catalog.mrp END,
       updated_at = CURRENT_TIMESTAMP`,
    [name, company, category, type, salt, hsn, Number.isFinite(gst) ? gst : 12, mrp, barcode, source]
  );
}

/**
 * Scores & finds best matching global master_catalog suggestions for scanned bill item names.
 * Zero AI API cost — pure in-memory + SQL lookup.
 */
const normalizeCatalogStr = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/(\d)\s+(mg|ml|mcg|gm|g|iu|tab|tabs|cap|caps|syp|gel|crm)\b/gi, '$1$2')
    .replace(/[^a-z0-9.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const extractStrengths = (norm) => {
  const m = String(norm || '').match(/\b\d+(?:\.\d+)?(?:mg|ml|mcg|gm|g|iu)\b/g);
  return m ? Array.from(new Set(m)) : [];
};

async function matchItemsAgainstMasterCatalog(pool, rawItems = []) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return [];

  const { rows: catalogRows } = await pool.query(
    'SELECT id, name, company, category, type, salt, hsn_code, gst_rate::float8 AS gst_rate, mrp::float8 AS mrp, barcode, usage_count FROM master_catalog ORDER BY usage_count DESC, id ASC LIMIT 5000'
  );
  if (!catalogRows.length) return rawItems.map(() => null);

  return rawItems.map((raw) => {
    const rawName = typeof raw === 'string' ? raw : String(raw?.name || raw?.medicine_name || '').trim();
    if (!rawName) return null;
    const rawBarcode = typeof raw === 'object' ? String(raw?.barcode || '').trim() : '';
    if (rawBarcode) {
      const exactBar = catalogRows.find((c) => c.barcode && c.barcode === rawBarcode);
      if (exactBar) return exactBar;
    }

    const lineNorm = normalizeCatalogStr(rawName);
    const lineWords = new Set(lineNorm.split(/\s+/).filter(Boolean));
    const lineStrengths = extractStrengths(lineNorm);

    let best = null;
    let bestScore = 0;

    for (const c of catalogRows) {
      const cNorm = normalizeCatalogStr(c.name);
      if (!cNorm) continue;
      const cStrengths = extractStrengths(cNorm);
      const conflict = lineStrengths.length > 0 && cStrengths.length > 0 &&
        !lineStrengths.some((s) => cStrengths.includes(s));

      let score = 0;
      if (lineNorm === cNorm) score += 100;
      else if (lineNorm.includes(cNorm) || cNorm.includes(lineNorm)) score += 60;

      const words = cNorm.split(/\s+/).filter((w) => w.length > 2);
      let matchedWords = 0;
      for (const w of words) {
        if (lineWords.has(w) || lineNorm.includes(w)) {
          const isNum = /^\d+(\.\d+)?$/.test(w);
          const isUnit = /^\d+(?:\.\d+)?(?:mg|ml|mcg|gm|g|iu)$/.test(w);
          score += isNum ? 10 : isUnit ? 15 : 30;
          matchedWords++;
        }
      }
      if (words.length > 0 && matchedWords === words.length) score += 25;
      if (conflict) score -= 35;

      // Require strong multi-token / product match (>= 55) so generic form+unit alone doesn't false-match
      if (score >= 55 && !conflict && score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  });
}

module.exports = {
  STARTER_MASTER_CATALOG,
  seedStarterMasterCatalog,
  upsertMasterCatalogItem,
  matchItemsAgainstMasterCatalog,
  guessCategoryFromMedicine,
};

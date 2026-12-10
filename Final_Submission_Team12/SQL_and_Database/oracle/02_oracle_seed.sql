-- ==============================================================================
-- 02_oracle_seed.sql
-- Oracle Seed DML (Precision Auto Parts · INR / Multi-Plant Quality Telemetry)
-- Note: Executed BEFORE triggers so seed audit timestamps align cleanly, or triggers
-- may run first; explicit PKs are resynced via START WITH LIMIT VALUE afterwards.
-- ==============================================================================

-- 1. Manufacturing Plants (4 Facilities)
INSERT INTO plants (plant_id, plant_code, plant_name, city, country, dock_capacity, is_active) VALUES (1, 'PLT-DET', 'Detroit Assembly Plant #1', 'Detroit', 'USA', 12, 1);
INSERT INTO plants (plant_id, plant_code, plant_name, city, country, dock_capacity, is_active) VALUES (2, 'PLT-STU', 'Stuttgart Powertrain Works', 'Stuttgart', 'Germany', 8, 1);
INSERT INTO plants (plant_id, plant_code, plant_name, city, country, dock_capacity, is_active) VALUES (3, 'PLT-CHE', 'Chennai Engine & Transmission Center', 'Chennai', 'India', 15, 1);
INSERT INTO plants (plant_id, plant_code, plant_name, city, country, dock_capacity, is_active) VALUES (4, 'PLT-SHA', 'Shanghai High-Tech Assembly Plant', 'Shanghai', 'China', 10, 1);

-- 2. Global Suppliers (8 Vendors)
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES (1, 'SUP-BOSCH', 'Bosch Precision Powertrain GmbH', 'Germany', 'qa.compliance@bosch-powertrain.de', '+49-711-811-0001', 1, 4.85, 'ACTIVE');
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES (2, 'SUP-DENSO', 'Denso Thermal & Fuel Systems Corp', 'Japan', 'quality@denso.co.jp', '+81-566-25-5511', 1, 4.60, 'ACTIVE');
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES (3, 'SUP-MAGNA', 'Magna Drivetrain Transmission Ltd', 'Canada', 'vendor.audit@magna.ca', '+1-905-726-2460', 1, 4.40, 'ACTIVE');
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES (4, 'SUP-ZF', 'ZF Friedrichshafen Mobility AG', 'Germany', 'claims@zf.com', '+49-7541-77-0', 1, 3.90, 'ACTIVE');
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES (5, 'SUP-AISIN', 'Aisin Seiki Drivetrain Products', 'Japan', 'compliance@aisin.co.jp', '+81-566-24-8266', 1, 4.70, 'ACTIVE');
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES (6, 'SUP-BORG', 'BorgWarner Turbo & Emissions Inc', 'USA', 'warranty@borgwarner.com', '+1-248-754-0800', 1, 3.10, 'PROBATION');
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES (7, 'SUP-BHARAT', 'Bharat Forge Heavy Engine Precision', 'India', 'qc.desk@bharatforge.com', '+91-20-6704-2777', 1, 4.25, 'ACTIVE');
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES (8, 'SUP-SCHAEF', 'Schaeffler Roller & Bearing AG', 'Germany', 'automotive.qa@schaeffler.com', '+49-9132-82-0', 1, 3.40, 'PROBATION');

-- 3. Supplier Contracts (SLA PPM Thresholds & INR Hourly Penalties)
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES (1, 1, 'CTR-2025-BOSCH-01', TO_DATE('2025-01-01','YYYY-MM-DD'), TO_DATE('2027-12-31','YYYY-MM-DD'), 50, 4500.00, 100.00, 'Tier-1 zero-defect standard; 100% replacement + express freight reimbursement.');
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES (2, 2, 'CTR-2025-DENSO-01', TO_DATE('2025-01-01','YYYY-MM-DD'), TO_DATE('2027-12-31','YYYY-MM-DD'), 60, 4000.00, 100.00, 'Max allowable PPM 60; 8D CAPA report mandatory within 48h of quarantine notice.');
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES (3, 3, 'CTR-2025-MAGNA-01', TO_DATE('2025-03-01','YYYY-MM-DD'), TO_DATE('2028-02-28','YYYY-MM-DD'), 75, 4200.00, 95.00, 'Drivetrain supply; downtime compensation charged per minute of line stoppage.');
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES (4, 4, 'CTR-2025-ZF-01', TO_DATE('2025-02-01','YYYY-MM-DD'), TO_DATE('2027-01-31','YYYY-MM-DD'), 70, 5000.00, 100.00, 'Transmission systems; exceeding 70 PPM triggers automatic 15% invoice holdback.');
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES (5, 5, 'CTR-2025-AISIN-01', TO_DATE('2025-01-15','YYYY-MM-DD'), TO_DATE('2027-01-14','YYYY-MM-DD'), 50, 4000.00, 100.00, 'High-precision DCT components; mandatory CoA required with every shipment lot.');
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES (6, 6, 'CTR-2025-BORG-01', TO_DATE('2025-04-01','YYYY-MM-DD'), TO_DATE('2027-03-31','YYYY-MM-DD'), 90, 6000.00, 100.00, 'Turbos & thermal modules; Rs 6,000/hr line stoppage liability + full RMA warranty.');
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES (7, 7, 'CTR-2025-BHARAT-01', TO_DATE('2025-01-01','YYYY-MM-DD'), TO_DATE('2027-12-31','YYYY-MM-DD'), 80, 3500.00, 100.00, 'Forged steel parts; defect PPM above 80 incurs full-lot debit memo chargeback.');
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES (8, 8, 'CTR-2025-SCHAEF-01', TO_DATE('2025-05-01','YYYY-MM-DD'), TO_DATE('2027-04-30','YYYY-MM-DD'), 85, 4800.00, 90.00, 'Roller bearings; defective parts replaced within 5 calendar days at vendor cost.');

-- 4. Quality Standards
INSERT INTO quality_standards (standard_id, standard_code, criticality_tier, target_max_ppm, min_sample_pct, iatf_clause, standard_description) VALUES (1, 'STD-IATF-TIER-A', 'A', 50, 20.00, 'IATF 16949 Sec 8.6.2', 'Safety-critical powertrain & high-pressure components; zero tolerance on structural defects.');
INSERT INTO quality_standards (standard_id, standard_code, criticality_tier, target_max_ppm, min_sample_pct, iatf_clause, standard_description) VALUES (2, 'STD-IATF-TIER-B', 'B', 90, 15.00, 'IATF 16949 Sec 8.7.1', 'High-functional drivetrain & forced-induction parts; mandatory lot containment on SLA breach.');
INSERT INTO quality_standards (standard_id, standard_code, criticality_tier, target_max_ppm, min_sample_pct, iatf_clause, standard_description) VALUES (3, 'STD-IATF-TIER-C', 'C', 150, 10.00, 'ISO 9001 Sec 8.5.1', 'Standard housing and bracket hardware; visual + dimensional bench sampling.');

-- 5. Components Catalog (10 Parts)
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (1, 'ENG-CRK-4001', 'Forged Steel Engine Crankshaft V6', 'ENGINE', 'Crankcase & Rotating', 'A', 1, 285.50, '42CrMo4 Quenched Steel');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (2, 'ENG-VVT-4002', 'Variable Valve Timing Oil Solenoid', 'ENGINE', 'Valvetrain', 'A', 1, 42.00, 'Electro-Hydraulic IP67');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (3, 'ENG-INJ-4003', 'Direct Common-Rail High-Pressure Injector', 'ENGINE', 'Fuel Injection', 'A', 1, 115.00, 'Piezo Ceramic 2500 Bar');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (4, 'ENG-GST-4004', 'Multi-Layer Steel (MLS) Cylinder Head Gasket', 'ENGINE', 'Combustion Chamber', 'A', 1, 38.50, 'Stainless Spring Steel 301');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (5, 'ENG-TUR-4005', 'Twin-Scroll Turbocharger Wastegate Actuator', 'ENGINE', 'Forced Induction', 'B', 2, 88.00, 'Cast Inconel 713C');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (6, 'TRN-SFT-5001', 'DCT Dual-Clutch Main Input Shaft', 'TRANSMISSION', 'Dual-Clutch Gearbox', 'A', 1, 210.00, '16MnCr5 Case-Hardened Steel');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (7, 'TRN-PLN-5002', 'Planetary Differential Ring Gear Carrier', 'TRANSMISSION', 'Differential Assembly', 'B', 2, 145.00, 'Ductile Iron EN-GJS-700');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (8, 'TRN-FLW-5003', 'Dual Mass Dynamic Damping Flywheel', 'TRANSMISSION', 'Torque Transfer', 'A', 1, 195.00, 'Spring Steel Arc Damping');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (9, 'TRN-SYN-5004', 'Carbon-Coated Brass Synchromesh Ring #3', 'TRANSMISSION', 'Manual/Sequential Synchronizer', 'B', 2, 24.50, 'CuZn40Al2 Carbon Matrix');
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES (10, 'ENG-OIL-4006', 'Die-Cast Aluminum Engine Oil Sump Pan', 'ENGINE', 'Lubrication System', 'C', 3, 32.00, 'AlSi9Cu3 Cast Alloy');

-- 6. QC Inspectors
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES (1, 'QC-DET-01', 'Robert', 'Miller', 'LEVEL_3_LEAD_AUDITOR', 1, 'robert.miller@precisionparts.com');
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES (2, 'QC-DET-02', 'Sarah', 'Jenkins', 'LEVEL_2_CERTIFIED', 1, 'sarah.jenkins@precisionparts.com');
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES (3, 'QC-STU-01', 'Hans', 'Mueller', 'LEVEL_3_LEAD_AUDITOR', 2, 'hans.mueller@precisionparts.de');
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES (4, 'QC-STU-02', 'Greta', 'Schneider', 'LEVEL_2_CERTIFIED', 2, 'greta.schneider@precisionparts.de');
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES (5, 'QC-CHE-01', 'Rajesh', 'Venkatesh', 'LEVEL_3_LEAD_AUDITOR', 3, 'rajesh.v@precisionparts.in');
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES (6, 'QC-CHE-02', 'Priya', 'Sundaram', 'LEVEL_2_CERTIFIED', 3, 'priya.s@precisionparts.in');
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES (7, 'QC-SHA-01', 'Wei', 'Zhang', 'LEVEL_3_LEAD_AUDITOR', 4, 'wei.zhang@precisionparts.cn');
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES (8, 'QC-SHA-02', 'Li', 'Na', 'LEVEL_1_JUNIOR', 4, 'li.na@precisionparts.cn');

-- 7. Purchase Orders
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES (1, 'PO-2026-001', 1, 1, TO_DATE('2026-01-10','YYYY-MM-DD'), TO_DATE('2026-01-25','YYYY-MM-DD'), 'FULFILLED', 115000.00);
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES (2, 'PO-2026-002', 3, 1, TO_DATE('2026-01-15','YYYY-MM-DD'), TO_DATE('2026-02-01','YYYY-MM-DD'), 'FULFILLED', 105000.00);
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES (3, 'PO-2026-003', 7, 3, TO_DATE('2026-01-20','YYYY-MM-DD'), TO_DATE('2026-02-05','YYYY-MM-DD'), 'FULFILLED', 142750.00);
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES (4, 'PO-2026-004', 6, 2, TO_DATE('2026-02-01','YYYY-MM-DD'), TO_DATE('2026-02-11','YYYY-MM-DD'), 'FULFILLED', 44000.00);
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES (5, 'PO-2026-005', 4, 2, TO_DATE('2026-02-05','YYYY-MM-DD'), TO_DATE('2026-02-16','YYYY-MM-DD'), 'FULFILLED', 72500.00);
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES (6, 'PO-2026-006', 2, 4, TO_DATE('2026-02-10','YYYY-MM-DD'), TO_DATE('2026-02-25','YYYY-MM-DD'), 'FULFILLED', 57500.00);
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES (7, 'PO-2026-007', 8, 3, TO_DATE('2026-02-12','YYYY-MM-DD'), TO_DATE('2026-02-23','YYYY-MM-DD'), 'FULFILLED', 12250.00);
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES (8, 'PO-2026-008', 6, 1, TO_DATE('2026-02-18','YYYY-MM-DD'), TO_DATE('2026-02-27','YYYY-MM-DD'), 'FULFILLED', 88000.00);

-- 8. PO Line Items
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES (1, 1, 3, 1000, 115.00, 115000.00);
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES (2, 2, 6, 500, 210.00, 105000.00);
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES (3, 3, 1, 500, 285.50, 142750.00);
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES (4, 4, 5, 500, 88.00, 44000.00);
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES (5, 5, 7, 500, 145.00, 72500.00);
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES (6, 6, 3, 500, 115.00, 57500.00);
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES (7, 7, 9, 500, 24.50, 12250.00);
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES (8, 8, 5, 1000, 88.00, 88000.00);

-- 9. Shipment Receipts
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES (1, 1, 1, 'LOT-2026-BOSCH-8801', 1000, TO_DATE('2026-01-24','YYYY-MM-DD'), 'TRK-DHL-99120', 'BOL-DET-00192', 'BAY-02');
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES (2, 2, 1, 'LOT-2026-MAGNA-1102', 500, TO_DATE('2026-01-30','YYYY-MM-DD'), 'TRK-FDX-88210', 'BOL-DET-00204', 'BAY-04');
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES (3, 3, 3, 'LOT-2026-BHARAT-339', 500, TO_DATE('2026-02-04','YYYY-MM-DD'), 'TRK-CON-44012', 'BOL-CHE-00811', 'BAY-01');
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES (4, 4, 2, 'LOT-2026-BORG-7714', 500, TO_DATE('2026-02-14','YYYY-MM-DD'), 'TRK-UPS-33100', 'BOL-STU-00445', 'BAY-03');
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES (5, 5, 2, 'LOT-2026-ZF-4921', 500, TO_DATE('2026-02-18','YYYY-MM-DD'), 'TRK-SCH-55219', 'BOL-STU-00489', 'BAY-02');
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES (6, 6, 4, 'LOT-2026-DENSO-601', 500, TO_DATE('2026-02-23','YYYY-MM-DD'), 'TRK-SF-88912', 'BOL-SHA-00312', 'BAY-05');
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES (7, 7, 3, 'LOT-2026-SCHAEF-19', 500, TO_DATE('2026-02-28','YYYY-MM-DD'), 'TRK-CON-44981', 'BOL-CHE-00902', 'BAY-02');
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES (8, 8, 1, 'LOT-2026-BORG-7890', 1000, TO_DATE('2026-03-03','YYYY-MM-DD'), 'TRK-DHL-99882', 'BOL-DET-00341', 'BAY-01');

-- 10. Inspection Records
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES (1, 1, 1, TO_DATE('2026-01-25','YYYY-MM-DD'), 200, 0, 'NONE', 0.00, 'PASSED', 1, 'NO_ACTION_REQUIRED', 'NONE', NULL, 'Flow pressure & tolerance verified within +/- 2 microns.');
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES (2, 2, 2, TO_DATE('2026-01-31','YYYY-MM-DD'), 100, 0, 'NONE', 0.00, 'PASSED', 1, 'NO_ACTION_REQUIRED', 'NONE', NULL, 'Spline runout within +/- 3 microns; cleared to engine floor.');
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES (3, 3, 5, TO_DATE('2026-02-05','YYYY-MM-DD'), 100, 0, 'NONE', 0.00, 'PASSED', 1, 'NO_ACTION_REQUIRED', 'NONE', NULL, 'Dynamic balance verified G2.5 spec.');
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES (4, 4, 3, TO_DATE('2026-02-15','YYYY-MM-DD'), 150, 9, 'DIMENSIONAL', 60000.00, 'FAILED', 0, 'QUARANTINE_AND_8D_CAPA', 'DISPUTED_BY_SUPPLIER', 'Supplier disputed pin gauge calibration; re-audit upheld failure 100%.', 'Actuator linkage out of roundness by 0.12mm. Lot rejected.');
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES (5, 5, 4, TO_DATE('2026-02-19','YYYY-MM-DD'), 100, 3, 'METALLURGICAL', 30000.00, 'FAILED', 1, 'ULTRASONIC_HOLD_LOCKOUT', 'NONE', NULL, 'Subsurface micro-fissures detected during NDT ultrasonic scan.');
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES (6, 6, 7, TO_DATE('2026-02-24','YYYY-MM-DD'), 100, 0, 'NONE', 0.00, 'PASSED', 1, 'NO_ACTION_REQUIRED', 'NONE', NULL, '2500-bar rail injector bench passed.');
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES (7, 7, 6, TO_DATE('2026-03-01','YYYY-MM-DD'), 100, 1, 'FINISH', 10000.00, 'CONDITIONAL_PASS', 1, 'BENCH_DEBURR_WAIVER', 'NONE', NULL, 'Single minor surface burr deburred on bench under SQE waiver.');
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES (8, 8, 1, TO_DATE('2026-03-04','YYYY-MM-DD'), 200, 14, 'DIMENSIONAL', 70000.00, 'FAILED', 0, 'FULL_CONTAINMENT_AND_DEBIT', 'NONE', NULL, 'Severe linkage pin defect stopped Detroit Engine Line #1.');

-- 11. Defect Breakdown Logs
INSERT INTO defect_logs (defect_log_id, inspection_id, defect_code, defect_category, severity, defect_qty, observation_notes) VALUES (1, 4, 'DEF-DIM-PIN01', 'DIMENSIONAL', 'CRITICAL', 6, 'Wastegate linkage pin diameter +0.12mm out of tolerance.');
INSERT INTO defect_logs (defect_log_id, inspection_id, defect_code, defect_category, severity, defect_qty, observation_notes) VALUES (2, 4, 'DEF-DIM-BRK02', 'DIMENSIONAL', 'MAJOR', 3, 'Actuator mounting flange warpage exceeding 0.08mm.');
INSERT INTO defect_logs (defect_log_id, inspection_id, defect_code, defect_category, severity, defect_qty, observation_notes) VALUES (3, 5, 'DEF-MET-CRK01', 'METALLURGICAL', 'CRITICAL', 3, 'Internal casting porosity detected via ultrasonic probe.');
INSERT INTO defect_logs (defect_log_id, inspection_id, defect_code, defect_category, severity, defect_qty, observation_notes) VALUES (4, 7, 'DEF-FIN-BUR01', 'FINISH', 'MINOR', 1, 'Machining edge burr removed under SQE bench rework.');
INSERT INTO defect_logs (defect_log_id, inspection_id, defect_code, defect_category, severity, defect_qty, observation_notes) VALUES (5, 8, 'DEF-DIM-PIN01', 'DIMENSIONAL', 'CRITICAL', 10, 'Linkage pin seized inside robotic assembly feeder track.');
INSERT INTO defect_logs (defect_log_id, inspection_id, defect_code, defect_category, severity, defect_qty, observation_notes) VALUES (6, 8, 'DEF-DIM-SPR03', 'DIMENSIONAL', 'MAJOR', 4, 'Spring retainer clip tension below minimum Newton threshold.');

-- 12. Batch Quarantines
INSERT INTO batch_quarantines (quarantine_id, inspection_id, quarantine_timestamp, quarantined_quantity, storage_bay, quarantine_reason, status, authorized_by, corrective_action_verified, release_authorized_by, release_timestamp) VALUES (1, 4, TO_TIMESTAMP('2026-02-15 11:30:00','YYYY-MM-DD HH24:MI:SS'), 500, 'BAY-Q-STU-01', 'Severe dimensional failure on linkage pin (9/150 defective)', 'RMA_ISSUED', 'Hans Mueller', 1, NULL, NULL);
INSERT INTO batch_quarantines (quarantine_id, inspection_id, quarantine_timestamp, quarantined_quantity, storage_bay, quarantine_reason, status, authorized_by, corrective_action_verified, release_authorized_by, release_timestamp) VALUES (2, 5, TO_TIMESTAMP('2026-02-19 14:15:00','YYYY-MM-DD HH24:MI:SS'), 500, 'BAY-Q-STU-03', 'Subsurface micro-cracking in carrier casting', 'HELD', 'Greta Schneider', 0, NULL, NULL);
INSERT INTO batch_quarantines (quarantine_id, inspection_id, quarantine_timestamp, quarantined_quantity, storage_bay, quarantine_reason, status, authorized_by, corrective_action_verified, release_authorized_by, release_timestamp) VALUES (3, 8, TO_TIMESTAMP('2026-03-04 09:45:00','YYYY-MM-DD HH24:MI:SS'), 1000, 'BAY-Q-DET-04', 'Critical dimension breach; halted Detroit Assembly Line #1', 'RMA_ISSUED', 'Robert Miller', 0, NULL, NULL);

-- 13. Assembly Line Downtime Incidents
INSERT INTO downtime_incidents (incident_id, plant_id, receipt_id, assembly_line, downtime_start, downtime_end, downtime_minutes, line_stoppage_cost, root_cause_summary) VALUES (1, 2, 4, 'Stuttgart Powertrain Line #2', TO_TIMESTAMP('2026-02-16 08:30:00','YYYY-MM-DD HH24:MI:SS'), TO_TIMESTAMP('2026-02-16 10:00:00','YYYY-MM-DD HH24:MI:SS'), 90, 9000.00, 'Actuator linkage jammed in automated robotic feeder for 90 minutes.');
INSERT INTO downtime_incidents (incident_id, plant_id, receipt_id, assembly_line, downtime_start, downtime_end, downtime_minutes, line_stoppage_cost, root_cause_summary) VALUES (2, 1, 8, 'Detroit Engine Line #1', TO_TIMESTAMP('2026-03-04 10:15:00','YYYY-MM-DD HH24:MI:SS'), TO_TIMESTAMP('2026-03-04 12:45:00','YYYY-MM-DD HH24:MI:SS'), 150, 15000.00, 'Defective turbo wastegate halted line 150 minutes; charged at contract penalty rate.');

-- 14. RMA Claims
INSERT INTO rma_claims (rma_id, quarantine_id, supplier_id, rma_number, claim_date, claim_type, claimed_amount, settled_amount, settlement_status, resolution_date) VALUES (1, 1, 6, 'RMA-2026-BORG-001', TO_DATE('2026-02-17','YYYY-MM-DD'), 'FULL_REFUND', 44000.00, 44000.00, 'SETTLED', TO_DATE('2026-02-28','YYYY-MM-DD'));
INSERT INTO rma_claims (rma_id, quarantine_id, supplier_id, rma_number, claim_date, claim_type, claimed_amount, settled_amount, settlement_status, resolution_date) VALUES (2, 2, 4, 'RMA-2026-ZF-001', TO_DATE('2026-02-21','YYYY-MM-DD'), 'REPLACEMENT_EXPEDITED', 72500.00, 0.00, 'SUPPLIER_ACKNOWLEDGED', NULL);
INSERT INTO rma_claims (rma_id, quarantine_id, supplier_id, rma_number, claim_date, claim_type, claimed_amount, settled_amount, settlement_status, resolution_date) VALUES (3, 3, 6, 'RMA-2026-BORG-002', TO_DATE('2026-03-05','YYYY-MM-DD'), 'FULL_REFUND', 88000.00, 0.00, 'APPROVED', NULL);

-- 15. Penalty Invoices (Debit Memos)
INSERT INTO penalty_invoices (invoice_id, supplier_id, incident_id, rma_id, invoice_number, invoice_date, base_penalty, downtime_penalty, total_penalty_amount, payment_status) VALUES (1, 6, 1, 1, 'DEBIT-2026-001', TO_DATE('2026-02-20','YYYY-MM-DD'), 5000.00, 9000.00, 14000.00, 'DEDUCTED_FROM_PAYABLE');
INSERT INTO penalty_invoices (invoice_id, supplier_id, incident_id, rma_id, invoice_number, invoice_date, base_penalty, downtime_penalty, total_penalty_amount, payment_status) VALUES (2, 6, 2, 3, 'DEBIT-2026-002', TO_DATE('2026-03-06','YYYY-MM-DD'), 10000.00, 15000.00, 25000.00, 'ISSUED');

-- 16. Baseline Compliance Audit Log Entries for Seed Quarantines
INSERT INTO compliance_audit_log (table_name, record_id, action_type, previous_state, new_state, changed_by) VALUES ('batch_quarantines', 1, 'QUARANTINE_HOLD', 'NONE', 'RMA_ISSUED', 'Hans Mueller');
INSERT INTO compliance_audit_log (table_name, record_id, action_type, previous_state, new_state, changed_by) VALUES ('batch_quarantines', 2, 'QUARANTINE_HOLD', 'NONE', 'HELD', 'Greta Schneider');
INSERT INTO compliance_audit_log (table_name, record_id, action_type, previous_state, new_state, changed_by) VALUES ('batch_quarantines', 3, 'QUARANTINE_HOLD', 'NONE', 'RMA_ISSUED', 'Robert Miller');

-- Resync IDENTITY sequences past explicit seed IDs (Oracle 12.2+ prevents ORA-00001 on new inserts)
ALTER TABLE plants             MODIFY plant_id      GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE suppliers          MODIFY supplier_id   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE supplier_contracts MODIFY contract_id   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE quality_standards  MODIFY standard_id   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE components         MODIFY component_id  GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE qc_inspectors      MODIFY inspector_id  GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE purchase_orders    MODIFY po_id         GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE po_line_items      MODIFY po_line_id    GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE shipment_receipts  MODIFY receipt_id    GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE inspection_records MODIFY inspection_id GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE defect_logs        MODIFY defect_log_id GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE batch_quarantines  MODIFY quarantine_id GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE downtime_incidents MODIFY incident_id   GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE rma_claims         MODIFY rma_id        GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);
ALTER TABLE penalty_invoices   MODIFY invoice_id    GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);

COMMIT;

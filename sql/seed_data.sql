-- ==============================================================================
-- GROUP 12 - VENDOR QUALITY AND COMPLIANCE MANAGEMENT
-- Realistic Automotive Supply Chain Seed Data
-- Includes Quality Standards, Delayed Shipments, Multi-Month Defect Trends,
-- Defect Breakdown Logs, Quarantines, Disputed Inspections & Debit Memos.
-- ==============================================================================

-- 1. Manufacturing Plants (4 Global Facilities)
INSERT INTO plants (plant_id, plant_code, plant_name, city, country, dock_capacity, is_active) VALUES
(1, 'PLT-DET', 'Detroit Assembly Plant #1', 'Detroit', 'USA', 12, 1),
(2, 'PLT-STU', 'Stuttgart Powertrain Works', 'Stuttgart', 'Germany', 8, 1),
(3, 'PLT-CHE', 'Chennai Engine & Transmission Center', 'Chennai', 'India', 15, 1),
(4, 'PLT-SHA', 'Shanghai High-Tech Assembly Plant', 'Shanghai', 'China', 10, 1);

-- 2. Global Suppliers
INSERT INTO suppliers (supplier_id, supplier_code, company_name, country, contact_email, phone, iso_certified, compliance_rating, status) VALUES
(1, 'SUP-BOSCH', 'Bosch Precision Powertrain GmbH', 'Germany', 'qa.compliance@bosch-powertrain.de', '+49-711-811-0001', 1, 4.85, 'ACTIVE'),
(2, 'SUP-DENSO', 'Denso Thermal & Fuel Systems Corp', 'Japan', 'quality@denso.co.jp', '+81-566-25-5511', 1, 4.60, 'ACTIVE'),
(3, 'SUP-MAGNA', 'Magna Drivetrain Transmission Ltd', 'Canada', 'vendor.audit@magna.ca', '+1-905-726-2460', 1, 4.40, 'ACTIVE'),
(4, 'SUP-ZF', 'ZF Friedrichshafen Mobility AG', 'Germany', 'claims@zf.com', '+49-7541-77-0', 1, 3.90, 'ACTIVE'),
(5, 'SUP-AISIN', 'Aisin Seiki Drivetrain Products', 'Japan', 'compliance@aisin.co.jp', '+81-566-24-8266', 1, 4.70, 'ACTIVE'),
(6, 'SUP-BORG', 'BorgWarner Turbo & Emissions Inc', 'USA', 'warranty@borgwarner.com', '+1-248-754-0800', 1, 3.10, 'PROBATION'),
(7, 'SUP-BHARAT', 'Bharat Forge Heavy Engine Precision', 'India', 'qc.desk@bharatforge.com', '+91-20-6704-2777', 1, 4.25, 'ACTIVE'),
(8, 'SUP-SCHAEF', 'Schaeffler Roller & Bearing AG', 'Germany', 'automotive.qa@schaeffler.com', '+49-9132-82-0', 1, 3.40, 'PROBATION');

-- 3. Supplier Contracts (SLAs & Penalty Stipulations)
INSERT INTO supplier_contracts (contract_id, supplier_id, contract_code, start_date, end_date, max_allowable_ppm, hourly_downtime_penalty, warranty_coverage_pct, terms_summary) VALUES
(1, 1, 'CTR-2025-BOSCH-01', '2025-01-01', '2027-12-31', 50, 4500.00, 100.00, 'Tier-1 zero-defect standard; 100% replacement + express freight reimbursement.'),
(2, 2, 'CTR-2025-DENSO-01', '2025-01-01', '2027-12-31', 60, 4000.00, 100.00, 'Max allowable PPM 60; 8D CAPA report mandatory within 48h of quarantine notice.'),
(3, 3, 'CTR-2025-MAGNA-01', '2025-03-01', '2028-02-28', 75, 4200.00, 95.00, 'Drivetrain supply; downtime compensation charged per minute of line stoppage.'),
(4, 4, 'CTR-2025-ZF-01', '2025-02-01', '2027-01-31', 70, 5000.00, 100.00, 'Transmission systems; exceeding 70 PPM triggers automatic 15% invoice holdback.'),
(5, 5, 'CTR-2025-AISIN-01', '2025-01-15', '2027-01-14', 50, 4000.00, 100.00, 'High-precision DCT components; mandatory CoA required with every shipment lot.'),
(6, 6, 'CTR-2025-BORG-01', '2025-04-01', '2027-03-31', 90, 6000.00, 100.00, 'Turbos & thermal modules; ₹6,000/hr line stoppage liability + full RMA warranty.'),
(7, 7, 'CTR-2025-BHARAT-01', '2025-01-01', '2027-12-31', 80, 3500.00, 100.00, 'Forged steel parts; defect PPM above 80 incurs full-lot debit memo chargeback.'),
(8, 8, 'CTR-2025-SCHAEF-01', '2025-05-01', '2027-04-30', 85, 4800.00, 90.00, 'Roller bearings; defective parts replaced within 5 calendar days at vendor cost.');

-- 4. Quality Standards (IATF 16949 Baseline Tolerances)
INSERT INTO quality_standards (standard_id, standard_code, criticality_tier, target_max_ppm, min_sample_pct, iatf_clause, standard_description) VALUES
(1, 'STD-IATF-TIER-A', 'A', 50, 20.00, 'IATF 16949 Sec 8.6.2', 'Safety-critical powertrain & high-pressure components; zero tolerance on structural defects.'),
(2, 'STD-IATF-TIER-B', 'B', 90, 15.00, 'IATF 16949 Sec 8.7.1', 'High-functional drivetrain & forced-induction parts; mandatory lot containment on SLA breach.'),
(3, 'STD-IATF-TIER-C', 'C', 150, 10.00, 'ISO 9001 Sec 8.5.1', 'Standard housing and bracket hardware; visual + dimensional bench sampling.');

-- 5. Components Catalog
INSERT INTO components (component_id, part_number, component_name, category, subsystem, criticality_tier, standard_id, standard_cost, material_spec) VALUES
(1, 'ENG-CRK-4001', 'Forged Steel Engine Crankshaft V6', 'ENGINE', 'Crankcase & Rotating', 'A', 1, 285.50, '42CrMo4 Quenched Steel'),
(2, 'ENG-VVT-4002', 'Variable Valve Timing Oil Solenoid', 'ENGINE', 'Valvetrain', 'A', 1, 42.00, 'Electro-Hydraulic IP67'),
(3, 'ENG-INJ-4003', 'Direct Common-Rail High-Pressure Injector', 'ENGINE', 'Fuel Injection', 'A', 1, 115.00, 'Piezo Ceramic 2500 Bar'),
(4, 'ENG-GST-4004', 'Multi-Layer Steel (MLS) Cylinder Head Gasket', 'ENGINE', 'Combustion Chamber', 'A', 1, 38.50, 'Stainless Spring Steel 301'),
(5, 'ENG-TUR-4005', 'Twin-Scroll Turbocharger Wastegate Actuator', 'ENGINE', 'Forced Induction', 'B', 2, 88.00, 'Cast Inconel 713C'),
(6, 'TRN-SFT-5001', 'DCT Dual-Clutch Main Input Shaft', 'TRANSMISSION', 'Dual-Clutch Gearbox', 'A', 1, 210.00, '16MnCr5 Case-Hardened Steel'),
(7, 'TRN-PLN-5002', 'Planetary Differential Ring Gear Carrier', 'TRANSMISSION', 'Differential Assembly', 'B', 2, 145.00, 'Ductile Iron EN-GJS-700'),
(8, 'TRN-FLW-5003', 'Dual Mass Dynamic Damping Flywheel', 'TRANSMISSION', 'Torque Transfer', 'A', 1, 195.00, 'Spring Steel Arc Damping'),
(9, 'TRN-SYN-5004', 'Carbon-Coated Brass Synchromesh Ring #3', 'TRANSMISSION', 'Manual/Sequential Synchronizer', 'B', 2, 24.50, 'CuZn40Al2 Carbon Matrix'),
(10, 'ENG-OIL-4006', 'Die-Cast Aluminum Engine Oil Sump Pan', 'ENGINE', 'Lubrication System', 'C', 3, 32.00, 'AlSi9Cu3 Cast Alloy');

-- 6. QC Inspectors Across Plants
INSERT INTO qc_inspectors (inspector_id, employee_code, first_name, last_name, cert_level, plant_id, email) VALUES
(1, 'QC-DET-01', 'Robert', 'Miller', 'LEVEL_3_LEAD_AUDITOR', 1, 'robert.miller@precisionparts.com'),
(2, 'QC-DET-02', 'Sarah', 'Jenkins', 'LEVEL_2_CERTIFIED', 1, 'sarah.jenkins@precisionparts.com'),
(3, 'QC-STU-01', 'Hans', 'Mueller', 'LEVEL_3_LEAD_AUDITOR', 2, 'hans.mueller@precisionparts.de'),
(4, 'QC-STU-02', 'Greta', 'Schneider', 'LEVEL_2_CERTIFIED', 2, 'greta.schneider@precisionparts.de'),
(5, 'QC-CHE-01', 'Rajesh', 'Venkatesh', 'LEVEL_3_LEAD_AUDITOR', 3, 'rajesh.v@precisionparts.in'),
(6, 'QC-CHE-02', 'Priya', 'Sundaram', 'LEVEL_2_CERTIFIED', 3, 'priya.s@precisionparts.in'),
(7, 'QC-SHA-01', 'Wei', 'Zhang', 'LEVEL_3_LEAD_AUDITOR', 4, 'wei.zhang@precisionparts.cn'),
(8, 'QC-SHA-02', 'Li', 'Na', 'LEVEL_1_JUNIOR', 4, 'li.na@precisionparts.cn');

-- 7. Purchase Orders
INSERT INTO purchase_orders (po_id, po_number, supplier_id, plant_id, order_date, expected_delivery_date, status, total_amount) VALUES
(1, 'PO-2026-001', 1, 1, '2026-01-10', '2026-01-25', 'FULFILLED', 115000.00),
(2, 'PO-2026-002', 3, 1, '2026-01-15', '2026-02-01', 'FULFILLED', 105000.00),
(3, 'PO-2026-003', 7, 3, '2026-01-20', '2026-02-05', 'FULFILLED', 142750.00),
(4, 'PO-2026-004', 6, 2, '2026-02-01', '2026-02-11', 'FULFILLED', 44000.00),
(5, 'PO-2026-005', 4, 2, '2026-02-05', '2026-02-16', 'FULFILLED', 72500.00),
(6, 'PO-2026-006', 2, 4, '2026-02-10', '2026-02-25', 'FULFILLED', 57500.00),
(7, 'PO-2026-007', 8, 3, '2026-02-12', '2026-02-23', 'FULFILLED', 12250.00),
(8, 'PO-2026-008', 6, 1, '2026-02-18', '2026-02-27', 'FULFILLED', 88000.00);

-- 8. PO Line Items
INSERT INTO po_line_items (po_line_id, po_id, component_id, ordered_quantity, unit_price, line_total) VALUES
(1, 1, 3, 1000, 115.00, 115000.00),
(2, 2, 6, 500, 210.00, 105000.00),
(3, 3, 1, 500, 285.50, 142750.00),
(4, 4, 5, 500, 88.00, 44000.00),
(5, 5, 7, 500, 145.00, 72500.00),
(6, 6, 3, 500, 115.00, 57500.00),
(7, 7, 9, 500, 24.50, 12250.00),
(8, 8, 5, 1000, 88.00, 88000.00);

-- 9. Shipment Receipts (Includes realistic delays on BorgWarner +3d/+4d, ZF +2d, Schaeffler +5d)
INSERT INTO shipment_receipts (receipt_id, po_line_id, plant_id, batch_lot_number, quantity_received, delivery_date, carrier_tracking, bill_of_lading, dock_bay) VALUES
(1, 1, 1, 'LOT-2026-BOSCH-8801', 1000, '2026-01-24', 'TRK-DHL-99120', 'BOL-DET-00192', 'BAY-02'), -- Early 1d
(2, 2, 1, 'LOT-2026-MAGNA-1102', 500, '2026-01-30', 'TRK-FDX-88210', 'BOL-DET-00204', 'BAY-04'),  -- Early 2d
(3, 3, 3, 'LOT-2026-BHARAT-339', 500, '2026-02-04', 'TRK-CON-44012', 'BOL-CHE-00811', 'BAY-01'),  -- Early 1d
(4, 4, 2, 'LOT-2026-BORG-7714', 500, '2026-02-14', 'TRK-UPS-33100', 'BOL-STU-00445', 'BAY-03'),   -- Delayed +3d
(5, 5, 2, 'LOT-2026-ZF-4921', 500, '2026-02-18', 'TRK-SCH-55219', 'BOL-STU-00489', 'BAY-02'),     -- Delayed +2d
(6, 6, 4, 'LOT-2026-DENSO-601', 500, '2026-02-23', 'TRK-SF-88912', 'BOL-SHA-00312', 'BAY-05'),    -- Early 2d
(7, 7, 3, 'LOT-2026-SCHAEF-19', 500, '2026-02-28', 'TRK-CON-44981', 'BOL-CHE-00902', 'BAY-02'),   -- Delayed +5d
(8, 8, 1, 'LOT-2026-BORG-7890', 1000, '2026-03-03', 'TRK-DHL-99882', 'BOL-DET-00341', 'BAY-01');  -- Delayed +4d

-- 10. Inspection Records (Trigger computes calculated_ppm automatically)
INSERT INTO inspection_records (inspection_id, receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, calculated_ppm, inspection_status, coa_verified, corrective_action, dispute_status, dispute_notes, qc_notes) VALUES
(1, 1, 1, '2026-01-25', 200, 0, 'NONE', 0.00, 'PASSED', 1, 'NO_ACTION_REQUIRED', 'NONE', NULL, 'Flow pressure & tolerance verified within +/- 2 microns.'),
(2, 2, 2, '2026-01-31', 100, 0, 'NONE', 0.00, 'PASSED', 1, 'NO_ACTION_REQUIRED', 'NONE', NULL, 'Spline runout within +/- 3 microns; cleared to engine floor.'),
(3, 3, 5, '2026-02-05', 100, 0, 'NONE', 0.00, 'PASSED', 1, 'NO_ACTION_REQUIRED', 'NONE', NULL, 'Dynamic balance verified G2.5 spec.'),
(4, 4, 3, '2026-02-15', 150, 9, 'DIMENSIONAL', 0.00, 'FAILED', 0, 'QUARANTINE_AND_8D_CAPA', 'DISPUTED_BY_SUPPLIER', 'Supplier disputed pin gauge calibration; re-audit upheld failure 100%.', 'Actuator linkage out of roundness by 0.12mm. Lot rejected.'),
(5, 5, 4, '2026-02-19', 100, 3, 'METALLURGICAL', 0.00, 'FAILED', 1, 'ULTRASONIC_HOLD_LOCKOUT', 'NONE', NULL, 'Subsurface micro-fissures detected during NDT ultrasonic scan.'),
(6, 6, 7, '2026-02-24', 100, 0, 'NONE', 0.00, 'PASSED', 1, 'NO_ACTION_REQUIRED', 'NONE', NULL, '2500-bar rail injector bench passed.'),
(7, 7, 6, '2026-03-01', 100, 1, 'FINISH', 0.00, 'CONDITIONAL_PASS', 1, 'BENCH_DEBURR_WAIVER', 'NONE', NULL, 'Single minor surface burr deburred on bench under SQE waiver.'),
(8, 8, 1, '2026-03-04', 200, 14, 'DIMENSIONAL', 0.00, 'FAILED', 0, 'FULL_CONTAINMENT_AND_DEBIT', 'NONE', NULL, 'Severe linkage pin defect stopped Detroit Engine Line #1.');

-- 11. Normalized Defect Breakdown Logs
INSERT INTO defect_logs (defect_log_id, inspection_id, defect_code, defect_category, severity, defect_qty, observation_notes) VALUES
(1, 4, 'DEF-DIM-PIN01', 'DIMENSIONAL', 'CRITICAL', 6, 'Wastegate linkage pin diameter +0.12mm out of tolerance.'),
(2, 4, 'DEF-DIM-BRK02', 'DIMENSIONAL', 'MAJOR', 3, 'Actuator mounting flange warpage exceeding 0.08mm.'),
(3, 5, 'DEF-MET-CRK01', 'METALLURGICAL', 'CRITICAL', 3, 'Internal casting porosity detected via ultrasonic probe.'),
(4, 7, 'DEF-FIN-BUR01', 'FINISH', 'MINOR', 1, 'Machining edge burr removed under SQE bench rework.'),
(5, 8, 'DEF-DIM-PIN01', 'DIMENSIONAL', 'CRITICAL', 10, 'Linkage pin seized inside robotic assembly feeder track.'),
(6, 8, 'DEF-DIM-SPR03', 'DIMENSIONAL', 'MAJOR', 4, 'Spring retainer clip tension below minimum Newton threshold.');

-- 12. Batch Quarantines
INSERT INTO batch_quarantines (quarantine_id, inspection_id, quarantine_timestamp, quarantined_quantity, storage_bay, quarantine_reason, status, authorized_by, corrective_action_verified, release_authorized_by, release_timestamp) VALUES
(1, 4, '2026-02-15 11:30:00', 500, 'BAY-Q-STU-01', 'Severe dimensional failure on linkage pin (9/150 defective)', 'RMA_ISSUED', 'Hans Mueller', 1, NULL, NULL),
(2, 5, '2026-02-19 14:15:00', 500, 'BAY-Q-STU-03', 'Subsurface micro-cracking in carrier casting', 'HELD', 'Greta Schneider', 0, NULL, NULL),
(3, 8, '2026-03-04 09:45:00', 1000, 'BAY-Q-DET-04', 'Critical dimension breach; halted Detroit Assembly Line #1', 'RMA_ISSUED', 'Robert Miller', 0, NULL, NULL);

-- 13. Assembly Line Downtime Incidents
INSERT INTO downtime_incidents (incident_id, plant_id, receipt_id, assembly_line, downtime_start, downtime_end, downtime_minutes, line_stoppage_cost, root_cause_summary) VALUES
(1, 2, 4, 'Stuttgart Powertrain Line #2', '2026-02-16 08:30:00', '2026-02-16 10:00:00', 90, 9000.00, 'Actuator linkage jammed in automated robotic feeder for 90 minutes.'),
(2, 1, 8, 'Detroit Engine Line #1', '2026-03-04 10:15:00', '2026-03-04 12:45:00', 150, 15000.00, 'Defective turbo wastegate halted line 150 minutes; charged at contract penalty rate.');

-- 14. RMA Claims
INSERT INTO rma_claims (rma_id, quarantine_id, supplier_id, rma_number, claim_date, claim_type, claimed_amount, settled_amount, settlement_status, resolution_date) VALUES
(1, 1, 6, 'RMA-2026-BORG-001', '2026-02-17', 'FULL_REFUND', 44000.00, 44000.00, 'SETTLED', '2026-02-28'),
(2, 2, 4, 'RMA-2026-ZF-001', '2026-02-21', 'REPLACEMENT_EXPEDITED', 72500.00, 0.00, 'SUPPLIER_ACKNOWLEDGED', NULL),
(3, 3, 6, 'RMA-2026-BORG-002', '2026-03-05', 'FULL_REFUND', 88000.00, 0.00, 'APPROVED', NULL);

-- 15. Penalty Invoices (Automated Debit Memos)
INSERT INTO penalty_invoices (invoice_id, supplier_id, incident_id, rma_id, invoice_number, invoice_date, base_penalty, downtime_penalty, total_penalty_amount, payment_status) VALUES
(1, 6, 1, 1, 'DEBIT-2026-001', '2026-02-20', 5000.00, 9000.00, 14000.00, 'DEDUCTED_FROM_PAYABLE'),
(2, 6, 2, 3, 'DEBIT-2026-002', '2026-03-06', 10000.00, 15000.00, 25000.00, 'ISSUED');

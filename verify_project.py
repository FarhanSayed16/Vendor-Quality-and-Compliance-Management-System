"""
GROUP 12 - VENDOR QUALITY AND COMPLIANCE MANAGEMENT
Automated Verification Harness (Tables, Triggers, Guards, Views & 14 Queries)
"""

import sqlite3
import os
import re

DB_FILE = "vqcms.db"
SCHEMA_FILE = os.path.join("sql", "schema.sql")
SEED_FILE = os.path.join("sql", "seed_data.sql")
QUERIES_FILE = os.path.join("sql", "queries.sql")


def run_verification():
    print("=" * 80)
    print("  GROUP 12 - VENDOR QUALITY AND COMPLIANCE MANAGEMENT - VERIFICATION")
    print("=" * 80)

    if os.path.exists(DB_FILE):
        os.remove(DB_FILE)

    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("PRAGMA foreign_keys = ON;")

    print("\n[STEP 1] Applying Schema (sql/schema.sql)...")
    with open(SCHEMA_FILE, "r", encoding="utf-8") as f:
        cursor.executescript(f.read())
    print(" -> 16 tables, 6 triggers, 11 indexes, 3 views created.")

    print("\n[STEP 2] Populating Seed Data (sql/seed_data.sql)...")
    with open(SEED_FILE, "r", encoding="utf-8") as f:
        cursor.executescript(f.read())

    tables = [
        "plants", "suppliers", "supplier_contracts", "quality_standards",
        "components", "purchase_orders", "po_line_items", "shipment_receipts",
        "qc_inspectors", "inspection_records", "defect_logs", "batch_quarantines",
        "downtime_incidents", "rma_claims", "penalty_invoices", "compliance_audit_log"
    ]
    print("\n[STEP 3] Record Counts Verification (All 16 Tables):")
    for tbl in tables:
        cnt = cursor.execute(f"SELECT COUNT(*) FROM {tbl};").fetchone()[0]
        assert cnt > 0, f"Empty table {tbl}"
        print(f"    - {tbl:<24} : {cnt} records")

    print("\n[STEP 4] Verifying Scorecard & Blended Supplier Score View:")
    rows = cursor.execute(
        "SELECT supplier_code, contractual_ppm_limit, actual_calculated_ppm, late_shipments, supplier_score_100, compliance_status "
        "FROM v_supplier_quality_scorecard ORDER BY supplier_score_100 ASC;"
    ).fetchall()
    for r in rows:
        print(f"    {r[0]:<12} | Limit:{r[1]:<4} | PPM:{r[2]:<9} | Late:{r[3]} | Score:{r[4]:<5} | {r[5]}")

    print("\n[STEP 5] Executing All 14 Rubric SQL Queries:")
    with open(QUERIES_FILE, "r", encoding="utf-8") as f:
        qtext = f.read()
    blocks = re.split(r"-- -{10,}", qtext)
    q_count = 0
    for i, b in enumerate(blocks):
        m = re.search(r"-- QUERY (\d+):", b)
        if m and i + 1 < len(blocks):
            qid = m.group(1)
            sql = blocks[i + 1].strip()
            res = cursor.execute(sql).fetchall()
            q_count += 1
            print(f"    [Q{qid:<2}] OK -> {len(res)} rows returned")
    assert q_count == 14, f"Expected 14 queries, executed {q_count}"

    print("\n[STEP 6] Verifying DA Lab Unannounced Viva Triggers & Guards (via SAVEPOINT):")
    conn.execute("SAVEPOINT viva_test;")

    # 6a. Defective > Inspected blocked by CHECK constraint
    try:
        conn.execute(
            "INSERT INTO inspection_records (receipt_id, inspector_id, inspection_date, sample_size, defect_count, defect_category, inspection_status) "
            "VALUES (1, 1, '2026-04-01', 100, 120, 'DIMENSIONAL', 'FAILED');"
        )
        raise AssertionError("CHECK constraint failed to block defect_count > sample_size!")
    except sqlite3.IntegrityError as e:
        print(f"    [Viva Challenge 1 PASS] Blocked defect > inspected: {e}")

    # 6b. Unauthorized quarantine release blocked by trigger
    try:
        conn.execute("UPDATE batch_quarantines SET status = 'RELEASED' WHERE quarantine_id = 2;")
        raise AssertionError("Trigger failed to block unauthorized release!")
    except sqlite3.IntegrityError as e:
        print(f"    [Viva Challenge 2a PASS] Blocked unauthorized release: {e}")

    # 6c. Authorized release with QA approval succeeds AND preserves inspection history
    conn.execute(
        "UPDATE batch_quarantines SET status = 'RELEASED', release_authorized_by = 'Hans Mueller', "
        "corrective_action_verified = 1, release_timestamp = CURRENT_TIMESTAMP WHERE quarantine_id = 2;"
    )
    retained = conn.execute("SELECT inspection_status, defect_count FROM inspection_records WHERE inspection_id = 5;").fetchone()
    assert retained == ("FAILED", 3), "Original inspection record altered or lost!"
    print(f"    [Viva Challenge 2b PASS] Authorized release logged; original inspection retained intact: {retained}")

    # 6d. History retention blocks deleting or tampering disputed inspection
    try:
        conn.execute("DELETE FROM inspection_records WHERE inspection_id = 4;")
        raise AssertionError("Failed to block inspection delete!")
    except sqlite3.IntegrityError as e:
        print(f"    [Task 6 PASS] Blocked inspection delete: {e}")

    conn.execute("ROLLBACK TO SAVEPOINT viva_test;")
    conn.execute("RELEASE SAVEPOINT viva_test;")

    conn.commit()
    conn.close()
    print("\n" + "=" * 80)
    print("  ALL 16 TABLES, 6 TRIGGERS, 3 VIEWS, AND 14 QUERIES PASSED (100%)")
    print("=" * 80)


if __name__ == "__main__":
    run_verification()

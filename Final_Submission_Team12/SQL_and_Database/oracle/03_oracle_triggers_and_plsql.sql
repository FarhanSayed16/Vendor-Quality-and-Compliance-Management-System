-- ==============================================================================
-- 03_oracle_triggers_and_plsql.sql
-- Oracle 19c/21c Triggers (6) + PL/SQL Package PKG_VENDOR_QUALITY (Functions,
-- Procedures, Explicit Cursor Report, and User-Defined Exceptions)
-- ==============================================================================

-- Trigger 1: BEFORE INSERT uses :NEW assignment (avoids ORA-04091 mutating table)
CREATE OR REPLACE TRIGGER trg_auto_calculate_ppm
BEFORE INSERT ON inspection_records
FOR EACH ROW
BEGIN
    IF :NEW.defect_count > :NEW.sample_size THEN
        RAISE_APPLICATION_ERROR(-20001, 'PPM_VALIDATION_ERROR: Defect count cannot exceed sample size.');
    END IF;
    IF (:NEW.calculated_ppm IS NULL OR :NEW.calculated_ppm = 0) AND :NEW.sample_size > 0 THEN
        :NEW.calculated_ppm := ROUND((:NEW.defect_count / :NEW.sample_size) * 1000000, 2);
    END IF;
END;
/

-- Trigger 2: Guard Quarantined Batch Release Without QA Authorization & Corrective Action
CREATE OR REPLACE TRIGGER trg_guard_quarantine_release
BEFORE UPDATE OF status ON batch_quarantines
FOR EACH ROW
WHEN (NEW.status = 'RELEASED')
BEGIN
    IF :NEW.release_authorized_by IS NULL
       OR TRIM(:NEW.release_authorized_by) IS NULL
       OR NVL(:NEW.corrective_action_verified, 0) = 0 THEN
        RAISE_APPLICATION_ERROR(
            -20002,
            'AUTH_GUARD_VIOLATION: Quarantined batch cannot be RELEASED without QA supervisor authorization and verified corrective action.'
        );
    END IF;
END;
/

-- Trigger 3: Block Deleting Inspection History Permanently
CREATE OR REPLACE TRIGGER trg_retain_inspection_delete
BEFORE DELETE ON inspection_records
FOR EACH ROW
BEGIN
    RAISE_APPLICATION_ERROR(
        -20003,
        'HISTORY_RETENTION_GUARD: Original inspection records cannot be deleted (audit & dispute evidence retention policy).'
    );
END;
/

-- Trigger 4: Retain Defective / Sample Quantities Once Disputed or Quarantined
CREATE OR REPLACE TRIGGER trg_retain_inspection_update
BEFORE UPDATE OF defect_count, sample_size ON inspection_records
FOR EACH ROW
DECLARE
    v_quar_cnt NUMBER := 0;
BEGIN
    SELECT COUNT(*) INTO v_quar_cnt
    FROM batch_quarantines
    WHERE inspection_id = :OLD.inspection_id;

    IF :OLD.dispute_status != 'NONE' OR v_quar_cnt > 0 THEN
        RAISE_APPLICATION_ERROR(
            -20003,
            'DISPUTE_RETENTION_GUARD: Original defective/inspected quantities are immutable after dispute or quarantine containment.'
        );
    END IF;
END;
/

-- Trigger 5: Immutable Audit Log on Quarantine Hold Insert
CREATE OR REPLACE TRIGGER trg_audit_quarantine_insert
AFTER INSERT ON batch_quarantines
FOR EACH ROW
BEGIN
    INSERT INTO compliance_audit_log (table_name, record_id, action_type, previous_state, new_state, changed_by, changed_at)
    VALUES ('batch_quarantines', :NEW.quarantine_id, 'QUARANTINE_HOLD', 'NONE', :NEW.status, NVL(:NEW.authorized_by, 'SYSTEM_TRIGGER'), SYSTIMESTAMP);
END;
/

-- Trigger 6: Immutable Audit Log on Quarantine Status Transition
CREATE OR REPLACE TRIGGER trg_audit_quarantine_update
AFTER UPDATE OF status ON batch_quarantines
FOR EACH ROW
BEGIN
    INSERT INTO compliance_audit_log (table_name, record_id, action_type, previous_state, new_state, changed_by, changed_at)
    VALUES (
        'batch_quarantines',
        :NEW.quarantine_id,
        CASE WHEN :NEW.status = 'RELEASED' THEN 'AUTHORIZED_RELEASE' ELSE 'STATUS_CHANGE' END,
        :OLD.status,
        :NEW.status,
        NVL(NULLIF(TRIM(:NEW.release_authorized_by), ''), 'SYSTEM_TRIGGER'),
        SYSTIMESTAMP
    );
END;
/

-- ==============================================================================
-- PL/SQL PACKAGE SPECIFICATION: PKG_VENDOR_QUALITY
-- ==============================================================================
CREATE OR REPLACE PACKAGE pkg_vendor_quality AS
    e_invalid_defect_count EXCEPTION;
    PRAGMA EXCEPTION_INIT(e_invalid_defect_count, -20001);

    e_unauthorized_release EXCEPTION;
    PRAGMA EXCEPTION_INIT(e_unauthorized_release, -20002);

    FUNCTION fn_calculate_ppm(p_defects IN NUMBER, p_sample IN NUMBER) RETURN NUMBER;
    FUNCTION fn_supplier_score(p_supplier_id IN NUMBER) RETURN NUMBER;

    PROCEDURE sp_record_inspection(
        p_receipt_id        IN NUMBER,
        p_inspector_id      IN NUMBER,
        p_sample_size       IN NUMBER,
        p_defect_count      IN NUMBER,
        p_defect_category   IN VARCHAR2,
        p_status            IN VARCHAR2,
        p_corrective_action IN VARCHAR2,
        p_quarantine_bay    IN VARCHAR2 DEFAULT 'BAY-Q-HOLD-01'
    );

    PROCEDURE sp_release_quarantine(
        p_quarantine_id IN NUMBER,
        p_supervisor    IN VARCHAR2,
        p_action_note   IN VARCHAR2
    );

    PROCEDURE sp_update_ppm_threshold(
        p_supplier_id IN NUMBER,
        p_new_ppm     IN NUMBER
    );

    PROCEDURE sp_generate_compliance_report;
END pkg_vendor_quality;
/

-- ==============================================================================
-- PL/SQL PACKAGE BODY: PKG_VENDOR_QUALITY
-- ==============================================================================
CREATE OR REPLACE PACKAGE BODY pkg_vendor_quality AS

    FUNCTION fn_calculate_ppm(p_defects IN NUMBER, p_sample IN NUMBER) RETURN NUMBER IS
    BEGIN
        IF p_sample IS NULL OR p_sample <= 0 THEN
            RAISE_APPLICATION_ERROR(-20001, 'Sample size must be strictly greater than zero.');
        END IF;
        IF p_defects < 0 OR p_defects > p_sample THEN
            RAISE_APPLICATION_ERROR(-20001, 'Defect count (' || p_defects || ') cannot exceed sample size (' || p_sample || ').');
        END IF;
        RETURN ROUND((p_defects / p_sample) * 1000000, 2);
    END fn_calculate_ppm;

    FUNCTION fn_supplier_score(p_supplier_id IN NUMBER) RETURN NUMBER IS
        v_score NUMBER;
    BEGIN
        SELECT supplier_score_100 INTO v_score
        FROM v_supplier_quality_scorecard
        WHERE supplier_id = p_supplier_id;
        RETURN NVL(v_score, 0);
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RETURN 0;
    END fn_supplier_score;

    PROCEDURE sp_record_inspection(
        p_receipt_id        IN NUMBER,
        p_inspector_id      IN NUMBER,
        p_sample_size       IN NUMBER,
        p_defect_count      IN NUMBER,
        p_defect_category   IN VARCHAR2,
        p_status            IN VARCHAR2,
        p_corrective_action IN VARCHAR2,
        p_quarantine_bay    IN VARCHAR2 DEFAULT 'BAY-Q-HOLD-01'
    ) IS
        v_ppm     NUMBER;
        v_insp_id NUMBER;
        v_qty     NUMBER;
    BEGIN
        v_ppm := fn_calculate_ppm(p_defect_count, p_sample_size);

        INSERT INTO inspection_records (
            receipt_id, inspector_id, inspection_date, sample_size,
            defect_count, defect_category, calculated_ppm, inspection_status, corrective_action
        ) VALUES (
            p_receipt_id, p_inspector_id, SYSDATE, p_sample_size,
            p_defect_count, p_defect_category, v_ppm, p_status, p_corrective_action
        ) RETURNING inspection_id INTO v_insp_id;

        IF p_status = 'FAILED' THEN
            SELECT quantity_received INTO v_qty FROM shipment_receipts WHERE receipt_id = p_receipt_id;
            INSERT INTO batch_quarantines (
                inspection_id, quarantined_quantity, storage_bay, quarantine_reason, status, authorized_by
            ) VALUES (
                v_insp_id, v_qty, p_quarantine_bay, 'Auto-quarantined at ' || v_ppm || ' PPM', 'HELD', 'SP_RECORD_INSPECTION'
            );
        END IF;
        DBMS_OUTPUT.PUT_LINE('Recorded Inspection ID=' || v_insp_id || ' | Computed PPM=' || v_ppm);
    END sp_record_inspection;

    PROCEDURE sp_release_quarantine(
        p_quarantine_id IN NUMBER,
        p_supervisor    IN VARCHAR2,
        p_action_note   IN VARCHAR2
    ) IS
    BEGIN
        UPDATE batch_quarantines
        SET status                     = 'RELEASED',
            release_authorized_by      = p_supervisor,
            corrective_action_verified = 1,
            release_timestamp          = SYSTIMESTAMP,
            quarantine_reason          = quarantine_reason || ' | ' || p_action_note
        WHERE quarantine_id = p_quarantine_id;

        IF SQL%ROWCOUNT = 0 THEN
            RAISE_APPLICATION_ERROR(-20004, 'Quarantine ID ' || p_quarantine_id || ' not found.');
        END IF;
        DBMS_OUTPUT.PUT_LINE('Quarantine ID=' || p_quarantine_id || ' RELEASED by ' || p_supervisor || ' (inspection history retained).');
    END sp_release_quarantine;

    PROCEDURE sp_update_ppm_threshold(
        p_supplier_id IN NUMBER,
        p_new_ppm     IN NUMBER
    ) IS
        v_new_score NUMBER;
    BEGIN
        UPDATE supplier_contracts
        SET max_allowable_ppm = p_new_ppm
        WHERE supplier_id = p_supplier_id;
        v_new_score := fn_supplier_score(p_supplier_id);
        DBMS_OUTPUT.PUT_LINE('Updated Supplier ID=' || p_supplier_id || ' PPM limit -> ' || p_new_ppm || ' | New Score=' || v_new_score);
    END sp_update_ppm_threshold;

    -- Explicit Cursor Compliance Report (Task 5: OPEN / FETCH / CLOSE Loop)
    PROCEDURE sp_generate_compliance_report IS
        CURSOR c_sup_rank IS
            SELECT supplier_code, company_name, contractual_ppm_limit,
                   actual_calculated_ppm, late_shipments, supplier_score_100, compliance_status
            FROM v_supplier_quality_scorecard
            ORDER BY supplier_score_100 ASC, actual_calculated_ppm DESC;
        v_rec c_sup_rank%ROWTYPE;
        v_row NUMBER := 0;
    BEGIN
        DBMS_OUTPUT.PUT_LINE('------------------------------------------------------------------------------------');
        DBMS_OUTPUT.PUT_LINE('  EXPLICIT CURSOR SUPPLIER COMPLIANCE REPORT (PKG_VENDOR_QUALITY)');
        DBMS_OUTPUT.PUT_LINE('------------------------------------------------------------------------------------');
        OPEN c_sup_rank;
        LOOP
            FETCH c_sup_rank INTO v_rec;
            EXIT WHEN c_sup_rank%NOTFOUND;
            v_row := v_row + 1;
            DBMS_OUTPUT.PUT_LINE(
                '#' || LPAD(v_row, 2, '0') || ' | ' ||
                RPAD(v_rec.supplier_code, 11) || ' | ' ||
                RPAD(SUBSTR(v_rec.company_name, 1, 28), 28) || ' | ' ||
                'Limit:' || LPAD(NVL(v_rec.contractual_ppm_limit, 0), 5) || ' | ' ||
                'PPM:' || LPAD(TO_CHAR(v_rec.actual_calculated_ppm, '99990.00'), 9) || ' | ' ||
                'Score:' || LPAD(v_rec.supplier_score_100, 5) || ' | ' ||
                v_rec.compliance_status
            );
        END LOOP;
        CLOSE c_sup_rank;
        DBMS_OUTPUT.PUT_LINE('Total Suppliers Processed via Explicit Cursor: ' || v_row);
    EXCEPTION
        WHEN OTHERS THEN
            IF c_sup_rank%ISOPEN THEN
                CLOSE c_sup_rank;
            END IF;
            DBMS_OUTPUT.PUT_LINE('Compliance Report Error: ' || SQLERRM);
    END sp_generate_compliance_report;

END pkg_vendor_quality;
/
SHOW ERRORS

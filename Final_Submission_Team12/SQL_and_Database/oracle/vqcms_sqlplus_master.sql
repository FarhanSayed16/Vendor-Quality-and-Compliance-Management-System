-- ==============================================================================
-- GROUP 12 - VENDOR QUALITY AND COMPLIANCE MANAGEMENT (VQCMS - XII)
-- Oracle SQL*Plus Master Runner Script (Runs Schema, Seed, PL/SQL, Queries & SPOOL)
-- Usage in Oracle SQL*Plus:
--   SQL> @sql/oracle/vqcms_sqlplus_master.sql
--   (or cd sql/oracle && sqlplus user/pass@db @vqcms_sqlplus_master.sql)
-- Output Spool Generated: vqcms_oracle_spool.lst
-- ==============================================================================

SET ECHO ON
SET DEFINE OFF
SET FEEDBACK ON
SET VERIFY OFF
SET SERVEROUTPUT ON SIZE UNLIMITED
SET LINESIZE 220
SET PAGESIZE 100
SET TRIMSPOOL ON
SET TAB OFF
SET SQLBLANKLINES ON

SPOOL vqcms_oracle_spool.lst

PROMPT ==============================================================================
PROMPT   K J SOMAIYA INSTITUTE OF MANAGEMENT - MCA BATCH 2026-2028
PROMPT   GROUP 12: VENDOR QUALITY & COMPLIANCE MANAGEMENT SYSTEM (VQCMS - XII)
PROMPT   ORACLE SQL*PLUS & PL/SQL EXECUTION SPOOL
PROMPT ==============================================================================

@@01_oracle_schema.sql
@@02_oracle_seed.sql
@@03_oracle_triggers_and_plsql.sql
@@04_oracle_queries_and_viva_tests.sql

PROMPT ==============================================================================
PROMPT   EXECUTION COMPLETE - SPOOL CLOSED cleanly: vqcms_oracle_spool.lst
PROMPT ==============================================================================

SPOOL OFF

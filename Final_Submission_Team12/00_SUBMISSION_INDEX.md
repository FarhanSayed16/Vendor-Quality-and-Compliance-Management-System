# DBMS Team 12 — Final Evaluator & Professor Submission Package
**Project:** Vendor Quality & Compliance Management System (**VQCMS - XII**)  
**Institution:** K J Somaiya Institute of Management, Somaiya Vidyavihar University  
**Program:** Batch MCA 2026–2028 | **Course:** Database Management Systems (DBMS)  

## Quick Share — 2 Final Markdown Files
- [`VQCMS_Team12_Final_Documentation.md`](./VQCMS_Team12_Final_Documentation.md) — Complete system specs, key terms (`₹`), 1NF–BCNF normalization, 16-table data dictionary, 6 triggers, 3 views, 11 indexes, RBAC & scaling.
- [`VQCMS_Team12_SQL_Tests_and_Viva_Guide.md`](./VQCMS_Team12_SQL_Tests_and_Viva_Guide.md) — Automated `verify_project.py` certificate, all 3 view outputs, all 14 SQL queries + executed INR (`₹`) outputs, 14-slide team allocation & Viva Q&A.

## Team 12 Roster
| Roll No | Name | Presentation Slides | Core Module |
| :---: | :--- | :---: | :--- |
| 53 | Thakur Nancy Pramod | Slides 2–3 | Domain Analysis, Plants & Traceability (`Q9, Q10, Q12`) |
| 33 | Parab Aditya Rajaram | Slides 4–5 | 1NF–BCNF Normalization & 16-Table ERD |
| 46 | Shukla Pratik | Slides 6–7 | Physical DDL, CHECK Constraints & PPM Trigger |
| 29 | Myakal Ritesh Ganesh | Slides 8–9 | PPM Breach, Warranty & Debit Memos (`Q1, Q2, Q3, Q8`) |
| 44 | Sayed Farhan Faizan | Slides 10–11 | Release Guard, History Retention & IATF Audit Trail |
| 56 | Unnikrishnan Saijith | Slides 12–13 | Defect Trends, SLA Rescoring & Enterprise Scaling |

## What Is Inside This Package
1. `01_Presentation_Deck.pptx` — Complete 14-slide Somaiya official presentation deck (INR `₹`, 16 tables, 14 queries).
2. `02_VQCMS_Team12_Final_Project_Report.pdf` — Single printable final report combining Requirements, Normalization, 16-Table Data Dictionary, all 4 UML Diagrams, all 14 SQL Queries + Outputs, RBAC & Test Proof.
3. `03_Verification_and_Test_Report.pdf` & `.txt` — Verbatim automated test log from `verify_project.py` (16 tables, 6 triggers, 3 views, 14 queries, 4 Viva trigger guards).
4. `UML_Diagrams/` — PlantUML source `.puml` files plus rendered vector `.svg` and high-res `.png` images (`01_entity_relationship`, `02_system_architecture`, `03_quarantine_state_machine`, `04_penalty_enforcement_sequence`).
5. `SQL_and_Database/` — `schema.sql`, `seed_data.sql`, `queries.sql`, verified `vqcms.db`, and `verify_project.py`.
6. `Documentation_Markdown/` — Original Problem Statement scan + Markdown documentation & speaker guides.

## Live Demo & Verification Commands (From Repository Root)
- Run automated DB & trigger test suite: `python verify_project.py`
- Launch Next.js Live Operations App: `cd frontend && npm run dev` (or offline fallback: `python server.py`)

## Oracle SQL*Plus, Lab Word Manual & Spool Files
- `04_VQCMS_Team12_SQLPlus_and_Lab_Manual.docx` — Complete Word document containing Team 12 roster, Oracle 19c/21c SQL*Plus queries, PL/SQL package (`PKG_VENDOR_QUALITY` + Explicit Cursor), Viva test results, DDL, and spool transcript.
- `05_vqcms_sqlite_execution_spool.lst` — Live executed CLI spool log (`.echo on`, 3 views, 14 queries, 4 Viva trigger/constraint proofs).
- `SQL_and_Database/oracle/` — Runnable Oracle SQL*Plus scripts (`vqcms_sqlplus_master.sql`, `01_oracle_schema.sql` .. `04_oracle_queries_and_viva_tests.sql`) that generate `vqcms_oracle_spool.lst` via `SQL> @vqcms_sqlplus_master.sql`.

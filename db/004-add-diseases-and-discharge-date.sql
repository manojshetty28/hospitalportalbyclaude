-- Hospital Portal: diseases as a list, discharge date, bill limit and generated
-- card numbers (GitHub issue 11).
-- Run after 003-add-bed-count.sql. All values are synthetic.
-- The whole script is one transaction: it either applies fully or not at all.

BEGIN;

-- 1. The list of diseases.
CREATE TABLE diseases_info_tbl (
    disease_id   integer GENERATED ALWAYS AS IDENTITY,
    disease_name text    NOT NULL,
    CONSTRAINT pk_diseases_info_tbl PRIMARY KEY (disease_id),
    CONSTRAINT uq_diseases_info_tbl_disease_name UNIQUE (disease_name),
    CONSTRAINT ck_diseases_info_tbl_disease_name
        CHECK (char_length(disease_name) BETWEEN 1 AND 100)
);

INSERT INTO diseases_info_tbl (disease_name)
VALUES ('Appendicitis'), ('Dengue fever'), ('Pneumonia'), ('Typhoid');

-- 2. Link table: one row per in-patient and disease pair.
CREATE TABLE inpatient_diseases_info_tbl (
    inpatient_id integer NOT NULL,
    disease_id   integer NOT NULL,
    CONSTRAINT pk_inpatient_diseases_info_tbl PRIMARY KEY (inpatient_id, disease_id),
    CONSTRAINT fk_inpatient_diseases_info_tbl_inpatient_id
        FOREIGN KEY (inpatient_id) REFERENCES inpatients_info_tbl (inpatient_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_inpatient_diseases_info_tbl_disease_id
        FOREIGN KEY (disease_id) REFERENCES diseases_info_tbl (disease_id)
);

-- The primary key already indexes inpatient_id; this covers the other foreign key.
CREATE INDEX idx_inpatient_diseases_info_tbl_disease_id
    ON inpatient_diseases_info_tbl (disease_id);

-- 3. Move each in-patient's disease into the link table.
-- Two diseases are no longer in the list, so their patients are reassigned first.
INSERT INTO inpatient_diseases_info_tbl (inpatient_id, disease_id)
SELECT i.inpatient_id, d.disease_id
  FROM inpatients_info_tbl AS i
  JOIN diseases_info_tbl AS d
    ON d.disease_name IN ('Pneumonia', 'Typhoid')
 WHERE i.card_number = 'PC-1005'
   AND i.disease_name = 'Fractured femur';

INSERT INTO inpatient_diseases_info_tbl (inpatient_id, disease_id)
SELECT i.inpatient_id, d.disease_id
  FROM inpatients_info_tbl AS i
  JOIN diseases_info_tbl AS d
    ON d.disease_name = 'Dengue fever'
 WHERE i.card_number = 'PC-1006'
   AND i.disease_name = 'Kidney stones';

INSERT INTO inpatient_diseases_info_tbl (inpatient_id, disease_id)
SELECT i.inpatient_id, d.disease_id
  FROM inpatients_info_tbl AS i
  JOIN diseases_info_tbl AS d
    ON d.disease_name = i.disease_name;

-- Stop if any in-patient is left without a disease.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
          FROM inpatients_info_tbl AS i
         WHERE NOT EXISTS (
                   SELECT 1
                     FROM inpatient_diseases_info_tbl AS l
                    WHERE l.inpatient_id = i.inpatient_id
               )
    ) THEN
        RAISE EXCEPTION 'An in-patient has a disease that is not in diseases_info_tbl';
    END IF;
END
$$;

ALTER TABLE inpatients_info_tbl
    DROP COLUMN disease_name;

-- 4. Bill amount limit of 9999.99 for every in-patient.
UPDATE inpatients_info_tbl AS i
   SET current_bill_amount = v.current_bill_amount
  FROM (VALUES
           ('PC-1001', 4250.00),
           ('PC-1002', 1820.00),
           ('PC-1003', 7690.00),
           ('PC-1004', 3175.00),
           ('PC-1005', 9430.00),
           ('PC-1006', 5800.00)
       ) AS v (card_number, current_bill_amount)
 WHERE i.card_number = v.card_number;

ALTER TABLE inpatients_info_tbl
    DROP CONSTRAINT ck_inpatients_info_tbl_current_bill_amount,
    ADD CONSTRAINT ck_inpatients_info_tbl_current_bill_amount
        CHECK (current_bill_amount BETWEEN 0 AND 9999.99);

-- 5. Discharge date (not set by any page yet) and patient name length.
ALTER TABLE inpatients_info_tbl
    ADD COLUMN discharge_date date,
    ADD CONSTRAINT ck_inpatients_info_tbl_discharge_date
        CHECK (discharge_date >= admission_date),
    ADD CONSTRAINT ck_inpatients_info_tbl_patient_name
        CHECK (char_length(patient_name) BETWEEN 1 AND 100);

-- 6. Card numbers of new in-patients are generated: PC-1007, PC-1008, ...
CREATE SEQUENCE seq_inpatients_info_tbl_card_number
    AS integer
    START WITH 1007
    OWNED BY inpatients_info_tbl.card_number;

ALTER TABLE inpatients_info_tbl
    ALTER COLUMN card_number
    SET DEFAULT 'PC-' || nextval('seq_inpatients_info_tbl_card_number');

-- 7. Row-level security with no policies, as on the other tables.
ALTER TABLE diseases_info_tbl ENABLE ROW LEVEL SECURITY;
ALTER TABLE inpatient_diseases_info_tbl ENABLE ROW LEVEL SECURITY;

COMMIT;

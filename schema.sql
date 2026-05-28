
USE bpmn_dev;

-- ── Main innovations table ──
CREATE TABLE IF NOT EXISTS tbl_innovations (
  n_id                 INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  s_module_type        ENUM('material','functional','aesthetic','others') NOT NULL,
  s_team_member        VARCHAR(255)  NOT NULL,
  s_innovation_details TEXT          NOT NULL,
  s_comments           TEXT          DEFAULT NULL,
  s_company_name       VARCHAR(255)  NOT NULL,
  s_country            VARCHAR(255)  NOT NULL,
  s_location           VARCHAR(255)  NOT NULL,
  s_links              TEXT          DEFAULT NULL,
  d_created_at         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  d_updated_at         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  s_created_by         VARCHAR(255)  NOT NULL,

  PRIMARY KEY (n_id),
  INDEX idx_module  (s_module_type),
  INDEX idx_country (s_country),
  INDEX idx_created (d_created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Innovation files table ──
CREATE TABLE IF NOT EXISTS tbl_innovations_files (
  n_file_id    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  n_id         INT UNSIGNED  NOT NULL,
  s_file_path  VARCHAR(500)  NOT NULL,
  d_created_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  d_updated_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  s_created_by VARCHAR(255)  NOT NULL,

  PRIMARY KEY (n_file_id),
  INDEX idx_file_innovation (n_id),
  CONSTRAINT fk_files_innovation
    FOREIGN KEY (n_id) REFERENCES tbl_innovations(n_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Innovation contacts table (multiple per innovation) ──
CREATE TABLE IF NOT EXISTS tbl_innovation_contact_window (
  n_cont_id    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  n_id         INT UNSIGNED  NOT NULL,
  s_contact_name VARCHAR(255) NOT NULL,
  s_phone      VARCHAR(50)   DEFAULT NULL,
  s_email      VARCHAR(255)  NOT NULL,
  d_created_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  d_updated_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  s_created_by VARCHAR(255)  NOT NULL,

  PRIMARY KEY (n_cont_id),
  INDEX idx_cont_innovation (n_id),
  CONSTRAINT fk_contacts_innovation
    FOREIGN KEY (n_id) REFERENCES tbl_innovations(n_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SELECT 'Schema created successfully!' AS status;
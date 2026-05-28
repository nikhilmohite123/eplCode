// controllers/innovationController.js
const db   = require('../config/db');
const path = require('path');
const fs   = require('fs');

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════

async function getFiles(conn, nId) {
  const [rows] = await conn.execute(
    `SELECT n_file_id, s_file_path
       FROM tbl_innovations_files
      WHERE n_id = ?
      ORDER BY n_file_id ASC`,
    [nId]
  );
  return rows;
}

async function getContacts(conn, nId) {
  const [rows] = await conn.execute(
    `SELECT n_cont_id, s_contact_name, s_phone, s_email
       FROM tbl_innovation_contact_window
      WHERE n_id = ?
      ORDER BY n_cont_id ASC`,
    [nId]
  );
  return rows;
}

async function attachRelated(rows) {
  if (!rows.length) return rows;
  const ids          = rows.map(r => r.n_id);
  const placeholders = ids.map(() => '?').join(',');

  const [fileRows] = await db.execute(
    `SELECT n_file_id, n_id, s_file_path
       FROM tbl_innovations_files
      WHERE n_id IN (${placeholders})
      ORDER BY n_file_id ASC`,
    ids
  );
  const [contRows] = await db.execute(
    `SELECT n_cont_id, n_id, s_contact_name, s_phone, s_email
       FROM tbl_innovation_contact_window
      WHERE n_id IN (${placeholders})
      ORDER BY n_cont_id ASC`,
    ids
  );

  const fileMap = {}, contMap = {};
  fileRows.forEach(f => { (fileMap[f.n_id] = fileMap[f.n_id] || []).push({ n_file_id: f.n_file_id, s_file_path: f.s_file_path }); });
  contRows.forEach(c => { (contMap[c.n_id] = contMap[c.n_id] || []).push({ n_cont_id: c.n_cont_id, s_contact_name: c.s_contact_name, s_phone: c.s_phone, s_email: c.s_email }); });

  return rows.map(r => ({ ...r, files: fileMap[r.n_id] || [], contacts: contMap[r.n_id] || [] }));
}

function deleteFileFromDisk(filePath) {
  const full = path.join(__dirname, '../public', filePath);
  if (fs.existsSync(full)) { try { fs.unlinkSync(full); } catch (e) {} }
}

function parseContacts(raw) {
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

// ═══════════════════════════════════════════════════════════
// USER DETAIL   GET /api/innovations/userdetail
// Header: x-uid  OR  Query: ?uid=
// SELECT a.*, b.* FROM tbl_employee a
//   JOIN tbl_location_master b ON b.S_LOCATION = a.S_LOCATION
//  WHERE a.S_EMP_NAME = ?
// ═══════════════════════════════════════════════════════════
exports.userDetail = async (req, res) => {
  try {
    const uid = req.headers['x-uid'] || req.query.uid || '';
    if (!uid) return res.status(400).json({ success: false, message: 'uid is required.' });

    const [rows] = await db.execute(
      `SELECT a.*, b.*
         FROM tbl_employee a
         JOIN tbl_location_master b ON b.S_LOCATION = a.S_LOCATION
        WHERE a.S_EMP_NAME = ?
        LIMIT 1`,
      [uid]
    );
// fordummy 
    if (!rows.length)
      return res.status(200).json({
      success: true,
      data: {
        s_emp_name: "apeksha",
        s_country:  "India",
        s_location: "mumbai",
      }
    });
      // return res.status(200).json({ success: false, message: 'User not found.' });

    const d = rows[0];
    return res.status(200).json({
      success: true,
      data: {
        s_emp_name: d.S_EMP_NAME || d.s_emp_name || uid,
        s_country:  d.S_COUNTRY  || d.s_country  || '',
        s_location: d.S_LOCATION || d.s_location  || ''
      }
    });
  } catch (err) {
    console.error('userDetail error:', err);
    return res.status(500).json({ success: false, message: 'Database error.' });
  }
};

// ═══════════════════════════════════════════════════════════
// CREATE   POST /api/innovations
// ═══════════════════════════════════════════════════════════
exports.create = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const uid = (req.body.s_created_by || 'anonymous').trim();

    const {
      s_module_type, s_team_member, s_innovation_details,
      s_comments, s_company_name, s_country, s_location, s_links,
      contacts
    } = req.body;

    const required = { s_module_type, s_team_member, s_innovation_details, s_company_name, s_country, s_location };
    for (const [key, val] of Object.entries(required)) {
      if (!val || !String(val).trim()) {
        await conn.rollback(); conn.release();
        return res.status(400).json({ success: false, message: `Field "${key}" is required.` });
      }
    }

    const contactList = parseContacts(contacts);
    if (!contactList.length) {
      await conn.rollback(); conn.release();
      return res.status(400).json({ success: false, message: 'At least one contact is required.' });
    }

    const [result] = await conn.execute(
      `INSERT INTO tbl_innovations
         (s_module_type, s_team_member, s_innovation_details, s_comments,
          s_company_name, s_country, s_location, s_links, s_created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        s_module_type.trim(), s_team_member.trim(), s_innovation_details.trim(),
        (s_comments || '').trim(), s_company_name.trim(), s_country.trim(),
        s_location.trim(), (s_links || '').trim(), uid
      ]
    );
    const newId = result.insertId;

    for (const file of (req.files || [])) {
      await conn.execute(
        `INSERT INTO tbl_innovations_files (n_id, s_file_path, s_created_by) VALUES (?, ?, ?)`,
        [newId, '/uploads/' + file.filename, uid]
      );
    }

    for (const c of contactList) {
      if (!c.s_contact_name || !c.s_email) continue;
      await conn.execute(
        `INSERT INTO tbl_innovation_contact_window
           (n_id, s_contact_name, s_phone, s_email, s_created_by)
         VALUES (?, ?, ?, ?, ?)`,
        [newId, c.s_contact_name.trim(), (c.s_phone || '').trim(), c.s_email.trim(), uid]
      );
    }

    await conn.commit(); conn.release();
    return res.status(201).json({ success: true, message: 'Innovation submitted successfully.', n_id: newId });

  } catch (err) {
    await conn.rollback(); conn.release();
    console.error('Create error:', err);
    return res.status(500).json({ success: false, message: 'Database error. Please try again.' });
  }
};

// ═══════════════════════════════════════════════════════════
// LIST   GET /api/innovations
// ═══════════════════════════════════════════════════════════
exports.list = async (req, res) => {
  try {
    const { s_module_type, s_country } = req.query;
    // Inline LIMIT/OFFSET as integers — avoids mysql2 ER_WRONG_ARGUMENTS on LIMIT placeholders
    const limit  = Math.max(1, parseInt(req.query.limit  || '100', 10));
    const offset = Math.max(0, parseInt(req.query.offset || '0',   10));

    let query  = 'SELECT * FROM tbl_innovations';
    let cQuery = 'SELECT COUNT(*) AS total FROM tbl_innovations';
    const params = [], cParams = [], conds = [];

    if (s_module_type) { conds.push('s_module_type = ?'); params.push(s_module_type); cParams.push(s_module_type); }
    if (s_country)     { conds.push('s_country = ?');     params.push(s_country);     cParams.push(s_country); }
    if (conds.length)  { const w = ' WHERE ' + conds.join(' AND '); query += w; cQuery += w; }

    query += ` ORDER BY d_created_at DESC LIMIT ${limit} OFFSET ${offset}`;

    const [rows]        = await db.execute(query, params);
    const [[{ total }]] = await db.execute(cQuery, cParams);
    const data          = await attachRelated(rows);
    return res.json({ success: true, data, total: parseInt(total) });

  } catch (err) {
    console.error('List error:', err);
    return res.status(500).json({ success: false, message: 'Database error.' });
  }
};

// ═══════════════════════════════════════════════════════════
// GET BY ID   GET /api/innovations/:id
// ═══════════════════════════════════════════════════════════
exports.getById = async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM tbl_innovations WHERE n_id = ?',
      [req.params.id]
    );
    if (!rows.length)
      return res.status(404).json({ success: false, message: 'Not found.' });

    const [data] = await attachRelated(rows);
    return res.json({ success: true, data });
  } catch (err) {
    console.error('GetById error:', err);
    return res.status(500).json({ success: false, message: 'Database error.' });
  }
};

// ═══════════════════════════════════════════════════════════
// UPDATE   PUT /api/innovations/:id
// ═══════════════════════════════════════════════════════════
exports.update = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const id  = req.params.id;
    const uid = (req.body.s_created_by || 'anonymous').trim();

    const [existing] = await conn.execute(
      'SELECT n_id FROM tbl_innovations WHERE n_id = ?', [id]
    );
    if (!existing.length) {
      await conn.rollback(); conn.release();
      return res.status(404).json({ success: false, message: 'Not found.' });
    }

    const { s_team_member, s_innovation_details, s_comments, s_company_name,
            s_country, s_location, s_links,
            remove_file_ids, remove_contact_ids, contacts } = req.body;

    // ── delete specific files ──
    if (remove_file_ids) {
      for (const fid of remove_file_ids.split(',').map(s => parseInt(s.trim())).filter(Boolean)) {
        const [fr] = await conn.execute(
          'SELECT s_file_path FROM tbl_innovations_files WHERE n_file_id = ? AND n_id = ?',
          [fid, id]
        );
        if (fr.length) {
          deleteFileFromDisk(fr[0].s_file_path);
          await conn.execute('DELETE FROM tbl_innovations_files WHERE n_file_id = ?', [fid]);
        }
      }
    }

    // ── insert new uploaded files ──
    for (const file of (req.files || [])) {
      await conn.execute(
        `INSERT INTO tbl_innovations_files (n_id, s_file_path, s_created_by) VALUES (?, ?, ?)`,
        [id, '/uploads/' + file.filename, uid]
      );
    }

    // ── handle contacts ──
    if (contacts !== undefined) {
      const contactList = parseContacts(contacts);

      if (remove_contact_ids) {
        for (const cid of remove_contact_ids.split(',').map(s => parseInt(s.trim())).filter(Boolean)) {
          await conn.execute(
            'DELETE FROM tbl_innovation_contact_window WHERE n_cont_id = ? AND n_id = ?',
            [cid, id]
          );
        }
      }

      for (const c of contactList) {
        if (!c.s_contact_name || !c.s_email) continue;
        if (c.n_cont_id) {
          await conn.execute(
            `UPDATE tbl_innovation_contact_window
                SET s_contact_name = ?, s_phone = ?, s_email = ?
              WHERE n_cont_id = ? AND n_id = ?`,
            [c.s_contact_name.trim(), (c.s_phone || '').trim(), c.s_email.trim(), c.n_cont_id, id]
          );
        } else {
          await conn.execute(
            `INSERT INTO tbl_innovation_contact_window
               (n_id, s_contact_name, s_phone, s_email, s_created_by)
             VALUES (?, ?, ?, ?, ?)`,
            [id, c.s_contact_name.trim(), (c.s_phone || '').trim(), c.s_email.trim(), uid]
          );
        }
      }
    }

    // ── update main fields ──
    const sets = [], vals = [];
    const f = (col, val) => { if (val !== undefined) { sets.push(`${col} = ?`); vals.push(String(val).trim()); } };
    f('s_team_member',        s_team_member);
    f('s_innovation_details', s_innovation_details);
    f('s_comments',           s_comments !== undefined ? (s_comments || '') : undefined);
    f('s_company_name',       s_company_name);
    f('s_country',            s_country);
    f('s_location',           s_location);
    f('s_links',              s_links !== undefined ? (s_links || '') : undefined);

    if (sets.length) {
      vals.push(id);
      await conn.execute(`UPDATE tbl_innovations SET ${sets.join(', ')} WHERE n_id = ?`, vals);
    }

    await conn.commit(); conn.release();

    const [updated] = await db.execute('SELECT * FROM tbl_innovations WHERE n_id = ?', [id]);
    const [data]    = await attachRelated(updated);
    return res.json({ success: true, message: 'Innovation updated successfully.', data });

  } catch (err) {
    await conn.rollback(); conn.release();
    console.error('Update error:', err);
    return res.status(500).json({ success: false, message: 'Database error. Please try again.' });
  }
};

// ═══════════════════════════════════════════════════════════
// DELETE   DELETE /api/innovations/:id
// ═══════════════════════════════════════════════════════════
exports.remove = async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT n_id FROM tbl_innovations WHERE n_id = ?', [req.params.id]
    );
    if (!rows.length)
      return res.status(404).json({ success: false, message: 'Not found.' });

    const conn  = await db.getConnection();
    const files = await getFiles(conn, req.params.id);
    conn.release();
    files.forEach(f => deleteFileFromDisk(f.s_file_path));

    await db.execute('DELETE FROM tbl_innovations WHERE n_id = ?', [req.params.id]);
    return res.json({ success: true, message: 'Innovation deleted.' });

  } catch (err) {
    console.error('Delete error:', err);
    return res.status(500).json({ success: false, message: 'Database error.' });
  }
};
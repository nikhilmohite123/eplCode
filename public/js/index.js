// index.js — Landing + Table + Edit/Delete
 
const MODULE_LABELS = {
    material: { label: 'Material', title: 'Material Innovation Ideas' },
    functional: { label: 'Functional', title: 'Functional Innovation Ideas' },
    aesthetic: { label: 'Aesthetic', title: 'Aesthetic Innovation Ideas' },
    others: { label: 'Others', title: 'Other Innovation Ideas' }
};
 
// Country code map for reference number
const COUNTRY_CODE = { China: 'CN', India: 'IN', US: 'AM' };
 
let currentModule = null;
let allRows = [];
let deleteTargetId = null;
let editNewFiles = [];
let editRemovedFileIds = [];
let editContacts = [];
 
// ════════════════════════════════════════
// USER PROFILE  — loaded once on page load
// Stored globally so form.html can reuse
// ════════════════════════════════════════
window._userProfile = null;   // set after API / dummy load
 
function loadUserProfile() {
    const uid = localStorage.getItem('uid') || '';
 
    // ── DUMMY DATA (used when uid not in localStorage or during development)
    // TODO: comment out the dummy block and uncomment the API call below
    //       once /api/innovations/userdetail is ready
    const DUMMY = {
        s_emp_name: 'Apeksha',
        s_country: 'India',
        s_location: 'Mumbai'
    };
 
    if (!uid) {
        // No uid in localStorage — use dummy
        applyUserProfile(DUMMY, '');
        return;
    }
 
    // ── REAL API CALL (uncomment when backend is ready)
    $.ajax({
      url: '/api/innovations/userdetail',
      type: 'GET',
      headers: { 'x-uid': uid },
      success: function (res) {
        if (res && res.success && res.data) {
          applyUserProfile(res.data, uid);
        } else {
          applyUserProfile(DUMMY, uid);
        }
      },
      error: function () {
        applyUserProfile(DUMMY, uid);
      }
    });
 
    // ── DUMMY FALLBACK (remove this line when using real API above)
    applyUserProfile(DUMMY, uid);
}
 
function applyUserProfile(data, uid) {
    window._userProfile = data;
 
    const name = data.s_emp_name || uid || 'User';
    const country = data.s_country || '';
    const location = data.s_location || '';
    const initials = name.substring(0, 2).toUpperCase();
 
    // Circles
    $('#avatarCircle').text(initials);
    $('#avatarDdCircle').text(initials);
 
    // Inline beside circle
    $('#avatarInlineName').text(name);
    $('#avatarInlineLoc').text(location ? location + (country ? ', ' + country : '') : country);
 
    // Dropdown details
    $('#avatarDdName').text(name);
    $('#avatarDdUid').text(uid ? 'UID: ' + uid : '');
    $('#avatarDdCountry').text(country || '—');
    $('#avatarDdLocation').text(location || '—');
 
    // Toggle dropdown on click
    $('#avatarWrap').off('click').on('click', function (e) {
        e.stopPropagation();
        $('#avatarDropdown').toggleClass('open');
    });
    $(document).off('click.avatar').on('click.avatar', function () {
        $('#avatarDropdown').removeClass('open');
    });
}
 
// Init on page load
loadUserProfile();
 
// ════════════════════════════════════════
// REFERENCE NUMBER  M + YYYY + CC + id
// M2026CN0001
// ════════════════════════════════════════
function buildRefNo(row) {
    const year = row.d_created_at ? new Date(row.d_created_at).getFullYear() : new Date().getFullYear();
    const cc = COUNTRY_CODE[row.s_country] || 'XX';
    const padId = String(row.n_id || 0).padStart(4, '0');
    return `M${year}${cc}${padId}`;
}
 
// ════════════════════════════════════════
// VIEW SWITCHERS
// ════════════════════════════════════════
function openModule(module) {
    currentModule = module;
    const cfg = MODULE_LABELS[module];
    $('#landingView').hide();
    $('#tableView').show();
    $('#tableLoading').show();
    $('#tableEmpty').hide();
    $('#tableBody').empty();
 
    $('#headerNav').html(`
    <div class="breadcrumb">
      <a class="bc-home" onclick="goHome()">Home</a>
      <span class="bc-sep">›</span>
      <span class="bc-current">${esc(cfg.label)}</span>
    </div>`);
    $('#addEntryBtn').show();
    $('#tablePill').text(cfg.label);
    $('#tableTitle').text(cfg.title);
    // reset filters
    $('#filterCountry').val('');
    $('#filterLocation').html('<option value="">All Locations</option>');
    fetchTableData(module);
}
 
function goHome() {
    currentModule = null;
    $('#tableView').hide();
    $('#landingView').show();
    $('#headerNav').html('<span class="header-tagline">Innovation Submission Portal</span>');
    $('#addEntryBtn').hide();
    $('#tableSearch').val('');
}
 
$('#logoHome').on('click', goHome);
 
// ════════════════════════════════════════
// FETCH & RENDER
// ════════════════════════════════════════
function fetchTableData(module) {
    $.ajax({
        url: '/api/innovations?s_module_type=' + module,
        type: 'GET',
        success: function (res) {
            $('#tableLoading').hide();
            allRows = (res && res.success) ? (res.data || []) : [];
            renderTable(allRows);
        },
        error: function () { $('#tableLoading').hide(); allRows = []; renderTable([]); }
    });
}
 
function renderTable(rows) {
    const tbody = $('#tableBody');
    tbody.empty();
    $('#recordCount').text(rows.length + (rows.length === 1 ? ' entry' : ' entries'));
    if (!rows.length) { $('#tableEmpty').show(); return; }
    $('#tableEmpty').hide();
 
    rows.forEach(function (row, idx) {
        const files = Array.isArray(row.files) ? row.files : [];
        const contacts = Array.isArray(row.contacts) ? row.contacts : [];
        const date = row.d_created_at
            ? new Date(row.d_created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            : '—';
 
        const refNo = buildRefNo(row);
 
        // Images — thumbnails
        const imagesHtml = files.length
            ? files.map(f =>
                `<img class="cell-img-thumb" src="${esc(f.s_file_path)}" alt="img"
               onclick="openLightbox('${esc(f.s_file_path)}')" />`
            ).join('')
            : '<span class="cell-no-img">—</span>';
 
        // Contacts — stacked within 3 sub-cells (rendered as multi-value cells)
        const nameHtml = contacts.length ? contacts.map(c => `<div class="sub-cell-val">${esc(c.s_contact_name)}</div>`).join('') : '—';
        const emailHtml = contacts.length ? contacts.map(c => `<div class="sub-cell-val"><a href="mailto:${esc(c.s_email)}">${esc(c.s_email)}</a></div>`).join('') : '—';
        const phoneHtml = contacts.length ? contacts.map(c => `<div class="sub-cell-val">${esc(c.s_phone || '—')}</div>`).join('') : '—';
 
        const linkHtml = row.s_links
            ? `<a href="${esc(row.s_links)}" target="_blank" rel="noopener" class="cell-truncate" style="max-width:120px;display:block;">${esc(row.s_links)}</a>`
            : '—';
 
        tbody.append(`<tr>
      <td><span class="cell-ref">${esc(refNo)}</span></td>
      <td><span class="cell-truncate">${esc(row.s_team_member)}</span></td>
      <td><span class="cell-truncate" title="${esc(row.s_innovation_details)}">${esc(row.s_innovation_details)}</span></td>
      <td class="col-images-cell"><div class="cell-images">${imagesHtml}</div></td>
      <td><span class="cell-truncate" title="${esc(row.s_comments)}">${esc(row.s_comments) || '—'}</span></td>
      <td><span class="cell-truncate">${esc(row.s_company_name)}</span></td>
      <td><span class="country-badge">${esc(row.s_country)}</span></td>
      <td><span class="cell-truncate">${esc(row.s_location)}</span></td>
      <td class="sub-cell">${nameHtml}</td>
      <td class="sub-cell">${emailHtml}</td>
      <td class="sub-cell">${phoneHtml}</td>
      <td class="cell-link">${linkHtml}</td>
      <td class="cell-date">${date}</td>
      <td>
        <div class="action-btns">
          <button class="btn-edit" onclick="openEditModal(${row.n_id})">Edit</button>
          <button class="btn-del"  onclick="confirmDelete(${row.n_id})">Delete</button>
        </div>
      </td>
    </tr>`);
    });
}
 
// ════════════════════════════════════════
// SEARCH + FILTER
// ════════════════════════════════════════
function onFilterCountryChange() {
    const country = $('#filterCountry').val();
    const locSel = $('#filterLocation');
    locSel.html('<option value="">All Locations</option>');
    if (country && window.LOCATIONS && window.LOCATIONS[country]) {
        window.LOCATIONS[country].forEach(function (loc) {
            locSel.append(`<option value="${esc(loc)}">${esc(loc)}</option>`);
        });
    }
    filterTable();
}
 
function filterTable() {
 
    const q = $('#tableSearch').val().toLowerCase().trim();
 
    const country =
        ($('#filterCountry').val() || '')
            .toUpperCase()
            .trim();
 
    const loc =
        ($('#filterLocation').val() || '')
            .toUpperCase()
            .trim();
 
    const filtered = allRows.filter(function (r) {
 
        const rowCountry =
            (r.s_country || '')
                .toUpperCase()
                .trim();
 
        const rowLocation =
            (r.s_location || '')
                .toUpperCase()
                .trim();
 
        // COUNTRY FILTER
        if (country && rowCountry !== country) {
            return false;
        }
 
        // LOCATION FILTER
        if (loc && rowLocation !== loc) {
            return false;
        }
 
        // SEARCH FILTER
        if (q) {
 
            const contactStr = (r.contacts || [])
                .map(c =>
                    [
                        c.s_contact_name,
                        c.s_email,
                        c.s_phone
                    ]
                        .filter(Boolean)
                        .join(' ')
                )
                .join(' ');
 
            const haystack = [
                r.s_team_member,
                r.s_innovation_details,
                r.s_company_name,
                r.s_country,
                r.s_location,
                r.s_comments,
                r.s_links,
                contactStr
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
 
            if (!haystack.includes(q)) {
                return false;
            }
        }
 
        return true;
    });
 
    console.log('FILTERED:', filtered);
 
    renderTable(filtered);
}
function openAddEntry() {
    if (currentModule) window.location.href = 'form.html?module=' + currentModule;
 
    // if (currentModule) window.location.href = '/idea_hub_form?module=' + currentModule;
}
 
// ════════════════════════════════════════
// EDIT MODAL
// ════════════════════════════════════════
function openEditModal(id) {
    editNewFiles = []; editRemovedFileIds = []; editContacts = [];
    $('#editPreviewGrid').empty();
    $('#editRemoveFileIds').val('');
    $('#editErrorBanner').hide();
    $('#editForm')[0].reset();
    $('#editContactRows').empty();
 
    $.ajax({
        url: '/api/innovations/' + id,
        type: 'GET',
        success: function (res) {
            if (!res || !res.success) { showToast('Failed to load entry.', 'error'); return; }
            const d = res.data;
            const cfg = MODULE_LABELS[d.s_module_type] || { label: d.s_module_type };
 
            $('#editModalBadge').text(cfg.label);
            $('#editId').val(d.n_id);
            $('#editTeamMember').val(d.s_team_member);
            $('#editInnovationDetails').val(d.s_innovation_details);
            $('#editComments').val(d.s_comments || '');
            $('#editCompanyName').val(d.s_company_name);
            $('#editLinks').val(d.s_links || '');
            $('#editCountry').val(d.s_country);
            populateEditLocations(d.s_country, d.s_location);
 
            // Files
            const grid = $('#existingImagesGrid').empty();
            const files = Array.isArray(d.files) ? d.files : [];
            if (files.length) {
                $('#existingImagesGroup').show();
                files.forEach(function (f) {
                    grid.append(`
            <div class="existing-img-item" id="fid-${f.n_file_id}">
              <img src="${esc(f.s_file_path)}" alt="img" onclick="openLightbox('${esc(f.s_file_path)}')" />
              <button type="button" class="remove-existing" onclick="toggleRemoveFile(${f.n_file_id})" title="Remove">×</button>
            </div>`);
                });
            } else {
                $('#existingImagesGroup').hide();
            }
 
            // Contacts
            editContacts = (Array.isArray(d.contacts) ? d.contacts : [])
                .map(c => ({ ...c, _removed: false }));
            if (!editContacts.length)
                editContacts.push({ n_cont_id: null, s_contact_name: '', s_phone: '', s_email: '', _removed: false });
            renderEditContacts();
 
            $('#editModal').show();
        },
        error: function () { showToast('Failed to load entry.', 'error'); }
    });
}
 
function closeEditModal() {
    $('#editModal').hide();
    editNewFiles = []; editRemovedFileIds = []; editContacts = [];
}
 
$('#editCountry').on('change', function () { populateEditLocations(this.value, ''); });
 
function populateEditLocations(country, selected) {
    const locs = (window.LOCATIONS && window.LOCATIONS[country]) || [];
    const sel = $('#editLocation').empty().prop('disabled', !locs.length);
    if (!locs.length) { sel.append('<option value="">Select country first</option>'); return; }
    sel.append('<option value="">Select location</option>');
    locs.forEach(function (loc) {
        sel.append(`<option value="${esc(loc)}" ${loc === selected ? 'selected' : ''}>${esc(loc)}</option>`);
    });
}
 
function renderEditContacts() {
    const container = $('#editContactRows').empty();
    const visible = editContacts.filter(c => !c._removed);
    editContacts.forEach(function (c, i) {
        if (c._removed) return;
        const visIdx = visible.indexOf(c) + 1;
        container.append(`
      <div class="contact-card" data-idx="${i}">
        <div class="contact-card-header">
          <span class="contact-card-label">Contact ${visIdx}</span>
          ${visible.length > 1 ? `<button type="button" class="contact-remove-btn" onclick="removeEditContact(${i})">×</button>` : ''}
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Name <span class="required">*</span></label>
            <input type="text" class="ec-name" placeholder="Full name" value="${esc(c.s_contact_name)}"
                   oninput="updateEditContact(${i},'s_contact_name',this.value)" />
          </div>
          <div class="form-group">
            <label>Phone <span class="required">*</span>
              <span class="field-hint">10 digits</span>
            </label>
            <input type="tel" class="ec-phone" placeholder="9876543210" maxlength="10"
                   value="${esc(c.s_phone || '')}"
                   oninput="editPhoneValidate(this,${i})" />
            <span class="field-error" style="display:none;">Must be 10 digits.</span>
          </div>
        </div>
        <div class="form-group">
          <label>Email <span class="required">*</span></label>
          <input type="email" class="ec-email" placeholder="contact@company.com" value="${esc(c.s_email)}"
                 oninput="editEmailValidate(this,${i})" />
          <span class="field-error" style="display:none;">Enter a valid email.</span>
        </div>
      </div>`);
    });
}
 
function addEditContact() {
    editContacts.push({ n_cont_id: null, s_contact_name: '', s_phone: '', s_email: '', _removed: false });
    renderEditContacts();
}
function removeEditContact(idx) {
    if (editContacts.filter(c => !c._removed).length <= 1) return;
    editContacts[idx]._removed = true;
    renderEditContacts();
}
function updateEditContact(idx, field, value) { if (editContacts[idx]) editContacts[idx][field] = value; }
 
function editPhoneValidate(el, idx) {
    el.value = el.value.replace(/\D/g, '').slice(0, 10);
    updateEditContact(idx, 's_phone', el.value);
    const errEl = el.closest('.form-group').querySelector('.field-error');
    if (errEl) {
        if (el.value.length > 0 && el.value.length < 10) { errEl.style.display = 'block'; el.style.borderColor = '#dc2626'; }
        else { errEl.style.display = 'none'; el.style.borderColor = ''; }
    }
}
function editEmailValidate(el, idx) {
    updateEditContact(idx, 's_email', el.value);
    const errEl = el.closest('.form-group').querySelector('.field-error');
    if (!errEl) return;
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value);
    if (el.value && !valid) { errEl.style.display = 'block'; el.style.borderColor = '#dc2626'; }
    else { errEl.style.display = 'none'; el.style.borderColor = ''; }
}
 
function toggleRemoveFile(fileId) {
    const el = $('#fid-' + fileId);
    if (editRemovedFileIds.includes(fileId)) {
        editRemovedFileIds = editRemovedFileIds.filter(x => x !== fileId);
        el.removeClass('marked-remove');
    } else {
        editRemovedFileIds.push(fileId);
        el.addClass('marked-remove');
    }
    $('#editRemoveFileIds').val(editRemovedFileIds.join(','));
}
 
$('#editImageInput').on('change', function () {
    Array.from(this.files).forEach(function (file) {
        if (!editNewFiles.find(f => f.name === file.name && f.size === file.size)) {
            editNewFiles.push(file);
            const reader = new FileReader();
            reader.onload = function (e) {
                const item = $(`<div class="preview-item"><img src="${e.target.result}" /><button type="button" class="preview-remove">×</button></div>`);
                item.find('.preview-remove').on('click', function () { editNewFiles = editNewFiles.filter(f => !(f.name === file.name && f.size === file.size)); item.remove(); });
                $('#editPreviewGrid').append(item);
            };
            reader.readAsDataURL(file);
        }
    });
    this.value = '';
});
 
function submitEdit() {
    const id = $('#editId').val();
    if (!id) return;
 
    // Validate required
    const reqIds = ['editTeamMember', 'editInnovationDetails', 'editCompanyName', 'editCountry', 'editLocation'];
    let valid = true;
    reqIds.forEach(function (fid) {
        const el = $('#' + fid);
        if (!el.val() || !el.val().trim()) { el.css('border-color', '#dc2626'); valid = false; }
        else el.css('border-color', '');
    });
 
    // Contacts
    const active = editContacts.filter(c => !c._removed);
    active.forEach(function (c) {
        if (!c.s_contact_name.trim() || !c.s_email.trim()) valid = false;
        if (c.s_phone && c.s_phone.length !== 10) valid = false;
        if (c.s_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.s_email)) valid = false;
    });
    if (!valid) { showEditError('Please fix all required and validation errors.'); return; }
 
    const fd = new FormData($('#editForm')[0]);
    const uid = localStorage.getItem('uid') || 'anonymous';
    fd.set('s_created_by', uid);
 
    const removedCids = editContacts.filter(c => c._removed && c.n_cont_id).map(c => c.n_cont_id);
    fd.set('remove_contact_ids', removedCids.join(','));
    fd.set('contacts', JSON.stringify(active.map(c => ({
        n_cont_id: c.n_cont_id || undefined,
        s_contact_name: c.s_contact_name.trim(),
        s_phone: (c.s_phone || '').trim(),
        s_email: c.s_email.trim()
    }))));
 
    editNewFiles.forEach(function (file) { fd.append('images', file, file.name); });
 
    $('#saveEditBtn').addClass('loading').prop('disabled', true);
    $('#editErrorBanner').hide();
 
    $.ajax({
        url: '/api/innovations/' + id,
        type: 'PUT',
        data: fd, processData: false, contentType: false,
        success: function (res) {
            $('#saveEditBtn').removeClass('loading').prop('disabled', false);
            if (res && res.success) {
                closeEditModal(); showToast('Entry updated successfully!', 'success');
                const idx = allRows.findIndex(r => r.n_id == id);
                if (idx !== -1) { allRows[idx] = res.data; renderTable(allRows); }
                else fetchTableData(currentModule);
            } else { showEditError(res.message || 'Update failed.'); }
        },
        error: function (xhr) {
            $('#saveEditBtn').removeClass('loading').prop('disabled', false);
            showEditError((xhr.responseJSON && xhr.responseJSON.message) || 'Server error.');
        }
    });
}
function showEditError(msg) { $('#editErrorBanner').text(msg).show(); }
 
// ════════════════════════════════════════
// DELETE
// ════════════════════════════════════════
function confirmDelete(id) { deleteTargetId = id; $('#deleteModal').show(); }
function closeDeleteModal() { deleteTargetId = null; $('#deleteModal').hide(); }
 
$('#confirmDeleteBtn').on('click', function () {
    if (!deleteTargetId) return;
    const btn = $(this).text('Deleting…').prop('disabled', true);
    $.ajax({
        url: '/api/innovations/' + deleteTargetId, type: 'DELETE',
        success: function (res) {
            closeDeleteModal(); btn.text('Delete').prop('disabled', false);
            if (res && res.success) {
                allRows = allRows.filter(r => r.n_id !== deleteTargetId);
                renderTable(allRows); showToast('Entry deleted.', 'success');
            }
        },
        error: function () { closeDeleteModal(); btn.text('Delete').prop('disabled', false); showToast('Failed to delete.', 'error'); }
    });
});
 
// ════════════════════════════════════════
// LIGHTBOX
// ════════════════════════════════════════
function openLightbox(src) { $('#lightboxImg').attr('src', src); $('#lightbox').addClass('open'); }
function closeLightbox() { $('#lightbox').removeClass('open').find('img').attr('src', ''); }
 
// ════════════════════════════════════════
// TOAST
// ════════════════════════════════════════
function showToast(msg, type) {
    const toast = $(`<div class="toast toast--${type}">${type === 'success' ? '✓' : '✕'} ${esc(msg)}</div>`);
    $('body').append(toast);
    setTimeout(function () { toast.css('animation', 'toastOut .3s ease both'); setTimeout(function () { toast.remove(); }, 300); }, 3000);
}
 
$(document).on('keydown', function (e) {
    if (e.key === 'Escape') { closeLightbox(); closeDeleteModal(); closeEditModal(); }
});
 
function esc(str) {
    if (str == null) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
 
 
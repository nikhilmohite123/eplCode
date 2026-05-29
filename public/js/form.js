// form.js — Add Entry with auto-filled user profile + multi-contact + validations
(function () {
 
    const MODULE_CONFIG = {
        material: { label: 'Material', title: 'Material Innovation Ideas', subtitle: 'e.g., Polymers, Resins, Films, Laminates & more' },
        functional: { label: 'Functional', title: 'Functional Innovation Ideas', subtitle: 'e.g., Applicators, Dispensers, Caps and Closures & more' },
        aesthetic: { label: 'Aesthetic', title: 'Aesthetic Innovation Ideas', subtitle: 'e.g., Decoration, Embellishments, Printing, Coating & more' },
        others: { label: 'Others', title: 'Other Innovation Ideas', subtitle: 'Any other packaging-related developments beyond tubes' }
    };
 
    const params = new URLSearchParams(window.location.search);
    const module = (params.get('module') || 'material').toLowerCase();
    const config = MODULE_CONFIG[module] || MODULE_CONFIG.material;
 
    document.title = config.title + ' — EPL Idea Hub';
    document.getElementById('moduleType').value = module;
    document.getElementById('moduleBadge').textContent = config.label;
    document.getElementById('formTitle').textContent = config.title;
    document.getElementById('formSubtitle').textContent = config.subtitle;
 
    // ═══════════════════════════════════════
    // USER PROFILE — autofill Team Member, Country, Location
    // Uses dummy data until backend /userdetail is ready.
    // ═══════════════════════════════════════
    const uid = localStorage.getItem('uid') || '';
 
    // ── DUMMY DATA (same as index.js — used when uid missing or during dev)
    // TODO: comment out DUMMY block and uncomment API call below
    //       once /api/innovations/userdetail is ready
    const DUMMY = {
        s_emp_name: 'Apeksha',
        s_country: 'India',
        s_location: 'Mumbai'
    };
 
    // ── Apply profile to form fields + avatar
    function applyProfile(d) {
        const name = d.s_emp_name || uid || 'User';
        const country = d.s_country || '';
        const location = d.s_location || '';
        const initials = name.substring(0, 2).toUpperCase();
 
        // Avatar
        $('#avatarCircle').text(initials);
        $('#avatarDdCircle').text(initials);
        $('#avatarInlineName').text(name);
        $('#avatarInlineLoc').text(location ? location + (country ? ', ' + country : '') : country);
        $('#avatarDdName').text(name);
        $('#avatarDdUid').text(uid ? 'UID: ' + uid : '');
        $('#avatarDdCountry').text(country || '—');
        $('#avatarDdLocation').text(location || '—');
        $('#avatarWrap').off('click').on('click', function (e) {
            e.stopPropagation();
            $('#avatarDropdown').toggleClass('open');
        });
        $(document).off('click.avatar').on('click.avatar', function () {
            $('#avatarDropdown').removeClass('open');
        });
 
        // Team member — pre-fill & disable
        const tmEl = document.getElementById('teamMember');
        tmEl.value = name;
        tmEl.disabled = true;
 
        // Country — reset to placeholder (user must select)
        const ctryEl = document.getElementById('country');
        ctryEl.value = '';   // shows "Select country" placeholder
 
        // Location — reset to placeholder; populate when country chosen
        const locEl = document.getElementById('location');
        locEl.innerHTML = '<option value="" disabled selected>Select location</option>';
        locEl.disabled = false;
 
        // Wire country change to populate location dropdown
        ctryEl.addEventListener('change', function () {
 
            const selectedCountry = (this.value || '').toUpperCase();
 
            const locs =
                (window.LOCATIONS &&
                    window.LOCATIONS[selectedCountry]) || [];
 
            locEl.innerHTML =
                '<option value="" disabled selected>Select location</option>';
 
            locs.forEach(function (loc) {
 
                const opt = document.createElement('option');
 
                opt.value = loc;
                opt.textContent = loc;
 
                locEl.appendChild(opt);
 
            });
 
            locEl.value = '';
 
        });
    }
 
    // Use dummy directly (no API hit)
    // applyProfile(DUMMY);
 
 
    $.ajax({
      url: '/api/innovations/userdetail',
      type: 'GET',
      headers: { 'x-uid': uid },
      success: function (res) {
        applyProfile((res && res.success && res.data) ? res.data : DUMMY);
      },
      error: function () {
        applyProfile(DUMMY);
      }
    });
 
    // ── Image Upload & Preview ──
    let uploadedFiles = [];
 
    const uploadZone = document.getElementById('uploadZone');
 
    const galleryInput = document.getElementById('galleryInput');
    const cameraInput = document.getElementById('cameraInput');
 
    const previewGrid = document.getElementById('imagePreviewGrid');
 
    uploadZone.addEventListener('dragover', e => {
        e.preventDefault();
        uploadZone.classList.add('dragging');
    });
 
    uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('dragging');
    });
 
    uploadZone.addEventListener('drop', function (e) {
 
        e.preventDefault();
 
        uploadZone.classList.remove('dragging');
 
        addFiles(
            Array.from(e.dataTransfer.files)
                .filter(f => f.type.startsWith('image/'))
        );
 
    });
 
    /* Upload From Device */
    galleryInput.addEventListener('change', function () {
 
        addFiles(Array.from(this.files));
 
        this.value = '';
 
    });
 
    /* Take Photo */
    cameraInput.addEventListener('change', function () {
 
        addFiles(Array.from(this.files));
 
        this.value = '';
 
    });
 
    function addFiles(files) {
        files.forEach(function (file) {
            if (!uploadedFiles.find(f => f.name === file.name && f.size === file.size)) {
                uploadedFiles.push(file);
                const item = document.createElement('div');
                item.className = 'preview-item';
                const img = document.createElement('img'); img.alt = file.name;
                const reader = new FileReader();
                reader.onload = e => { img.src = e.target.result; };
                reader.readAsDataURL(file);
                const btn = document.createElement('button');
                btn.type = 'button'; btn.className = 'preview-remove'; btn.textContent = '×';
                btn.addEventListener('click', function () {
                    uploadedFiles = uploadedFiles.filter(f => !(f.name === file.name && f.size === file.size));
                    item.remove();
                });
                item.appendChild(img); item.appendChild(btn); previewGrid.appendChild(item);
            }
        });
    }
 
    // ═══════════════════════════════════════
    // CONTACT ROWS
    // ═══════════════════════════════════════
    let contactCounter = 0;
 
    window.addContactRow = function (data) {
        contactCounter++;
        const idx = contactCounter;
        const list = document.getElementById('contactList');
        const card = document.createElement('div');
        card.className = 'contact-card';
        card.dataset.idx = idx;
 
        card.innerHTML = `
      <div class="contact-card-header">
        <span class="contact-card-label">Contact ${idx}</span>
        ${idx > 1 ? `<button type="button" class="contact-remove-btn" onclick="removeContactRow(this)" title="Remove">×</button>` : ''}
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Name <span class="required">*</span></label>
          <input type="text" class="contact-name" placeholder="Full name"
                 value="${esc(data && data.s_contact_name || '')}" required />
        </div>
        <div class="form-group">
          <label>Phone <span class="required">*</span>
            <span class="field-hint">10 digits</span>
          </label>
          <input type="tel" class="contact-phone" placeholder="9876543210" maxlength="10"
                 value="${esc(data && data.s_phone || '')}"
                 oninput="validatePhone(this)" />
        </div>
      </div>
      <div class="form-group">
        <label>Email <span class="required">*</span></label>
        <input type="email" class="contact-email" placeholder="contact@company.com"
               value="${esc(data && data.s_email || '')}"
               oninput="validateEmail(this)" />
        <span class="field-error" style="display:none;">Enter a valid email address.</span>
      </div>`;
 
        list.appendChild(card);
        updateContactNumbers();
    };
 
    window.removeContactRow = function (btn) {
        btn.closest('.contact-card').remove();
        updateContactNumbers();
    };
 
    window.validatePhone = function (el) {
        el.value = el.value.replace(/\D/g, '').slice(0, 10);
        const errEl = el.closest('.form-group').querySelector('.field-error');
        if (errEl) {
            if (el.value.length > 0 && el.value.length < 10) {
                errEl.textContent = 'Phone must be exactly 10 digits.';
                errEl.style.display = 'block';
                el.style.borderColor = '#dc2626';
            } else {
                errEl.style.display = 'none';
                el.style.borderColor = '';
            }
        }
    };
 
    window.validateEmail = function (el) {
        const errEl = el.closest('.form-group').querySelector('.field-error');
        if (!errEl) return;
        const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value);
        if (el.value && !valid) {
            errEl.style.display = 'block';
            el.style.borderColor = '#dc2626';
        } else {
            errEl.style.display = 'none';
            el.style.borderColor = '';
        }
    };
 
    function updateContactNumbers() {
        document.querySelectorAll('#contactList .contact-card').forEach(function (card, i) {
            card.querySelector('.contact-card-label').textContent = 'Contact ' + (i + 1);
        });
    }
 
    function collectContacts() {
        const contacts = [];
        document.querySelectorAll('#contactList .contact-card').forEach(function (card) {
            contacts.push({
                s_contact_name: card.querySelector('.contact-name').value.trim(),
                s_phone: card.querySelector('.contact-phone').value.trim(),
                s_email: card.querySelector('.contact-email').value.trim()
            });
        });
        return contacts;
    }
 
    // Add first contact row on load
    addContactRow();
 
    // ═══════════════════════════════════════
    // FORM SUBMIT
    // ═══════════════════════════════════════
    const form = document.getElementById('innovationForm');
    const submitBtn = document.getElementById('submitBtn');
    const successMsg = document.getElementById('successMessage');
    const errorBanner = document.getElementById('errorBanner');
 
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearError();
 
        let valid = true;
 
        // Standard required fields (skip disabled auto-filled ones — they're valid)
        ['innovationDetails', 'companyName'].forEach(function (id) {
            const el = document.getElementById(id);
            if (!el.value.trim()) { el.style.borderColor = '#dc2626'; valid = false; }
            else el.style.borderColor = '';
        });
 
        // Contacts validation
        const contacts = collectContacts();
        if (!contacts.length) { showError('Please add at least one contact.'); return; }
 
        let contactValid = true;
        const phoneErrors = [];
        document.querySelectorAll('#contactList .contact-card').forEach(function (card) {
            const nameEl = card.querySelector('.contact-name');
            const phoneEl = card.querySelector('.contact-phone');
            const emailEl = card.querySelector('.contact-email');
 
            if (!nameEl.value.trim()) { nameEl.style.borderColor = '#dc2626'; contactValid = false; }
            else nameEl.style.borderColor = '';
 
            if (phoneEl.value && phoneEl.value.length !== 10) {
                phoneEl.style.borderColor = '#dc2626'; contactValid = false;
                const errEl = phoneEl.closest('.form-group').querySelector('.field-error');
                if (errEl) { errEl.textContent = 'Phone must be exactly 10 digits.'; errEl.style.display = 'block'; }
                phoneErrors.push('Contact phone must be exactly 10 digits.');
            } else phoneEl.style.borderColor = '';
 
            if (!emailEl.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value)) {
                emailEl.style.borderColor = '#dc2626'; contactValid = false;
                const errEl = emailEl.closest('.form-group').querySelector('.field-error');
                if (errEl) { errEl.textContent = 'Enter a valid email address.'; errEl.style.display = 'block'; }
            } else emailEl.style.borderColor = '';
        });
 
        if (!valid || !contactValid) {
            if (phoneErrors.length) {
                showValidationPopup('Invalid Phone Number', 'Phone number must be exactly 10 digits. Please check the highlighted contact fields and try again.');
            } else {
                showError('Please fill in all required fields.');
            }
            return;
        }
 
        // Build FormData — remap field names to s_ prefixed
        const fd = new FormData(form);
        const uid = localStorage.getItem('uid') || 'anonymous';
 
        const remap = {
            'module_type': 's_module_type',
            'team_member': 's_team_member',
            'innovation_details': 's_innovation_details',
            'comments': 's_comments',
            'company_name': 's_company_name',
            'country': 's_country',
            'location': 's_location',
            'links': 's_links'
        };
        Object.entries(remap).forEach(function ([old, nw]) {
            if (fd.has(old)) { fd.set(nw, fd.get(old)); fd.delete(old); }
        });
 
        // Team member is disabled so FormData skips it — set manually
        fd.set('s_team_member', document.getElementById('teamMember').value);
        fd.set('s_created_by', uid);
        fd.set('contacts', JSON.stringify(contacts));
 
        uploadedFiles.forEach(function (file) { fd.append('images', file, file.name); });
 
        setLoading(true);
 
        $.ajax({
            url: '/api/innovations',
            type: 'POST',
            data: fd,
            processData: false,
            contentType: false,
            success: function (res) {
                setLoading(false);
                if (res && res.success) {
                    form.style.display = 'none';
                    errorBanner.style.display = 'none';
                    successMsg.style.display = 'block';
                } else {
                    showError(res.message || 'Submission failed. Please try again.');
                }
            },
            error: function (xhr) {
                setLoading(false);
                showError((xhr.responseJSON && xhr.responseJSON.message) || 'Server error. Please try again later.');
            }
        });
    });
 
    function setLoading(on) { submitBtn.classList.toggle('loading', on); submitBtn.disabled = on; }
 
    function showValidationPopup(title, message) {
        document.getElementById('validationPopupTitle').textContent = title;
        document.getElementById('validationPopupMessage').textContent = message;
        document.getElementById('validationPopup').classList.add('open');
    }
    function showError(msg) { errorBanner.textContent = msg; errorBanner.style.display = 'block'; errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    function clearError() { errorBanner.textContent = ''; errorBanner.style.display = 'none'; }
    function esc(str) { return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
 
    form.querySelectorAll('input:not([disabled]), textarea, select:not([disabled])').forEach(function (el) {
        el.addEventListener('input', () => { el.style.borderColor = ''; });
    });
 
})();
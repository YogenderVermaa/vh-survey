var familyRowCount = 0;
var API_BASE_URL = window.SURVEY_API_BASE_URL || '';

function normalizeFormData(form) {
  var formData = new FormData(form);
  var result = {};

  formData.forEach(function(value, key) {
    if (Object.prototype.hasOwnProperty.call(result, key)) {
      if (Array.isArray(result[key])) {
        result[key].push(value);
      } else {
        result[key] = [result[key], value];
      }
    } else {
      result[key] = value;
    }
  });

  return result;
}

async function saveHouseholdSurvey(form) {
  var fields = normalizeFormData(form);
  var payload = {
    village: fields.village || '',
    gramPanchayat: fields.gramPanchayat || '',
    block: fields.block || '',
    district: fields.district || '',
    state: fields.state || '',
    respondentName: fields.respName || '',
    headName: fields.headName || '',
    contact: fields.contact || '',
    filledBy: fields.filledBy || '',
    surveyDate: fields.surveyDate || null,
    fields: fields
  };

  var response = await fetch(API_BASE_URL + '/api/surveys/household', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    var message = 'Unable to save survey data.';
    try {
      var errorResponse = await response.json();
      if (errorResponse && errorResponse.title) message = errorResponse.title;
    } catch (e) {
      // Keep default message when response is not JSON.
    }
    throw new Error(message);
  }
}

function buildFamilyRow(n) {
  var yn = '<option value="">-</option><option>Y</option><option>N</option>';
  var eduOpts = '<option value="">-</option><option>01</option><option>02</option><option>03</option><option>04</option><option>05</option><option>06</option><option>07</option><option>08</option><option>09</option>';
  var schOpts = '<option value="">-</option><option>01</option><option>02</option><option>03</option><option>04</option><option>05</option>';
  var penOpts = '<option value="">-</option><option>0</option><option>1</option><option>2</option><option>3</option><option>4</option>';
  var occOpts = '<option value="">-</option><option>01</option><option>02</option><option>03</option><option>04</option><option>05</option><option>06</option><option>07</option><option>08</option><option>09</option><option>10</option><option>11</option><option>12</option>';
  var sexOpts = '<option value="">-</option><option>M</option><option>F</option><option>O</option>';
  var s = function(name, opts) { return '<select class="form-select form-select-sm" name="' + name + '">' + opts + '</select>'; };
  var inp = function(name, type, extra) { return '<input type="' + (type||'text') + '" class="form-control form-control-sm" name="' + name + '" ' + (extra||'') + '>'; };
  return '<tr>' +
    '<td class="text-center">' + n + '</td>' +
    '<td>' + inp('fm' + n + '_name', 'text', 'style="min-width:90px"') + '</td>' +
    '<td>' + inp('fm' + n + '_age', 'number', 'min="0" max="120" style="width:56px"') + '</td>' +
    '<td>' + s('fm' + n + '_sex', sexOpts) + '</td>' +
    '<td>' + s('fm' + n + '_edu', eduOpts) + '</td>' +
    '<td>' + s('fm' + n + '_sch', schOpts) + '</td>' +
    '<td>' + s('fm' + n + '_aad', yn) + '</td>' +
    '<td>' + s('fm' + n + '_bnk', yn) + '</td>' +
    '<td>' + s('fm' + n + '_cmp', yn) + '</td>' +
    '<td>' + s('fm' + n + '_pen', penOpts) + '</td>' +
    '<td>' + inp('fm' + n + '_hlth', 'text', 'style="min-width:90px"') + '</td>' +
    '<td>' + s('fm' + n + '_mnr', yn) + '</td>' +
    '<td>' + s('fm' + n + '_shg', yn) + '</td>' +
    '<td>' + s('fm' + n + '_occ', occOpts) + '</td>' +
    '</tr>';
}

function addFamilyRow() {
  familyRowCount++;
  document.getElementById('familyTbody').insertAdjacentHTML('beforeend', buildFamilyRow(familyRowCount));
  updateProgress();
}

for (var i = 0; i < 5; i++) addFamilyRow();
document.getElementById('btnAddMember').addEventListener('click', addFamilyRow);

document.getElementById('migY').addEventListener('change', function() {
  document.getElementById('migDetails').classList.remove('d-none');
});
document.getElementById('migN').addEventListener('change', function() {
  document.getElementById('migDetails').classList.add('d-none');
});

document.querySelectorAll('input[name="chemFert"]').forEach(function(r) {
  r.addEventListener('change', function() {
    var w = document.getElementById('fertQtyWrap');
    if (this.value === 'Yes') w.classList.remove('d-none');
    else w.classList.add('d-none');
  });
});

var landSubFields = ['cultivableLand', 'barrenLand', 'uncultivableLand'];

function checkLand() {
  var total = parseFloat(document.getElementById('totalLand').value) || 0;
  var errEl = document.getElementById('err-land');
  if (!total) { errEl.classList.add('d-none'); return; }
  var sum = 0;
  landSubFields.forEach(function(id) {
    sum += parseFloat(document.getElementById(id) ? document.getElementById(id).value : 0) || 0;
  });
  if (sum > total + 0.005) errEl.classList.remove('d-none');
  else errEl.classList.add('d-none');
}

['totalLand', 'cultivableLand', 'barrenLand', 'uncultivableLand'].forEach(function(id) {
  var el = document.getElementById(id);
  if (el) el.addEventListener('input', checkLand);
});

function updateProgress() {
  var required = document.querySelectorAll('[required]');
  var filled = 0;
  required.forEach(function(el) { if (el.value && el.value.trim()) filled++; });
  var pct = Math.round((filled / required.length) * 100);
  document.getElementById('progress-bar').style.width = pct + '%';
  document.getElementById('pct-label').textContent = pct + '%';
}

document.addEventListener('input', updateProgress);
document.addEventListener('change', updateProgress);

function markField(el, valid) {
  if (!el) return;
  if (valid) { el.classList.remove('is-invalid'); el.classList.add('is-valid'); }
  else { el.classList.remove('is-valid'); el.classList.add('is-invalid'); }
}

function checkText(id) {
  var el = document.getElementById(id);
  if (!el) return true;
  var ok = el.value.trim().length > 0;
  markField(el, ok);
  return ok;
}

function checkNumber(id, min, max) {
  var el = document.getElementById(id);
  if (!el) return true;
  var v = parseFloat(el.value);
  var ok = !isNaN(v) && v >= min && v <= max;
  markField(el, ok);
  return ok;
}

function checkSelectEl(id) {
  var el = document.getElementById(id);
  if (!el) return true;
  var ok = el.value !== '';
  markField(el, ok);
  return ok;
}

function checkRadioGroup(name, errId) {
  var checked = document.querySelector('input[name="' + name + '"]:checked');
  var errEl = document.getElementById(errId);
  if (checked) { if (errEl) errEl.classList.add('d-none'); return true; }
  if (errEl) errEl.classList.remove('d-none');
  return false;
}

// Generic choice validator: supports select (by id) or radio group (by name)
function checkChoice(nameOrId, errId) {
  var sel = document.getElementById(nameOrId);
  if (sel && sel.tagName === 'SELECT') {
    return checkSelectEl(nameOrId);
  }
  // fallback: radio group
  return checkRadioGroup(nameOrId, errId);
}

function checkPhone(id) {
  var el = document.getElementById(id);
  if (!el) return true;
  var ok = /^[0-9]{10}$/.test(el.value);
  markField(el, ok);
  return ok;
}

['village', 'gramPanchayat', 'block', 'district', 'state', 'respName', 'headName', 'filledBy'].forEach(function(id) {
  var el = document.getElementById(id);
  if (el) el.addEventListener('blur', function() { checkText(id); });
});

var contactEl = document.getElementById('contact');
if (contactEl) contactEl.addEventListener('blur', function() { checkPhone('contact'); });

var ageEl = document.getElementById('respAge');
if (ageEl) ageEl.addEventListener('blur', function() { checkNumber('respAge', 1, 120); });

var fcEl = document.getElementById('familyCount');
if (fcEl) fcEl.addEventListener('blur', function() { checkNumber('familyCount', 1, 30); });

document.getElementById('mainForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  var ok = true;

  ok = checkText('village') && ok;
  ok = checkText('gramPanchayat') && ok;
  ok = checkText('block') && ok;
  ok = checkText('district') && ok;
  ok = checkText('state') && ok;
  ok = checkText('respName') && ok;
  ok = checkNumber('respAge', 1, 120) && ok;
  ok = checkPhone('contact') && ok;
  ok = checkSelectEl('relationship') && ok;
  ok = checkChoice('respGender', 'err-respGender') && ok;
  ok = checkText('headName') && ok;
  ok = checkNumber('familyCount', 1, 30) && ok;
  ok = checkChoice('headGender', 'err-headGender') && ok;
  ok = checkChoice('category', 'err-category') && ok;
  ok = checkChoice('poverty', 'err-poverty') && ok;
  ok = checkText('filledBy') && ok;
  ok = checkText('surveyDate') && ok;

  if (!ok) {
    var first = document.querySelector('.is-invalid, .text-danger:not(.d-none)');
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Please fill the all required fields correctly.', 'danger');
    return;
  }

  var submitBtn = this.querySelector('button[type="submit"]');
  var originalLabel = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
  }

  try {
    await saveHouseholdSurvey(this);
    showToast('Survey submitted successfully!', 'success');
    var form = this;
    setTimeout(function() {
      form.reset();
      document.querySelectorAll('.is-valid, .is-invalid').forEach(function(el) {
        el.classList.remove('is-valid', 'is-invalid');
      });
      document.getElementById('migDetails').classList.add('d-none');
      document.getElementById('fertQtyWrap').classList.add('d-none');
      document.getElementById('err-land').classList.add('d-none');
      updateProgress();
    }, 800);
  } catch (error) {
    showToast(error.message + ' Ensure backend is running.', 'danger');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  }
});

function resetForm() {
  if (!confirm('Reset all form data? This action cannot be undone.')) return;
  document.getElementById('mainForm').reset();
  document.querySelectorAll('.is-valid, .is-invalid').forEach(function(el) {
    el.classList.remove('is-valid', 'is-invalid');
  });
  document.querySelectorAll('.text-danger').forEach(function(el) { el.classList.add('d-none'); });
  document.getElementById('migDetails').classList.add('d-none');
  document.getElementById('fertQtyWrap').classList.add('d-none');
  document.getElementById('err-land').classList.add('d-none');
  updateProgress();
  showToast('Form has been reset.', 'secondary');
}

function showToast(msg, type) {
  var toastEl = document.getElementById('liveToast');
  var toastMsg = document.getElementById('toastMsg');
  toastEl.className = 'toast align-items-center border-0 text-white bg-' + type;
  toastMsg.textContent = msg;
  var toast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3500 });
  toast.show();
}

updateProgress();

// --- Master data integration ---
// Map master keys (h-case) to form targets
const MASTER_MAP = {
  'village': { id: 'village', type: 'input' },
  'gram-panchayat': { id: 'gramPanchayat', type: 'input' },
  'block': { id: 'block', type: 'input' },
  'district': { id: 'district', type: 'input' },
  'state': { id: 'state', type: 'input' },
  'relationship': { id: 'relationship', type: 'select' },
  'category': { name: 'category', type: 'radioOrSelect' },
  'poverty-status': { name: 'poverty', type: 'radioOrSelect' },
  'house-type': { name: 'houseType', type: 'select' },
  'toilet-facility': { name: 'toilet', type: 'select' },
  'drainage': { name: 'drainage', type: 'radioOrSelect' },
  'waste-collection': { name: 'waste', type: 'radioOrSelect' },
  'compost': { name: 'compost', type: 'radioOrSelect' },
  'biogas': { name: 'biogas', type: 'radioOrSelect' },
  'lighting-source': { name: 'lighting', type: 'radioOrSelect' }
};

function createSelectElement(id, name, values, required) {
  var sel = document.createElement('select');
  sel.className = 'form-select';
  if (id) sel.id = id;
  if (name) sel.name = name;
  if (required) sel.required = true;
  var empty = document.createElement('option'); empty.value = ''; empty.textContent = '-- Select --'; sel.appendChild(empty);
  values.forEach(function(v) {
    var opt = document.createElement('option'); opt.value = v; opt.textContent = v; sel.appendChild(opt);
  });
  return sel;
}

async function fetchAndApplyMasterData() {
  try {
    const res = await fetch(API_BASE_URL + '/api/admin/master');
    if (!res.ok) return; // silently skip if backend not reachable
    const data = await res.json();
    // build map
    const map = {};
    data.forEach(function(item){ map[item.key] = item.values || []; });

    Object.keys(MASTER_MAP).forEach(function(key){
      if (!map[key] || !Array.isArray(map[key]) || map[key].length === 0) return;
      var def = MASTER_MAP[key];
      if (def.type === 'input') {
        var el = document.getElementById(def.id);
        if (!el) return;
        var required = el.required;
        var parent = el.parentNode;
        var sel = createSelectElement(def.id, el.name||def.id, map[key], required);
        // replace input with select
        parent.replaceChild(sel, el);
        // attach blur handler for validation
        sel.addEventListener('change', function(){ checkText(def.id); updateProgress(); });
      }
      else if (def.type === 'select') {
        var sel = document.getElementById(def.id) || document.querySelector('select[name="' + (def.name||def.id) + '"]');
        if (!sel) return;
        // clear existing options
        sel.innerHTML = '';
        var empty = document.createElement('option'); empty.value = ''; empty.textContent = '-- Select --'; sel.appendChild(empty);
        map[key].forEach(function(v){ var opt=document.createElement('option'); opt.value=v; opt.textContent=v; sel.appendChild(opt); });
      }
      else if (def.type === 'radioOrSelect') {
        // find radio inputs by name
        var radios = document.querySelectorAll('input[name="' + def.name + '"]');
        if (!radios || radios.length === 0) {
          // if there is already a select (maybe different id), populate it
          var existingSel = document.getElementById(def.name) || document.querySelector('select[name="' + def.name + '"]');
          if (existingSel) {
            existingSel.innerHTML = '';
            var empty = document.createElement('option'); empty.value = ''; empty.textContent = '-- Select --'; existingSel.appendChild(empty);
            map[key].forEach(function(v){ var opt=document.createElement('option'); opt.value=v; opt.textContent=v; existingSel.appendChild(opt); });
          }
          return;
        }
        var container = radios[0].closest('.d-flex') || radios[0].parentNode;
        if (!container) return;
        var required = false;
        // check if any of the radios had required attribute
        radios.forEach(r=>{ if (r.required) required = true; });
        var sel = createSelectElement(def.name, def.name, map[key], required);
        container.parentNode.replaceChild(sel, container);
        sel.addEventListener('change', function(){ checkChoice(def.name, 'err-' + def.name); updateProgress(); });
      }
    });

    // update progress and validation bindings
    updateProgress();
  } catch (e) {
    // ignore network errors
    console.warn('Master data load failed', e);
  }
}

// run on load
fetchAndApplyMasterData();

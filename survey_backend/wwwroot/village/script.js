var amenities = [
  'Primary Schools (Govt.)',
  'Primary Schools (Private)',
  'Middle Schools (Govt.)',
  'Middle Schools (Private)',
  'Secondary Schools (Private)',
  'Secondary Schools (Govt.)',
  'ITI Diploma Institutes (Govt.)',
  'ITI Diploma Institutes (Private)',
  'Colleges (Govt.)',
  'Colleges (Private)',
  'Banks / ATM',
  'Primary Health Centres',
  'Civil Hospital',
  'Self Help Groups (SHGs)',
  'NGOs',
  'Jan Aushadhi Yojana Kendra',
  'Post Office',
  'Gas Agencies',
  'Training Centres',
  'Electricity Office',
  'Anganwadi Kendra',
  'Petrol Pumps',
  'Kisan Sewa Kendra',
  'Krishi Mandi',
  'Fair Price Shop',
  'Milk Cooperative / Collection Centre',
  'Railway Station',
  'Bus Stop',
  'Veterinary Care Centre',
  'Sports Facility / Grounds',
  'Common Sanitation Complexes'
];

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

async function saveVillageSurvey(form) {
  var fields = normalizeFormData(form);
  var payload = {
    villageId: fields.villageId || null,
    villageName: fields.villageName || '',
    gramPanchayat: fields.gramPanchayat || '',
    block: fields.block || '',
    district: fields.district || '',
    state: fields.state || '',
    filledBy: fields.filledBy || '',
    contactNumber: fields.surveyContact || null,
    surveyDate: fields.surveyDate || null,
    fields: fields
  };

  var response = await fetch(API_BASE_URL + '/api/surveys/village', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    var message = 'Unable to save village survey data.';
    try {
      var errorResponse = await response.json();
      if (errorResponse && errorResponse.title) message = errorResponse.title;
    } catch (e) {
      // Keep default message when response is not JSON.
    }
    throw new Error(message);
  }
}

function buildInfraTable() {
  var tbody = document.getElementById('infraBody');
  amenities.forEach(function(name, i) {
    var idx = i + 1;
    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td class="text-center">' + idx + '</td>' +
      '<td class="amenity-name">' + name + '</td>' +
      '<td class="text-center">' +
        '<select class="form-select form-select-sm" name="inf' + idx + '_present" id="inf' + idx + '_sel" onchange="handleInfra(' + idx + ')">' +
          '<option value="">-</option>' +
          '<option value="Y">Y</option>' +
          '<option value="N">N</option>' +
        '</select>' +
      '</td>' +
      '<td class="text-center"><input type="number" class="form-control form-control-sm mx-auto" name="inf' + idx + '_nos" id="inf' + idx + '_nos" min="0" placeholder="0" disabled style="max-width:80px;background:#f3f4f6"></td>' +
      '<td class="text-center"><input type="number" class="form-control form-control-sm mx-auto" name="inf' + idx + '_dist" id="inf' + idx + '_dist" min="0" step="0.1" placeholder="km" disabled style="max-width:90px;background:#f3f4f6"></td>';
    tbody.appendChild(tr);
  });
}

function handleInfra(idx) {
  var sel = document.getElementById('inf' + idx + '_sel');
  var nos = document.getElementById('inf' + idx + '_nos');
  var dist = document.getElementById('inf' + idx + '_dist');
  if (!sel || !nos || !dist) return;

  if (sel.value === 'Y') {
    nos.disabled = false; nos.style.background = '#fff';
    dist.disabled = true; dist.value = ''; dist.style.background = '#f3f4f6';
  } else if (sel.value === 'N') {
    dist.disabled = false; dist.style.background = '#fff';
    nos.disabled = true; nos.value = ''; nos.style.background = '#f3f4f6';
  } else {
    nos.disabled = true; nos.value = ''; nos.style.background = '#f3f4f6';
    dist.disabled = true; dist.value = ''; dist.style.background = '#f3f4f6';
  }
  updateProgress();
}

buildInfraTable();

var landSubIds = ['arableArea', 'forestArea', 'housingArea', 'waterArea', 'commonArea', 'wasteArea'];

function checkLand() {
  var total = parseFloat(document.getElementById('totalArea').value) || 0;
  var errEl = document.getElementById('err-land');
  if (!total) { errEl.classList.add('d-none'); return; }
  var sum = 0;
  landSubIds.forEach(function(id) {
    sum += parseFloat(document.getElementById(id).value) || 0;
  });
  if (sum > total + 0.005) errEl.classList.remove('d-none');
  else errEl.classList.add('d-none');
}

landSubIds.concat(['totalArea']).forEach(function(id) {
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

['villageName', 'gramPanchayat', 'block', 'district', 'state', 'filledBy'].forEach(function(id) {
  var el = document.getElementById(id);
  if (el) el.addEventListener('blur', function() { checkText(id); });
});

var contactEl = document.getElementById('surveyContact');
if (contactEl) {
  contactEl.addEventListener('blur', function() {
    if (!this.value) { markField(this, true); return; }
    markField(this, /^[0-9]{10}$/.test(this.value));
  });
}

document.getElementById('mainForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  var ok = true;

  ok = checkText('villageName') && ok;
  ok = checkText('gramPanchayat') && ok;
  ok = checkText('block') && ok;
  ok = checkText('district') && ok;
  ok = checkText('state') && ok;
  ok = checkText('filledBy') && ok;
  ok = checkText('surveyDate') && ok;

  var contact = document.getElementById('surveyContact').value;
  if (contact && !/^[0-9]{10}$/.test(contact)) {
    markField(document.getElementById('surveyContact'), false);
    ok = false;
  }

  if (!ok) {
    var first = document.querySelector('.is-invalid');
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Please fill all the required fields correctly.', 'danger');
    return;
  }

  var submitBtn = this.querySelector('button[type="submit"]');
  var originalLabel = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
  }

  try {
    await saveVillageSurvey(this);
    showToast('Village survey submitted successfully!', 'success');

    var form = this;
    setTimeout(function() {
      form.reset();
      document.querySelectorAll('.is-valid, .is-invalid').forEach(function(el) {
        el.classList.remove('is-valid', 'is-invalid');
      });
      amenities.forEach(function(_, i) { handleInfra(i + 1); });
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
  amenities.forEach(function(_, i) { handleInfra(i + 1); });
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

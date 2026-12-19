
/**
 * Smart Mining Operation Management System — Safety Management Module
 * Connected to Django REST API and MySQL
 */
(function () {
  'use strict';

  let safetyRows = [];
  let workerRows = [];
  let activeViewId = null;

  document.addEventListener('DOMContentLoaded', function () {
    const tbody = document.getElementById('safetyTableBody');
    if (!tbody) return;

    const searchInput = document.getElementById('safetySearch');
    const typeFilter = document.getElementById('safetyTypeFilter');
    const statusFilter = document.getElementById('safetyStatusFilter');
    const clearFiltersBtn = document.getElementById('safetyClearFiltersBtn');
    const tableSummary = document.getElementById('safetyTableSummary');
    const addBtn = document.getElementById('addSafetyBtn');
    const workerDatalist = document.getElementById('safetyWorkerOptions');

    const formModalEl = document.getElementById('safetyFormModal');
    const formModal = window.bootstrap.Modal.getOrCreateInstance(formModalEl);
    const formModalTitle = document.getElementById('safetyFormModalTitle');
    const form = document.getElementById('safetyForm');
    const submitBtn = document.getElementById('safetySubmitBtn');

    const viewModalEl = document.getElementById('safetyViewModal');
    const viewModal = window.bootstrap.Modal.getOrCreateInstance(viewModalEl);
    const viewBody = document.getElementById('safetyViewBody');
    const viewEditBtn = document.getElementById('safetyViewEditBtn');

    const fields = {
      id: document.getElementById('safetyRecordId'),
      safety_id: document.getElementById('safetyIdInput'),
      worker_name: document.getElementById('safetyWorkerName'),
      mining_location: document.getElementById('safetyLocation'),
      record_type: document.getElementById('safetyType'),
      record_date: document.getElementById('safetyDate'),
      status: document.getElementById('safetyStatus'),
      description: document.getElementById('safetyDescription')
    };

    // Load safety records and workers from Django
    async function loadData() {
      try {
        const results = await Promise.all([
          SMOMSAPI.getSafety(),
          SMOMSAPI.getWorkers()
        ]);

        safetyRows = results[0];
        workerRows = results[1];

        populateWorkerDatalist();
        renderTable();

      } catch (error) {
        console.error('Safety loading error:', error);

        tbody.innerHTML = SMOMSUI.renderEmptyState(
          7,
          'Unable to load safety records',
          'Check that the Django server is running.'
        );

        tableSummary.textContent = 'Unable to load safety records';
        SMOMSUI.showToast('Unable to load safety records. Check Django server.', 'error');
      }
    }

    function populateWorkerDatalist() {
      workerDatalist.innerHTML = workerRows.map(function (w) {
        return '<option value="' +
          SMOMSUI.escapeHtml(w.full_name) +
          '">' +
          SMOMSUI.escapeHtml(w.worker_id + ' — ' + w.job_role) +
          '</option>';
      }).join('');
    }

    function generateNextCode() {
      let maxNumber = 5000;

      safetyRows.forEach(function (r) {
        const match = String(r.safety_id).match(/(\d+)$/);

        if (match) {
          maxNumber = Math.max(maxNumber, Number(match[1]));
        }
      });

      return 'SAF-' + (maxNumber + 1);
    }

    function updateSummary(rows) {
      document.getElementById('safetyCountTotal').textContent = rows.length;

      document.getElementById('safetyCountOpen').textContent =
        rows.filter(function (r) {
          return r.status === 'Open' ||
                 r.status === 'Under Investigation';
        }).length;

      document.getElementById('safetyCountIncidents').textContent =
        rows.filter(function (r) {
          return r.record_type === 'Accident' ||
                 r.record_type === 'Minor Incident';
        }).length;

      document.getElementById('safetyCountClosed').textContent =
        rows.filter(function (r) {
          return r.status === 'Resolved' ||
                 r.status === 'Compliant';
        }).length;
    }

    function getFilteredRows() {
      const query = searchInput.value.trim().toLowerCase();
      const type = typeFilter.value;
      const status = statusFilter.value;

      clearFiltersBtn.classList.toggle(
        'd-none',
        !(query || type || status)
      );

      return safetyRows.filter(function (r) {
        if (type && r.record_type !== type) return false;
        if (status && r.status !== status) return false;

        if (query) {
          const haystack = [
            r.safety_id,
            r.worker_name,
            r.mining_location,
            r.record_type,
            r.description,
            r.status
          ].join(' ').toLowerCase();

          if (!haystack.includes(query)) return false;
        }

        return true;

      }).sort(function (a, b) {
        return String(b.record_date || '').localeCompare(
          String(a.record_date || '')
        ) || Number(b.id) - Number(a.id);
      });
    }

    function renderTable() {
      updateSummary(safetyRows);

      const filtered = getFilteredRows();

      if (filtered.length === 0) {
        const isFiltered = safetyRows.length > 0;

        tbody.innerHTML = SMOMSUI.renderEmptyState(
          7,
          isFiltered
            ? 'No matching safety records found'
            : 'No safety records logged',
          isFiltered
            ? 'Try adjusting your search or filter criteria.'
            : 'Click "Add Safety Record" to log an inspection or incident.'
        );

      } else {
        tbody.innerHTML = filtered.map(function (r) {
          return (
            '<tr>' +
              '<td><span class="code-id">' +
                SMOMSUI.escapeHtml(r.safety_id) +
              '</span></td>' +

              '<td class="fw-medium">' +
                SMOMSUI.escapeHtml(r.worker_name) +
              '</td>' +

              '<td>' +
                SMOMSUI.escapeHtml(r.mining_location) +
              '</td>' +

              '<td>' +
                SMOMSUI.renderStatusTag(r.record_type) +
              '</td>' +

              '<td class="tabular-nums text-nowrap text-muted">' +
                SMOMSUI.escapeHtml(
                  SMOMSUI.formatDate(r.record_date)
                ) +
              '</td>' +

              '<td>' +
                SMOMSUI.renderStatusTag(r.status) +
              '</td>' +

              '<td class="text-end">' +
                '<div class="row-actions">' +

                  '<button type="button" class="action-btn" data-action="view" data-id="' +
                    r.id + '" title="View details">' +
                    '<i class="bi bi-eye"></i>' +
                  '</button>' +

                  '<button type="button" class="action-btn" data-action="edit" data-id="' +
                    r.id + '" title="Edit record">' +
                    '<i class="bi bi-pencil"></i>' +
                  '</button>' +

                  '<button type="button" class="action-btn delete" data-action="delete" data-id="' +
                    r.id + '" title="Delete record">' +
                    '<i class="bi bi-trash"></i>' +
                  '</button>' +

                '</div>' +
              '</td>' +
            '</tr>'
          );
        }).join('');
      }

      tableSummary.textContent =
        'Showing ' + filtered.length +
        ' of ' + safetyRows.length +
        ' safety record' +
        (safetyRows.length === 1 ? '' : 's');
    }

    function openAddModal() {
      SMOMSUI.clearFormValidation(form);
      form.reset();

      populateWorkerDatalist();

      fields.id.value = '';
      fields.safety_id.value = generateNextCode();
      fields.record_date.value =
        new Date().toISOString().slice(0, 10);
      fields.status.value = 'Open';

      formModalTitle.textContent = 'Add Safety Record';
      submitBtn.textContent = 'Save Record';

      formModal.show();
    }

    function openEditModal(id) {
      const r = safetyRows.find(function (item) {
        return Number(item.id) === Number(id);
      });

      if (!r) return;

      SMOMSUI.clearFormValidation(form);
      populateWorkerDatalist();

      fields.id.value = r.id;
      fields.safety_id.value = r.safety_id;
      fields.worker_name.value = r.worker_name;
      fields.mining_location.value = r.mining_location;
      fields.record_type.value = r.record_type;
      fields.record_date.value = r.record_date;
      fields.status.value = r.status;
      fields.description.value = r.description;

      formModalTitle.textContent = 'Edit Safety Record';
      submitBtn.textContent = 'Update Record';

      formModal.show();
    }

    function openViewModal(id) {
      const r = safetyRows.find(function (item) {
        return Number(item.id) === Number(id);
      });

      if (!r) return;

      activeViewId = r.id;

      viewBody.innerHTML =
        '<div class="detail-grid">' +

          '<div><div class="detail-label">Safety Record ID</div>' +
          '<div class="detail-value code-id">' +
          SMOMSUI.escapeHtml(r.safety_id) + '</div></div>' +

          '<div><div class="detail-label">Safety Status</div>' +
          '<div class="detail-value">' +
          SMOMSUI.renderStatusTag(r.status) + '</div></div>' +

          '<div><div class="detail-label">Worker Name</div>' +
          '<div class="detail-value fw-medium">' +
          SMOMSUI.escapeHtml(r.worker_name) + '</div></div>' +

          '<div><div class="detail-label">Mining Location</div>' +
          '<div class="detail-value">' +
          SMOMSUI.escapeHtml(r.mining_location) + '</div></div>' +

          '<div><div class="detail-label">Safety Record Type</div>' +
          '<div class="detail-value">' +
          SMOMSUI.renderStatusTag(r.record_type) + '</div></div>' +

          '<div><div class="detail-label">Record Date</div>' +
          '<div class="detail-value tabular-nums">' +
          SMOMSUI.escapeHtml(
            SMOMSUI.formatDate(r.record_date)
          ) + '</div></div>' +

          '<div class="detail-item-full pt-2 border-top">' +
          '<div class="detail-label">Description</div>' +
          '<div class="detail-value">' +
          SMOMSUI.escapeHtml(r.description) + '</div></div>' +

        '</div>';

      viewModal.show();
    }

    function validateForm() {
      SMOMSUI.clearFormValidation(form);

      let valid = true;

      const editId = fields.id.value
        ? Number(fields.id.value)
        : null;

      const code = fields.safety_id.value.trim().toUpperCase();
      const workerName = fields.worker_name.value.trim();
      const location = fields.mining_location.value.trim();
      const recordType = fields.record_type.value;
      const recordDate = fields.record_date.value;
      const status = fields.status.value;
      const description = fields.description.value.trim();

      if (!code) {
        SMOMSUI.setFieldError(
          fields.safety_id,
          'Safety Record ID is required.'
        );
        valid = false;

      } else {
        const duplicate = safetyRows.some(function (r) {
          return String(r.safety_id).toUpperCase() === code &&
                 Number(r.id) !== editId;
        });

        if (duplicate) {
          SMOMSUI.setFieldError(
            fields.safety_id,
            'This Safety Record ID already exists.'
          );
          valid = false;
        }
      }

      if (!workerName || workerName.length < 2) {
        SMOMSUI.setFieldError(
          fields.worker_name,
          'Enter a valid worker name.'
        );
        valid = false;
      }

      if (!location || location.length < 3) {
        SMOMSUI.setFieldError(
          fields.mining_location,
          'Enter a mining location.'
        );
        valid = false;
      }

      if (!recordType) {
        SMOMSUI.setFieldError(
          fields.record_type,
          'Select a safety record type.'
        );
        valid = false;
      }

      if (!recordDate) {
        SMOMSUI.setFieldError(
          fields.record_date,
          'Select a record date.'
        );
        valid = false;
      }

      if (!status) {
        SMOMSUI.setFieldError(
          fields.status,
          'Select safety status.'
        );
        valid = false;
      }

      if (!description || description.length < 10) {
        SMOMSUI.setFieldError(
          fields.description,
          'Enter a description of at least 10 characters.'
        );
        valid = false;
      }

      if (!valid) return null;

      const matchedWorker = workerRows.find(function (w) {
        return String(w.full_name).toLowerCase() ===
               workerName.toLowerCase();
      });

      return {
        safety_id: code,
        worker_id: matchedWorker ? matchedWorker.worker_id : '',
        worker_name: workerName,
        mining_location: location,
        record_type: recordType,
        record_date: recordDate,
        status: status,
        description: description
      };
    }

    async function deleteRecord(id) {
      const r = safetyRows.find(function (item) {
        return Number(item.id) === Number(id);
      });

      if (!r) return;

      SMOMSUI.confirmDelete({
        title: 'Delete Safety Record',
        message: 'Delete safety record ' + r.safety_id +
          ' (' + r.record_type + ' — ' + r.worker_name + ')?',

        onConfirm: async function () {
          try {
            await SMOMSAPI.deleteSafety(r.id);

            safetyRows = safetyRows.filter(function (item) {
              return Number(item.id) !== Number(r.id);
            });

            renderTable();

            SMOMSUI.showToast(
              'Safety record ' + r.safety_id + ' deleted.',
              'success'
            );

          } catch (error) {
            console.error(error);
            SMOMSUI.showToast(
              'Unable to delete safety record.',
              'error'
            );
          }
        }
      });
    }

    // ADD AND UPDATE RECORDS
    form.addEventListener('submit', async function (event) {
      event.preventDefault();

      const payload = validateForm();
      if (!payload) return;

      const editId = fields.id.value
        ? Number(fields.id.value)
        : null;

      submitBtn.disabled = true;

      try {
        if (editId) {
          const updated = await SMOMSAPI.updateSafety(
            editId,
            payload
          );

          safetyRows = safetyRows.map(function (r) {
            return Number(r.id) === editId ? updated : r;
          });

          SMOMSUI.showToast(
            'Safety record ' + payload.safety_id + ' updated.',
            'success'
          );

        } else {
          const created = await SMOMSAPI.addSafety(payload);

          safetyRows.push(created);

          SMOMSUI.showToast(
            'Safety record ' + payload.safety_id + ' added.',
            'success'
          );
        }

        formModal.hide();
        renderTable();

      } catch (error) {
        console.error('Safety save error:', error);

        SMOMSUI.showToast(
          'Unable to save safety record: ' + error.message,
          'error'
        );

      } finally {
        submitBtn.disabled = false;
      }
    });

    // BUTTON EVENTS
    addBtn.addEventListener('click', openAddModal);

    viewEditBtn.addEventListener('click', function () {
      viewModal.hide();

      if (activeViewId !== null) {
        openEditModal(activeViewId);
      }
    });

    tbody.addEventListener('click', function (event) {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;

      const action = btn.getAttribute('data-action');
      const id = Number(btn.getAttribute('data-id'));

      if (action === 'view') openViewModal(id);
      if (action === 'edit') openEditModal(id);
      if (action === 'delete') deleteRecord(id);
    });

    // SEARCH AND FILTER EVENTS
    searchInput.addEventListener('input', renderTable);
    typeFilter.addEventListener('change', renderTable);
    statusFilter.addEventListener('change', renderTable);

    clearFiltersBtn.addEventListener('click', function () {
      searchInput.value = '';
      typeFilter.value = '';
      statusFilter.value = '';

      renderTable();
    });

    // INITIAL LOAD
    loadData();

  });
})();

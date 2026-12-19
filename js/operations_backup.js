/**
 * Smart Mining Operation Management System — Mining Operations Module
 */
(function () {
  'use strict';

  const COLLECTION = 'operations';

  document.addEventListener('DOMContentLoaded', function () {
    const tbody = document.getElementById('operationsTableBody');
    if (!tbody) return;

    const searchInput = document.getElementById('operationSearch');
    const mineralFilter = document.getElementById('operationMineralFilter');
    const statusFilter = document.getElementById('operationStatusFilter');
    const clearFiltersBtn = document.getElementById('operationClearFiltersBtn');
    const tableSummary = document.getElementById('operationsTableSummary');
    const addBtn = document.getElementById('addOperationBtn');

    const formModalEl = document.getElementById('operationFormModal');
    const formModal = window.bootstrap.Modal.getOrCreateInstance(formModalEl);
    const formModalTitle = document.getElementById('operationFormModalTitle');
    const form = document.getElementById('operationForm');
    const submitBtn = document.getElementById('operationSubmitBtn');

    const viewModalEl = document.getElementById('operationViewModal');
    const viewModal = window.bootstrap.Modal.getOrCreateInstance(viewModalEl);
    const viewBody = document.getElementById('operationViewBody');
    const viewEditBtn = document.getElementById('operationViewEditBtn');

    const workersChecklist = document.getElementById('operationWorkersChecklist');
    const equipmentChecklist = document.getElementById('operationEquipmentChecklist');
    const workersCountLabel = document.getElementById('selectedWorkersCount');
    const equipmentCountLabel = document.getElementById('selectedEquipmentCount');
    const workersError = document.getElementById('operationWorkersError');
    const equipmentError = document.getElementById('operationEquipmentError');

    const fields = {
      id: document.getElementById('operationRecordId'),
      operation_id: document.getElementById('operationIdInput'),
      mining_location: document.getElementById('operationLocation'),
      operation_type: document.getElementById('operationType'),
      mineral_type: document.getElementById('operationMineral'),
      start_date: document.getElementById('operationStartDate'),
      end_date: document.getElementById('operationEndDate'),
      status: document.getElementById('operationStatus')
    };

    let activeViewId = null;

    function updateSummary(rows) {
      document.getElementById('opCountTotal').textContent = rows.length;
      document.getElementById('opCountActive').textContent = rows.filter(function (o) { return o.status === 'Active'; }).length;
      document.getElementById('opCountPlanned').textContent = rows.filter(function (o) { return o.status === 'Planned'; }).length;
      document.getElementById('opCountCompleted').textContent = rows.filter(function (o) { return o.status === 'Completed'; }).length;
    }

    function updateSelectionCounts() {
      const wCount = workersChecklist.querySelectorAll('input[type="checkbox"]:checked').length;
      const eCount = equipmentChecklist.querySelectorAll('input[type="checkbox"]:checked').length;
      workersCountLabel.textContent = wCount + ' selected';
      equipmentCountLabel.textContent = eCount + ' selected';
      if (wCount > 0) workersError.classList.add('d-none');
      if (eCount > 0) equipmentError.classList.add('d-none');
    }

    function populateChecklists(selectedWorkers, selectedEquipment) {
      const workerSet = new Set(Array.isArray(selectedWorkers) ? selectedWorkers : []);
      const equipSet = new Set(Array.isArray(selectedEquipment) ? selectedEquipment : []);

      const workers = SMOMSStore.getAll('workers');
      if (workers.length === 0) {
        workersChecklist.innerHTML = '<div class="text-muted small p-2">No workers available. Add workers first.</div>';
      } else {
        workersChecklist.innerHTML = workers.map(function (w) {
          const checked = workerSet.has(w.worker_id) ? ' checked' : '';
          return (
            '<label class="checklist-item">' +
              '<input type="checkbox" class="form-check-input" name="assigned_workers" value="' + SMOMSUI.escapeHtml(w.worker_id) + '"' + checked + '>' +
              '<span>' +
                '<span class="fw-medium">' + SMOMSUI.escapeHtml(w.full_name) + '</span> ' +
                '<span class="code-id">(' + SMOMSUI.escapeHtml(w.worker_id) + ')</span>' +
                '<span class="d-block small text-muted">' + SMOMSUI.escapeHtml(w.job_role) + ' · ' + SMOMSUI.escapeHtml(w.attendance) + '</span>' +
              '</span>' +
            '</label>'
          );
        }).join('');
      }

      const equipment = SMOMSStore.getAll('equipment');
      if (equipment.length === 0) {
        equipmentChecklist.innerHTML = '<div class="text-muted small p-2">No equipment available. Add equipment first.</div>';
      } else {
        equipmentChecklist.innerHTML = equipment.map(function (eq) {
          const checked = equipSet.has(eq.equipment_id) ? ' checked' : '';
          return (
            '<label class="checklist-item">' +
              '<input type="checkbox" class="form-check-input" name="assigned_equipment" value="' + SMOMSUI.escapeHtml(eq.equipment_id) + '"' + checked + '>' +
              '<span>' +
                '<span class="fw-medium">' + SMOMSUI.escapeHtml(eq.equipment_name) + '</span> ' +
                '<span class="code-id">(' + SMOMSUI.escapeHtml(eq.equipment_id) + ')</span>' +
                '<span class="d-block small text-muted">' + SMOMSUI.escapeHtml(eq.equipment_type) + ' · ' + SMOMSUI.escapeHtml(eq.status) + '</span>' +
              '</span>' +
            '</label>'
          );
        }).join('');
      }

      updateSelectionCounts();
    }

    function getFilteredRows(rows) {
      const query = searchInput.value.trim().toLowerCase();
      const mineral = mineralFilter.value;
      const status = statusFilter.value;

      clearFiltersBtn.classList.toggle('d-none', !(query || mineral || status));

      return rows.filter(function (op) {
        if (mineral && op.mineral_type !== mineral) return false;
        if (status && op.status !== status) return false;
        if (query) {
          const haystack = [
            op.operation_id,
            op.mining_location,
            op.operation_type,
            op.mineral_type,
            op.status,
            (op.assigned_workers || []).join(' '),
            (op.assigned_equipment || []).join(' ')
          ].join(' ').toLowerCase();
          if (haystack.indexOf(query) === -1) return false;
        }
        return true;
      });
    }

    function renderTable() {
      const allRows = SMOMSStore.getAll(COLLECTION);
      updateSummary(allRows);
      const filtered = getFilteredRows(allRows);

      if (filtered.length === 0) {
        const isFiltered = allRows.length > 0;
        tbody.innerHTML = SMOMSUI.renderEmptyState(
          9,
          isFiltered ? 'No matching operations found' : 'No mining operations scheduled',
          isFiltered ? 'Try adjusting your search or filter criteria.' : 'Click "Add Operation" to schedule a mining activity.'
        );
      } else {
        tbody.innerHTML = filtered.map(function (op) {
          const wCount = Array.isArray(op.assigned_workers) ? op.assigned_workers.length : 0;
          const eCount = Array.isArray(op.assigned_equipment) ? op.assigned_equipment.length : 0;
          const schedule = SMOMSUI.formatShortDate(op.start_date) + ' – ' + SMOMSUI.formatDate(op.end_date);

          return (
            '<tr>' +
              '<td><span class="code-id">' + SMOMSUI.escapeHtml(op.operation_id) + '</span></td>' +
              '<td class="fw-medium">' + SMOMSUI.escapeHtml(op.mining_location) + '</td>' +
              '<td>' + SMOMSUI.escapeHtml(op.operation_type) + '</td>' +
              '<td>' + SMOMSUI.escapeHtml(op.mineral_type) + '</td>' +
              '<td class="tabular-nums text-end">' + wCount + '</td>' +
              '<td class="tabular-nums text-end">' + eCount + '</td>' +
              '<td class="tabular-nums text-nowrap text-muted">' + SMOMSUI.escapeHtml(schedule) + '</td>' +
              '<td>' + SMOMSUI.renderStatusTag(op.status) + '</td>' +
              '<td class="text-end">' +
                '<div class="row-actions">' +
                  '<button type="button" class="action-btn" data-action="view" data-id="' + op.id + '" title="View details" aria-label="View operation ' + SMOMSUI.escapeHtml(op.operation_id) + '">' +
                    '<i class="bi bi-eye"></i>' +
                  '</button>' +
                  '<button type="button" class="action-btn" data-action="edit" data-id="' + op.id + '" title="Edit operation" aria-label="Edit operation ' + SMOMSUI.escapeHtml(op.operation_id) + '">' +
                    '<i class="bi bi-pencil"></i>' +
                  '</button>' +
                  '<button type="button" class="action-btn delete" data-action="delete" data-id="' + op.id + '" title="Delete operation" aria-label="Delete operation ' + SMOMSUI.escapeHtml(op.operation_id) + '">' +
                    '<i class="bi bi-trash"></i>' +
                  '</button>' +
                '</div>' +
              '</td>' +
            '</tr>'
          );
        }).join('');
      }

      tableSummary.textContent = 'Showing ' + filtered.length + ' of ' + allRows.length + ' operation' + (allRows.length === 1 ? '' : 's');
    }

    function openAddModal() {
      SMOMSUI.clearFormValidation(form);
      workersError.classList.add('d-none');
      equipmentError.classList.add('d-none');
      form.reset();
      fields.id.value = '';
      fields.operation_id.value = SMOMSStore.generateNextCode(COLLECTION, 'OPR', 'operation_id', 3001);
      fields.start_date.value = SMOMSStore.getTodayIso();
      fields.end_date.value = SMOMSStore.getIsoDateOffset(14);
      fields.status.value = 'Planned';
      populateChecklists([], []);
      formModalTitle.textContent = 'Add Mining Operation';
      submitBtn.textContent = 'Save Operation';
      formModal.show();
    }

    function openEditModal(id) {
      const op = SMOMSStore.getById(COLLECTION, id);
      if (!op) return;
      SMOMSUI.clearFormValidation(form);
      workersError.classList.add('d-none');
      equipmentError.classList.add('d-none');
      fields.id.value = op.id;
      fields.operation_id.value = op.operation_id;
      fields.mining_location.value = op.mining_location;
      fields.operation_type.value = op.operation_type;
      fields.mineral_type.value = op.mineral_type;
      fields.start_date.value = op.start_date;
      fields.end_date.value = op.end_date;
      fields.status.value = op.status;
      populateChecklists(op.assigned_workers, op.assigned_equipment);
      formModalTitle.textContent = 'Edit Mining Operation';
      submitBtn.textContent = 'Update Operation';
      formModal.show();
    }

    function openViewModal(id) {
      const op = SMOMSStore.getById(COLLECTION, id);
      if (!op) return;
      activeViewId = op.id;

      const workersMap = {};
      SMOMSStore.getAll('workers').forEach(function (w) { workersMap[w.worker_id] = w; });

      const equipMap = {};
      SMOMSStore.getAll('equipment').forEach(function (eq) { equipMap[eq.equipment_id] = eq; });

      const assignedWorkers = Array.isArray(op.assigned_workers) ? op.assigned_workers : [];
      const assignedEquip = Array.isArray(op.assigned_equipment) ? op.assigned_equipment : [];

      const workersHtml = assignedWorkers.length === 0
        ? '<span class="text-muted">No workers assigned</span>'
        : '<ul class="list-unstyled mb-0">' + assignedWorkers.map(function (code) {
            const w = workersMap[code];
            return w
              ? '<li class="mb-1"><span class="code-id">' + SMOMSUI.escapeHtml(w.worker_id) + '</span> — ' +
                SMOMSUI.escapeHtml(w.full_name) + ' <span class="text-muted small">(' + SMOMSUI.escapeHtml(w.job_role) + ')</span></li>'
              : '<li class="mb-1"><span class="code-id">' + SMOMSUI.escapeHtml(code) + '</span> <span class="text-muted small">(Record removed)</span></li>';
          }).join('') + '</ul>';

      const equipHtml = assignedEquip.length === 0
        ? '<span class="text-muted">No equipment assigned</span>'
        : '<ul class="list-unstyled mb-0">' + assignedEquip.map(function (code) {
            const eq = equipMap[code];
            return eq
              ? '<li class="mb-1"><span class="code-id">' + SMOMSUI.escapeHtml(eq.equipment_id) + '</span> — ' +
                SMOMSUI.escapeHtml(eq.equipment_name) + ' ' + SMOMSUI.renderStatusTag(eq.status) + '</li>'
              : '<li class="mb-1"><span class="code-id">' + SMOMSUI.escapeHtml(code) + '</span> <span class="text-muted small">(Record removed)</span></li>';
          }).join('') + '</ul>';

      const linkedProduction = SMOMSStore.getAll('production').filter(function (p) {
        return p.operation_id === op.operation_id;
      });

      viewBody.innerHTML =
        '<div class="detail-grid">' +
          '<div><div class="detail-label">Operation ID</div><div class="detail-value code-id">' + SMOMSUI.escapeHtml(op.operation_id) + '</div></div>' +
          '<div><div class="detail-label">Status</div><div class="detail-value">' + SMOMSUI.renderStatusTag(op.status) + '</div></div>' +
          '<div><div class="detail-label">Mining Location</div><div class="detail-value fw-medium">' + SMOMSUI.escapeHtml(op.mining_location) + '</div></div>' +
          '<div><div class="detail-label">Operation Type</div><div class="detail-value">' + SMOMSUI.escapeHtml(op.operation_type) + '</div></div>' +
          '<div><div class="detail-label">Mineral Type</div><div class="detail-value">' + SMOMSUI.escapeHtml(op.mineral_type) + '</div></div>' +
          '<div><div class="detail-label">Schedule</div><div class="detail-value tabular-nums">' +
            SMOMSUI.escapeHtml(SMOMSUI.formatDate(op.start_date)) + ' to ' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(op.end_date)) +
          '</div></div>' +
          '<div class="pt-2 border-top"><div class="detail-label">Assigned Workers (' + assignedWorkers.length + ')</div><div class="detail-value">' + workersHtml + '</div></div>' +
          '<div class="pt-2 border-top"><div class="detail-label">Assigned Equipment (' + assignedEquip.length + ')</div><div class="detail-value">' + equipHtml + '</div></div>' +
          '<div class="detail-item-full pt-2 border-top"><div class="detail-label">Linked Production Logs</div><div class="detail-value">' +
            linkedProduction.length + ' record' + (linkedProduction.length === 1 ? '' : 's') +
          '</div></div>' +
        '</div>';

      viewModal.show();
    }

    function validateForm() {
      SMOMSUI.clearFormValidation(form);
      workersError.classList.add('d-none');
      equipmentError.classList.add('d-none');
      let valid = true;

      const editId = fields.id.value ? Number(fields.id.value) : null;
      const code = fields.operation_id.value.trim().toUpperCase();
      const location = fields.mining_location.value.trim();
      const opType = fields.operation_type.value;
      const mineral = fields.mineral_type.value;
      const startDate = fields.start_date.value;
      const endDate = fields.end_date.value;
      const status = fields.status.value;

      const selectedWorkers = Array.from(workersChecklist.querySelectorAll('input[type="checkbox"]:checked')).map(function (cb) {
        return cb.value;
      });
      const selectedEquipment = Array.from(equipmentChecklist.querySelectorAll('input[type="checkbox"]:checked')).map(function (cb) {
        return cb.value;
      });

      if (!code) {
        SMOMSUI.setFieldError(fields.operation_id, 'Operation ID is required.');
        valid = false;
      } else {
        const duplicate = SMOMSStore.getAll(COLLECTION).some(function (op) {
          return String(op.operation_id).toUpperCase() === code && Number(op.id) !== editId;
        });
        if (duplicate) {
          SMOMSUI.setFieldError(fields.operation_id, 'This Operation ID already exists.');
          valid = false;
        }
      }

      if (!location || location.length < 3) {
        SMOMSUI.setFieldError(fields.mining_location, 'Enter a valid mining location.');
        valid = false;
      }

      if (!opType) {
        SMOMSUI.setFieldError(fields.operation_type, 'Select an operation type.');
        valid = false;
      }

      if (!mineral) {
        SMOMSUI.setFieldError(fields.mineral_type, 'Select a mineral type.');
        valid = false;
      }

      if (!startDate) {
        SMOMSUI.setFieldError(fields.start_date, 'Select a start date.');
        valid = false;
      }

      if (!endDate) {
        SMOMSUI.setFieldError(fields.end_date, 'Select an end date.');
        valid = false;
      } else if (startDate && endDate < startDate) {
        SMOMSUI.setFieldError(fields.end_date, 'End date must be on or after the start date.');
        valid = false;
      }

      if (!status) {
        SMOMSUI.setFieldError(fields.status, 'Select operation status.');
        valid = false;
      }

      const workersExist = SMOMSStore.getAll('workers').length > 0;
      const equipExist = SMOMSStore.getAll('equipment').length > 0;

      if (workersExist && selectedWorkers.length === 0) {
        workersError.textContent = 'Assign at least one worker.';
        workersError.classList.remove('d-none');
        valid = false;
      }

      if (equipExist && selectedEquipment.length === 0) {
        equipmentError.textContent = 'Assign at least one equipment item.';
        equipmentError.classList.remove('d-none');
        valid = false;
      }

      if (!valid) return null;

      return {
        operation_id: code,
        mining_location: location,
        operation_type: opType,
        mineral_type: mineral,
        assigned_workers: selectedWorkers,
        assigned_equipment: selectedEquipment,
        start_date: startDate,
        end_date: endDate,
        status: status
      };
    }

    function deleteOperation(id) {
      const op = SMOMSStore.getById(COLLECTION, id);
      if (!op) return;

      const linkedProd = SMOMSStore.getAll('production').filter(function (p) {
        return p.operation_id === op.operation_id;
      }).length;
      const extraNote = linkedProd > 0
        ? ' ' + linkedProd + ' linked production record' + (linkedProd === 1 ? ' will remain' : 's will remain') + ' unassigned.'
        : '';

      SMOMSUI.confirmDelete({
        title: 'Delete Mining Operation',
        message: 'Delete operation ' + op.operation_id + ' (' + op.mining_location + ')?' + extraNote,
        onConfirm: function () {
          if (linkedProd > 0) {
            const updatedProd = SMOMSStore.getAll('production').map(function (p) {
              return p.operation_id === op.operation_id ? Object.assign({}, p, { operation_id: '' }) : p;
            });
            SMOMSStore.saveAll('production', updatedProd);
          }

          SMOMSStore.remove(COLLECTION, op.id);
          renderTable();
          SMOMSUI.showToast('Operation ' + op.operation_id + ' deleted.', 'success');
        }
      });
    }

    workersChecklist.addEventListener('change', updateSelectionCounts);
    equipmentChecklist.addEventListener('change', updateSelectionCounts);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const payload = validateForm();
      if (!payload) return;

      const editId = fields.id.value ? Number(fields.id.value) : null;
      if (editId) {
        const previous = SMOMSStore.getById(COLLECTION, editId);
        SMOMSStore.update(COLLECTION, editId, payload);

        if (previous && previous.operation_id !== payload.operation_id) {
          const updatedProd = SMOMSStore.getAll('production').map(function (p) {
            return p.operation_id === previous.operation_id
              ? Object.assign({}, p, { operation_id: payload.operation_id })
              : p;
          });
          SMOMSStore.saveAll('production', updatedProd);
        }

        SMOMSUI.showToast('Operation ' + payload.operation_id + ' updated.', 'success');
      } else {
        SMOMSStore.create(COLLECTION, payload);
        SMOMSUI.showToast('Operation ' + payload.operation_id + ' added.', 'success');
      }

      formModal.hide();
      renderTable();
    });

    addBtn.addEventListener('click', openAddModal);

    viewEditBtn.addEventListener('click', function () {
      viewModal.hide();
      if (activeViewId !== null) openEditModal(activeViewId);
    });

    tbody.addEventListener('click', function (event) {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = Number(btn.getAttribute('data-id'));
      if (action === 'view') openViewModal(id);
      if (action === 'edit') openEditModal(id);
      if (action === 'delete') deleteOperation(id);
    });

    searchInput.addEventListener('input', renderTable);
    mineralFilter.addEventListener('change', renderTable);
    statusFilter.addEventListener('change', renderTable);
    clearFiltersBtn.addEventListener('click', function () {
      searchInput.value = '';
      mineralFilter.value = '';
      statusFilter.value = '';
      renderTable();
    });

    renderTable();
  });
})();

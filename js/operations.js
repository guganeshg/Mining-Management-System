
/**
 * Smart Mining Operation Management System
 * Operations Module - Django API + MySQL
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {

    const tbody = document.getElementById('operationsTableBody');
    if (!tbody) return;

    const searchInput = document.getElementById('operationSearch');
    const mineralFilter = document.getElementById('operationMineralFilter');
    const statusFilter = document.getElementById('operationStatusFilter');
    const clearFiltersBtn = document.getElementById('operationClearFiltersBtn');
    const tableSummary = document.getElementById('operationsTableSummary');
    const addBtn = document.getElementById('addOperationBtn');

    const formModal = bootstrap.Modal.getOrCreateInstance(
      document.getElementById('operationFormModal')
    );

    const formModalTitle = document.getElementById('operationFormModalTitle');
    const form = document.getElementById('operationForm');
    const submitBtn = document.getElementById('operationSubmitBtn');

    const viewModal = bootstrap.Modal.getOrCreateInstance(
      document.getElementById('operationViewModal')
    );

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

    let operationRows = [];
    let workerRows = [];
    let equipmentRows = [];
    let activeViewId = null;

    // LOAD DATA FROM DJANGO API
    async function loadAllData() {
      try {
        const results = await Promise.all([
          SMOMSAPI.getOperations(),
          SMOMSAPI.getWorkers(),
          SMOMSAPI.getEquipment()
        ]);

        operationRows = results[0];
        workerRows = results[1];
        equipmentRows = results[2];

        renderTable();

      } catch (error) {
        console.error(error);
        SMOMSUI.showToast(
          'Unable to load operations. Check Django server.',
          'error'
        );
      }
    }

    function updateSummary(rows) {
      document.getElementById('opCountTotal').textContent = rows.length;

      document.getElementById('opCountActive').textContent =
        rows.filter(o => o.status === 'Active').length;

      document.getElementById('opCountPlanned').textContent =
        rows.filter(o => o.status === 'Planned').length;

      document.getElementById('opCountCompleted').textContent =
        rows.filter(o => o.status === 'Completed').length;
    }

    function updateSelectionCounts() {
      const wCount =
        workersChecklist.querySelectorAll('input:checked').length;

      const eCount =
        equipmentChecklist.querySelectorAll('input:checked').length;

      workersCountLabel.textContent = wCount + ' selected';
      equipmentCountLabel.textContent = eCount + ' selected';

      if (wCount > 0) workersError.classList.add('d-none');
      if (eCount > 0) equipmentError.classList.add('d-none');
    }

    // LOAD WORKERS AND EQUIPMENT FROM MYSQL DATA
    function populateChecklists(selectedWorkers, selectedEquipment) {

      const workerSet = new Set(selectedWorkers || []);
      const equipSet = new Set(selectedEquipment || []);

      if (workerRows.length === 0) {
        workersChecklist.innerHTML =
          '<div class="text-muted small p-2">No workers available. Add workers first.</div>';
      } else {
        workersChecklist.innerHTML = workerRows.map(w => {
          const checked = workerSet.has(w.worker_id) ? ' checked' : '';

          return `
            <label class="checklist-item">
              <input type="checkbox"
                class="form-check-input"
                name="assigned_workers"
                value="${SMOMSUI.escapeHtml(w.worker_id)}"${checked}>
              <span>
                <span class="fw-medium">
                  ${SMOMSUI.escapeHtml(w.full_name)}
                </span>
                <span class="code-id">
                  (${SMOMSUI.escapeHtml(w.worker_id)})
                </span>
                <span class="d-block small text-muted">
                  ${SMOMSUI.escapeHtml(w.job_role)} ·
                  ${SMOMSUI.escapeHtml(w.attendance)}
                </span>
              </span>
            </label>
          `;
        }).join('');
      }

      if (equipmentRows.length === 0) {
        equipmentChecklist.innerHTML =
          '<div class="text-muted small p-2">No equipment available. Add equipment first.</div>';
      } else {
        equipmentChecklist.innerHTML = equipmentRows.map(eq => {
          const checked = equipSet.has(eq.equipment_id) ? ' checked' : '';

          return `
            <label class="checklist-item">
              <input type="checkbox"
                class="form-check-input"
                name="assigned_equipment"
                value="${SMOMSUI.escapeHtml(eq.equipment_id)}"${checked}>
              <span>
                <span class="fw-medium">
                  ${SMOMSUI.escapeHtml(eq.equipment_name)}
                </span>
                <span class="code-id">
                  (${SMOMSUI.escapeHtml(eq.equipment_id)})
                </span>
                <span class="d-block small text-muted">
                  ${SMOMSUI.escapeHtml(eq.equipment_type)} ·
                  ${SMOMSUI.escapeHtml(eq.status)}
                </span>
              </span>
            </label>
          `;
        }).join('');
      }

      updateSelectionCounts();
    }

    function getFilteredRows() {
      const query = searchInput.value.trim().toLowerCase();
      const mineral = mineralFilter.value;
      const status = statusFilter.value;

      clearFiltersBtn.classList.toggle(
        'd-none',
        !(query || mineral || status)
      );

      return operationRows.filter(op => {

        if (mineral && op.mineral_type !== mineral) return false;
        if (status && op.status !== status) return false;

        if (query) {
          const haystack = [
            op.operation_id,
            op.mining_location,
            op.operation_type,
            op.mineral_type,
            op.status,
            ...(op.assigned_workers || []),
            ...(op.assigned_equipment || [])
          ].join(' ').toLowerCase();

          if (!haystack.includes(query)) return false;
        }

        return true;
      });
    }

    function renderTable() {
      updateSummary(operationRows);

      const filtered = getFilteredRows();

      if (filtered.length === 0) {
        const isFiltered = operationRows.length > 0;

        tbody.innerHTML = SMOMSUI.renderEmptyState(
          9,
          isFiltered
            ? 'No matching operations found'
            : 'No mining operations scheduled',
          isFiltered
            ? 'Try adjusting your search or filter criteria.'
            : 'Click "Add Operation" to schedule a mining activity.'
        );

      } else {
        tbody.innerHTML = filtered.map(op => {

          const wCount = (op.assigned_workers || []).length;
          const eCount = (op.assigned_equipment || []).length;

          const schedule =
            SMOMSUI.formatShortDate(op.start_date) +
            ' – ' +
            SMOMSUI.formatDate(op.end_date);

          return `
            <tr>
              <td>
                <span class="code-id">
                  ${SMOMSUI.escapeHtml(op.operation_id)}
                </span>
              </td>
              <td class="fw-medium">
                ${SMOMSUI.escapeHtml(op.mining_location)}
              </td>
              <td>${SMOMSUI.escapeHtml(op.operation_type)}</td>
              <td>${SMOMSUI.escapeHtml(op.mineral_type)}</td>
              <td class="tabular-nums text-end">${wCount}</td>
              <td class="tabular-nums text-end">${eCount}</td>
              <td class="tabular-nums text-nowrap text-muted">
                ${SMOMSUI.escapeHtml(schedule)}
              </td>
              <td>${SMOMSUI.renderStatusTag(op.status)}</td>
              <td class="text-end">
                <div class="row-actions">
                  <button type="button" class="action-btn"
                    data-action="view" data-id="${op.id}">
                    <i class="bi bi-eye"></i>
                  </button>
                  <button type="button" class="action-btn"
                    data-action="edit" data-id="${op.id}">
                    <i class="bi bi-pencil"></i>
                  </button>
                  <button type="button" class="action-btn delete"
                    data-action="delete" data-id="${op.id}">
                    <i class="bi bi-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }

      tableSummary.textContent =
        `Showing ${filtered.length} of ${operationRows.length} operations`;
    }

    function generateOperationCode() {
      const numbers = operationRows.map(op => {
        const match = String(op.operation_id).match(/^OPR-(\d+)$/);
        return match ? Number(match[1]) : 3000;
      });

      const nextNumber = Math.max(3000, ...numbers) + 1;

      return 'OPR-' + nextNumber;
    }

    function openAddModal() {
      SMOMSUI.clearFormValidation(form);

      workersError.classList.add('d-none');
      equipmentError.classList.add('d-none');

      form.reset();

      fields.id.value = '';
      fields.operation_id.value = generateOperationCode();

      fields.start_date.value = new Date().toISOString().slice(0, 10);

      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 14);
      fields.end_date.value = endDate.toISOString().slice(0, 10);

      fields.status.value = 'Planned';

      populateChecklists([], []);

      formModalTitle.textContent = 'Add Mining Operation';
      submitBtn.textContent = 'Save Operation';

      formModal.show();
    }

    function openEditModal(id) {
      const op = operationRows.find(o => Number(o.id) === Number(id));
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

      populateChecklists(
        op.assigned_workers,
        op.assigned_equipment
      );

      formModalTitle.textContent = 'Edit Mining Operation';
      submitBtn.textContent = 'Update Operation';

      formModal.show();
    }

    function openViewModal(id) {
      const op = operationRows.find(o => Number(o.id) === Number(id));
      if (!op) return;

      activeViewId = op.id;

      const assignedWorkers = op.assigned_workers || [];
      const assignedEquip = op.assigned_equipment || [];

      const workersHtml = assignedWorkers.length === 0
        ? '<span class="text-muted">No workers assigned</span>'
        : '<ul class="list-unstyled mb-0">' +
          assignedWorkers.map(code => {
            const w = workerRows.find(x => x.worker_id === code);

            return w
              ? `<li class="mb-1">
                  <span class="code-id">${SMOMSUI.escapeHtml(w.worker_id)}</span>
                  — ${SMOMSUI.escapeHtml(w.full_name)}
                  <span class="text-muted small">
                    (${SMOMSUI.escapeHtml(w.job_role)})
                  </span>
                </li>`
              : `<li>${SMOMSUI.escapeHtml(code)} (Record removed)</li>`;
          }).join('') + '</ul>';

      const equipHtml = assignedEquip.length === 0
        ? '<span class="text-muted">No equipment assigned</span>'
        : '<ul class="list-unstyled mb-0">' +
          assignedEquip.map(code => {
            const eq = equipmentRows.find(x => x.equipment_id === code);

            return eq
              ? `<li class="mb-1">
                  <span class="code-id">${SMOMSUI.escapeHtml(eq.equipment_id)}</span>
                  — ${SMOMSUI.escapeHtml(eq.equipment_name)}
                  ${SMOMSUI.renderStatusTag(eq.status)}
                </li>`
              : `<li>${SMOMSUI.escapeHtml(code)} (Record removed)</li>`;
          }).join('') + '</ul>';

      viewBody.innerHTML = `
        <div class="detail-grid">
          <div>
            <div class="detail-label">Operation ID</div>
            <div class="detail-value code-id">
              ${SMOMSUI.escapeHtml(op.operation_id)}
            </div>
          </div>
          <div>
            <div class="detail-label">Status</div>
            <div class="detail-value">
              ${SMOMSUI.renderStatusTag(op.status)}
            </div>
          </div>
          <div>
            <div class="detail-label">Mining Location</div>
            <div class="detail-value fw-medium">
              ${SMOMSUI.escapeHtml(op.mining_location)}
            </div>
          </div>
          <div>
            <div class="detail-label">Operation Type</div>
            <div class="detail-value">
              ${SMOMSUI.escapeHtml(op.operation_type)}
            </div>
          </div>
          <div>
            <div class="detail-label">Mineral Type</div>
            <div class="detail-value">
              ${SMOMSUI.escapeHtml(op.mineral_type)}
            </div>
          </div>
          <div>
            <div class="detail-label">Schedule</div>
            <div class="detail-value">
              ${SMOMSUI.escapeHtml(SMOMSUI.formatDate(op.start_date))}
              to
              ${SMOMSUI.escapeHtml(SMOMSUI.formatDate(op.end_date))}
            </div>
          </div>
          <div class="pt-2 border-top">
            <div class="detail-label">Assigned Workers (${assignedWorkers.length})</div>
            <div class="detail-value">${workersHtml}</div>
          </div>
          <div class="pt-2 border-top">
            <div class="detail-label">Assigned Equipment (${assignedEquip.length})</div>
            <div class="detail-value">${equipHtml}</div>
          </div>
        </div>
      `;

      viewModal.show();
    }

    function validateForm() {
      SMOMSUI.clearFormValidation(form);

      workersError.classList.add('d-none');
      equipmentError.classList.add('d-none');

      let valid = true;

      const editId = fields.id.value
        ? Number(fields.id.value)
        : null;

      const code = fields.operation_id.value.trim().toUpperCase();
      const location = fields.mining_location.value.trim();
      const opType = fields.operation_type.value;
      const mineral = fields.mineral_type.value;
      const startDate = fields.start_date.value;
      const endDate = fields.end_date.value;
      const status = fields.status.value;

      const selectedWorkers = Array.from(
        workersChecklist.querySelectorAll('input:checked')
      ).map(cb => cb.value);

      const selectedEquipment = Array.from(
        equipmentChecklist.querySelectorAll('input:checked')
      ).map(cb => cb.value);

      if (!code) {
        SMOMSUI.setFieldError(fields.operation_id, 'Operation ID is required.');
        valid = false;
      } else {
        const duplicate = operationRows.some(op =>
          op.operation_id.toUpperCase() === code &&
          Number(op.id) !== editId
        );

        if (duplicate) {
          SMOMSUI.setFieldError(
            fields.operation_id,
            'This Operation ID already exists.'
          );
          valid = false;
        }
      }

      if (!location || location.length < 3) {
        SMOMSUI.setFieldError(
          fields.mining_location,
          'Enter a valid mining location.'
        );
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

      if (!endDate || (startDate && endDate < startDate)) {
        SMOMSUI.setFieldError(
          fields.end_date,
          'Enter a valid end date.'
        );
        valid = false;
      }

      if (!status) {
        SMOMSUI.setFieldError(fields.status, 'Select operation status.');
        valid = false;
      }

      if (workerRows.length > 0 && selectedWorkers.length === 0) {
        workersError.textContent = 'Assign at least one worker.';
        workersError.classList.remove('d-none');
        valid = false;
      }

      if (equipmentRows.length > 0 && selectedEquipment.length === 0) {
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
        start_date: startDate,
        end_date: endDate,
        status: status,
        assigned_workers: selectedWorkers,
        assigned_equipment: selectedEquipment
      };
    }

    // DELETE OPERATION FROM MYSQL
    function deleteOperation(id) {
      const op = operationRows.find(o => Number(o.id) === Number(id));
      if (!op) return;

      SMOMSUI.confirmDelete({
        title: 'Delete Mining Operation',
        message: 'Delete operation ' +
          op.operation_id + ' (' + op.mining_location + ')?',

        onConfirm: async function () {
          try {
            await SMOMSAPI.deleteOperation(op.id);

            await loadAllData();

            SMOMSUI.showToast(
              'Operation ' + op.operation_id + ' deleted.',
              'success'
            );

          } catch (error) {
            console.error(error);
            SMOMSUI.showToast('Unable to delete operation.', 'error');
          }
        }
      });
    }

    // SAVE OR UPDATE OPERATION IN MYSQL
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
          await SMOMSAPI.updateOperation(editId, payload);

          SMOMSUI.showToast(
            'Operation ' + payload.operation_id + ' updated.',
            'success'
          );

        } else {
          await SMOMSAPI.addOperation(payload);

          SMOMSUI.showToast(
            'Operation ' + payload.operation_id + ' added.',
            'success'
          );
        }

        formModal.hide();
        await loadAllData();

      } catch (error) {
        console.error(error);

        SMOMSUI.showToast(
          'Unable to save operation. Check the entered details.',
          'error'
        );

      } finally {
        submitBtn.disabled = false;
      }
    });

    workersChecklist.addEventListener('change', updateSelectionCounts);
    equipmentChecklist.addEventListener('change', updateSelectionCounts);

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

    // INITIAL LOAD
    loadAllData();

  });
})();

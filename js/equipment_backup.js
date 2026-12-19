/**
 * Smart Mining Operation Management System — Equipment Management Module
 */
(function () {
  'use strict';

  const COLLECTION = 'equipment';

  document.addEventListener('DOMContentLoaded', function () {
    const tbody = document.getElementById('equipmentTableBody');
    if (!tbody) return;

    const searchInput = document.getElementById('equipmentSearch');
    const typeFilter = document.getElementById('equipmentTypeFilter');
    const statusFilter = document.getElementById('equipmentStatusFilter');
    const clearFiltersBtn = document.getElementById('equipmentClearFiltersBtn');
    const tableSummary = document.getElementById('equipmentTableSummary');
    const addBtn = document.getElementById('addEquipmentBtn');

    const formModalEl = document.getElementById('equipmentFormModal');
    const formModal = window.bootstrap.Modal.getOrCreateInstance(formModalEl);
    const formModalTitle = document.getElementById('equipmentFormModalTitle');
    const form = document.getElementById('equipmentForm');
    const submitBtn = document.getElementById('equipmentSubmitBtn');

    const viewModalEl = document.getElementById('equipmentViewModal');
    const viewModal = window.bootstrap.Modal.getOrCreateInstance(viewModalEl);
    const viewBody = document.getElementById('equipmentViewBody');
    const viewEditBtn = document.getElementById('equipmentViewEditBtn');

    const fields = {
      id: document.getElementById('equipmentRecordId'),
      equipment_id: document.getElementById('equipmentIdInput'),
      equipment_name: document.getElementById('equipmentName'),
      equipment_type: document.getElementById('equipmentType'),
      model: document.getElementById('equipmentModel'),
      quantity: document.getElementById('equipmentQuantity'),
      status: document.getElementById('equipmentStatus'),
      last_maintenance_date: document.getElementById('lastMaintenanceDate'),
      next_maintenance_date: document.getElementById('nextMaintenanceDate')
    };

    let activeViewId = null;

    function updateSummary(rows) {
      const sumByStatus = function (status) {
        return rows.reduce(function (sum, eq) {
          return eq.status === status ? sum + (Number(eq.quantity) || 0) : sum;
        }, 0);
      };
      const totalUnits = rows.reduce(function (sum, eq) { return sum + (Number(eq.quantity) || 0); }, 0);
      document.getElementById('equipCountTotalUnits').textContent = totalUnits;
      document.getElementById('equipCountOperational').textContent = sumByStatus('Operational');
      document.getElementById('equipCountMaintenance').textContent = sumByStatus('Under Maintenance');
      document.getElementById('equipCountOutOfService').textContent = sumByStatus('Out of Service');
    }

    function getFilteredRows(rows) {
      const query = searchInput.value.trim().toLowerCase();
      const type = typeFilter.value;
      const status = statusFilter.value;

      clearFiltersBtn.classList.toggle('d-none', !(query || type || status));

      return rows.filter(function (eq) {
        if (type && eq.equipment_type !== type) return false;
        if (status && eq.status !== status) return false;
        if (query) {
          const haystack = [eq.equipment_id, eq.equipment_name, eq.equipment_type, eq.model, eq.status].join(' ').toLowerCase();
          if (haystack.indexOf(query) === -1) return false;
        }
        return true;
      });
    }

    function renderTable() {
      const allRows = SMOMSStore.getAll(COLLECTION);
      updateSummary(allRows);
      const filtered = getFilteredRows(allRows);
      const today = SMOMSStore.getTodayIso();

      if (filtered.length === 0) {
        const isFiltered = allRows.length > 0;
        tbody.innerHTML = SMOMSUI.renderEmptyState(
          8,
          isFiltered ? 'No matching equipment found' : 'No equipment added yet',
          isFiltered ? 'Try adjusting your search or filter criteria.' : 'Click "Add Equipment" to add machinery.'
        );
      } else {
        tbody.innerHTML = filtered.map(function (eq) {
          const isOverdue = eq.next_maintenance_date && eq.next_maintenance_date < today;
          const nextMaintHtml = isOverdue
            ? '<span class="text-overdue">' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.next_maintenance_date)) + ' (Overdue)</span>'
            : '<span class="text-muted">' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.next_maintenance_date)) + '</span>';

          return (
            '<tr>' +
              '<td><span class="code-id">' + SMOMSUI.escapeHtml(eq.equipment_id) + '</span></td>' +
              '<td class="fw-medium">' + SMOMSUI.escapeHtml(eq.equipment_name) + '</td>' +
              '<td>' + SMOMSUI.escapeHtml(eq.equipment_type) + '</td>' +
              '<td>' + SMOMSUI.escapeHtml(eq.model) + '</td>' +
              '<td class="tabular-nums text-end">' + SMOMSUI.escapeHtml(eq.quantity) + '</td>' +
              '<td>' + SMOMSUI.renderStatusTag(eq.status) + '</td>' +
              '<td class="tabular-nums text-nowrap">' + nextMaintHtml + '</td>' +
              '<td class="text-end">' +
                '<div class="row-actions">' +
                  '<button type="button" class="action-btn" data-action="view" data-id="' + eq.id + '" title="View details" aria-label="View equipment ' + SMOMSUI.escapeHtml(eq.equipment_name) + '">' +
                    '<i class="bi bi-eye"></i>' +
                  '</button>' +
                  '<button type="button" class="action-btn" data-action="edit" data-id="' + eq.id + '" title="Edit equipment" aria-label="Edit equipment ' + SMOMSUI.escapeHtml(eq.equipment_name) + '">' +
                    '<i class="bi bi-pencil"></i>' +
                  '</button>' +
                  '<button type="button" class="action-btn delete" data-action="delete" data-id="' + eq.id + '" title="Delete equipment" aria-label="Delete equipment ' + SMOMSUI.escapeHtml(eq.equipment_name) + '">' +
                    '<i class="bi bi-trash"></i>' +
                  '</button>' +
                '</div>' +
              '</td>' +
            '</tr>'
          );
        }).join('');
      }

      tableSummary.textContent = 'Showing ' + filtered.length + ' of ' + allRows.length + ' equipment record' + (allRows.length === 1 ? '' : 's');
    }

    function openAddModal() {
      SMOMSUI.clearFormValidation(form);
      form.reset();
      fields.id.value = '';
      fields.equipment_id.value = SMOMSStore.generateNextCode(COLLECTION, 'EQP', 'equipment_id', 2001);
      fields.quantity.value = '1';
      fields.status.value = 'Operational';
      fields.last_maintenance_date.value = SMOMSStore.getTodayIso();
      fields.next_maintenance_date.value = SMOMSStore.getIsoDateOffset(30);
      formModalTitle.textContent = 'Add Equipment';
      submitBtn.textContent = 'Save Equipment';
      formModal.show();
    }

    function openEditModal(id) {
      const eq = SMOMSStore.getById(COLLECTION, id);
      if (!eq) return;
      SMOMSUI.clearFormValidation(form);
      fields.id.value = eq.id;
      fields.equipment_id.value = eq.equipment_id;
      fields.equipment_name.value = eq.equipment_name;
      fields.equipment_type.value = eq.equipment_type;
      fields.model.value = eq.model;
      fields.quantity.value = eq.quantity;
      fields.status.value = eq.status;
      fields.last_maintenance_date.value = eq.last_maintenance_date;
      fields.next_maintenance_date.value = eq.next_maintenance_date;
      formModalTitle.textContent = 'Edit Equipment';
      submitBtn.textContent = 'Update Equipment';
      formModal.show();
    }

    function openViewModal(id) {
      const eq = SMOMSStore.getById(COLLECTION, id);
      if (!eq) return;
      activeViewId = eq.id;

      const today = SMOMSStore.getTodayIso();
      const isOverdue = eq.next_maintenance_date && eq.next_maintenance_date < today;
      const assignedOps = SMOMSStore.getAll('operations').filter(function (op) {
        return Array.isArray(op.assigned_equipment) && op.assigned_equipment.indexOf(eq.equipment_id) !== -1;
      });

      const opsHtml = assignedOps.length === 0
        ? '<span class="text-muted">Not assigned to any operation</span>'
        : '<ul class="list-unstyled mb-0">' + assignedOps.map(function (op) {
            return '<li class="mb-1"><span class="code-id">' + SMOMSUI.escapeHtml(op.operation_id) + '</span> — ' +
              SMOMSUI.escapeHtml(op.mining_location) + ' ' + SMOMSUI.renderStatusTag(op.status) + '</li>';
          }).join('') + '</ul>';

      viewBody.innerHTML =
        '<div class="detail-grid">' +
          '<div><div class="detail-label">Equipment ID</div><div class="detail-value code-id">' + SMOMSUI.escapeHtml(eq.equipment_id) + '</div></div>' +
          '<div><div class="detail-label">Status</div><div class="detail-value">' + SMOMSUI.renderStatusTag(eq.status) + '</div></div>' +
          '<div><div class="detail-label">Equipment Name</div><div class="detail-value fw-medium">' + SMOMSUI.escapeHtml(eq.equipment_name) + '</div></div>' +
          '<div><div class="detail-label">Equipment Type</div><div class="detail-value">' + SMOMSUI.escapeHtml(eq.equipment_type) + '</div></div>' +
          '<div><div class="detail-label">Model</div><div class="detail-value">' + SMOMSUI.escapeHtml(eq.model) + '</div></div>' +
          '<div><div class="detail-label">Quantity</div><div class="detail-value tabular-nums">' + SMOMSUI.escapeHtml(eq.quantity) + ' unit' + (Number(eq.quantity) === 1 ? '' : 's') + '</div></div>' +
          '<div><div class="detail-label">Last Maintenance Date</div><div class="detail-value tabular-nums">' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.last_maintenance_date)) + '</div></div>' +
          '<div><div class="detail-label">Next Maintenance Date</div><div class="detail-value tabular-nums ' + (isOverdue ? 'text-overdue' : '') + '">' +
            SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.next_maintenance_date)) + (isOverdue ? ' (Overdue)' : '') +
          '</div></div>' +
          '<div class="detail-item-full pt-2 border-top"><div class="detail-label">Assigned Operations (' + assignedOps.length + ')</div><div class="detail-value">' + opsHtml + '</div></div>' +
        '</div>';

      viewModal.show();
    }

    function validateForm() {
      SMOMSUI.clearFormValidation(form);
      let valid = true;

      const editId = fields.id.value ? Number(fields.id.value) : null;
      const code = fields.equipment_id.value.trim().toUpperCase();
      const name = fields.equipment_name.value.trim();
      const type = fields.equipment_type.value;
      const model = fields.model.value.trim();
      const qtyRaw = fields.quantity.value.trim();
      const qty = parseInt(qtyRaw, 10);
      const status = fields.status.value;
      const lastDate = fields.last_maintenance_date.value;
      const nextDate = fields.next_maintenance_date.value;

      if (!code) {
        SMOMSUI.setFieldError(fields.equipment_id, 'Equipment ID is required.');
        valid = false;
      } else {
        const duplicate = SMOMSStore.getAll(COLLECTION).some(function (eq) {
          return String(eq.equipment_id).toUpperCase() === code && Number(eq.id) !== editId;
        });
        if (duplicate) {
          SMOMSUI.setFieldError(fields.equipment_id, 'This Equipment ID already exists.');
          valid = false;
        }
      }

      if (!name || name.length < 2) {
        SMOMSUI.setFieldError(fields.equipment_name, 'Enter a valid equipment name.');
        valid = false;
      }

      if (!type) {
        SMOMSUI.setFieldError(fields.equipment_type, 'Select an equipment type.');
        valid = false;
      }

      if (!model) {
        SMOMSUI.setFieldError(fields.model, 'Enter the equipment model.');
        valid = false;
      }

      if (!qtyRaw || isNaN(qty) || qty < 1 || String(qty) !== String(Number(qtyRaw))) {
        SMOMSUI.setFieldError(fields.quantity, 'Enter a whole number quantity of at least 1.');
        valid = false;
      }

      if (!status) {
        SMOMSUI.setFieldError(fields.status, 'Select equipment status.');
        valid = false;
      }

      if (!lastDate) {
        SMOMSUI.setFieldError(fields.last_maintenance_date, 'Select the last maintenance date.');
        valid = false;
      }

      if (!nextDate) {
        SMOMSUI.setFieldError(fields.next_maintenance_date, 'Select the next maintenance date.');
        valid = false;
      } else if (lastDate && nextDate < lastDate) {
        SMOMSUI.setFieldError(fields.next_maintenance_date, 'Next maintenance date must be on or after the last maintenance date.');
        valid = false;
      }

      if (!valid) return null;

      return {
        equipment_id: code,
        equipment_name: name,
        equipment_type: type,
        model: model,
        quantity: qty,
        status: status,
        last_maintenance_date: lastDate,
        next_maintenance_date: nextDate
      };
    }

    function deleteEquipment(id) {
      const eq = SMOMSStore.getById(COLLECTION, id);
      if (!eq) return;

      const ops = SMOMSStore.getAll('operations');
      const linkedCount = ops.filter(function (op) {
        return Array.isArray(op.assigned_equipment) && op.assigned_equipment.indexOf(eq.equipment_id) !== -1;
      }).length;

      const extraNote = linkedCount > 0
        ? ' This equipment will also be removed from ' + linkedCount + ' linked operation' + (linkedCount === 1 ? '' : 's') + '.'
        : '';

      SMOMSUI.confirmDelete({
        title: 'Delete Equipment',
        message: 'Delete ' + eq.equipment_name + ' (' + eq.equipment_id + ')?' + extraNote,
        onConfirm: function () {
          if (linkedCount > 0) {
            const updatedOps = ops.map(function (op) {
              if (!Array.isArray(op.assigned_equipment)) return op;
              return Object.assign({}, op, {
                assigned_equipment: op.assigned_equipment.filter(function (code) { return code !== eq.equipment_id; })
              });
            });
            SMOMSStore.saveAll('operations', updatedOps);
          }

          SMOMSStore.remove(COLLECTION, eq.id);
          renderTable();
          SMOMSUI.showToast('Equipment ' + eq.equipment_id + ' deleted.', 'success');
        }
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const payload = validateForm();
      if (!payload) return;

      const editId = fields.id.value ? Number(fields.id.value) : null;
      if (editId) {
        const previous = SMOMSStore.getById(COLLECTION, editId);
        SMOMSStore.update(COLLECTION, editId, payload);

        if (previous && previous.equipment_id !== payload.equipment_id) {
          const updatedOps = SMOMSStore.getAll('operations').map(function (op) {
            if (!Array.isArray(op.assigned_equipment)) return op;
            return Object.assign({}, op, {
              assigned_equipment: op.assigned_equipment.map(function (code) {
                return code === previous.equipment_id ? payload.equipment_id : code;
              })
            });
          });
          SMOMSStore.saveAll('operations', updatedOps);
        }

        SMOMSUI.showToast('Equipment ' + payload.equipment_id + ' updated.', 'success');
      } else {
        SMOMSStore.create(COLLECTION, payload);
        SMOMSUI.showToast('Equipment ' + payload.equipment_id + ' added.', 'success');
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
      if (action === 'delete') deleteEquipment(id);
    });

    searchInput.addEventListener('input', renderTable);
    typeFilter.addEventListener('change', renderTable);
    statusFilter.addEventListener('change', renderTable);
    clearFiltersBtn.addEventListener('click', function () {
      searchInput.value = '';
      typeFilter.value = '';
      statusFilter.value = '';
      renderTable();
    });

    renderTable();
  });
})();

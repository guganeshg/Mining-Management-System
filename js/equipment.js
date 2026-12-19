
/**
 * Smart Mining Operation Management System
 * Equipment Management - Django API
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {

    const tbody = document.getElementById('equipmentTableBody');
    if (!tbody) return;

    let equipmentRows = [];
    let activeViewId = null;

    const searchInput = document.getElementById('equipmentSearch');
    const typeFilter = document.getElementById('equipmentTypeFilter');
    const statusFilter = document.getElementById('equipmentStatusFilter');
    const clearFiltersBtn = document.getElementById('equipmentClearFiltersBtn');
    const tableSummary = document.getElementById('equipmentTableSummary');
    const addBtn = document.getElementById('addEquipmentBtn');

    const formModal = bootstrap.Modal.getOrCreateInstance(
      document.getElementById('equipmentFormModal')
    );

    const viewModal = bootstrap.Modal.getOrCreateInstance(
      document.getElementById('equipmentViewModal')
    );

    const formModalTitle = document.getElementById('equipmentFormModalTitle');
    const form = document.getElementById('equipmentForm');
    const submitBtn = document.getElementById('equipmentSubmitBtn');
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

    function today() {
      return SMOMSStore.getTodayIso();
    }

    function updateSummary(rows) {
      const sum = function (status) {
        return rows.reduce(function (total, eq) {
          return total + (
            eq.status === status ? Number(eq.quantity) || 0 : 0
          );
        }, 0);
      };

      const total = rows.reduce(function (value, eq) {
        return value + (Number(eq.quantity) || 0);
      }, 0);

      document.getElementById('equipCountTotalUnits').textContent = total;
      document.getElementById('equipCountOperational').textContent = sum('Operational');
      document.getElementById('equipCountMaintenance').textContent = sum('Under Maintenance');
      document.getElementById('equipCountOutOfService').textContent = sum('Out of Service');
    }

    function getFilteredRows() {
      const query = searchInput.value.trim().toLowerCase();
      const type = typeFilter.value;
      const status = statusFilter.value;

      clearFiltersBtn.classList.toggle(
        'd-none',
        !(query || type || status)
      );

      return equipmentRows.filter(function (eq) {
        if (type && eq.equipment_type !== type) return false;
        if (status && eq.status !== status) return false;

        if (query) {
          const values = [
            eq.equipment_id,
            eq.equipment_name,
            eq.equipment_type,
            eq.model,
            eq.status
          ];

          if (!values.join(' ').toLowerCase().includes(query)) {
            return false;
          }
        }

        return true;
      });
    }

    function renderTable() {
      updateSummary(equipmentRows);

      const filtered = getFilteredRows();

      if (filtered.length === 0) {
        const isFiltered = equipmentRows.length > 0;

        tbody.innerHTML = SMOMSUI.renderEmptyState(
          8,
          isFiltered ? 'No matching equipment found' : 'No equipment added yet',
          isFiltered
            ? 'Try adjusting your search or filters.'
            : 'Click Add Equipment to add machinery.'
        );

      } else {

        tbody.innerHTML = filtered.map(function (eq) {

          const overdue =
            eq.next_maintenance_date &&
            eq.next_maintenance_date < today();

          const dateHtml = overdue
            ? '<span class="text-overdue">' +
              SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.next_maintenance_date)) +
              ' (Overdue)</span>'
            : '<span class="text-muted">' +
              SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.next_maintenance_date)) +
              '</span>';

          return `
            <tr>
              <td><span class="code-id">${SMOMSUI.escapeHtml(eq.equipment_id)}</span></td>
              <td class="fw-medium">${SMOMSUI.escapeHtml(eq.equipment_name)}</td>
              <td>${SMOMSUI.escapeHtml(eq.equipment_type)}</td>
              <td>${SMOMSUI.escapeHtml(eq.model)}</td>
              <td class="tabular-nums text-end">${SMOMSUI.escapeHtml(eq.quantity)}</td>
              <td>${SMOMSUI.renderStatusTag(eq.status)}</td>
              <td class="tabular-nums text-nowrap">${dateHtml}</td>
              <td class="text-end">
                <div class="row-actions">
                  <button type="button" class="action-btn"
                    data-action="view" data-id="${eq.id}" title="View details">
                    <i class="bi bi-eye"></i>
                  </button>
                  <button type="button" class="action-btn"
                    data-action="edit" data-id="${eq.id}" title="Edit equipment">
                    <i class="bi bi-pencil"></i>
                  </button>
                  <button type="button" class="action-btn delete"
                    data-action="delete" data-id="${eq.id}" title="Delete equipment">
                    <i class="bi bi-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          `;

        }).join('');
      }

      tableSummary.textContent =
        'Showing ' + filtered.length + ' of ' +
        equipmentRows.length + ' equipment records';
    }

    async function loadEquipment() {
      try {
        tbody.innerHTML =
          '<tr><td colspan="8" class="text-center">Loading equipment...</td></tr>';

        equipmentRows = await SMOMSAPI.getEquipment();

        renderTable();

      } catch (error) {
        console.error(error);

        tbody.innerHTML =
          '<tr><td colspan="8" class="text-center text-danger">' +
          'Unable to load equipment. Check the Django server.' +
          '</td></tr>';

        SMOMSUI.showToast('Unable to load equipment.', 'danger');
      }
    }

    function openAddModal() {
      SMOMSUI.clearFormValidation(form);
      form.reset();

      fields.id.value = '';

      let nextNumber = 2001;

      equipmentRows.forEach(function (eq) {
        const match = String(eq.equipment_id).match(/^EQP-(\d+)$/);
        if (match) {
          nextNumber = Math.max(nextNumber, Number(match[1]) + 1);
        }
      });

      fields.equipment_id.value = 'EQP-' + nextNumber;
      fields.quantity.value = '1';
      fields.status.value = 'Operational';
      fields.last_maintenance_date.value = today();
      fields.next_maintenance_date.value =
        SMOMSStore.getIsoDateOffset(30);

      formModalTitle.textContent = 'Add Equipment';
      submitBtn.textContent = 'Save Equipment';

      formModal.show();
    }

    function openEditModal(id) {
      const eq = equipmentRows.find(function (item) {
        return Number(item.id) === Number(id);
      });

      if (!eq) return;

      SMOMSUI.clearFormValidation(form);

      Object.keys(fields).forEach(function (key) {
        if (eq[key] !== undefined && fields[key]) {
          fields[key].value = eq[key];
        }
      });

      formModalTitle.textContent = 'Edit Equipment';
      submitBtn.textContent = 'Update Equipment';

      formModal.show();
    }

    function openViewModal(id) {
      const eq = equipmentRows.find(function (item) {
        return Number(item.id) === Number(id);
      });

      if (!eq) return;

      activeViewId = eq.id;

      const overdue =
        eq.next_maintenance_date &&
        eq.next_maintenance_date < today();

      const operations = SMOMSStore.getAll('operations');

      const assignedOps = operations.filter(function (op) {
        return Array.isArray(op.assigned_equipment) &&
          op.assigned_equipment.includes(eq.equipment_id);
      });

      const opsHtml = assignedOps.length === 0
        ? '<span class="text-muted">Not assigned to any operation</span>'
        : '<ul class="list-unstyled mb-0">' +
          assignedOps.map(function (op) {
            return '<li class="mb-1">' +
              SMOMSUI.escapeHtml(op.operation_id) + ' — ' +
              SMOMSUI.escapeHtml(op.mining_location) + ' ' +
              SMOMSUI.renderStatusTag(op.status) + '</li>';
          }).join('') +
          '</ul>';

      viewBody.innerHTML = `
        <div class="detail-grid">
          <div>
            <div class="detail-label">Equipment ID</div>
            <div class="detail-value code-id">${SMOMSUI.escapeHtml(eq.equipment_id)}</div>
          </div>
          <div>
            <div class="detail-label">Status</div>
            <div class="detail-value">${SMOMSUI.renderStatusTag(eq.status)}</div>
          </div>
          <div>
            <div class="detail-label">Equipment Name</div>
            <div class="detail-value fw-medium">${SMOMSUI.escapeHtml(eq.equipment_name)}</div>
          </div>
          <div>
            <div class="detail-label">Equipment Type</div>
            <div class="detail-value">${SMOMSUI.escapeHtml(eq.equipment_type)}</div>
          </div>
          <div>
            <div class="detail-label">Model</div>
            <div class="detail-value">${SMOMSUI.escapeHtml(eq.model)}</div>
          </div>
          <div>
            <div class="detail-label">Quantity</div>
            <div class="detail-value">${SMOMSUI.escapeHtml(eq.quantity)} units</div>
          </div>
          <div>
            <div class="detail-label">Last Maintenance Date</div>
            <div class="detail-value">${SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.last_maintenance_date))}</div>
          </div>
          <div>
            <div class="detail-label">Next Maintenance Date</div>
            <div class="detail-value ${overdue ? 'text-overdue' : ''}">
              ${SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.next_maintenance_date))}
              ${overdue ? '(Overdue)' : ''}
            </div>
          </div>
          <div class="detail-item-full pt-2 border-top">
            <div class="detail-label">Assigned Operations (${assignedOps.length})</div>
            <div class="detail-value">${opsHtml}</div>
          </div>
        </div>
      `;

      viewModal.show();
    }

    function validateForm() {
      SMOMSUI.clearFormValidation(form);

      let valid = true;

      const editId = fields.id.value
        ? Number(fields.id.value)
        : null;

      const code = fields.equipment_id.value.trim().toUpperCase();
      const name = fields.equipment_name.value.trim();
      const type = fields.equipment_type.value;
      const model = fields.model.value.trim();
      const qtyRaw = fields.quantity.value.trim();
      const qty = Number(qtyRaw);
      const status = fields.status.value;
      const lastDate = fields.last_maintenance_date.value;
      const nextDate = fields.next_maintenance_date.value;

      if (!code) {
        SMOMSUI.setFieldError(fields.equipment_id, 'Equipment ID is required.');
        valid = false;
      } else {
        const duplicate = equipmentRows.some(function (eq) {
          return eq.equipment_id.toUpperCase() === code &&
            Number(eq.id) !== editId;
        });

        if (duplicate) {
          SMOMSUI.setFieldError(fields.equipment_id, 'Equipment ID already exists.');
          valid = false;
        }
      }

      if (!name || name.length < 2) {
        SMOMSUI.setFieldError(fields.equipment_name, 'Enter a valid equipment name.');
        valid = false;
      }

      if (!type) {
        SMOMSUI.setFieldError(fields.equipment_type, 'Select equipment type.');
        valid = false;
      }

      if (!model) {
        SMOMSUI.setFieldError(fields.model, 'Enter equipment model.');
        valid = false;
      }

      if (!qtyRaw || !Number.isInteger(qty) || qty < 1) {
        SMOMSUI.setFieldError(fields.quantity, 'Enter a whole number quantity of at least 1.');
        valid = false;
      }

      if (!status || status === 'Standby') {
        SMOMSUI.setFieldError(fields.status, 'Select a supported equipment status.');
        valid = false;
      }

      if (!lastDate) {
        SMOMSUI.setFieldError(fields.last_maintenance_date, 'Select last maintenance date.');
        valid = false;
      }

      if (!nextDate) {
        SMOMSUI.setFieldError(fields.next_maintenance_date, 'Select next maintenance date.');
        valid = false;
      } else if (lastDate && nextDate < lastDate) {
        SMOMSUI.setFieldError(fields.next_maintenance_date, 'Next date must be on or after last maintenance date.');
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
      const eq = equipmentRows.find(function (item) {
        return Number(item.id) === Number(id);
      });

      if (!eq) return;

      const operations = SMOMSStore.getAll('operations');

      const linkedCount = operations.filter(function (op) {
        return Array.isArray(op.assigned_equipment) &&
          op.assigned_equipment.includes(eq.equipment_id);
      }).length;

      const extraNote = linkedCount > 0
        ? ' This equipment will also be removed from ' +
          linkedCount + ' linked operation(s).'
        : '';

      SMOMSUI.confirmDelete({
        title: 'Delete Equipment',
        message: 'Delete ' + eq.equipment_name +
          ' (' + eq.equipment_id + ')?' + extraNote,

        onConfirm: async function () {
          try {
            await SMOMSAPI.deleteEquipment(eq.id);

            if (linkedCount > 0) {
              const updatedOps = operations.map(function (op) {
                if (!Array.isArray(op.assigned_equipment)) return op;

                return Object.assign({}, op, {
                  assigned_equipment: op.assigned_equipment.filter(
                    function (code) {
                      return code !== eq.equipment_id;
                    }
                  )
                });
              });

              SMOMSStore.saveAll('operations', updatedOps);
            }

            await loadEquipment();

            SMOMSUI.showToast(
              'Equipment ' + eq.equipment_id + ' deleted.',
              'success'
            );

          } catch (error) {
            console.error(error);
            SMOMSUI.showToast('Unable to delete equipment.', 'danger');
          }
        }
      });
    }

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
          const previous = equipmentRows.find(function (eq) {
            return Number(eq.id) === editId;
          });

          await SMOMSAPI.updateEquipment(editId, payload);

          if (previous && previous.equipment_id !== payload.equipment_id) {
            const operations = SMOMSStore.getAll('operations');

            const updatedOps = operations.map(function (op) {
              if (!Array.isArray(op.assigned_equipment)) return op;

              return Object.assign({}, op, {
                assigned_equipment: op.assigned_equipment.map(
                  function (code) {
                    return code === previous.equipment_id
                      ? payload.equipment_id
                      : code;
                  }
                )
              });
            });

            SMOMSStore.saveAll('operations', updatedOps);
          }

          SMOMSUI.showToast('Equipment updated successfully.', 'success');

        } else {
          await SMOMSAPI.addEquipment(payload);

          SMOMSUI.showToast('Equipment added successfully.', 'success');
        }

        formModal.hide();
        await loadEquipment();

      } catch (error) {
        console.error(error);
        SMOMSUI.showToast(
          'Unable to save equipment. Check the entered details.',
          'danger'
        );

      } finally {
        submitBtn.disabled = false;
      }
    });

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

    loadEquipment();

  });
})();

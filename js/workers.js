
/**
 * Smart Mining Operation Management System
 * Worker Management - Django API Integration
 */
(function () {
  'use strict';

  const COLLECTION = 'workers';
  let workers = [];
  let activeViewId = null;

  document.addEventListener('DOMContentLoaded', async function () {
    const tbody = document.getElementById('workersTableBody');
    if (!tbody) return;

    const searchInput = document.getElementById('workerSearch');
    const roleFilter = document.getElementById('workerRoleFilter');
    const attendanceFilter = document.getElementById('workerAttendanceFilter');
    const clearFiltersBtn = document.getElementById('workerClearFiltersBtn');
    const tableSummary = document.getElementById('workersTableSummary');
    const addBtn = document.getElementById('addWorkerBtn');

    const formModal = bootstrap.Modal.getOrCreateInstance(
      document.getElementById('workerFormModal')
    );
    const formModalTitle = document.getElementById('workerFormModalTitle');
    const form = document.getElementById('workerForm');
    const submitBtn = document.getElementById('workerSubmitBtn');

    const viewModal = bootstrap.Modal.getOrCreateInstance(
      document.getElementById('workerViewModal')
    );
    const viewBody = document.getElementById('workerViewBody');
    const viewEditBtn = document.getElementById('workerViewEditBtn');

    const fields = {
      id: document.getElementById('workerRecordId'),
      worker_id: document.getElementById('workerIdInput'),
      full_name: document.getElementById('workerFullName'),
      contact_number: document.getElementById('workerContact'),
      job_role: document.getElementById('workerJobRole'),
      attendance: document.getElementById('workerAttendance'),
      joining_date: document.getElementById('workerJoiningDate'),
      address: document.getElementById('workerAddress')
    };

    function findWorker(id) {
      return workers.find(function (w) {
        return Number(w.id) === Number(id);
      });
    }

    async function loadWorkers() {
      try {
        workers = await SMOMSAPI.getWorkers();
        populateRoleFilter();
        renderTable();
      } catch (error) {
        console.error('Worker loading error:', error);
        SMOMSUI.showToast(
          'Unable to load workers. Check that Django server is running.',
          'error'
        );
      }
    }

    function populateRoleFilter() {
      const currentValue = roleFilter.value;
      const rolesSet = new Set();

      workers.forEach(function (w) {
        if (w.job_role) rolesSet.add(w.job_role);
      });

      Array.from(fields.job_role.options).forEach(function (opt) {
        if (opt.value) rolesSet.add(opt.value);
      });

      const roles = Array.from(rolesSet).sort();

      roleFilter.innerHTML =
        '<option value="">All Job Roles</option>' +
        roles.map(function (role) {
          return '<option value="' + SMOMSUI.escapeHtml(role) + '">' +
            SMOMSUI.escapeHtml(role) + '</option>';
        }).join('');

      if (roles.includes(currentValue)) {
        roleFilter.value = currentValue;
      }
    }

    function updateSummary(list) {
      document.getElementById('workerCountTotal').textContent = list.length;
      document.getElementById('workerCountPresent').textContent =
        list.filter(w => w.attendance === 'Present').length;
      document.getElementById('workerCountLeave').textContent =
        list.filter(w => w.attendance === 'On Leave').length;
      document.getElementById('workerCountAbsent').textContent =
        list.filter(w => w.attendance === 'Absent').length;
    }

    function getFilteredWorkers() {
      const query = searchInput.value.trim().toLowerCase();
      const role = roleFilter.value;
      const attendance = attendanceFilter.value;

      const hasFilters = Boolean(query || role || attendance);
      clearFiltersBtn.classList.toggle('d-none', !hasFilters);

      return workers.filter(function (w) {
        if (role && w.job_role !== role) return false;
        if (attendance && w.attendance !== attendance) return false;

        if (query) {
          const haystack = [
            w.worker_id,
            w.full_name,
            w.contact_number,
            w.job_role,
            w.address
          ].join(' ').toLowerCase();

          if (!haystack.includes(query)) return false;
        }

        return true;
      });
    }

    function renderTable() {
      updateSummary(workers);
      const filtered = getFilteredWorkers();

      if (filtered.length === 0) {
        const isFiltered = workers.length > 0;

        tbody.innerHTML = SMOMSUI.renderEmptyState(
          7,
          isFiltered ? 'No matching workers found' : 'No workers added yet',
          isFiltered
            ? 'Try adjusting your search or filter criteria.'
            : 'Click "Add Worker" to create the first record.'
        );
      } else {
        tbody.innerHTML = filtered.map(function (w) {
          return (
            '<tr>' +
              '<td><span class="code-id">' +
                SMOMSUI.escapeHtml(w.worker_id) +
              '</span></td>' +
              '<td class="fw-medium">' +
                SMOMSUI.escapeHtml(w.full_name) +
              '</td>' +
              '<td class="tabular-nums text-nowrap">' +
                SMOMSUI.escapeHtml(w.contact_number) +
              '</td>' +
              '<td>' + SMOMSUI.escapeHtml(w.job_role) + '</td>' +
              '<td>' + SMOMSUI.renderStatusTag(w.attendance) + '</td>' +
              '<td class="tabular-nums text-nowrap text-muted">' +
                SMOMSUI.escapeHtml(SMOMSUI.formatDate(w.joining_date)) +
              '</td>' +
              '<td class="text-end">' +
                '<div class="row-actions">' +
                  '<button type="button" class="action-btn" data-action="view" data-id="' + w.id + '" title="View details">' +
                    '<i class="bi bi-eye"></i>' +
                  '</button>' +
                  '<button type="button" class="action-btn" data-action="edit" data-id="' + w.id + '" title="Edit worker">' +
                    '<i class="bi bi-pencil"></i>' +
                  '</button>' +
                  '<button type="button" class="action-btn delete" data-action="delete" data-id="' + w.id + '" title="Delete worker">' +
                    '<i class="bi bi-trash"></i>' +
                  '</button>' +
                '</div>' +
              '</td>' +
            '</tr>'
          );
        }).join('');
      }

      tableSummary.textContent =
        'Showing ' + filtered.length + ' of ' + workers.length +
        ' worker' + (workers.length === 1 ? '' : 's');
    }

    function generateWorkerCode() {
      let maxNumber = 1000;

      workers.forEach(function (w) {
        const match = String(w.worker_id).match(/^WRK-(\d+)$/i);
        if (match) {
          maxNumber = Math.max(maxNumber, Number(match[1]));
        }
      });

      return 'WRK-' + (maxNumber + 1);
    }

    function openAddModal() {
      SMOMSUI.clearFormValidation(form);
      form.reset();

      fields.id.value = '';
      fields.worker_id.value = generateWorkerCode();
      fields.attendance.value = 'Present';
      fields.joining_date.value = SMOMSStore.getTodayIso();

      formModalTitle.textContent = 'Add Worker';
      submitBtn.textContent = 'Save Worker';
      formModal.show();
    }

    function openEditModal(id) {
      const worker = findWorker(id);
      if (!worker) return;

      SMOMSUI.clearFormValidation(form);

      fields.id.value = worker.id;
      fields.worker_id.value = worker.worker_id;
      fields.full_name.value = worker.full_name;
      fields.contact_number.value = worker.contact_number;
      fields.job_role.value = worker.job_role;
      fields.attendance.value = worker.attendance;
      fields.joining_date.value = worker.joining_date;
      fields.address.value = worker.address;

      formModalTitle.textContent = 'Edit Worker';
      submitBtn.textContent = 'Update Worker';
      formModal.show();
    }

    function openViewModal(id) {
      const worker = findWorker(id);
      if (!worker) return;

      activeViewId = worker.id;

      const operations = SMOMSStore.getAll('operations');
      const assignedOps = operations.filter(function (op) {
        return Array.isArray(op.assigned_workers) &&
          op.assigned_workers.includes(worker.worker_id);
      });

      const opsHtml = assignedOps.length === 0
        ? '<span class="text-muted">None assigned</span>'
        : '<ul class="list-unstyled mb-0">' +
          assignedOps.map(function (op) {
            return '<li class="mb-1"><span class="code-id">' +
              SMOMSUI.escapeHtml(op.operation_id) +
              '</span> — ' +
              SMOMSUI.escapeHtml(op.mining_location) + ' ' +
              SMOMSUI.renderStatusTag(op.status) +
              '</li>';
          }).join('') +
          '</ul>';

      viewBody.innerHTML =
        '<div class="detail-grid">' +
          '<div><div class="detail-label">Worker ID</div><div class="detail-value code-id">' +
            SMOMSUI.escapeHtml(worker.worker_id) + '</div></div>' +
          '<div><div class="detail-label">Attendance</div><div class="detail-value">' +
            SMOMSUI.renderStatusTag(worker.attendance) + '</div></div>' +
          '<div><div class="detail-label">Full Name</div><div class="detail-value fw-medium">' +
            SMOMSUI.escapeHtml(worker.full_name) + '</div></div>' +
          '<div><div class="detail-label">Job Role</div><div class="detail-value">' +
            SMOMSUI.escapeHtml(worker.job_role) + '</div></div>' +
          '<div><div class="detail-label">Contact Number</div><div class="detail-value tabular-nums">' +
            SMOMSUI.escapeHtml(worker.contact_number) + '</div></div>' +
          '<div><div class="detail-label">Joining Date</div><div class="detail-value tabular-nums">' +
            SMOMSUI.escapeHtml(SMOMSUI.formatDate(worker.joining_date)) + '</div></div>' +
          '<div class="detail-item-full"><div class="detail-label">Address</div><div class="detail-value">' +
            SMOMSUI.escapeHtml(worker.address) + '</div></div>' +
          '<div class="detail-item-full pt-2 border-top"><div class="detail-label">Assigned Operations (' +
            assignedOps.length + ')</div><div class="detail-value">' +
            opsHtml + '</div></div>' +
        '</div>';

      viewModal.show();
    }

    function validateForm() {
      SMOMSUI.clearFormValidation(form);
      let valid = true;

      const editId = fields.id.value ? Number(fields.id.value) : null;
      const workerCode = fields.worker_id.value.trim().toUpperCase();
      const fullName = fields.full_name.value.trim();
      const contact = fields.contact_number.value.trim();
      const jobRole = fields.job_role.value;
      const attendance = fields.attendance.value;
      const joiningDate = fields.joining_date.value;
      const address = fields.address.value.trim();

      if (!workerCode) {
        SMOMSUI.setFieldError(fields.worker_id, 'Worker ID is required.');
        valid = false;
      } else {
        const duplicate = workers.some(function (w) {
          return String(w.worker_id).toUpperCase() === workerCode &&
            Number(w.id) !== editId;
        });

        if (duplicate) {
          SMOMSUI.setFieldError(fields.worker_id, 'This Worker ID already exists.');
          valid = false;
        }
      }

      if (!fullName || fullName.length < 2) {
        SMOMSUI.setFieldError(fields.full_name, 'Enter a valid full name (at least 2 characters).');
        valid = false;
      }

      const digitsOnly = contact.replace(/\D/g, '');

      if (!contact || digitsOnly.length < 10 ||
          digitsOnly.length > 15 || !/^[0-9+\-\s()]+$/.test(contact)) {
        SMOMSUI.setFieldError(fields.contact_number, 'Enter a valid contact number (10 to 15 digits).');
        valid = false;
      }

      if (!jobRole) {
        SMOMSUI.setFieldError(fields.job_role, 'Select a job role.');
        valid = false;
      }

      if (!attendance) {
        SMOMSUI.setFieldError(fields.attendance, 'Select attendance status.');
        valid = false;
      }

      if (!joiningDate) {
        SMOMSUI.setFieldError(fields.joining_date, 'Select a joining date.');
        valid = false;
      } else if (joiningDate > SMOMSStore.getTodayIso()) {
        SMOMSUI.setFieldError(fields.joining_date, 'Joining date cannot be in the future.');
        valid = false;
      }

      if (!address || address.length < 5) {
        SMOMSUI.setFieldError(fields.address, 'Enter a complete address.');
        valid = false;
      }

      if (!valid) return null;

      return {
        worker_id: workerCode,
        full_name: fullName,
        contact_number: contact,
        job_role: jobRole,
        attendance: attendance,
        joining_date: joiningDate,
        address: address
      };
    }

    async function deleteWorker(id) {
      const worker = findWorker(id);
      if (!worker) return;

      const operations = SMOMSStore.getAll('operations');
      const linkedCount = operations.filter(function (op) {
        return Array.isArray(op.assigned_workers) &&
          op.assigned_workers.includes(worker.worker_id);
      }).length;

      const extraNote = linkedCount > 0
        ? ' This worker is also linked to ' + linkedCount + ' operation(s).'
        : '';

      SMOMSUI.confirmDelete({
        title: 'Delete Worker',
        message: 'Delete ' + worker.full_name + ' (' +
          worker.worker_id + ')?' + extraNote,

        onConfirm: async function () {
          try {
            await SMOMSAPI.deleteWorker(worker.id);

            // Clean up local operation references
            if (linkedCount > 0) {
              const updatedOps = operations.map(function (op) {
                if (!Array.isArray(op.assigned_workers)) return op;

                return Object.assign({}, op, {
                  assigned_workers: op.assigned_workers.filter(
                    code => code !== worker.worker_id
                  )
                });
              });

              SMOMSStore.saveAll('operations', updatedOps);
            }

            await loadWorkers();
            SMOMSUI.showToast(
              'Worker ' + worker.worker_id + ' deleted.',
              'success'
            );
          } catch (error) {
            console.error('Delete error:', error);
            SMOMSUI.showToast('Unable to delete worker.', 'error');
          }
        }
      });
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();

      const payload = validateForm();
      if (!payload) return;

      const editId = fields.id.value ? Number(fields.id.value) : null;

      submitBtn.disabled = true;

      try {
        if (editId) {
          const previous = findWorker(editId);

          await SMOMSAPI.updateWorker(editId, payload);

          // Update local operation references if worker ID changed
          if (previous && previous.worker_id !== payload.worker_id) {
            const updatedOps = SMOMSStore.getAll('operations').map(function (op) {
              if (!Array.isArray(op.assigned_workers)) return op;

              return Object.assign({}, op, {
                assigned_workers: op.assigned_workers.map(function (code) {
                  return code === previous.worker_id
                    ? payload.worker_id
                    : code;
                })
              });
            });

            SMOMSStore.saveAll('operations', updatedOps);
          }

          formModal.hide();
          await loadWorkers();

          SMOMSUI.showToast(
            'Worker ' + payload.worker_id + ' updated.',
            'success'
          );
        } else {
          await SMOMSAPI.addWorker(payload);

          formModal.hide();
          await loadWorkers();

          SMOMSUI.showToast(
            'Worker ' + payload.worker_id + ' added.',
            'success'
          );
        }
      } catch (error) {
        console.error('Save error:', error);
        SMOMSUI.showToast(
          'Unable to save worker. Check the entered details.',
          'error'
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
      if (action === 'delete') deleteWorker(id);
    });

    searchInput.addEventListener('input', renderTable);
    roleFilter.addEventListener('change', renderTable);
    attendanceFilter.addEventListener('change', renderTable);

    clearFiltersBtn.addEventListener('click', function () {
      searchInput.value = '';
      roleFilter.value = '';
      attendanceFilter.value = '';
      renderTable();
    });

    await loadWorkers();
  });
})();

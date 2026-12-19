
/**
 * Smart Mining Operation Management System — Production Monitoring Module
 * Connected to Django REST API and MySQL
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {

    const tbody = document.getElementById('productionTableBody');
    if (!tbody) return;

    const searchInput = document.getElementById('productionSearch');
    const mineralFilter = document.getElementById('productionMineralFilter');
    const fromDateInput = document.getElementById('productionFromDate');
    const toDateInput = document.getElementById('productionToDate');
    const clearFiltersBtn = document.getElementById('productionClearFiltersBtn');
    const tableSummary = document.getElementById('productionTableSummary');
    const addBtn = document.getElementById('addProductionBtn');

    const trendChartEl = document.getElementById('productionTrendChart');
    const mineralChartEl = document.getElementById('productionMineralChart');

    const formModalEl = document.getElementById('productionFormModal');
    const formModal = window.bootstrap.Modal.getOrCreateInstance(formModalEl);
    const formModalTitle = document.getElementById('productionFormModalTitle');
    const form = document.getElementById('productionForm');
    const submitBtn = document.getElementById('productionSubmitBtn');

    const viewModalEl = document.getElementById('productionViewModal');
    const viewModal = window.bootstrap.Modal.getOrCreateInstance(viewModalEl);
    const viewBody = document.getElementById('productionViewBody');
    const viewEditBtn = document.getElementById('productionViewEditBtn');

    const fields = {
      id: document.getElementById('productionRecordId'),
      production_id: document.getElementById('productionIdInput'),
      operation_id: document.getElementById('productionOperationSelect'),
      mining_location: document.getElementById('productionLocation'),
      mineral_type: document.getElementById('productionMineral'),
      quantity: document.getElementById('productionQuantity'),
      unit: document.getElementById('productionUnit'),
      production_date: document.getElementById('productionDate')
    };

    let productionRows = [];
    let operationRows = [];
    let activeViewId = null;

    // LOAD DATA FROM MYSQL
    async function loadData() {
      try {
        const results = await Promise.all([
          SMOMSAPI.getProduction(),
          SMOMSAPI.getOperations()
        ]);

        productionRows = results[0];
        operationRows = results[1];

        populateOperationOptions('');
        renderTable();

      } catch (error) {
        console.error('Production loading error:', error);

        tbody.innerHTML = SMOMSUI.renderEmptyState(
          8,
          'Unable to load production records',
          'Check whether the Django server is running.'
        );

        tableSummary.textContent = 'Unable to load production data.';
        SMOMSUI.showToast('Unable to load production data.', 'error');
      }
    }

    // OPERATION DROPDOWN
    function populateOperationOptions(selectedCode) {
      let html = '<option value="">Select operation</option>';

      operationRows.forEach(function (op) {
        html += '<option value="' + SMOMSUI.escapeHtml(op.operation_id) + '">' +
          SMOMSUI.escapeHtml(
            op.operation_id + ' — ' +
            op.mining_location + ' (' +
            op.mineral_type + ')'
          ) +
          '</option>';
      });

      fields.operation_id.innerHTML = html;

      if (selectedCode) {
        fields.operation_id.value = selectedCode;
      }
    }

    // GENERATE PRODUCTION ID
    function generateProductionId() {
      let highest = 4000;

      productionRows.forEach(function (p) {
        const number = parseInt(
          String(p.production_id).replace('PRD-', ''),
          10
        );

        if (!isNaN(number) && number > highest) {
          highest = number;
        }
      });

      return 'PRD-' + (highest + 1);
    }

    // FILTER RECORDS
    function getFilteredRows() {
      const query = searchInput.value.trim().toLowerCase();
      const mineral = mineralFilter.value;
      const fromDate = fromDateInput.value;
      const toDate = toDateInput.value;

      clearFiltersBtn.classList.toggle(
        'd-none',
        !(query || mineral || fromDate || toDate)
      );

      return productionRows.filter(function (p) {

        if (mineral && p.mineral_type !== mineral) return false;
        if (fromDate && p.production_date < fromDate) return false;
        if (toDate && p.production_date > toDate) return false;

        if (query) {
          const haystack = [
            p.production_id,
            p.mining_location,
            p.mineral_type,
            p.operation_id,
            p.unit
          ].join(' ').toLowerCase();

          if (!haystack.includes(query)) return false;
        }

        return true;

      }).sort(function (a, b) {
        return String(b.production_date || '')
          .localeCompare(String(a.production_date || '')) ||
          Number(b.id) - Number(a.id);
      });
    }

    // SUMMARY AND CHARTS
    function updateSummaryAndCharts(filtered) {
      let totalMT = 0;
      let totalCubicMeters = 0;

      const byDate = {};
      const byMineral = {};

      filtered.forEach(function (p) {
        const mt = SMOMSUI.toMetricTons(p.quantity, p.unit);

        if (mt !== null) {
          totalMT += mt;

          byDate[p.production_date] =
            (byDate[p.production_date] || 0) + mt;

          byMineral[p.mineral_type] =
            (byMineral[p.mineral_type] || 0) + mt;

        } else {
          totalCubicMeters += Number(p.quantity) || 0;
        }
      });

      const activeDays = Object.keys(byDate).length;
      const avgDaily = activeDays > 0 ? totalMT / activeDays : 0;

      document.getElementById('prodCountRecords').textContent = filtered.length;
      document.getElementById('prodTotalMT').textContent =
        SMOMSUI.formatNumber(totalMT, 1);

      document.getElementById('prodAvgDaily').textContent =
        SMOMSUI.formatNumber(avgDaily, 1);

      document.getElementById('prodTotalVolume').textContent =
        SMOMSUI.formatNumber(totalCubicMeters, 1);

      const sortedDates = Object.keys(byDate).sort().slice(-10);

      const trendItems = sortedDates.map(function (iso) {
        return {
          label: SMOMSUI.formatShortDate(iso),
          value: byDate[iso],
          tooltip: SMOMSUI.formatDate(iso) + ': ' +
            SMOMSUI.formatNumber(byDate[iso], 1) + ' MT'
        };
      });

      SMOMSCharts.renderBarChart(trendChartEl, {
        items: trendItems,
        unit: 'MT',
        height: 230,
        barColor: '#1d4ed8'
      });

      const mineralEntries = Object.keys(byMineral).map(function (name) {
        return {
          name: name,
          value: byMineral[name]
        };
      }).sort(function (a, b) {
        return b.value - a.value;
      });

      const palette = [
        '#0f1f33',
        '#1d4ed8',
        '#0284c7',
        '#475569',
        '#64748b'
      ];

      const mineralBars = mineralEntries.map(function (entry, idx) {
        const pct = totalMT > 0
          ? Math.round((entry.value / totalMT) * 100)
          : 0;

        return {
          label: entry.name,
          value: entry.value,
          total: totalMT || 1,
          color: palette[idx % palette.length],
          displayValue: SMOMSUI.formatNumber(entry.value, 1) +
            ' MT (' + pct + '%)'
        };
      });

      SMOMSCharts.renderHorizontalBars(mineralChartEl, mineralBars);
    }

    // RENDER TABLE
    function renderTable() {
      const filtered = getFilteredRows();

      updateSummaryAndCharts(filtered);

      if (filtered.length === 0) {

        tbody.innerHTML = SMOMSUI.renderEmptyState(
          8,
          productionRows.length > 0
            ? 'No matching production records'
            : 'No production records logged',

          productionRows.length > 0
            ? 'Try adjusting your filters.'
            : 'Click Add Production to log mineral output.'
        );

      } else {

        tbody.innerHTML = filtered.map(function (p) {

          const opDisplay = p.operation_id
            ? '<span class="code-id">' +
              SMOMSUI.escapeHtml(p.operation_id) +
              '</span>'
            : '<span class="text-muted">Unassigned</span>';

          return (
            '<tr>' +

              '<td><span class="code-id">' +
              SMOMSUI.escapeHtml(p.production_id) +
              '</span></td>' +

              '<td class="fw-medium">' +
              SMOMSUI.escapeHtml(p.mining_location || '') +
              '</td>' +

              '<td>' +
              SMOMSUI.escapeHtml(p.mineral_type || '') +
              '</td>' +

              '<td class="tabular-nums text-end fw-medium">' +
              SMOMSUI.escapeHtml(
                SMOMSUI.formatNumber(p.quantity, 2)
              ) +
              '</td>' +

              '<td class="text-nowrap">' +
              SMOMSUI.escapeHtml(p.unit || '') +
              '</td>' +

              '<td class="tabular-nums text-nowrap text-muted">' +
              SMOMSUI.escapeHtml(
                SMOMSUI.formatDate(p.production_date)
              ) +
              '</td>' +

              '<td>' + opDisplay + '</td>' +

              '<td class="text-end">' +
                '<div class="row-actions">' +

                  '<button type="button" class="action-btn" data-action="view" data-id="' +
                  p.id + '" title="View details">' +
                  '<i class="bi bi-eye"></i></button>' +

                  '<button type="button" class="action-btn" data-action="edit" data-id="' +
                  p.id + '" title="Edit record">' +
                  '<i class="bi bi-pencil"></i></button>' +

                  '<button type="button" class="action-btn delete" data-action="delete" data-id="' +
                  p.id + '" title="Delete record">' +
                  '<i class="bi bi-trash"></i></button>' +

                '</div>' +
              '</td>' +

            '</tr>'
          );

        }).join('');
      }

      tableSummary.textContent =
        'Showing ' + filtered.length +
        ' of ' + productionRows.length +
        ' production record' +
        (productionRows.length === 1 ? '' : 's');
    }

    // ADD PRODUCTION
    function openAddModal() {
      SMOMSUI.clearFormValidation(form);
      form.reset();

      fields.id.value = '';
      fields.production_id.value = generateProductionId();
      fields.unit.value = 'Metric Tons';

      fields.production_date.value =
        new Date().toLocaleDateString('en-CA');

      populateOperationOptions('');

      formModalTitle.textContent = 'Add Production Record';
      submitBtn.textContent = 'Save Record';

      formModal.show();
    }

    // EDIT PRODUCTION
    function openEditModal(id) {
      const p = productionRows.find(function (row) {
        return Number(row.id) === Number(id);
      });

      if (!p) return;

      SMOMSUI.clearFormValidation(form);

      fields.id.value = p.id;
      fields.production_id.value = p.production_id;

      populateOperationOptions(p.operation_id || '');

      fields.mining_location.value = p.mining_location || '';
      fields.mineral_type.value = p.mineral_type || '';
      fields.quantity.value = p.quantity;
      fields.unit.value = p.unit;
      fields.production_date.value = p.production_date;

      formModalTitle.textContent = 'Edit Production Record';
      submitBtn.textContent = 'Update Record';

      formModal.show();
    }

    // VIEW PRODUCTION
    function openViewModal(id) {
      const p = productionRows.find(function (row) {
        return Number(row.id) === Number(id);
      });

      if (!p) return;

      activeViewId = p.id;

      const op = operationRows.find(function (o) {
        return o.operation_id === p.operation_id;
      });

      const opDetailsHtml = op
        ? '<span class="code-id">' +
          SMOMSUI.escapeHtml(op.operation_id) +
          '</span> — ' +
          SMOMSUI.escapeHtml(op.operation_type || '') +
          ' ' +
          SMOMSUI.renderStatusTag(op.status)
        : '<span class="code-id">' +
          SMOMSUI.escapeHtml(p.operation_id || 'Unassigned') +
          '</span>';

      viewBody.innerHTML =
        '<div class="detail-grid">' +

          '<div><div class="detail-label">Production ID</div>' +
          '<div class="detail-value code-id">' +
          SMOMSUI.escapeHtml(p.production_id) +
          '</div></div>' +

          '<div><div class="detail-label">Production Date</div>' +
          '<div class="detail-value">' +
          SMOMSUI.escapeHtml(
            SMOMSUI.formatDate(p.production_date)
          ) +
          '</div></div>' +

          '<div><div class="detail-label">Mining Location</div>' +
          '<div class="detail-value fw-medium">' +
          SMOMSUI.escapeHtml(p.mining_location || '') +
          '</div></div>' +

          '<div><div class="detail-label">Mineral Type</div>' +
          '<div class="detail-value">' +
          SMOMSUI.escapeHtml(p.mineral_type || '') +
          '</div></div>' +

          '<div><div class="detail-label">Production Quantity</div>' +
          '<div class="detail-value fw-medium">' +
          SMOMSUI.escapeHtml(
            SMOMSUI.formatNumber(p.quantity, 2)
          ) +
          ' ' +
          SMOMSUI.escapeHtml(p.unit) +
          '</div></div>' +

          '<div><div class="detail-label">Measurement Unit</div>' +
          '<div class="detail-value">' +
          SMOMSUI.escapeHtml(p.unit) +
          '</div></div>' +

          '<div class="detail-item-full pt-2 border-top">' +
          '<div class="detail-label">Assigned Operation</div>' +
          '<div class="detail-value">' +
          opDetailsHtml +
          '</div></div>' +

        '</div>';

      viewModal.show();
    }

    // FORM VALIDATION
    function validateForm() {
      SMOMSUI.clearFormValidation(form);

      let valid = true;

      const editId = fields.id.value
        ? Number(fields.id.value)
        : null;

      const code = fields.production_id.value.trim().toUpperCase();
      const opId = fields.operation_id.value;
      const location = fields.mining_location.value.trim();
      const mineral = fields.mineral_type.value;
      const qtyRaw = fields.quantity.value.trim();
      const qty = parseFloat(qtyRaw);
      const unit = fields.unit.value;
      const prodDate = fields.production_date.value;

      if (!code) {
        SMOMSUI.setFieldError(
          fields.production_id,
          'Production ID is required.'
        );
        valid = false;

      } else {

        const duplicate = productionRows.some(function (p) {
          return String(p.production_id).toUpperCase() === code &&
            Number(p.id) !== editId;
        });

        if (duplicate) {
          SMOMSUI.setFieldError(
            fields.production_id,
            'This Production ID already exists.'
          );
          valid = false;
        }
      }

      if (!opId) {
        SMOMSUI.setFieldError(
          fields.operation_id,
          'Select the assigned mining operation.'
        );
        valid = false;
      }

      if (!location || location.length < 3) {
        SMOMSUI.setFieldError(
          fields.mining_location,
          'Enter a valid mining location.'
        );
        valid = false;
      }

      if (!mineral) {
        SMOMSUI.setFieldError(
          fields.mineral_type,
          'Select a mineral type.'
        );
        valid = false;
      }

      if (!qtyRaw || isNaN(qty) || qty <= 0) {
        SMOMSUI.setFieldError(
          fields.quantity,
          'Enter a quantity greater than 0.'
        );
        valid = false;
      }

      if (!unit) {
        SMOMSUI.setFieldError(
          fields.unit,
          'Select a measurement unit.'
        );
        valid = false;
      }

      if (!prodDate) {
        SMOMSUI.setFieldError(
          fields.production_date,
          'Select a production date.'
        );
        valid = false;
      }

      if (!valid) return null;

      return {
        production_id: code,
        operation_id: opId,
        mineral_type: mineral,
        quantity: qty,
        unit: unit,
        production_date: prodDate
      };
    }

    // SAVE OR UPDATE PRODUCTION IN MYSQL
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
          await SMOMSAPI.updateProduction(editId, payload);

          SMOMSUI.showToast(
            'Production record ' + payload.production_id +
            ' updated.',
            'success'
          );

        } else {
          await SMOMSAPI.addProduction(payload);

          SMOMSUI.showToast(
            'Production record ' + payload.production_id +
            ' added.',
            'success'
          );
        }

        formModal.hide();
        await loadData();

      } catch (error) {
        console.error('Production save error:', error);

        SMOMSUI.showToast(
          'Unable to save production: ' + error.message,
          'error'
        );

      } finally {
        submitBtn.disabled = false;
      }
    });

    // DELETE PRODUCTION FROM MYSQL
    function deleteRecord(id) {
      const p = productionRows.find(function (row) {
        return Number(row.id) === Number(id);
      });

      if (!p) return;

      SMOMSUI.confirmDelete({
        title: 'Delete Production Record',

        message:
          'Delete production log ' + p.production_id +
          ' (' + SMOMSUI.formatNumber(p.quantity, 1) +
          ' ' + p.unit + ' of ' + p.mineral_type + ')?',

        onConfirm: async function () {
          try {
            await SMOMSAPI.deleteProduction(p.id);

            SMOMSUI.showToast(
              'Production record ' + p.production_id +
              ' deleted.',
              'success'
            );

            await loadData();

          } catch (error) {
            console.error('Production delete error:', error);

            SMOMSUI.showToast(
              'Unable to delete production record.',
              'error'
            );
          }
        }
      });
    }

    // AUTO-FILL OPERATION DETAILS
    fields.operation_id.addEventListener('change', function () {
      const opCode = fields.operation_id.value;

      const op = operationRows.find(function (o) {
        return o.operation_id === opCode;
      });

      if (op) {
        fields.mining_location.value = op.mining_location || '';
        fields.mineral_type.value = op.mineral_type || '';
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

    // FILTER EVENTS
    searchInput.addEventListener('input', renderTable);
    mineralFilter.addEventListener('change', renderTable);
    fromDateInput.addEventListener('change', renderTable);
    toDateInput.addEventListener('change', renderTable);

    clearFiltersBtn.addEventListener('click', function () {
      searchInput.value = '';
      mineralFilter.value = '';
      fromDateInput.value = '';
      toDateInput.value = '';

      renderTable();
    });

    // INITIAL DATABASE LOAD
    loadData();

  });

})();

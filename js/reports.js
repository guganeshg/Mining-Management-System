
/**
 * Smart Mining Operation Management System — Reports & Export Module
 * Connected to Django REST API and MySQL
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {

    const categorySelect = document.getElementById('reportCategory');
    if (!categorySelect) return;

    const fromDateInput = document.getElementById('reportFromDate');
    const toDateInput = document.getElementById('reportToDate');
    const resetDatesBtn = document.getElementById('reportResetDatesBtn');
    const printBtn = document.getElementById('printReportBtn');
    const exportCsvBtn = document.getElementById('exportCsvBtn');
    const dateBasisNote = document.getElementById('reportDateBasisNote');

    const summaryStrip = document.getElementById('reportSummaryStrip');
    const tableTitle = document.getElementById('reportTableTitle');
    const rowCountLabel = document.getElementById('reportRowCount');
    const tableHead = document.getElementById('reportTableHead');
    const tableBody = document.getElementById('reportTableBody');

    const printTitle = document.getElementById('printReportTitle');
    const printDateRange = document.getElementById('printDateRange');
    const printGeneratedAt = document.getElementById('printGeneratedAt');

    // Data received from Django API
    const reportData = {
      workers: [],
      equipment: [],
      operations: [],
      production: [],
      safety: []
    };

    // Convert API response into an array
    function toRows(response) {
      if (Array.isArray(response)) return response;
      if (response && Array.isArray(response.results)) {
        return response.results;
      }
      return [];
    }

    const REPORT_CONFIG = {

      workers: {
        title: 'Worker Report',
        filePrefix: 'workers-report',
        dateField: 'joining_date',
        dateLabel: 'Filtering by joining date.',
        headers: ['Worker ID', 'Full Name', 'Contact Number', 'Job Role', 'Attendance', 'Joining Date', 'Address'],

        buildSummary: function (rows) {
          return [
            { label: 'Total Workers', value: rows.length },
            { label: 'Present', value: rows.filter(w => w.attendance === 'Present').length },
            { label: 'On Leave', value: rows.filter(w => w.attendance === 'On Leave').length },
            { label: 'Absent', value: rows.filter(w => w.attendance === 'Absent').length }
          ];
        },

        toHtmlRow: function (w) {
          return '<tr>' +
            '<td><span class="code-id">' + SMOMSUI.escapeHtml(w.worker_id) + '</span></td>' +
            '<td class="fw-medium">' + SMOMSUI.escapeHtml(w.full_name) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(w.contact_number) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(w.job_role) + '</td>' +
            '<td>' + SMOMSUI.renderStatusTag(w.attendance) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(w.joining_date)) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(w.address) + '</td>' +
          '</tr>';
        },

        toCsvRow: function (w) {
          return [
            w.worker_id, w.full_name, w.contact_number,
            w.job_role, w.attendance, w.joining_date, w.address
          ];
        }
      },

      equipment: {
        title: 'Equipment Report',
        filePrefix: 'equipment-report',
        dateField: 'last_maintenance_date',
        dateLabel: 'Filtering by last maintenance date.',
        headers: ['Equipment ID', 'Equipment Name', 'Type', 'Model', 'Quantity', 'Status', 'Last Maintenance', 'Next Maintenance'],

        buildSummary: function (rows) {
          const totalUnits = rows.reduce((s, eq) => s + (Number(eq.quantity) || 0), 0);

          const opUnits = rows.reduce((s, eq) =>
            eq.status === 'Operational' ? s + (Number(eq.quantity) || 0) : s, 0);

          const maintUnits = rows.reduce((s, eq) =>
            eq.status === 'Under Maintenance' ? s + (Number(eq.quantity) || 0) : s, 0);

          const outUnits = rows.reduce((s, eq) =>
            eq.status === 'Out of Service' ? s + (Number(eq.quantity) || 0) : s, 0);

          return [
            { label: 'Total Units', value: totalUnits },
            { label: 'Operational Units', value: opUnits },
            { label: 'Under Maintenance', value: maintUnits },
            { label: 'Out of Service', value: outUnits }
          ];
        },

        toHtmlRow: function (eq) {
          return '<tr>' +
            '<td><span class="code-id">' + SMOMSUI.escapeHtml(eq.equipment_id) + '</span></td>' +
            '<td class="fw-medium">' + SMOMSUI.escapeHtml(eq.equipment_name) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(eq.equipment_type) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(eq.model) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(eq.quantity) + '</td>' +
            '<td>' + SMOMSUI.renderStatusTag(eq.status) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.last_maintenance_date)) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(eq.next_maintenance_date)) + '</td>' +
          '</tr>';
        },

        toCsvRow: function (eq) {
          return [
            eq.equipment_id, eq.equipment_name, eq.equipment_type,
            eq.model, eq.quantity, eq.status,
            eq.last_maintenance_date, eq.next_maintenance_date
          ];
        }
      },

      operations: {
        title: 'Mining Operation Report',
        filePrefix: 'operations-report',
        dateField: 'start_date',
        dateLabel: 'Filtering by operation start date.',
        headers: ['Operation ID', 'Mining Location', 'Operation Type', 'Mineral Type', 'Workers', 'Equipment', 'Start Date', 'End Date', 'Status'],

        buildSummary: function (rows) {
          return [
            { label: 'Total Operations', value: rows.length },
            { label: 'Active', value: rows.filter(o => o.status === 'Active').length },
            { label: 'Planned', value: rows.filter(o => o.status === 'Planned').length },
            { label: 'Completed', value: rows.filter(o => o.status === 'Completed').length }
          ];
        },

        toHtmlRow: function (op) {
          const workers = Array.isArray(op.assigned_workers)
            ? op.assigned_workers.join(', ') : '';

          const equip = Array.isArray(op.assigned_equipment)
            ? op.assigned_equipment.join(', ') : '';

          return '<tr>' +
            '<td><span class="code-id">' + SMOMSUI.escapeHtml(op.operation_id) + '</span></td>' +
            '<td>' + SMOMSUI.escapeHtml(op.mining_location) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(op.operation_type) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(op.mineral_type) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(workers || '—') + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(equip || '—') + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(op.start_date)) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(op.end_date)) + '</td>' +
            '<td>' + SMOMSUI.renderStatusTag(op.status) + '</td>' +
          '</tr>';
        },

        toCsvRow: function (op) {
          const workers = Array.isArray(op.assigned_workers)
            ? op.assigned_workers.join('; ') : '';

          const equip = Array.isArray(op.assigned_equipment)
            ? op.assigned_equipment.join('; ') : '';

          return [
            op.operation_id, op.mining_location, op.operation_type,
            op.mineral_type, workers, equip,
            op.start_date, op.end_date, op.status
          ];
        }
      },

      production: {
        title: 'Production Report',
        filePrefix: 'production-report',
        dateField: 'production_date',
        dateLabel: 'Filtering by production date.',
        headers: ['Production ID', 'Mining Location', 'Mineral Type', 'Quantity', 'Unit', 'Production Date', 'Assigned Operation'],

        buildSummary: function (rows) {
          let totalMT = 0;
          let totalVol = 0;
          const byMineral = {};

          rows.forEach(function (p) {
            const mt = SMOMSUI.toMetricTons(p.quantity, p.unit);

            if (mt !== null) {
              totalMT += mt;
              byMineral[p.mineral_type] =
                (byMineral[p.mineral_type] || 0) + mt;
            } else {
              totalVol += Number(p.quantity) || 0;
            }
          });

          let topMineral = '—';
          let topVal = 0;

          Object.keys(byMineral).forEach(function (name) {
            if (byMineral[name] > topVal) {
              topVal = byMineral[name];
              topMineral = name;
            }
          });

          return [
            { label: 'Records', value: rows.length },
            { label: 'Total Mass (MT)', value: SMOMSUI.formatNumber(totalMT, 1) },
            { label: 'Volume Logs (m³)', value: SMOMSUI.formatNumber(totalVol, 1) },
            { label: 'Top Mineral', value: topMineral }
          ];
        },

        toHtmlRow: function (p) {
          return '<tr>' +
            '<td><span class="code-id">' + SMOMSUI.escapeHtml(p.production_id) + '</span></td>' +
            '<td>' + SMOMSUI.escapeHtml(p.mining_location) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(p.mineral_type) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(SMOMSUI.formatNumber(p.quantity, 2)) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(p.unit) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(p.production_date)) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(p.operation_id || 'Unassigned') + '</td>' +
          '</tr>';
        },

        toCsvRow: function (p) {
          return [
            p.production_id, p.mining_location, p.mineral_type,
            p.quantity, p.unit, p.production_date,
            p.operation_id || 'Unassigned'
          ];
        }
      },

      safety: {
        title: 'Safety Report',
        filePrefix: 'safety-report',
        dateField: 'record_date',
        dateLabel: 'Filtering by safety record date.',
        headers: ['Safety Record ID', 'Worker Name', 'Mining Location', 'Record Type', 'Record Date', 'Status', 'Description'],

        buildSummary: function (rows) {
          return [
            { label: 'Total Records', value: rows.length },
            {
              label: 'Open / Investigating',
              value: rows.filter(r =>
                r.status === 'Open' ||
                r.status === 'Under Investigation'
              ).length
            },
            {
              label: 'Accidents / Incidents',
              value: rows.filter(r =>
                r.record_type === 'Accident' ||
                r.record_type === 'Minor Incident'
              ).length
            },
            {
              label: 'Resolved / Compliant',
              value: rows.filter(r =>
                r.status === 'Resolved' ||
                r.status === 'Compliant'
              ).length
            }
          ];
        },

        toHtmlRow: function (r) {
          return '<tr>' +
            '<td><span class="code-id">' + SMOMSUI.escapeHtml(r.safety_id) + '</span></td>' +
            '<td>' + SMOMSUI.escapeHtml(r.worker_name) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(r.mining_location) + '</td>' +
            '<td>' + SMOMSUI.renderStatusTag(r.record_type) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(SMOMSUI.formatDate(r.record_date)) + '</td>' +
            '<td>' + SMOMSUI.renderStatusTag(r.status) + '</td>' +
            '<td>' + SMOMSUI.escapeHtml(r.description) + '</td>' +
          '</tr>';
        },

        toCsvRow: function (r) {
          return [
            r.safety_id, r.worker_name, r.mining_location,
            r.record_type, r.record_date, r.status, r.description
          ];
        }
      }
    };

    // Get selected report and filter by date
    function getCurrentReportData() {
      const category = categorySelect.value;
      const cfg = REPORT_CONFIG[category] || REPORT_CONFIG.workers;
      const fromDate = fromDateInput.value;
      const toDate = toDateInput.value;

      const allRows = reportData[category] || [];

      const filtered = allRows.filter(function (row) {
        const value = row[cfg.dateField] || '';

        if (fromDate && value < fromDate) return false;
        if (toDate && value > toDate) return false;

        return true;
      }).sort(function (a, b) {
        return String(b[cfg.dateField] || '')
          .localeCompare(String(a[cfg.dateField] || ''));
      });

      return {
        category: category,
        config: cfg,
        rows: filtered
      };
    }

    // Print information
    function updatePrintMetadata(cfg) {
      printTitle.textContent = cfg.title;

      const from = fromDateInput.value;
      const to = toDateInput.value;

      if (from && to) {
        printDateRange.textContent =
          'Date Range: ' + SMOMSUI.formatDate(from) +
          ' to ' + SMOMSUI.formatDate(to);
      } else if (from) {
        printDateRange.textContent =
          'Date Range: From ' + SMOMSUI.formatDate(from);
      } else if (to) {
        printDateRange.textContent =
          'Date Range: Up to ' + SMOMSUI.formatDate(to);
      } else {
        printDateRange.textContent = 'Date Range: All Dates';
      }

      printGeneratedAt.textContent =
        'Generated: ' + new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
    }

    // Display report
    function renderReport() {
      const data = getCurrentReportData();
      const cfg = data.config;
      const rows = data.rows;

      tableTitle.textContent = cfg.title;
      dateBasisNote.textContent = cfg.dateLabel;

      rowCountLabel.textContent =
        rows.length + ' record' + (rows.length === 1 ? '' : 's');

      updatePrintMetadata(cfg);

      const metrics = cfg.buildSummary(rows);

      summaryStrip.innerHTML = metrics.map(function (m) {
        return (
          '<div class="summary-cell">' +
            '<div class="summary-cell-label">' +
              SMOMSUI.escapeHtml(m.label) +
            '</div>' +
            '<div class="summary-cell-value">' +
              SMOMSUI.escapeHtml(m.value) +
            '</div>' +
          '</div>'
        );
      }).join('');

      tableHead.innerHTML =
        '<tr>' +
        cfg.headers.map(function (h) {
          const alignClass =
            h === 'Quantity' ? ' class="text-end"' : '';

          return '<th' + alignClass + '>' +
            SMOMSUI.escapeHtml(h) + '</th>';
        }).join('') +
        '</tr>';

      if (rows.length === 0) {
        tableBody.innerHTML = SMOMSUI.renderEmptyState(
          cfg.headers.length,
          'No records found for this report',
          'Adjust the date filter or add records in the corresponding module.'
        );
      } else {
        tableBody.innerHTML = rows.map(cfg.toHtmlRow).join('');
      }
    }

    // Load all report data from Django API
    async function loadReportData() {
      try {
        tableBody.innerHTML =
          '<tr><td colspan="9">Loading reports...</td></tr>';

        const results = await Promise.all([
          SMOMSAPI.getWorkers(),
          SMOMSAPI.getEquipment(),
          SMOMSAPI.getOperations(),
          SMOMSAPI.getProduction(),
          SMOMSAPI.getSafety()
        ]);

        reportData.workers = toRows(results[0]);
        reportData.equipment = toRows(results[1]);
        reportData.operations = toRows(results[2]);
        reportData.production = toRows(results[3]);
        reportData.safety = toRows(results[4]);

        renderReport();

      } catch (error) {
        console.error('Report loading error:', error);

        tableBody.innerHTML =
          '<tr><td colspan="9">Unable to load reports. Check Django server and API.</td></tr>';
      }
    }

    // Category and date filters
    categorySelect.addEventListener('change', renderReport);
    fromDateInput.addEventListener('change', renderReport);
    toDateInput.addEventListener('change', renderReport);

    // Reset date filters
    resetDatesBtn.addEventListener('click', function () {
      fromDateInput.value = '';
      toDateInput.value = '';
      renderReport();
    });

    // Print report
    printBtn.addEventListener('click', function () {
      const data = getCurrentReportData();
      updatePrintMetadata(data.config);
      window.print();
    });

    // Export CSV
    exportCsvBtn.addEventListener('click', function () {
      const data = getCurrentReportData();

      if (data.rows.length === 0) {
        SMOMSUI.showToast(
          'No records available to export for the selected filters.',
          'warning'
        );
        return;
      }

      const csvRows = data.rows.map(data.config.toCsvRow);

      const filename =
        data.config.filePrefix + '-' +
        SMOMSStore.getTodayIso() + '.csv';

      SMOMSUI.exportToCSV(
        filename,
        data.config.headers,
        csvRows
      );

      SMOMSUI.showToast(
        'Exported ' + data.rows.length +
        ' row' + (data.rows.length === 1 ? '' : 's') +
        ' to ' + filename + '.',
        'success'
      );
    });

    // Start loading
    loadReportData();

  });
})();

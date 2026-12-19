
/**
 * Smart Mining Operation Management System
 * Dynamic Dashboard — Django REST API
 */
(function () {
  'use strict';

  const API = window.SMOMSAPI;
  const $ = id => document.getElementById(id);

  function rows(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) return data.results;
    return [];
  }

  function get(item, ...keys) {
    for (const key of keys) {
      if (item && item[key] !== undefined && item[key] !== null) {
        return item[key];
      }
    }
    return '';
  }

  function safe(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);
  }

  function set(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function isoDate(value) {
    return value ? String(value).slice(0, 10) : '';
  }

  function today() {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0')
    ].join('-');
  }

  function showDate(value) {
    const date = isoDate(value);
    if (!date) return '—';

    const parsed = new Date(date + 'T00:00:00');
    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleDateString('en-IN');
  }

  function renderWorkers(data) {
    set('kpiTotalWorkers', data.length);

    const present = data.filter(item =>
      String(get(item, 'attendance')).toLowerCase() === 'present'
    ).length;

    set('kpiWorkersMeta', `${present} present today`);
  }

  function renderEquipment(data) {
    set('kpiTotalEquipment', data.length);
    set('kpiEquipmentMeta', `${data.length} machinery records`);

    const available = data.filter(item =>
      String(get(item, 'status')).toLowerCase() === 'available'
    ).length;

    const maintenance = data.filter(item =>
      String(get(item, 'status')).toLowerCase().includes('maintenance')
    ).length;

    const other = data.length - available - maintenance;

    set('equipmentAvailabilityNote', `${available} available`);

    const box = $('equipmentStatusOverview');
    if (!box) return;

    if (!data.length) {
      box.innerHTML = '<p class="text-muted">No equipment records found.</p>';
      return;
    }

    const statuses = [
      ['Available', available],
      ['Maintenance', maintenance],
      ['Other', other]
    ];

    box.innerHTML = statuses.map(([name, count]) => {
      const percentage = Math.round(count / data.length * 100);

      return `
        <div class="mb-3">
          <div class="d-flex justify-content-between small mb-1">
            <span>${name}</span>
            <strong>${count} (${percentage}%)</strong>
          </div>
          <div class="progress" style="height:8px">
            <div class="progress-bar" style="width:${percentage}%"></div>
          </div>
        </div>`;
    }).join('');
  }

  function renderOperations(data) {
    const active = data.filter(item => {
      const status = String(get(item, 'status')).toLowerCase();
      return ['active', 'ongoing', 'in progress'].includes(status);
    }).length;

    const planned = data.filter(item =>
      String(get(item, 'status')).toLowerCase() === 'planned'
    ).length;

    set('kpiActiveOperations', active);
    set('kpiOperationsMeta', `${planned} planned · ${data.length} total`);

    renderRecentOperations(data);
  }

  function renderRecentOperations(data) {
    const body = $('recentOperationsBody');
    if (!body) return;

    const recent = [...data].sort((a, b) =>
      isoDate(get(b, 'start_date')).localeCompare(
        isoDate(get(a, 'start_date'))
      )
    ).slice(0, 5);

    body.innerHTML = recent.length ? recent.map(item => `
      <tr>
        <td>${safe(get(item, 'operation_id', 'id') || '—')}</td>
        <td>${safe(get(item, 'mining_location', 'location') || '—')}</td>
        <td>${safe(get(item, 'mineral_type', 'mineral_name') || '—')}</td>
        <td>${safe(get(item, 'status') || '—')}</td>
      </tr>
    `).join('') :
      '<tr><td colspan="4" class="text-center">No operations found.</td></tr>';
  }

  function renderProduction(data) {
    const date = today();

    const todayRecords = data.filter(item =>
      isoDate(get(item, 'production_date', 'date')) === date
    );

    const total = todayRecords.reduce((sum, item) =>
      sum + (Number(get(item, 'quantity')) || 0), 0
    );

    set('kpiDailyProduction', Number(total.toFixed(2)));
    set('kpiProductionMeta', `${todayRecords.length} records today`);

    renderRecentProduction(data);
    renderChart(data);
  }

  function renderRecentProduction(data) {
    const body = $('recentProductionBody');
    if (!body) return;

    const recent = [...data].sort((a, b) =>
      isoDate(get(b, 'production_date')).localeCompare(
        isoDate(get(a, 'production_date'))
      )
    ).slice(0, 5);

    body.innerHTML = recent.length ? recent.map(item => `
      <tr>
        <td>${safe(get(item, 'production_id', 'id') || '—')}</td>
        <td>${safe(get(item, 'mineral_type', 'mineral_name') || '—')} / ${safe(get(item, 'mining_location', 'location') || '—')}</td>
        <td class="text-end">${safe(get(item, 'quantity') || 0)} ${safe(get(item, 'unit') || '')}</td>
        <td>${safe(showDate(get(item, 'production_date')))}</td>
      </tr>
    `).join('') :
      '<tr><td colspan="4" class="text-center">No production records found.</td></tr>';
  }

  function renderChart(data) {
    const box = $('dashboardProductionChart');
    if (!box) return;

    const days = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);

      const date = [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0')
      ].join('-');

      const total = data.filter(item =>
        isoDate(get(item, 'production_date', 'date')) === date
      ).reduce((sum, item) =>
        sum + (Number(get(item, 'quantity')) || 0), 0
      );

      days.push({
        date,
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        total
      });
    }

    const max = Math.max(...days.map(day => day.total), 1);

    box.innerHTML = `
      <div class="d-flex align-items-end justify-content-around gap-2"
           style="height:210px;padding:12px 4px 0">
        ${days.map(day => {
          const height = Math.max(4, day.total / max * 145);

          return `
            <div class="flex-fill text-center d-flex flex-column justify-content-end align-items-center"
                 style="height:100%;min-width:0">
              <span class="small text-muted mb-1">${safe(day.total)}</span>
              <div class="rounded-top bg-primary"
                   style="width:65%;height:${height}px;max-width:48px"
                   title="${safe(day.total)} MT"></div>
              <span class="small text-muted mt-2">${safe(day.label)}</span>
            </div>`;
        }).join('')}
      </div>`;
  }

  async function loadDashboard() {
    if (!API) {
      console.error('SMOMSAPI is missing. Check api.js.');
      return;
    }

    try {
      const [workers, equipment, operations, production] =
        await Promise.all([
          API.getWorkers(),
          API.getEquipment(),
          API.getOperations(),
          API.getProduction()
        ]);

      const workerRows = rows(workers);
      const equipmentRows = rows(equipment);
      const operationRows = rows(operations);
      const productionRows = rows(production);

      console.log('Dashboard API counts:', {
        workers: workerRows.length,
        equipment: equipmentRows.length,
        operations: operationRows.length,
        production: productionRows.length
      });

      renderWorkers(workerRows);
      renderEquipment(equipmentRows);
      renderOperations(operationRows);
      renderProduction(productionRows);

    } catch (error) {
      console.error('Dashboard loading error:', error);
      set('kpiWorkersMeta', 'Unable to load dashboard data');
    }
  }

  document.addEventListener('DOMContentLoaded', loadDashboard);
})();

/**
 * Smart Mining Operation Management System — Shared Core Module
 * Provides:
 *   - SMOMSStore   : localStorage data repository (Django/MySQL-ready schema)
 *   - SMOMSUI      : formatting, escaping, status tags, toasts, confirm modal, CSV export
 *   - SMOMSCharts  : dependency-free SVG/HTML chart rendering helpers
 *   - Shared layout wiring (sidebar collapse, mobile drawer, user menu, logout)
 *   - Dashboard overview rendering
 */
(function (window) {
  'use strict';

  const STORAGE_PREFIX = 'smoms_v1_';
  const SIDEBAR_PREF_KEY = 'smoms_sidebar_collapsed';
  const SEEDED_KEY = 'smoms_v1_seeded';

  // Relative date helper so sample operational records stay current
  function getIsoDateOffset(daysOffset) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + daysOffset);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  function buildSeedData() {
    const workers = [
      { id: 1, worker_id: 'WRK-1001', full_name: 'Suresh Gowda', contact_number: '+91 98451 22104', address: 'Plot 14, Sandur Road, Hospet, Karnataka', job_role: 'Excavator Operator', attendance: 'Present', joining_date: '2021-03-15' },
      { id: 2, worker_id: 'WRK-1002', full_name: 'Manoj Tiwari', contact_number: '+91 94250 38712', address: 'Quarter B-22, Sector 4, Bellary, Karnataka', job_role: 'Drilling Engineer', attendance: 'Present', joining_date: '2020-07-01' },
      { id: 3, worker_id: 'WRK-1003', full_name: 'Anitha Nair', contact_number: '+91 99002 64519', address: '18 Lake View Colony, Toranagallu, Karnataka', job_role: 'Safety Officer', attendance: 'Present', joining_date: '2022-01-10' },
      { id: 4, worker_id: 'WRK-1004', full_name: 'Prakash Yadav', contact_number: '+91 97411 80324', address: '42 Station Layout, Kudatini, Karnataka', job_role: 'Dump Truck Driver', attendance: 'Present', joining_date: '2019-11-20' },
      { id: 5, worker_id: 'WRK-1005', full_name: 'Ramesh Patel', contact_number: '+91 98804 51920', address: '7 Mine View Street, Sandur, Karnataka', job_role: 'Blasting Supervisor', attendance: 'Present', joining_date: '2018-05-06' },
      { id: 6, worker_id: 'WRK-1006', full_name: 'Kavitha Reddy', contact_number: '+91 96112 44871', address: '105 Gandhi Nagar, Bellary, Karnataka', job_role: 'Geologist', attendance: 'On Leave', joining_date: '2022-08-14' },
      { id: 7, worker_id: 'WRK-1007', full_name: 'Deepak Verma', contact_number: '+91 94482 77315', address: '29 Industrial Housing, Hospet, Karnataka', job_role: 'Maintenance Mechanic', attendance: 'Present', joining_date: '2020-02-18' },
      { id: 8, worker_id: 'WRK-1008', full_name: 'Santosh Kumar', contact_number: '+91 99807 33146', address: '63 East Block, Toranagallu, Karnataka', job_role: 'Plant Technician', attendance: 'Present', joining_date: '2023-04-03' },
      { id: 9, worker_id: 'WRK-1009', full_name: 'Vikram Singh', contact_number: '+91 98440 91208', address: '12 Quarry Quarters, Sandur, Karnataka', job_role: 'Dump Truck Driver', attendance: 'Absent', joining_date: '2021-09-27' },
      { id: 10, worker_id: 'WRK-1010', full_name: 'Mahesh Joshi', contact_number: '+91 97390 56482', address: '88 Patel Nagar, Bellary, Karnataka', job_role: 'Site Supervisor', attendance: 'Present', joining_date: '2017-10-12' },
      { id: 11, worker_id: 'WRK-1011', full_name: 'Arjun Naik', contact_number: '+91 96320 18543', address: '31 Hilltop Colony, Hospet, Karnataka', job_role: 'Excavator Operator', attendance: 'Present', joining_date: '2023-11-08' },
      { id: 12, worker_id: 'WRK-1012', full_name: 'Priya Deshmukh', contact_number: '+91 95354 70219', address: '54 Vidya Nagar, Bellary, Karnataka', job_role: 'Safety Officer', attendance: 'On Leave', joining_date: '2024-02-19' }
    ];

    const equipment = [
      { id: 1, equipment_id: 'EQP-2001', equipment_name: 'Hydraulic Excavator A1', equipment_type: 'Excavator', model: 'Komatsu PC450LC-8', quantity: 3, status: 'Operational', last_maintenance_date: getIsoDateOffset(-22), next_maintenance_date: getIsoDateOffset(38) },
      { id: 2, equipment_id: 'EQP-2002', equipment_name: 'Surface Drill Rig D2', equipment_type: 'Drilling Machine', model: 'Atlas Copco FlexiROC T35', quantity: 2, status: 'Operational', last_maintenance_date: getIsoDateOffset(-35), next_maintenance_date: getIsoDateOffset(25) },
      { id: 3, equipment_id: 'EQP-2003', equipment_name: 'Heavy Haul Dumper Fleet', equipment_type: 'Dumper Truck', model: 'Volvo FMX 460 8x4', quantity: 6, status: 'Operational', last_maintenance_date: getIsoDateOffset(-14), next_maintenance_date: getIsoDateOffset(46) },
      { id: 4, equipment_id: 'EQP-2004', equipment_name: 'Front Wheel Loader L1', equipment_type: 'Wheel Loader', model: 'CAT 966M', quantity: 3, status: 'Operational', last_maintenance_date: getIsoDateOffset(-40), next_maintenance_date: getIsoDateOffset(12) },
      { id: 5, equipment_id: 'EQP-2005', equipment_name: 'Rotary Screw Compressor C1', equipment_type: 'Compressor', model: 'Ingersoll Rand XP825', quantity: 2, status: 'Under Maintenance', last_maintenance_date: getIsoDateOffset(-65), next_maintenance_date: getIsoDateOffset(-4) },
      { id: 6, equipment_id: 'EQP-2006', equipment_name: 'Primary Jaw Crusher P1', equipment_type: 'Crusher', model: 'Metso Nordberg C120', quantity: 2, status: 'Operational', last_maintenance_date: getIsoDateOffset(-18), next_maintenance_date: getIsoDateOffset(42) },
      { id: 7, equipment_id: 'EQP-2007', equipment_name: 'Crawler Excavator B3', equipment_type: 'Excavator', model: 'Hitachi ZX350H-5G', quantity: 2, status: 'Standby', last_maintenance_date: getIsoDateOffset(-28), next_maintenance_date: getIsoDateOffset(32) },
      { id: 8, equipment_id: 'EQP-2008', equipment_name: 'Articulated Dumper D4', equipment_type: 'Dumper Truck', model: 'CAT 745C', quantity: 2, status: 'Under Maintenance', last_maintenance_date: getIsoDateOffset(-58), next_maintenance_date: getIsoDateOffset(3) },
      { id: 9, equipment_id: 'EQP-2009', equipment_name: 'Secondary Cone Crusher S2', equipment_type: 'Crusher', model: 'Sandvik CH440', quantity: 1, status: 'Out of Service', last_maintenance_date: getIsoDateOffset(-90), next_maintenance_date: getIsoDateOffset(-12) },
      { id: 10, equipment_id: 'EQP-2010', equipment_name: 'High-Pressure Drill Rig D5', equipment_type: 'Drilling Machine', model: 'Epiroc SmartROC D65', quantity: 1, status: 'Standby', last_maintenance_date: getIsoDateOffset(-10), next_maintenance_date: getIsoDateOffset(50) }
    ];

    const operations = [
      { id: 1, operation_id: 'OPR-3001', mining_location: 'North Pit - Bench 4', operation_type: 'Excavation', mineral_type: 'Iron Ore', assigned_workers: ['WRK-1001', 'WRK-1004', 'WRK-1010'], assigned_equipment: ['EQP-2001', 'EQP-2003'], start_date: getIsoDateOffset(-12), end_date: getIsoDateOffset(18), status: 'Active' },
      { id: 2, operation_id: 'OPR-3002', mining_location: 'East Quarry - Zone B', operation_type: 'Drilling & Blasting', mineral_type: 'Iron Ore', assigned_workers: ['WRK-1002', 'WRK-1005', 'WRK-1003'], assigned_equipment: ['EQP-2002', 'EQP-2005'], start_date: getIsoDateOffset(-9), end_date: getIsoDateOffset(10), status: 'Active' },
      { id: 3, operation_id: 'OPR-3003', mining_location: 'Crushing Yard - Sector 1', operation_type: 'Crushing & Screening', mineral_type: 'Iron Ore', assigned_workers: ['WRK-1008', 'WRK-1007'], assigned_equipment: ['EQP-2006', 'EQP-2004'], start_date: getIsoDateOffset(-15), end_date: getIsoDateOffset(20), status: 'Active' },
      { id: 4, operation_id: 'OPR-3004', mining_location: 'South Seam - Block 2', operation_type: 'Hauling', mineral_type: 'Limestone', assigned_workers: ['WRK-1004', 'WRK-1011'], assigned_equipment: ['EQP-2003', 'EQP-2004'], start_date: getIsoDateOffset(-6), end_date: getIsoDateOffset(14), status: 'Active' },
      { id: 5, operation_id: 'OPR-3005', mining_location: 'West Ridge - Terrace 2', operation_type: 'Overburden Removal', mineral_type: 'Coal', assigned_workers: ['WRK-1011', 'WRK-1009'], assigned_equipment: ['EQP-2007', 'EQP-2008'], start_date: getIsoDateOffset(4), end_date: getIsoDateOffset(26), status: 'Planned' },
      { id: 6, operation_id: 'OPR-3006', mining_location: 'North Pit - Bench 3', operation_type: 'Excavation', mineral_type: 'Iron Ore', assigned_workers: ['WRK-1001', 'WRK-1010'], assigned_equipment: ['EQP-2001', 'EQP-2003'], start_date: getIsoDateOffset(-34), end_date: getIsoDateOffset(-14), status: 'Completed' },
      { id: 7, operation_id: 'OPR-3007', mining_location: 'Central Zone - Survey C', operation_type: 'Site Exploration', mineral_type: 'Bauxite', assigned_workers: ['WRK-1006', 'WRK-1002'], assigned_equipment: ['EQP-2010'], start_date: getIsoDateOffset(-5), end_date: getIsoDateOffset(9), status: 'On Hold' }
    ];

    const production = [
      { id: 1, production_id: 'PRD-4001', mining_location: 'North Pit - Bench 4', mineral_type: 'Iron Ore', quantity: 620, unit: 'Metric Tons', production_date: getIsoDateOffset(-6), operation_id: 'OPR-3001' },
      { id: 2, production_id: 'PRD-4002', mining_location: 'South Seam - Block 2', mineral_type: 'Limestone', quantity: 210, unit: 'Metric Tons', production_date: getIsoDateOffset(-6), operation_id: 'OPR-3004' },
      { id: 3, production_id: 'PRD-4003', mining_location: 'North Pit - Bench 4', mineral_type: 'Iron Ore', quantity: 685, unit: 'Metric Tons', production_date: getIsoDateOffset(-5), operation_id: 'OPR-3001' },
      { id: 4, production_id: 'PRD-4004', mining_location: 'Crushing Yard - Sector 1', mineral_type: 'Iron Ore', quantity: 290, unit: 'Metric Tons', production_date: getIsoDateOffset(-5), operation_id: 'OPR-3003' },
      { id: 5, production_id: 'PRD-4005', mining_location: 'East Quarry - Zone B', mineral_type: 'Iron Ore', quantity: 540, unit: 'Metric Tons', production_date: getIsoDateOffset(-4), operation_id: 'OPR-3002' },
      { id: 6, production_id: 'PRD-4006', mining_location: 'South Seam - Block 2', mineral_type: 'Limestone', quantity: 245, unit: 'Metric Tons', production_date: getIsoDateOffset(-4), operation_id: 'OPR-3004' },
      { id: 7, production_id: 'PRD-4007', mining_location: 'North Pit - Bench 4', mineral_type: 'Iron Ore', quantity: 710, unit: 'Metric Tons', production_date: getIsoDateOffset(-3), operation_id: 'OPR-3001' },
      { id: 8, production_id: 'PRD-4008', mining_location: 'Crushing Yard - Sector 1', mineral_type: 'Iron Ore', quantity: 315, unit: 'Metric Tons', production_date: getIsoDateOffset(-3), operation_id: 'OPR-3003' },
      { id: 9, production_id: 'PRD-4009', mining_location: 'North Pit - Bench 4', mineral_type: 'Iron Ore', quantity: 590, unit: 'Metric Tons', production_date: getIsoDateOffset(-2), operation_id: 'OPR-3001' },
      { id: 10, production_id: 'PRD-4010', mining_location: 'South Seam - Block 2', mineral_type: 'Limestone', quantity: 280, unit: 'Metric Tons', production_date: getIsoDateOffset(-2), operation_id: 'OPR-3004' },
      { id: 11, production_id: 'PRD-4011', mining_location: 'East Quarry - Zone B', mineral_type: 'Iron Ore', quantity: 645, unit: 'Metric Tons', production_date: getIsoDateOffset(-1), operation_id: 'OPR-3002' },
      { id: 12, production_id: 'PRD-4012', mining_location: 'Crushing Yard - Sector 1', mineral_type: 'Iron Ore', quantity: 360, unit: 'Metric Tons', production_date: getIsoDateOffset(-1), operation_id: 'OPR-3003' },
      { id: 13, production_id: 'PRD-4013', mining_location: 'North Pit - Bench 4', mineral_type: 'Iron Ore', quantity: 695, unit: 'Metric Tons', production_date: getIsoDateOffset(0), operation_id: 'OPR-3001' },
      { id: 14, production_id: 'PRD-4014', mining_location: 'South Seam - Block 2', mineral_type: 'Limestone', quantity: 230, unit: 'Metric Tons', production_date: getIsoDateOffset(0), operation_id: 'OPR-3004' },
      { id: 15, production_id: 'PRD-4015', mining_location: 'North Pit - Bench 3', mineral_type: 'Iron Ore', quantity: 840, unit: 'Metric Tons', production_date: getIsoDateOffset(-15), operation_id: 'OPR-3006' },
      { id: 16, production_id: 'PRD-4016', mining_location: 'West Ridge - Terrace 2', mineral_type: 'Coal', quantity: 195, unit: 'Metric Tons', production_date: getIsoDateOffset(-11), operation_id: 'OPR-3005' }
    ];

    const safety = [
      { id: 1, safety_id: 'SAF-5001', worker_id: 'WRK-1003', worker_name: 'Anitha Nair', mining_location: 'North Pit - Bench 4', record_type: 'Safety Inspection', description: 'Weekly slope stability and haul road berm inspection completed. All bench edges meet minimum clearance standards.', record_date: getIsoDateOffset(-1), status: 'Compliant' },
      { id: 2, safety_id: 'SAF-5002', worker_id: 'WRK-1004', worker_name: 'Prakash Yadav', mining_location: 'South Seam - Block 2', record_type: 'Near Miss', description: 'Loose boulder rolled across haul shoulder during loading pause. Area barricaded and cleared within 25 minutes.', record_date: getIsoDateOffset(-3), status: 'Resolved' },
      { id: 3, safety_id: 'SAF-5003', worker_id: 'WRK-1005', worker_name: 'Ramesh Patel', mining_location: 'East Quarry - Zone B', record_type: 'PPE Audit', description: 'Blast zone crew checked for hearing protection, high-visibility vests, and helmets. All 12 personnel compliant.', record_date: getIsoDateOffset(-4), status: 'Compliant' },
      { id: 4, safety_id: 'SAF-5004', worker_id: 'WRK-1007', worker_name: 'Deepak Verma', mining_location: 'Crushing Yard - Sector 1', record_type: 'Minor Incident', description: 'Hydraulic hose coupling sprayed fluid during pressure check. Technician wore face shield; minor wrist bruising reported.', record_date: getIsoDateOffset(-6), status: 'Under Investigation' },
      { id: 5, safety_id: 'SAF-5005', worker_id: 'WRK-1008', worker_name: 'Santosh Kumar', mining_location: 'Crushing Yard - Sector 1', record_type: 'Safety Inspection', description: 'Secondary cone crusher guard rail fastener found loose. Equipment tagged out pending replacement bracket.', record_date: getIsoDateOffset(-8), status: 'Open' },
      { id: 6, safety_id: 'SAF-5006', worker_id: 'WRK-1009', worker_name: 'Vikram Singh', mining_location: 'North Pit - Bench 4', record_type: 'Accident', description: 'Dumper rear tire slipped into drainage trench during reverse positioning in low visibility. No injury; vehicle towed for axle check.', record_date: getIsoDateOffset(-12), status: 'Under Investigation' },
      { id: 7, safety_id: 'SAF-5007', worker_id: 'WRK-1010', worker_name: 'Mahesh Joshi', mining_location: 'West Ridge - Terrace 2', record_type: 'Safety Training', description: 'Refresher briefing conducted on emergency radio protocol, fire extinguisher operation, and lockout-tagout procedures.', record_date: getIsoDateOffset(-14), status: 'Resolved' },
      { id: 8, safety_id: 'SAF-5008', worker_id: 'WRK-1012', worker_name: 'Priya Deshmukh', mining_location: 'East Quarry - Zone B', record_type: 'Safety Inspection', description: 'Air dust suppression sprinklers tested along crusher feed conveyor; water pressure verified nominal.', record_date: getIsoDateOffset(-19), status: 'Compliant' }
    ];

    return { workers, equipment, operations, production, safety };
  }

  function storageKey(collection) {
    return STORAGE_PREFIX + collection;
  }

  function ensureSeeded() {
    try {
      if (window.localStorage.getItem(SEEDED_KEY) === '1') {
        return;
      }
      const seeds = buildSeedData();
      Object.keys(seeds).forEach(function (collection) {
        if (!window.localStorage.getItem(storageKey(collection))) {
          window.localStorage.setItem(storageKey(collection), JSON.stringify(seeds[collection]));
        }
      });
      window.localStorage.setItem(SEEDED_KEY, '1');
    } catch (err) {
      // If localStorage is blocked, gracefully ignore and operate safely.
    }
  }

  const SMOMSStore = {
    ensureSeeded: ensureSeeded,

    getAll: function (collection) {
      ensureSeeded();
      try {
        const raw = window.localStorage.getItem(storageKey(collection));
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (err) {
        return [];
      }
    },

    saveAll: function (collection, rows) {
      window.localStorage.setItem(storageKey(collection), JSON.stringify(rows));
    },

    getById: function (collection, id) {
      const target = Number(id);
      return this.getAll(collection).find(function (item) {
        return Number(item.id) === target;
      }) || null;
    },

    create: function (collection, record) {
      const rows = this.getAll(collection);
      const nextId = rows.reduce(function (max, item) {
        return Math.max(max, Number(item.id) || 0);
      }, 0) + 1;
      const newRecord = Object.assign({}, record, { id: nextId });
      rows.unshift(newRecord);
      this.saveAll(collection, rows);
      return newRecord;
    },

    update: function (collection, id, patch) {
      const target = Number(id);
      const rows = this.getAll(collection);
      const idx = rows.findIndex(function (item) {
        return Number(item.id) === target;
      });
      if (idx === -1) return null;
      rows[idx] = Object.assign({}, rows[idx], patch, { id: target });
      this.saveAll(collection, rows);
      return rows[idx];
    },

    remove: function (collection, id) {
      const target = Number(id);
      const rows = this.getAll(collection);
      const filtered = rows.filter(function (item) {
        return Number(item.id) !== target;
      });
      if (filtered.length === rows.length) return false;
      this.saveAll(collection, filtered);
      return true;
    },

    generateNextCode: function (collection, prefix, fieldName, startNumber) {
      const rows = this.getAll(collection);
      const regex = new RegExp('^' + prefix + '-(\\d+)$');
      let maxNum = startNumber - 1;
      rows.forEach(function (row) {
        const match = String(row[fieldName] || '').match(regex);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      });
      return prefix + '-' + (maxNum + 1);
    },

    resetDemoData: function () {
      const seeds = buildSeedData();
      Object.keys(seeds).forEach(function (collection) {
        window.localStorage.setItem(storageKey(collection), JSON.stringify(seeds[collection]));
      });
      window.localStorage.setItem(SEEDED_KEY, '1');
    },

    getTodayIso: function () {
      return getIsoDateOffset(0);
    },

    getIsoDateOffset: getIsoDateOffset
  };

  // Unit conversion helper to express production totals accurately in Metric Tons
  function toMetricTons(quantity, unit) {
    const qty = Number(quantity) || 0;
    switch (unit) {
      case 'Kilograms':
        return qty / 1000;
      case 'Cubic Meters':
        return null; // Volume is tracked separately rather than falsely summed with mass
      default:
        return qty; // Metric Tons and Tons
    }
  }

  const STATUS_CLASS_MAP = {
    'Present': 'status-success',
    'Operational': 'status-success',
    'Active': 'status-success',
    'Completed': 'status-info',
    'Resolved': 'status-success',
    'Compliant': 'status-success',

    'On Leave': 'status-warning',
    'Under Maintenance': 'status-warning',
    'Planned': 'status-info',
    'On Hold': 'status-warning',
    'Under Investigation': 'status-warning',
    'Open': 'status-warning',

    'Absent': 'status-danger',
    'Out of Service': 'status-danger',
    'Cancelled': 'status-danger',
    'Accident': 'status-danger',
    'Minor Incident': 'status-warning',
    'Near Miss': 'status-info',

    'Standby': 'status-neutral',
    'Safety Inspection': 'status-neutral',
    'PPE Audit': 'status-neutral',
    'Safety Training': 'status-neutral'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(isoDate) {
    if (!isoDate) return '—';
    const parts = String(isoDate).split('-');
    if (parts.length !== 3) return escapeHtml(isoDate);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (isNaN(year) || month < 0 || month > 11 || isNaN(day)) return escapeHtml(isoDate);
    return String(day).padStart(2, '0') + ' ' + months[month] + ' ' + year;
  }

  function formatShortDate(isoDate) {
    if (!isoDate) return '';
    const parts = String(isoDate).split('-');
    if (parts.length !== 3) return String(isoDate);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (month < 0 || month > 11 || isNaN(day)) return String(isoDate);
    return day + ' ' + months[month];
  }

  function formatNumber(value, maxDecimals) {
    const num = Number(value);
    if (isNaN(num)) return '0';
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: typeof maxDecimals === 'number' ? maxDecimals : 1
    });
  }

  function renderStatusTag(status) {
    const label = String(status || 'Unknown');
    const cls = STATUS_CLASS_MAP[label] || 'status-neutral';
    return '<span class="status-tag ' + cls + '">' + escapeHtml(label) + '</span>';
  }

  function ensureToastContainer() {
    let container = document.getElementById('smToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'smToastContainer';
      container.className = 'sm-toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'true');
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type) {
    const container = ensureToastContainer();
    const toastEl = document.createElement('div');
    const toneClass = type ? 'toast-' + type : '';
    toastEl.className = 'toast align-items-center sm-toast border-0 ' + toneClass;
    toastEl.setAttribute('role', 'status');
    toastEl.innerHTML =
      '<div class="d-flex">' +
        '<div class="toast-body py-2 px-3">' + escapeHtml(message) + '</div>' +
        '<button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>' +
      '</div>';
    container.appendChild(toastEl);

    if (window.bootstrap && window.bootstrap.Toast) {
      const instance = new window.bootstrap.Toast(toastEl, { delay: 3200 });
      toastEl.addEventListener('hidden.bs.toast', function () {
        toastEl.remove();
      });
      instance.show();
    } else {
      window.setTimeout(function () {
        toastEl.remove();
      }, 3200);
    }
  }

  let confirmCallback = null;
  let confirmModalInstance = null;

  function confirmDelete(options) {
    const title = (options && options.title) || 'Confirm Deletion';
    const message = (options && options.message) || 'Are you sure you want to delete this record? This action cannot be undone.';
    const confirmLabel = (options && options.confirmLabel) || 'Delete';
    confirmCallback = (options && typeof options.onConfirm === 'function') ? options.onConfirm : null;

    let modalEl = document.getElementById('smConfirmDeleteModal');
    if (!modalEl) {
      modalEl = document.createElement('div');
      modalEl.id = 'smConfirmDeleteModal';
      modalEl.className = 'modal fade';
      modalEl.tabIndex = -1;
      modalEl.setAttribute('aria-hidden', 'true');
      modalEl.innerHTML =
        '<div class="modal-dialog modal-dialog-centered modal-sm">' +
          '<div class="modal-content">' +
            '<div class="modal-header">' +
              '<h2 class="modal-title" id="smConfirmModalTitle"></h2>' +
              '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>' +
            '</div>' +
            '<div class="modal-body" id="smConfirmModalBody"></div>' +
            '<div class="modal-footer">' +
              '<button type="button" class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>' +
              '<button type="button" class="btn btn-danger btn-sm" id="smConfirmModalBtn"></button>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modalEl);

      document.getElementById('smConfirmModalBtn').addEventListener('click', function () {
        const cb = confirmCallback;
        confirmCallback = null;
        if (confirmModalInstance) confirmModalInstance.hide();
        if (cb) cb();
      });
    }

    document.getElementById('smConfirmModalTitle').textContent = title;
    document.getElementById('smConfirmModalBody').textContent = message;
    document.getElementById('smConfirmModalBtn').textContent = confirmLabel;

    confirmModalInstance = window.bootstrap.Modal.getOrCreateInstance(modalEl);
    confirmModalInstance.show();
  }

  function escapeCsvCell(value) {
    const str = String(value == null ? '' : value);
    // Neutralize CSV formula injection if user enters leading =, +, -, @
    const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
    if (/[",\r\n]/.test(safe)) {
      return '"' + safe.replace(/"/g, '""') + '"';
    }
    return safe;
  }

  function exportToCSV(filename, headers, rows) {
    const lines = [];
    lines.push(headers.map(escapeCsvCell).join(','));
    rows.forEach(function (row) {
      lines.push(row.map(escapeCsvCell).join(','));
    });
    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function setFieldError(field, message) {
    if (!field) return;
    field.classList.add('is-invalid');
    const feedback = field.parentElement.querySelector('.invalid-feedback');
    if (feedback) feedback.textContent = message;
  }

  function clearFormValidation(form) {
    if (!form) return;
    form.querySelectorAll('.is-invalid').forEach(function (el) {
      el.classList.remove('is-invalid');
    });
    form.querySelectorAll('.invalid-feedback').forEach(function (el) {
      el.textContent = '';
    });
  }

  function renderEmptyState(colspan, title, subtitle) {
    return (
      '<tr>' +
        '<td colspan="' + colspan + '">' +
          '<div class="empty-state">' +
            '<i class="bi bi-inbox"></i>' +
            '<p class="empty-state-title">' + escapeHtml(title) + '</p>' +
            (subtitle ? '<div class="small">' + escapeHtml(subtitle) + '</div>' : '') +
          '</div>' +
        '</td>' +
      '</tr>'
    );
  }

  // Dependency-free SVG / HTML Charts
  const SMOMSCharts = {
    renderBarChart: function (container, config) {
      if (!container) return;
      const items = (config && config.items) || [];
      const unit = (config && config.unit) || 'MT';
      const height = (config && config.height) || 230;
      const barColor = (config && config.barColor) || '#1d4ed8';

      if (items.length === 0) {
        container.innerHTML =
          '<div class="empty-state py-4">' +
            '<i class="bi bi-bar-chart"></i>' +
            '<p class="empty-state-title">No chart data available</p>' +
            '<div class="small">Adjust filters or add production records to display trends.</div>' +
          '</div>';
        return;
      }

      const svgWidth = 640;
      const padLeft = 52;
      const padRight = 18;
      const padTop = 18;
      const padBottom = 38;
      const chartW = svgWidth - padLeft - padRight;
      const chartH = height - padTop - padBottom;

      const maxRaw = items.reduce(function (m, it) {
        return Math.max(m, Number(it.value) || 0);
      }, 0);
      const niceMax = maxRaw <= 0 ? 100 : Math.ceil((maxRaw * 1.15) / 50) * 50;
      const tickCount = 4;

      let gridSvg = '';
      for (let t = 0; t <= tickCount; t++) {
        const val = (niceMax / tickCount) * t;
        const y = padTop + chartH - (chartH * t) / tickCount;
        gridSvg +=
          '<line x1="' + padLeft + '" y1="' + y.toFixed(1) + '" x2="' + (svgWidth - padRight) + '" y2="' + y.toFixed(1) + '" stroke="#e5e9f0" stroke-width="1"/>' +
          '<text x="' + (padLeft - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" fill="#64748b" font-size="11">' + escapeHtml(formatNumber(val, 0)) + '</text>';
      }

      const slotW = chartW / items.length;
      const barW = Math.min(44, Math.max(12, slotW * 0.56));
      let barsSvg = '';

      items.forEach(function (item, idx) {
        const val = Number(item.value) || 0;
        const barH = niceMax > 0 ? Math.max(val > 0 ? 2 : 0, (val / niceMax) * chartH) : 0;
        const x = padLeft + idx * slotW + (slotW - barW) / 2;
        const y = padTop + chartH - barH;
        const cx = x + barW / 2;
        const tooltipLabel = item.tooltip || (item.label + ': ' + formatNumber(val, 1) + ' ' + unit);

        barsSvg +=
          '<rect class="chart-bar-rect" tabindex="0" role="img" ' +
            'aria-label="' + escapeHtml(tooltipLabel) + '" ' +
            'data-tip="' + escapeHtml(tooltipLabel) + '" ' +
            'data-cx="' + cx.toFixed(1) + '" data-top="' + y.toFixed(1) + '" ' +
            'x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" ' +
            'width="' + barW.toFixed(1) + '" height="' + barH.toFixed(1) + '" ' +
            'rx="2" fill="' + barColor + '"/>' +
          '<text x="' + cx.toFixed(1) + '" y="' + (height - 14) + '" text-anchor="middle" fill="#475569" font-size="11">' +
            escapeHtml(item.label) +
          '</text>';
      });

      container.innerHTML =
        '<div class="chart-wrap">' +
          '<div class="chart-tooltip" role="tooltip"></div>' +
          '<svg class="chart-svg" viewBox="0 0 ' + svgWidth + ' ' + height + '" preserveAspectRatio="xMidYMid meet">' +
            gridSvg +
            '<line x1="' + padLeft + '" y1="' + (padTop + chartH) + '" x2="' + (svgWidth - padRight) + '" y2="' + (padTop + chartH) + '" stroke="#cbd5e1" stroke-width="1"/>' +
            barsSvg +
          '</svg>' +
        '</div>';

      const wrap = container.querySelector('.chart-wrap');
      const tip = container.querySelector('.chart-tooltip');
      const svg = container.querySelector('.chart-svg');

      function showTip(rect) {
        const svgRect = svg.getBoundingClientRect();
        const cx = Number(rect.getAttribute('data-cx'));
        const top = Number(rect.getAttribute('data-top'));
        const pxX = (cx / svgWidth) * svgRect.width;
        const pxY = (top / height) * svgRect.height;
        tip.textContent = rect.getAttribute('data-tip');
        tip.style.left = Math.max(48, Math.min(svgRect.width - 48, pxX)) + 'px';
        tip.style.top = Math.max(24, pxY - 6) + 'px';
        tip.classList.add('visible');
      }

      function hideTip() {
        tip.classList.remove('visible');
      }

      container.querySelectorAll('.chart-bar-rect').forEach(function (rect) {
        rect.addEventListener('mouseenter', function () { showTip(rect); });
        rect.addEventListener('focus', function () { showTip(rect); });
        rect.addEventListener('mouseleave', hideTip);
        rect.addEventListener('blur', hideTip);
      });
    },

    renderHorizontalBars: function (container, items) {
      if (!container) return;
      if (!items || items.length === 0) {
        container.innerHTML = '<div class="text-muted small py-3 text-center">No data available.</div>';
        return;
      }

      const maxTotal = items.reduce(function (m, it) {
        return Math.max(m, Number(it.total) || Number(it.value) || 0);
      }, 0) || 1;

      container.innerHTML = items.map(function (it) {
        const val = Number(it.value) || 0;
        const pct = Math.max(0, Math.min(100, (val / (Number(it.total) || maxTotal)) * 100));
        const color = it.color || '#1d4ed8';
        return (
          '<div class="status-bar-row">' +
            '<div class="status-bar-head">' +
              '<span class="fw-medium text-dark">' + escapeHtml(it.label) + '</span>' +
              '<span class="tabular-nums text-muted">' + escapeHtml(it.displayValue || formatNumber(val, 1)) + '</span>' +
            '</div>' +
            '<div class="status-bar-track">' +
              '<div class="status-bar-fill" style="width:' + pct.toFixed(1) + '%; background-color:' + color + ';"></div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }
  };

  window.SMOMSStore = SMOMSStore;
  window.SMOMSUI = Object.freeze({
    escapeHtml: escapeHtml,
    formatDate: formatDate,
    formatShortDate: formatShortDate,
    formatNumber: formatNumber,
    toMetricTons: toMetricTons,
    renderStatusTag: renderStatusTag,
    showToast: showToast,
    confirmDelete: confirmDelete,
    exportToCSV: exportToCSV,
    setFieldError: setFieldError,
    clearFormValidation: clearFormValidation,
    renderEmptyState: renderEmptyState
  });
  window.SMOMSCharts = SMOMSCharts;

  // Shared Authenticated Layout Initialization
  function initAppShell() {
    const page = document.body.dataset.page;
    if (!page || page === 'login') return;

    if (window.SMOMSAuth && !window.SMOMSAuth.requireAuth()) {
      return;
    }

    SMOMSStore.ensureSeeded();

    // Restore sidebar collapsed state on desktop
    try {
      if (window.localStorage.getItem(SIDEBAR_PREF_KEY) === '1' && window.innerWidth >= 992) {
        document.body.classList.add('sidebar-collapsed');
      }
    } catch (err) {
      // Ignore storage error
    }

    // Highlight active navigation link
    document.querySelectorAll('.sidebar-nav-link[data-nav]').forEach(function (link) {
      if (link.getAttribute('data-nav') === page) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });

    // Populate user profile info
    const user = window.SMOMSAuth ? window.SMOMSAuth.getCurrentUser() : null;
    if (user) {
      document.querySelectorAll('[data-user-name]').forEach(function (el) {
        el.textContent = user.full_name;
      });
      document.querySelectorAll('[data-user-role]').forEach(function (el) {
        el.textContent = user.role;
      });
      document.querySelectorAll('[data-user-initials]').forEach(function (el) {
        el.textContent = user.initials;
      });
      document.querySelectorAll('[data-user-site]').forEach(function (el) {
        el.textContent = user.site;
      });
    }

    // Bind sidebar collapse & mobile drawer toggles
    function toggleSidebar() {
      if (window.innerWidth < 992) {
        document.body.classList.toggle('sidebar-mobile-open');
      } else {
        const collapsed = document.body.classList.toggle('sidebar-collapsed');
        try {
          window.localStorage.setItem(SIDEBAR_PREF_KEY, collapsed ? '1' : '0');
        } catch (err) {
          // Ignore storage error
        }
        updateCollapseButtonIcon();
      }
    }

    function updateCollapseButtonIcon() {
      const btnIcon = document.getElementById('sidebarCollapseIcon');
      const btnLabel = document.getElementById('sidebarCollapseLabel');
      const isCollapsed = document.body.classList.contains('sidebar-collapsed');
      if (btnIcon) {
        btnIcon.className = isCollapsed ? 'bi bi-layout-sidebar-inset' : 'bi bi-layout-sidebar';
      }
      if (btnLabel) {
        btnLabel.textContent = isCollapsed ? 'Expand' : 'Collapse';
      }
    }

    const topbarToggle = document.getElementById('sidebarToggleBtn');
    const footerCollapse = document.getElementById('sidebarCollapseBtn');
    const backdrop = document.getElementById('sidebarBackdrop');

    if (topbarToggle) topbarToggle.addEventListener('click', toggleSidebar);
    if (footerCollapse) footerCollapse.addEventListener('click', toggleSidebar);
    if (backdrop) {
      backdrop.addEventListener('click', function () {
        document.body.classList.remove('sidebar-mobile-open');
      });
    }

    // Close mobile sidebar on Escape or navigation click
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        document.body.classList.remove('sidebar-mobile-open');
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 992) {
        document.body.classList.remove('sidebar-mobile-open');
      }
    });

    updateCollapseButtonIcon();

    // Bind logout actions
    document.querySelectorAll('[data-action="logout"]').forEach(function (btn) {
      btn.addEventListener('click', function (event) {
        event.preventDefault();
        if (window.SMOMSAuth) window.SMOMSAuth.logout();
      });
    });

    // Render dashboard page overview
    if (page === 'dashboard') {
      renderDashboard();
    }
  }

  function renderDashboard() {
    const workers = SMOMSStore.getAll('workers');
    const equipment = SMOMSStore.getAll('equipment');
    const operations = SMOMSStore.getAll('operations');
    const production = SMOMSStore.getAll('production');

    // KPI 1: Workers
    const presentWorkers = workers.filter(function (w) { return w.attendance === 'Present'; }).length;
    document.getElementById('kpiTotalWorkers').textContent = formatNumber(workers.length, 0);
    document.getElementById('kpiWorkersMeta').textContent = presentWorkers + ' present today';

    // KPI 2: Equipment (total units across inventory records)
    const totalUnits = equipment.reduce(function (sum, eq) { return sum + (Number(eq.quantity) || 0); }, 0);
    document.getElementById('kpiTotalEquipment').textContent = formatNumber(totalUnits, 0);
    document.getElementById('kpiEquipmentMeta').textContent = equipment.length + ' machinery records';

    // KPI 3: Daily Mineral Production (today, fallback to latest recorded date)
    const today = SMOMSStore.getTodayIso();
    let targetDate = today;
    let dayRecords = production.filter(function (p) { return p.production_date === today; });
    if (dayRecords.length === 0 && production.length > 0) {
      const sortedDates = production.map(function (p) { return p.production_date; }).sort();
      targetDate = sortedDates[sortedDates.length - 1];
      dayRecords = production.filter(function (p) { return p.production_date === targetDate; });
    }
    const dailyTotalMT = dayRecords.reduce(function (sum, p) {
      const mt = toMetricTons(p.quantity, p.unit);
      return sum + (mt === null ? 0 : mt);
    }, 0);
    document.getElementById('kpiDailyProduction').textContent = formatNumber(dailyTotalMT, 1);
    document.getElementById('kpiProductionMeta').textContent =
      targetDate === today ? 'Recorded today (' + formatShortDate(today) + ')' : 'Latest log: ' + formatDate(targetDate);

    // KPI 4: Active Mining Operations
    const activeOps = operations.filter(function (op) { return op.status === 'Active'; }).length;
    const plannedOps = operations.filter(function (op) { return op.status === 'Planned'; }).length;
    document.getElementById('kpiActiveOperations').textContent = formatNumber(activeOps, 0);
    document.getElementById('kpiOperationsMeta').textContent = plannedOps + ' planned · ' + operations.length + ' total';

    // Chart: Daily Production Trend (Last 7 days)
    const dailyBuckets = [];
    for (let i = -6; i <= 0; i++) {
      const iso = SMOMSStore.getIsoDateOffset(i);
      const sumMT = production.reduce(function (sum, p) {
        if (p.production_date !== iso) return sum;
        const mt = toMetricTons(p.quantity, p.unit);
        return sum + (mt === null ? 0 : mt);
      }, 0);
      dailyBuckets.push({
        label: formatShortDate(iso),
        value: sumMT,
        tooltip: formatDate(iso) + ': ' + formatNumber(sumMT, 1) + ' MT'
      });
    }
    SMOMSCharts.renderBarChart(document.getElementById('dashboardProductionChart'), {
      items: dailyBuckets,
      unit: 'MT',
      height: 235,
      barColor: '#1d4ed8'
    });

    // Equipment Status Overview (weighted by unit quantity)
    const statusOrder = [
      { key: 'Operational', color: '#059669' },
      { key: 'Under Maintenance', color: '#d97706' },
      { key: 'Standby', color: '#64748b' },
      { key: 'Out of Service', color: '#dc2626' }
    ];
    const equipStatusItems = statusOrder.map(function (st) {
      const units = equipment.reduce(function (sum, eq) {
        return eq.status === st.key ? sum + (Number(eq.quantity) || 0) : sum;
      }, 0);
      const pct = totalUnits > 0 ? Math.round((units / totalUnits) * 100) : 0;
      return {
        label: st.key,
        value: units,
        total: totalUnits || 1,
        color: st.color,
        displayValue: units + ' units (' + pct + '%)'
      };
    });
    SMOMSCharts.renderHorizontalBars(document.getElementById('equipmentStatusOverview'), equipStatusItems);

    const availNote = document.getElementById('equipmentAvailabilityNote');
    if (availNote) {
      const operationalUnits = equipStatusItems[0].value;
      const pctAvail = totalUnits > 0 ? Math.round((operationalUnits / totalUnits) * 100) : 0;
      availNote.textContent = pctAvail + '% operational fleet';
    }

    // Recent Mining Activities (top 5 by start_date descending)
    const recentOps = operations.slice().sort(function (a, b) {
      return String(b.start_date || '').localeCompare(String(a.start_date || ''));
    }).slice(0, 5);
    const opsTbody = document.getElementById('recentOperationsBody');
    if (recentOps.length === 0) {
      opsTbody.innerHTML = renderEmptyState(4, 'No mining operations recorded');
    } else {
      opsTbody.innerHTML = recentOps.map(function (op) {
        return (
          '<tr>' +
            '<td><span class="code-id">' + escapeHtml(op.operation_id) + '</span></td>' +
            '<td><div class="fw-medium">' + escapeHtml(op.mining_location) + '</div><div class="small text-muted">' + escapeHtml(op.operation_type) + '</div></td>' +
            '<td>' + escapeHtml(op.mineral_type) + '</td>' +
            '<td>' + renderStatusTag(op.status) + '</td>' +
          '</tr>'
        );
      }).join('');
    }

    // Recent Production Records (top 5 by production_date descending)
    const recentProd = production.slice().sort(function (a, b) {
      return String(b.production_date || '').localeCompare(String(a.production_date || '')) || (Number(b.id) - Number(a.id));
    }).slice(0, 5);
    const prodTbody = document.getElementById('recentProductionBody');
    if (recentProd.length === 0) {
      prodTbody.innerHTML = renderEmptyState(4, 'No production records logged');
    } else {
      prodTbody.innerHTML = recentProd.map(function (p) {
        return (
          '<tr>' +
            '<td><span class="code-id">' + escapeHtml(p.production_id) + '</span></td>' +
            '<td><div class="fw-medium">' + escapeHtml(p.mineral_type) + '</div><div class="small text-muted">' + escapeHtml(p.mining_location) + '</div></td>' +
            '<td class="tabular-nums text-end fw-medium">' + escapeHtml(formatNumber(p.quantity, 1)) + ' <span class="text-muted fw-normal">' + escapeHtml(p.unit === 'Metric Tons' ? 'MT' : p.unit) + '</span></td>' +
            '<td class="tabular-nums text-muted text-nowrap">' + escapeHtml(formatDate(p.production_date)) + '</td>' +
          '</tr>'
        );
      }).join('');
    }
  }

  document.addEventListener('DOMContentLoaded', initAppShell);
})(window);

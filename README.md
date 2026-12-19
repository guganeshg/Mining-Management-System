# Smart Mining Operation Management System

A responsive frontend admin application for managing and monitoring mining operations, built with **HTML5**, **CSS3**, **Vanilla JavaScript**, **Bootstrap 5**, and **Bootstrap Icons**.

This frontend uses `localStorage` for temporary demo data persistence and `sessionStorage` for a frontend-only demo login session. Backend integration with **Python**, **Django**, and **MySQL** is planned as the next phase.

## Features

- **Login (`index.html`)**: Username and password validation, show/hide password toggle, error feedback, and demo session redirect.
- **Dashboard (`dashboard.html`)**: Key operational metrics (workers, equipment units, daily mineral production, active operations), 7-day SVG production trend chart with tooltips, equipment status overview, recent mining activities, and recent production logs.
- **Workers (`workers.html`)**: Full CRUD with confirmation dialog, view details modal showing linked operations, search, job role and attendance filters, and form validation.
- **Equipment (`equipment.html`)**: Full CRUD for mining machinery (`Excavator`, `Drilling Machine`, `Dumper Truck`, `Wheel Loader`, `Compressor`, `Crusher`), maintenance date validation, overdue indicator, search, and type/status filters.
- **Mining Operations (`operations.html`)**: Full CRUD with multi-select assignment of workers and equipment, resolved detail views, schedule validation, search, and mineral/status filters.
- **Production (`production.html`)**: Full CRUD linked to operations (auto-fills location and mineral), live-updating SVG trend chart and mineral share breakdown, search, and mineral/date range filters.
- **Safety Management (`safety.html`)**: Full CRUD for inspections, near misses, minor incidents, accidents, PPE audits, and training logs, with worker suggestions, search, and type/status filters.
- **Reports (`reports.html`)**: Switchable reports for Workers, Equipment, Mining Operations, Production, and Safety with category-aware date filtering, summary metrics, print-ready layout (`@media print`), and real RFC-4180 CSV export.

## Demo Login Credentials

- **Username**: `admin`
- **Password**: `Admin@123`

> **Security Notice:** Demo authentication in `js/auth.js` is strictly for frontend demonstration and stores state in `sessionStorage`. It is not secure production authentication and should be replaced with Django authentication (`POST /api/auth/login/`, `POST /api/auth/logout/`, `GET /api/auth/me/`).

## Running Locally

Because browsers handle navigation, storage, and downloads most reliably over HTTP:

### Option 1: Python Built-in Server
```bash
python -m http.server 8000
```
Open `http://localhost:8000` in your browser.

### Option 2: Node.js (`npx serve`)
```bash
npx serve .
```

### Option 3: VS Code Live Server
Open the project folder in VS Code and click **Go Live** on `index.html`.

> **Note:** Bootstrap 5, Bootstrap Icons, and the `Inter` font are loaded via CDN, so an internet connection is required for full styling and icons.

## Folder Structure

```text
Mining-Management-System/
├── index.html
├── dashboard.html
├── workers.html
├── equipment.html
├── operations.html
├── production.html
├── safety.html
├── reports.html
├── css/
│   └── style.css
├── js/
│   ├── app.js          # Shared localStorage store, UI utilities, SVG charts, dashboard logic
│   ├── auth.js         # Isolated demo authentication module
│   ├── workers.js
│   ├── equipment.js
│   ├── operations.js
│   ├── production.js
│   ├── safety.js
│   └── reports.js
└── assets/
    └── images/
        └── logo-mark.svg
```

## Future Django & MySQL Integration

All collection records inside `js/app.js` use normalized `snake_case` field names and reference keys designed to map directly to Django models and MySQL tables:

- `workers`: `worker_id`, `full_name`, `contact_number`, `address`, `job_role`, `attendance`, `joining_date`
- `equipment`: `equipment_id`, `equipment_name`, `equipment_type`, `model`, `quantity`, `status`, `last_maintenance_date`, `next_maintenance_date`
- `operations`: `operation_id`, `mining_location`, `operation_type`, `mineral_type`, `assigned_workers` (M2M), `assigned_equipment` (M2M), `start_date`, `end_date`, `status`
- `production`: `production_id`, `mining_location`, `mineral_type`, `quantity`, `unit`, `production_date`, `operation_id` (FK)
- `safety`: `safety_id`, `worker_id` (nullable FK), `worker_name`, `mining_location`, `record_type`, `description`, `record_date`, `status`

To migrate to Django REST endpoints, replace the `localStorage` methods inside `SMOMSStore` (`getAll`, `getById`, `create`, `update`, `remove`) with `fetch()` calls against your backend API and replace `SMOMSAuth` with Django session/token auth.

## Resetting Demo Data

If you want to restore the initial sample records during testing, clear site `localStorage` in browser DevTools (`localStorage.clear()`) and refresh any page.

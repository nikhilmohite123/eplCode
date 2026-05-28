# InnoVault – Packaging Innovation Portal

A clean, professional portal for submitting packaging innovation ideas across 4 modules.

---

## 📁 Project Structure

```
innovation-portal/
├── public/
│   ├── index.html          ← Landing page (4 module cards)
│   ├── form.html           ← Shared form (used by all 4 modules)
│   ├── css/
│   │   └── main.css        ← All styles
│   ├── js/
│   │   ├── main.js         ← Landing page JS
│   │   ├── locations.js    ← Country → Location data
│   │   └── form.js         ← Form logic, AJAX, image preview
│   └── uploads/            ← Auto-created; stores uploaded images
├── config/
│   └── db.js               ← MySQL pool config
├── routes/
│   └── innovations.js      ← Express routes + Multer setup
├── controllers/
│   └── innovationController.js  ← CRUD logic
├── schema.sql              ← Run this first to set up MySQL
├── server.js               ← Express app entry point
└── package.json
```

---

## 🚀 Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up MySQL Database

```bash
mysql -u root -p < schema.sql
```

Or paste `schema.sql` contents into your MySQL client.

### 3. Configure Database

Edit `config/db.js` or set environment variables:

```bash
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=innovault
DB_PORT=3306
```

### 4. Add jQuery (required for AJAX)

The form uses `$.ajax`. Add jQuery CDN to `form.html` before `form.js`:

```html
<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
```

### 5. Start the Server

```bash
npm start
# or for development with auto-reload:
npm run dev
```

Open: [http://localhost:3000](http://localhost:3000)

---

## 📋 API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/innovations` | Submit new innovation (multipart/form-data) |
| GET | `/api/innovations` | List all submissions |
| GET | `/api/innovations/:id` | Get single submission |
| DELETE | `/api/innovations/:id` | Delete a submission |

### Query Parameters (GET /api/innovations)
- `?module_type=material` — Filter by module
- `?country=India` — Filter by country
- `?limit=20&offset=0` — Pagination

---

## 🗂 Form Fields

| Field | Type | Required |
|-------|------|----------|
| Team Member | Text | ✅ |
| Innovation Details | Textarea | ✅ |
| Images | File upload (multiple) | ❌ |
| Comments | Textarea | ❌ |
| Company Name | Dropdown | ✅ |
| Country | Dropdown (China/India/US) | ✅ |
| Location | Dropdown (based on country) | ✅ |
| Name | Text | ✅ |
| Phone | Tel | ❌ |
| Email | Email | ✅ |
| Links | URL | ❌ |

---

## 🌐 Module URLs

| Module | URL |
|--------|-----|
| Material | `/form.html?module=material` |
| Functional | `/form.html?module=functional` |
| Aesthetic | `/form.html?module=aesthetic` |
| Others | `/form.html?module=others` |

---

## 📱 Mobile Support
- Responsive on all screen sizes
- Image upload uses `capture="environment"` for camera access on mobile browsers
- Grid adjusts to single/two-column on small screens

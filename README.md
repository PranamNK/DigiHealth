# DigiHealth Secure Backend System

DigiHealth is a secure, HIPAA-compliant, and highly auditable RESTful API backend designed for modern healthcare providers. Built with **Node.js**, **Express.js**, **Mongoose (MongoDB)**, and **JWT Authentication**, it provides comprehensive modules to manage patients, clinician profiles, Electronic Medical Records (EMR), conflict-free appointment scheduling, prescriptions, and administrative reports.

---

## 🌟 Premium Features & Technical Architecture

1. **Zero-Configuration Local Setup:**
   If no external `MONGODB_URI` is provided in the `.env` file, the application **automatically spins up an in-memory MongoDB server (`mongodb-memory-server`)**. This provides a 100% plug-and-play experience for development and automated testing out of the box with zero external dependencies!

2. **Serialized Appointment Slot-Locking (Conflict Prevention):**
   To prevent race conditions and concurrent double-bookings for the same clinician, the system employs **in-memory promise locks** that serialize booking requests for the same clinician. The overlap checking algorithm mathematically checks boundaries: `(StartA < EndB) && (EndA > StartB)`, keeping schedules robustly conflict-free.

3. **HIPAA-Compliant Differential Audit Logging:**
   All critical clinical operations (such as compiling or updating EMRs) and user lifecycle alterations are logged to a secure `AuditLog` collection. It captures:
   * **Who** performed the action (User ID and role)
   * **What** model was affected (Target Model and ID)
   * **When** it occurred (ISO Timestamp)
   * **Where** it originated (Client IP address)
   * **Specific Diff Changes** (Detailed old-value vs. new-value mappings)

4. **Sanitized Input Schemas & Global Errors:**
   - Evaluates input shapes and constraints using `express-validator` prior to controller routing.
   - Standardizes database cast errors, schema validation errors, and key duplication errors (HTTP 409 Conflict) into uniform, safe JSON payloads.

---

## 🛠️ Technology Stack

* **Core:** Node.js (>=18.0.0), Express.js (v4)
* **Database & ORM:** MongoDB, Mongoose (v8)
* **Security & Tokens:** JSON Web Tokens (JWT), BcryptJS
* **Testing Suite:** Jest, Supertest, MongoDB Memory Server
* **Loggers & Utilities:** Morgan, Cors, Dotenv, Express-validator

---

## 🚀 Quick Start Guide

### 1. Install Dependencies
Run the following command in the project root to set up all node modules:
```bash
npm install
```

### 2. Configure Environment
Copy the example environment template. By default, it is preconfigured to use the zero-configuration in-memory database:
```bash
cp .env.example .env
```
*(On Windows PowerShell, use `copy .env.example .env`)*

### 3. Seed Mock Records
Populate the database with ready-to-use administrators, clinicians, patients, schedules, prescriptions, and EMR records:
```bash
npm run seed
```

### 4. Start the Application
Run the local Express server. It will listen on port **5000**:
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```
Once booted, the health probe is available at: [http://localhost:5000/api/health](http://localhost:5000/api/health).

---

## 🧪 Running Automated Tests

We maintain 100% passing automated integration tests spanning authentication promoting flows, EMR access restrictions, and appointment double-booking blocks. To run them locally:
```bash
npm test
```

---

## 📂 Project Directory Structure

```
DigiHealth/
├── src/
│   ├── config/
│   │   └── db.js            # Mongoose connections & Memory Server fallback
│   ├── middleware/
│   │   ├── auth.js          # JWT & Role-Based Access Control (RBAC)
│   │   ├── validation.js    # Sanitizer schemas (express-validator)
│   │   ├── errorHandler.js  # Global Express exceptions parser
│   │   └── auditLogger.js   # Audit logs persistence utility
│   ├── models/
│   │   ├── User.js          # Credentials, Role, and Block status
│   │   ├── ClinicianProfile.js # Qualifications & weekly schedule slots
│   │   ├── EMR.js           # Patient consults, medication arrays, lab findings
│   │   ├── Appointment.js   # Clinic bookings, status state, compound indexes
│   │   ├── Prescription.js  # Prescribed scripts & pharmacy fulfillment properties
│   │   └── AuditLog.js      # Regulatory data diff records
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── clinicianController.js
│   │   ├── appointmentController.js
│   │   ├── emrController.js
│   │   ├── prescriptionController.js
│   │   └── adminController.js
│   ├── routes/
│   │   ├── index.js         # Unified base routing mount
│   │   ├── authRoutes.js
│   │   ├── clinicianRoutes.js
│   │   ├── appointmentRoutes.js
│   │   ├── emrRoutes.js
│   │   ├── prescriptionRoutes.js
│   │   └── adminRoutes.js
│   ├── app.js               # Express application configurations
│   └── server.js            # Server launcher
├── tests/
│   ├── setup.js             # Test runner DB environments hook
│   ├── auth.test.js         # Signup & Login tests
│   ├── appointment.test.js  # Concurrency & Overlap tests
│   └── emr.test.js          # EMR RBAC & Auditing tests
├── .env.example             
├── .env                     
├── package.json             
├── postman_collection.json  # Ready-to-import Postman collections
└── README.md                
```

---

## 📨 Postman Collection Documentation

An extensive Postman collection containing pre-configured request folders, dynamic environments, and complete body payloads is located at:
📁 **[postman_collection.json](file:///c:/project/DigiHealth/postman_collection.json)**

### How to use:
1. Open Postman, click **Import**, and select [postman_collection.json](file:///c:/project/DigiHealth/postman_collection.json).
2. The collection has pre-configured environment variables:
   * `base_url`: Defaulted to `http://localhost:5000`
   * `jwt_token`: Set dynamically or paste your token here after successful login.
   * `clinician_id`, `patient_id`, `appointment_id`, etc.: To simplify testing multi-step flows.

---

## 🔑 Default Seeded Accounts
If you run `npm run seed` on an external database or view the local seed mappings, the following mock accounts are available:

* **Administrator:**
  * **Email:** `admin@digihealth.com`
  * **Password:** `Admin@123`
* **Cardiology Clinician:**
  * **Email:** `dr.smith@digihealth.com`
  * **Password:** `Clinician@123`
* **Pediatric Clinician:**
  * **Email:** `dr.jones@digihealth.com`
  * **Password:** `Clinician@123`
* **Patient A:**
  * **Email:** `john.doe@gmail.com`
  * **Password:** `Patient@123`
* **Patient B:**
  * **Email:** `jane.doe@gmail.com`
  * **Password:** `Patient@123`

---

## 🔒 API Endpoints Directory

### 1. Authentication
* `POST /api/auth/register` - Public Patient signup (Or Admin clinician creation)
* `POST /api/auth/login` - Public user login (Issues JWT)
* `GET /api/auth/profile` - Protected current user profile
* `PUT /api/auth/profile` - Protected profile details update

### 2. EMR (Electronic Medical Records)
* `POST /api/emr` - Clinician-only EMR creation
* `PUT /api/emr/:id` - Clinician/Admin-only update (Records change diff)
* `GET /api/emr/patient/:patientId` - Fetch records (Patient, Assigned clinician, or Admin)
* `GET /api/emr/my-records` - Patient-only own record history list

### 3. Clinic Appointments
* `POST /api/appointments` - Book appointment slot (Prevents overlaps)
* `PUT /api/appointments/:id` - Modify appointment (Re-validates slots)
* `DELETE /api/appointments/:id` - Cancel booking status
* `PATCH /api/appointments/:id/status` - Update completion lifecycle (Clinician/Admin only)
* `GET /api/appointments` - Browse scheduled appointments (Proper role scoped)

### 4. Prescriptions
* `POST /api/prescriptions` - Clinician-only create prescription
* `GET /api/prescriptions/patient/:patientId` - Fetch patient history
* `GET /api/prescriptions/my-prescriptions` - Patient-only own history list
* `PATCH /api/prescriptions/:id/fulfill` - Mock pharmacy fulfillment stub

### 5. Clinicians
* `POST /api/clinicians/profile` - Create/Update clinician schedule & specialty
* `GET /api/clinicians` - Public clinician listings
* `POST /api/clinicians/:id/assign` - Link patient panel to doctor (Admin/Clinician)
* `POST /api/clinicians/:id/unassign` - Unlink patient panel (Admin/Clinician)
* `GET /api/clinicians/:id/schedule` - View clinician daily schedule on query date

### 6. Admin Portal (Admin Only)
* `GET /api/admin/users` - Browse users list (Filterable by role & status)
* `PATCH /api/admin/users/:id/status` - Toggle block/unblock user
* `GET /api/admin/reports/appointments` - Dynamic aggregation summaries
* `GET /api/admin/reports/active-patients` - Patient activity summaries
* `GET /api/admin/audit-logs` - System-wide compliance audit log list

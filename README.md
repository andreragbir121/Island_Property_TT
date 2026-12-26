# Island Property TT

A full-stack Property and Rental Management System built for **Island Homes Property Management** (Trinidad and Tobago) as the **ITEC 346 Final**. It replaces spreadsheets, WhatsApp threads, and paper receipts with a secure, role-based web application for managing properties, units, rental applications, leases, rent payments (TTD), and maintenance requests.

---

## Live Deployment

- **Frontend URL:** https://island-property-tt.vercel.app/
- **Backend API Base URL:** https://island-property-tt.onrender.com/api/v1
- **Health Check:** https://island-property-tt.onrender.com/api/v1/health

> **Cold-Start Note:** Because the backend runs on a free-tier hosting service (Render), the API may sleep after inactivity and take 30–60 seconds to wake on the first request.

---

## Tech Stack

- **Frontend:** React (Vite), React Router, Context API, Axios, CSS / Tailwind CSS
- **Backend:** Node.js (LTS), Express.js, Mongoose, bcrypt, JSON Web Token (JWT)
- **Database:** MongoDB Atlas (M0 cluster)
- **Security:** Helmet, CORS allow-list, `express-rate-limit`, `10kb` JSON payload limit, input validation, NoSQL query sanitization
- **Testing:** Jest & Supertest
- **Deployment:** Vercel (Frontend), Render (Backend), MongoDB Atlas (Database)

---

## Key Features & Roles

- **Public Users:** Browse vacant rental listings (`GET /api/v1/listings`) and verify API availability (`GET /api/v1/health`).
- **Tenant:** Submit rental applications, view active leases and payment history, and submit/track maintenance requests.
- **Manager:** Manage properties and units, review rental applications, create conflict-free active leases (`409 Conflict` protection), record and soft-void rent payments, and update maintenance requests.
- **Admin:** Full platform administration, including user management and role-based access control (RBAC) oversight.

---

## Architecture & Folder Structure

```text
Island_Property_TT/
├── frontend/                  # React + Vite frontend
│   └── src/
│       ├── components/        # Reusable UI components
│       ├── context/           # AuthContext (role & auth state)
│       ├── hooks/             # Custom React hooks
│       ├── pages/             # Public & role-restricted pages
│       └── services/          # Centralized Axios API client
├── backend/                   # Express layered backend
│   ├── src/
│   │   ├── config/            # DB connection & env loading
│   │   ├── controllers/       # HTTP request/response handling
│   │   ├── middleware/        # Auth, RBAC, validation, errors, rate limit
│   │   ├── models/            # Mongoose schemas & indexes
│   │   ├── routes/            # Express routers (/api/v1/...)
│   │   ├── services/          # Business logic & DB queries
│   │   ├── validators/        # Request validation rules
│   │   ├── utils/             # Helpers & seed script
│   │   ├── app.js             # Express app (exported for testing)
│   │   └── server.js          # Server entry point
│   └── tests/                 # Automated API & business-rule tests
├── .gitignore
└── README.md
```

---

## API Overview (`/api/v1`)

All backend routes are mounted under `/api/v1/` in `app.js` across 11 routers:

| Route Prefix | Purpose |
| :--- | :--- |
| `/api/v1/health` | Service health check (`200 OK`) |
| `/api/v1/auth` | Registration, login, and authenticated user profile (`/me`) |
| `/api/v1/users` | Admin user management (RBAC protected) |
| `/api/v1/listings` | Publicly accessible vacant unit listings |
| `/api/v1/properties` | Property CRUD management |
| `/api/v1/units` | Rental unit CRUD management |
| `/api/v1/applications` | Tenant rental applications & review workflow |
| `/api/v1/leases` | Active lease creation with `409 Conflict` overlap prevention |
| `/api/v1/payments` | Rent payment recording & single soft-voiding (`isVoided`) |
| `/api/v1/maintenance` | Maintenance request submission & tracking |
| `/api/v1/dashboard` | Role-based dashboard summary metrics |

---

## Security Controls

- **JWT Authentication:** Stateless Bearer token authentication signed with `JWT_SECRET`.
- **RBAC & Account Status:** Middleware verifies user roles (`Tenant`, `Manager`, `Admin`) and `isActive: true` on protected endpoints.
- **HTTP Headers:** `helmet()` enabled globally.
- **CORS Allow-List:** Restricted to `process.env.CLIENT_ORIGIN` with `credentials: true`.
- **Rate Limiting:** `apiLimiter` on `/api` and stricter `authLimiter` on `/api/v1/auth`.
- **Payload Size Cap:** `express.json({ limit: '10kb' })` rejects oversized request bodies.
- **Data Integrity:** Mongoose schema validation, unique email index, active lease conflict checks (`409 Conflict`), and soft-voiding for payment records.
- **Transport Encryption:** HTTPS enforced on Vercel and Render; TLS enforced on MongoDB Atlas.

---

## Local Setup & Installation

### Prerequisites
- Node.js (LTS) & npm
- MongoDB Atlas cluster (or local MongoDB instance)

### 1. Clone the repository
```bash
git clone [https://github.com/](https://github.com/)<your-username>/Island_Property_TT.git
cd Island_Property_TT
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=<your_mongodb_connection_string>
JWT_SECRET=<your_jwt_secret>
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```
Start the backend development server:
```bash
npm run dev
```

### 3. Frontend Setup
Open a new terminal from the project root:
```bash
cd frontend
npm install
```
Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```
*(In production on Vercel, set `VITE_API_URL` to `https://island-property-tt.onrender.com/api/v1`.)*

Start the Vite dev server:
```bash
npm run dev
```

---

## Running Tests

Automated integration tests are executed against the Express backend using **Jest** and **Supertest**:

```bash
cd backend
npm test
```

The test suite (`tests/api.test.js`) passes **8/8 core integration tests**:
- **Public & Health Endpoints:**
  - `GET /api/v1/health` returns `200`
  - `GET /api/v1/listings` returns vacant units publicly
- **Auth & RBAC:**
  - `POST /api/v1/auth/register` rejects duplicate email
  - `GET /api/v1/auth/me` returns authenticated user
  - `Tenant` cannot access admin user list
- **Leases & Payments:**
  - `Manager` can create an active lease
  - Rejects overlapping active lease on same unit (`409 Conflict`)
  - `Manager` can record and void a payment once

---

## Architecture Diagrams

- **MERN Architecture Overview:** Created with Lucidchart - https://lucid.app/lucidchart/492a209b-e8e1-4270-999c-75d3461216e9/view
- **ERD Diagram:** Created with Lucidchart - https://lucid.app/lucidchart/bc19a46e-cade-4036-9a0c-13fb5101d0e5/view

---

## References

- Auth0. (n.d.). *JSON Web Tokens (JWT) introduction*. https://jwt.io/introduction
- Express.js. (n.d.). *Express – Node.js web application framework*. https://expressjs.com/
- Express Rate Limit. (n.d.). *express-rate-limit documentation*. https://express-rate-limit.mintlify.app/
- Google. (2026). *Gemini* [Large language model]. https://gemini.google.com/
- Helmet. (n.d.). *Helmet: Secure your Express apps by setting HTTP response headers*. https://helmetjs.github.io/
- Jest. (n.d.). *Jest: Delightful JavaScript testing*. https://jestjs.io/
- Lucid Software Inc. (n.d.). *Lucidchart*. https://www.lucidchart.com/
- Meta Open Source. (n.d.). *React – The library for web and native user interfaces*. https://react.dev/
- MongoDB, Inc. (n.d.). *MongoDB Atlas documentation*. https://www.mongodb.com/docs/atlas/
- Mongoose. (n.d.). *Mongoose ODM documentation*. https://mongoosejs.com/docs/
- Render. (n.d.). *Render cloud application hosting documentation*. https://docs.render.com/
- Supertest. (n.d.). *SuperTest: Super-agent driven library for testing Node.js HTTP servers*. https://github.com/ladjs/supertest
- Vercel. (n.d.). *Vercel documentation*. https://vercel.com/docs

---

## Acknowledgement of AI Tools

External Resources and AI Tools: The official documentation for MongoDB Atlas, Express.js, Mongoose, React, Jest, Render and Vercel was used as the main source of information during the project. The AI tools have been utilized as an aid to assist in breaking down the project into manageable sections, structuring the development process and speeding up some of the repetitive tasks such as laying out forms, adding some styling and setting up the boilerplate. All other aspects including the architecture, business logic, API’s, DB schema, Testing and Code Reviews were done manually.
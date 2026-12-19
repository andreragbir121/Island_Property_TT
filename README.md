# Island Property TT

A full-stack Property and Rental Management System built for **Island Homes Property Management** (Trinidad and Tobago) as the **ITEC 346 Final**. It replaces spreadsheets, WhatsApp threads, and paper receipts with a secure, role-based web application for managing properties, units, rental applications, leases, rent payments (TTD), and maintenance requests.

## Live Deployment

- **Frontend URL:** `Unreleased`
- **Backend API Base URL:** `Unreleased`
- **Health Check:** `Unreleased`

 **Cold-Start Note:** Because the backend runs on a free-tier hosting service, the API may sleep after inactivity and take 30–60 seconds to wake on the first request.

---

## Tech Stack

- **Frontend:** React (Vite), React Router, Context API, Axios, CSS / Tailwind CSS
- **Backend:** Node.js (LTS), Express.js, Mongoose, bcrypt, JSON Web Token (JWT)
- **Database:** MongoDB Atlas (M0 cluster)
- **Security:** Helmet, CORS allow-list, `express-rate-limit`, input validation, NoSQL query sanitization
- **Testing:** Jest / Supertest (or Vitest)

---

## Architecture & Folder Structure

```text
Island_Property_TT/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Reusable UI components
│       ├── context/         # AuthContext (role & auth state)
│       ├── hooks/           # Custom React hooks
│       ├── pages/           # Public & role-restricted pages
│       └── services/        # Centralized Axios API client
├── server/                  # Express layered backend
│   ├── src/
│   │   ├── config/          # DB connection & env loading
│   │   ├── controllers/     # HTTP request/response handling
│   │   ├── middleware/      # Auth, RBAC, validation, errors, rate limit
│   │   ├── models/          # 7 Mongoose schemas & indexes
│   │   ├── routes/          # Express routers (/api/v1/...)
│   │   ├── services/        # Business logic & DB queries
│   │   ├── validators/      # Request validation rules
│   │   ├── utils/           # Helpers & seed script
│   │   ├── app.js           # Express app (exported for testing)
│   │   └── server.js        # Server entry point
│   └── tests/               # Automated API & business-rule tests
├── .gitignore
└── README.md
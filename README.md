# COMP3123 Assignment 2 - Employee Management

**Student:** Beatriz Ferreira  
**Student ID:** 101176410

A full-stack application for managing employees. Built with React, Express, and MongoDB.

## Features

- Signup, login, and logout.
- JWT authentication and protected pages.
- Each user can only access their own employees.
- Add, view, edit, and delete employees.
- Search by department and position.
- Profile picture upload and preview.
- Responsive layout, validation, and feedback messages.

## Technologies

- Frontend: React, Vite, React Router, Axios, and CSS.
- Backend: Node.js, Express, Mongoose, JWT, bcrypt, and Multer.
- Security and logging: Helmet, CORS, rate limiting, and Winston.
- Docker: MongoDB, mongo-express, backend, and frontend.

## Architecture and Structure

The React frontend sends HTTP requests to the Express backend using Axios. The backend validates requests, checks JWT authentication and employee ownership, and accesses MongoDB through Mongoose.

- `frontend/`: React pages, components, styles, and API configuration.
- `backend/`: Express routes, controllers, models, middleware, and validators.
- `docker-compose.yml`: runs the four Docker services.

## Clone the Repository

```bash
git clone https://github.com/becarolf/101176410_comp3123_assignment2_reactjs.git
cd 101176410_comp3123_assignment2_reactjs
```

Then follow the Docker or local setup instructions below.

## Run with Docker

Install and open Docker Desktop.

From the project root, copy the environment example:

```bash
cp .env.example .env
```

Edit the root `.env` and set:

```env
JWT_SECRET=your_random_secret
MONGO_EXPRESS_USERNAME=admin
MONGO_EXPRESS_PASSWORD=your_password
```

Generate a JWT secret with:

```bash
openssl rand -hex 32
```

Start all four services:

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend health check | http://localhost:3000/health |
| mongo-express | http://localhost:8081 |

Log in to mongo-express using the credentials from the root `.env`.

The Docker database starts empty. Create an account through Sign up, then add employees.

MongoDB is available inside the Docker network using the service name `mongo`. Its port is not exposed to the host.

### Stop and restart

```bash
docker compose down
docker compose up -d
```

Named volumes preserve database records and uploaded pictures. Do not use `docker compose down -v` unless you want to delete this data.

## Sample Test Credentials

Email: dockertest@example.com | 
Password: Password123

These credentials were used for local Docker testing.
A fresh Docker database starts empty. Register this account through
Sign up before logging in, or create another test account.

## Run without Docker

Requires Node.js 24 and a MongoDB connection.

### Backend

```bash
cd backend
cp .env.example .env
npm ci
```

Set these variables in `backend/.env`:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_random_secret
PORT=3000
CORS_ORIGIN=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

### Frontend

In another terminal, from the project root:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

The frontend environment file uses:

```env
VITE_API_URL=http://localhost:3000
```

Stop the Docker services before running locally to avoid port conflicts. The local MongoDB connection and Docker database are separate.

## API Endpoints

Base URL: `http://localhost:3000`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/user/signup` | Register |
| POST | `/api/v1/user/login` | Login |
| GET | `/api/v1/emp/employees` | List employees |
| GET | `/api/v1/emp/employees/search` | Search employees |
| GET | `/api/v1/emp/employees/:eid` | View an employee |
| POST | `/api/v1/emp/employees` | Create an employee |
| PUT | `/api/v1/emp/employees/:eid` | Update an employee |
| DELETE | `/api/v1/emp/employees?eid=:eid` | Delete an employee |
| GET | `/health` | Health check |

Employee endpoints require an `Authorization: Bearer <token>` header.

Search accepts `department` and/or `position` query parameters. Matching is case-insensitive.

## Profile Pictures

Create and update requests use `multipart/form-data` when uploading a picture. The file field is `profile_picture`.

- Supported formats: JPEG, PNG, and WebP.
- Maximum size: 2 MB.
- The backend checks file types and signatures.
- Files receive unique names and are served through `/uploads`.
- Updating without a new picture keeps the current one.
- Replaced pictures and pictures belonging to deleted employees are cleaned up.
- Docker stores pictures in a named volume.

## Authentication

Passwords are hashed with bcrypt. JWTs expire after one hour.

The frontend stores the token in localStorage and attaches it through an Axios interceptor. A 401 response from a protected request clears the session and returns the user to login.

localStorage keeps the session after a refresh, but JavaScript can access it. This means an XSS vulnerability could expose the token. The backend remains responsible for authentication and ownership checks.

## Validation and Testing

Manual testing used Postman and the browser.

Checked:

- Signup and login.
- Employee creation, details, editing, and deletion.
- Search results and empty states.
- Picture uploads, replacement, and size limits.
- Ownership restrictions between two users.
- Logout and protected-page redirects.
- Mobile layouts.
- Docker health checks and data/picture persistence.

Frontend checks:

```bash
cd frontend
npm run build
npm run lint
```

Both checks passed. Screenshots are provided separately and are excluded from GitHub.

## Notes

- Environment files and secrets are not committed. Use the `.env.example` files.
- Request and application logs use Winston. Local logs are stored under `backend/logs`.
- This submission uses the Docker option; cloud deployment is not included.
- Uploaded pictures are served by public URLs.
- The project uses manual tests; no automated test suite is included.

# Public Transport Tracker

Full-stack mobile app with role-based access:
- Passenger: register/login, view buses, route details, and crowd level
- Conductor: register/login, view assigned bus, update crowd status
- Admin: login, add buses, assign conductors, and view crowd logs

## Project Structure

```text
Hackaccino4.0/
  backend/    Spring Boot REST API + JWT + Firestore
  frontend/   React Native (Expo) mobile app
```

## Project Folder Structure

```text
Hackaccino4.0/
  backend/
    src/main/java/com/transporttracker/
      config/
      controller/
      model/
      repository/
      service/
    src/main/resources/
    src/test/java/com/transporttracker/
  frontend/
    src/components/
    src/context/
    src/screens/
      admin/
      conductor/
      passenger/
    src/services/
```

## Backend Setup (`backend`)

1. Install Java 21+.
2. The repo already includes Maven at `backend/maven/apache-maven-3.9.5`.
3. Optional for realtime Firestore:
   - Set `GOOGLE_APPLICATION_CREDENTIALS`, or
   - Update `firebase.serviceAccountPath` in `backend/src/main/resources/application.properties`, or
   - Set `FIREBASE_SERVICE_ACCOUNT_JSON` to the raw JSON or a base64-encoded service account JSON string.
4. Run the backend:

```powershell
cd backend
.\run-backend.ps1
```

If `8080` is already in use, run:

```powershell
cd backend
.\run-backend.ps1 -Port 8081
```

Backend runs on `http://localhost:8080`.
Swagger UI runs on `http://localhost:8080/swagger-ui/index.html`.

### Backend APIs

- `POST /auth/login`
- `POST /auth/register`
- `GET /buses`
- `GET /bus/{id}`
- `GET /conductor/assigned-bus`
- `POST /crowd/update`
- `POST /admin/add-bus`
- `POST /admin/assign-conductor`
- `GET /admin/crowd-logs`

### Authentication Rules

- Passengers can register themselves.
- Admin and conductor accounts log in with credentials created by the admin flow.
- All business APIs require JWT authentication.
- `/admin/*` endpoints require the `ADMIN` role.
- `/conductor/assigned-bus` and `/crowd/update` require the `CONDUCTOR` role.

## Frontend Setup (`frontend`)

1. Install Node.js LTS.
2. Copy environment variables:

```powershell
cd frontend
Copy-Item .env.example .env
```

3. Install dependencies:

```powershell
cd frontend
npm install
```

4. Update `EXPO_PUBLIC_API_BASE_URL` in `.env` if your backend is not on `http://localhost:8080`.
5. Optional for live Firestore updates:
   - Fill the `EXPO_PUBLIC_FIREBASE_*` values in `.env`.
6. Start the app:

```powershell
cd frontend
npm run start
```

For browser testing:

```powershell
cd frontend
$env:EXPO_PUBLIC_API_BASE_URL='http://localhost:8080'
npm run web -- --port 19006
```

## Free Deployment On Render

This repo now includes a root `render.yaml` that creates:

- `hackaccino4-transport-tracker-frontend` as a static site
- `hackaccino4-transport-tracker-backend` as a free Docker web service

### Deploy Steps

1. Push this repo to GitHub.
2. In Render, choose `New` -> `Blueprint`.
3. Connect the repo and deploy the generated services from `render.yaml`.
4. Wait for the backend to finish first, then confirm the frontend is serving successfully.

### Optional Persistent Data

- Without Firebase, the backend falls back to in-memory storage, which is fine for demos but resets after a redeploy or free-instance restart.
- For persistent bus data and crowd logs, add `FIREBASE_SERVICE_ACCOUNT_JSON` to the backend service in Render.
- For realtime passenger updates in the web app, also add the `EXPO_PUBLIC_FIREBASE_*` values from your Firebase web app config to the frontend service in Render and redeploy the frontend.

### Notes For Free Hosting

- The frontend is fully free on Render static hosting.
- The backend uses Render's free web service tier, so the first request after inactivity can be slower while it wakes up.

## Sample Test Data

### Seeded Bus

- Bus Number: `KA-01-1001`
- Route Number: `42A`
- From: `Majestic`
- To: `Electronic City`
- Crowd: `EMPTY`

### Create User

Call:

```http
POST /auth/register
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "pass1234",
  "role": "PASSENGER"
}
```

### Add Sample Bus (admin token required)

```http
POST /admin/add-bus
{
  "busNumber": "KA-01-2001",
  "routeNumber": "42A",
  "from": "Majestic",
  "to": "Electronic City"
}
```

## Notes

- If Firebase credentials are not configured, the backend automatically falls back to an in-memory store so the app still works locally.
- Passenger bus details use Firestore realtime updates when Firebase is configured; otherwise the app falls back to polling the backend.

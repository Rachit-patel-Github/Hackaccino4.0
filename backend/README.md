Spring Boot backend for the Public Transport Tracker.

**Requirements**
- Java 21+
- The bundled Maven distribution at `maven/apache-maven-3.9.5`

**Run**
```powershell
cd C:\Hackaccino4.0\backend
.\run-backend.ps1
```

The helper script automatically finds a local JDK, sets `JAVA_HOME`, and warns if the port is already taken.
To use a different port:

```powershell
.\run-backend.ps1 -Port 8081
```

**Build**
```powershell
cd C:\Hackaccino4.0\backend
$env:JAVA_HOME='C:\Program Files\Java\jdk-24'
$env:Path="$env:JAVA_HOME\bin;$env:Path"
.\maven\apache-maven-3.9.5\bin\mvn.cmd test
.\maven\apache-maven-3.9.5\bin\mvn.cmd -DskipTests package
```

**Available URLs**
- Health: `http://localhost:8080/health`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

**Authentication**
- `POST /auth/register` creates a real user account. Pass `role` as `PASSENGER`, `CONDUCTOR`, or `ADMIN`.
- All other business APIs require a Bearer token.
- `/admin/*` requires the `ADMIN` role.
- `/conductor/assigned-bus` and `/crowd/update` require the `CONDUCTOR` role.

**Seeded data**
- Route `42A`
- Crowd `EMPTY`
- ETA `10 mins`

**Firebase**
- If `GOOGLE_APPLICATION_CREDENTIALS` or `firebase.serviceAccountPath` is configured, the app uses Firestore.
- Without Firebase credentials, the backend falls back to an in-memory store so local development still works.

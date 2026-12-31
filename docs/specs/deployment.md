# Deployment

## Requirements

| ID | Requirement |
|---|---|
| R1 | The app runs on Render's free plan as one web service at its `onrender.com` address. FastAPI serves the built frontend and the API, and any address that isn't an API route or a file opens the app. |
| R2 | `render.yaml` describes the service. `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `OPENROUTER_API_KEY` are entered in Render and are not written in the file. |
| R3 | Database migrations run when the service starts. An empty database is filled with sample data. |
| R4 | `npm run build` then `npm start` runs the built app on this computer the way Render runs it, signed in against Supabase, using the settings in `.env`. |
| R5 | The service accepts requests only for its own host name, `127.0.0.1` and `localhost`. |
| R6 | The interactive API pages and the OpenAPI description are not served by the built app. |
| R7 | The test sign-in (X3) can't be switched on in the deployed service. |
| R8 | The deployed app's "today" is the date in Japan (`Asia/Tokyo`, set as `TZ` in `render.yaml`). |
| R9 | Without `OPENROUTER_API_KEY` the app runs as usual, and the Copilot says the key is missing. |

On the free plans, Render stops a service that has had no visitors for a while, so the next visit can take about a minute, and Supabase pauses a project that has gone unused for about a week.

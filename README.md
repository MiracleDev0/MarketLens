# MarketLens

**Research public companies through the numbers.** MarketLens is a full-stack web app for looking up a company's financial statements, key ratios and SEC annual reports, keeping a personal portfolio of companies to watch, and sharing research notes with other users.

Built with **ASP.NET Core 10** (Web API, Identity, EF Core, SQL Server) and **React 19** (TypeScript, Vite, Tailwind CSS).

**Live demo:** [market-lens-eta-seven.vercel.app](https://market-lens-eta-seven.vercel.app) · [API docs (Swagger)](https://marketlens-api-miracle-hygzgqbkh0gdctdu.southafricanorth-01.azurewebsites.net/swagger)

> Hosted on free tiers: if the app has been idle, the first request can take up to a minute while the API and database wake up.

![MarketLens landing page](docs/screenshots/landing.png)

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/company-overview.png" alt="Company overview with key metrics" /></td>
    <td width="50%"><img src="docs/screenshots/income-statement.png" alt="Income statement chart" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Company overview: key TTM metrics and business profile</sub></td>
    <td align="center"><sub>Five years of financial statements, charted</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/portfolio.png" alt="Portfolio watchlist" /></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><sub>Personal portfolio, stored per account</sub></td>
  </tr>
</table>

---

## Features

- **Company search** by ticker or name
- **Company dashboard** with price, key TTM metrics (P/E, margins, ROE, leverage…), business profile, peer companies and recent **10-K filings**
- **Financial statements**: five years of income statement, balance sheet and cash flow, as charts and as transposed tables
- **Dividend history** chart
- **Accounts**: register and sign in with username or email; JWT authentication with role-based authorization (`User`, `Admin`)
- **Portfolio**: a personal watchlist stored in the database, available on any device
- **Research notes**: comments on each company. Anyone can read; only the author (or an admin) can edit or delete

## Architecture

```mermaid
flowchart LR
    B[React SPA<br/>Vite + TypeScript] -- "REST + JWT" --> A[ASP.NET Core Web API]
    A -- EF Core --> D[(SQL Server)]
    A -- "cached HTTP" --> F[Financial Modeling Prep API]
    A -- "cached HTTP" --> S[SEC EDGAR]
```

The browser never talks to third-party APIs directly. The API **proxies and normalizes** all market data:

- **The API key stays on the server.** The frontend only knows the MarketLens API.
- **Provider responses are mapped into MarketLens's own DTOs**, so the frontend doesn't break if the provider renames fields. The mapper already handles FMP's legacy and current field names.
- **Responses are cached in memory**, which keeps usage well inside the provider's free daily quota.
- **Provider failures become typed `ProblemDetails` responses** (`market_data_not_configured`, `market_data_rate_limited`, …), which the UI turns into helpful messages.
- **10-K filings come straight from SEC EDGAR**, so they work without any API key.

### Backend highlights

| Concern | Approach |
| --- | --- |
| Auth | ASP.NET Core Identity + JWT bearer tokens, lockout after repeated failures, case-insensitive login |
| Authorization | Role-based (`Admin` for catalog writes) and resource-based (only authors can edit their comments) |
| Data access | EF Core with the repository pattern, migrations applied on startup, unique indexes |
| Validation & errors | Data annotations, RFC 9457 `ProblemDetails` everywhere, central exception handler |
| Security | CORS allow-list, per-IP rate limiting on auth and market endpoints, secrets kept out of source control |
| Ops | `/health` endpoint with a database check, Swagger UI with JWT support, Dockerfile |
| Tests | xUnit integration tests (`WebApplicationFactory` + in-memory SQLite) and unit tests for the provider mapping |

### Frontend highlights

- Typed API layer with an axios interceptor that attaches the JWT and signs the user out when the session expires
- Auth and portfolio state in React context; sessions stay in sync across browser tabs
- Route-level code splitting (the chart library only loads on pages that use it)
- Loading skeletons, empty states and error states with retry on every data view
- Responsive layout, keyboard-accessible controls, semantic tables

## Project structure

```
backend/
  MarketLens.Api/           ASP.NET Core Web API
    Controllers/            Account, Market, Portfolio, Comments, Stocks
    Services/MarketData/    FMP + SEC EDGAR clients, caching, error mapping
    Services/Auth/          JWT creation
    Repositories/           EF Core data access
    Data/                   DbContext, migrations, seeding
  MarketLens.Api.Tests/     xUnit tests
frontend/
  src/
    pages/                  Route components (company tabs under pages/company)
    components/             Layout, UI primitives, charts, statement table
    context/                Auth and portfolio providers
    services/               Typed API client
```

## Getting started

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/)
- SQL Server, e.g. the free SQL Server Express or LocalDB
- A free API key from [Financial Modeling Prep](https://site.financialmodelingprep.com/developer/docs)

### 1. Run the API

```bash
cd backend/MarketLens.Api

# Store secrets outside the repo (user-secrets is per-machine)
dotnet user-secrets set "Fmp:ApiKey" "<your FMP key>"
dotnet user-secrets set "Sec:UserAgent" "MarketLens/1.0 you@example.com"   # SEC asks for a contact address

# Optional: create an admin account on startup
dotnet user-secrets set "Seed:AdminEmail" "admin@example.com"
dotnet user-secrets set "Seed:AdminPassword" "<a strong password>"

dotnet run --launch-profile http
```

The API starts on <http://localhost:5298>, creates the `MarketLens` database on first run, and serves Swagger at <http://localhost:5298/swagger>.

The development connection string in `appsettings.Development.json` points at `.\SQLEXPRESS`. Change it if your SQL Server instance has a different name.

### 2. Run the frontend

```bash
cd frontend
cp .env.example .env.local      # VITE_API_URL=http://localhost:5298
npm install
npm run dev
```

Open <http://localhost:5173>.

### Run the tests

```bash
cd backend
dotnet test MarketLens.slnx
```

```bash
cd frontend
npm run lint && npm run build
```

## Configuration

All settings can be supplied as environment variables using `__` as the separator (e.g. `Jwt__SigningKey`).

| Setting | Required | Description |
| --- | --- | --- |
| `ConnectionStrings__DefaultConnection` | ✅ | SQL Server connection string |
| `Jwt__SigningKey` | ✅ | Random string, 32+ characters. The app refuses to start without it |
| `Fmp__ApiKey` | ✅ | Financial Modeling Prep API key |
| `Cors__AllowedOrigins__0` | ✅ | The frontend's URL, e.g. `https://marketlens.vercel.app` |
| `Sec__UserAgent` | recommended | `AppName contact@email`, per [SEC guidelines](https://www.sec.gov/os/accessing-edgar-data) |
| `Seed__AdminEmail` / `Seed__AdminPassword` | optional | Creates an admin account on startup |
| `Swagger__Enabled` | optional | Expose Swagger outside Development |
| `RateLimiting__AuthPerMinute` / `RateLimiting__MarketPerMinute` | optional | Per-IP limits (defaults 10 / 120) |
| `ForwardedHeaders__Enabled` | behind a proxy | `true` when hosted behind a reverse proxy (Render, Azure App Service…), so rate limits use the client's IP instead of the proxy's |

Frontend: `VITE_API_URL` is the API base URL, set at build time.

## API overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/account/register` | | Create an account, returns a JWT |
| POST | `/api/account/login` | | Sign in with username or email |
| GET | `/api/account/me` | User | Current user |
| GET | `/api/market/search?query=` | | Search companies |
| GET | `/api/market/{symbol}/profile` · `/metrics` · `/peers` | | Company data |
| GET | `/api/market/{symbol}/income-statement` · `/balance-sheet` · `/cash-flow` | | Annual statements |
| GET | `/api/market/{symbol}/dividends` · `/filings` | | Dividend history, 10-K filings |
| GET / POST | `/api/portfolio` | User | List / add to your portfolio |
| DELETE | `/api/portfolio/{symbol}` | User | Remove from your portfolio |
| GET | `/api/comments/{symbol}` | | Notes for a company |
| POST | `/api/comments/{symbol}` | User | Add a note |
| PUT / DELETE | `/api/comments/{id}` | Author or Admin | Edit / delete a note |
| GET | `/api/stocks` | | Locally tracked stocks (filter, sort, paging) |
| POST / PUT / DELETE | `/api/stocks/{id}` | Admin | Manage the catalog |

## Deployment

The live app runs on free tiers:

| Part | Host |
| --- | --- |
| Frontend | [Vercel](https://vercel.com) |
| API | [Azure App Service](https://learn.microsoft.com/azure/app-service/) (Linux, .NET 10, Free F1 plan) |
| Database | [Azure SQL Database](https://learn.microsoft.com/azure/azure-sql/database/free-offer) free offer |

Keep the API and the database in the same Azure region: every request makes several database round trips.

### 1. Database

1. Create a SQL database with the free offer (**SQL databases → Create → SQL database (Free offer)**), on a new logical server that uses **SQL authentication**.
2. On the server's **Networking** page, enable public access, tick **Allow Azure services and resources to access this server**, and add your own IP if you want to connect from your machine.
3. Copy the database's **ADO.NET (SQL authentication)** connection string, fill in the password, and raise `Connection Timeout` to `60`: a free database pauses when idle and takes a little while to resume.

The schema is created by EF Core migrations when the API starts (`Database:MigrateOnStartup` is `true` by default).

> Student and free subscriptions can only create resources, and free SQL databases, in some regions. If creation fails with `RequestDisallowedByAzure` or `ProvisioningDisabled`, try another region from the subscription's **Allowed resource deployment regions** policy.

### 2. API

1. Create a **Web App**: publish **Code**, runtime **.NET 10**, **Linux**, same region as the database, pricing plan **Free F1**.
2. Under **Settings → Environment variables → App settings**, add:

   ```
   ConnectionStrings__DefaultConnection = <Azure SQL connection string>
   Jwt__SigningKey                      = <random string, 64+ characters>
   Fmp__ApiKey                          = <Financial Modeling Prep key>
   Sec__UserAgent                       = MarketLens/1.0 you@example.com
   Cors__AllowedOrigins__0              = https://<your-frontend>.vercel.app
   ForwardedHeaders__Enabled            = true
   Swagger__Enabled                     = true
   ```

   Generate a fresh signing key, for example with `openssl rand -base64 48`; never reuse the development one. Optionally add `Seed__AdminEmail` / `Seed__AdminPassword` to create an admin account.
3. Under **Settings → Configuration → General settings**, turn on **HTTPS Only** and **SCM Basic Auth Publishing Credentials**, then download the **publish profile** from the app's Overview page.
4. Save the publish profile as the repository secret `AZURE_WEBAPP_PUBLISH_PROFILE`, then delete the downloaded file:

   ```bash
   gh secret set AZURE_WEBAPP_PUBLISH_PROFILE < path/to/app.PublishSettings
   ```

From then on, the `deploy-api` job in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) publishes the API on every push to `main`, after the backend tests pass. Update `app-name` and the environment URL there if your app is named differently.

> The Free F1 plan and the free database both sleep when idle, so the first request after a quiet spell can take up to a minute.

The API also ships a [Dockerfile](backend/Dockerfile) for any container host (Render, Fly.io, Azure Container Apps…). Behind any reverse proxy, keep `ForwardedHeaders__Enabled=true`.

### 3. Frontend

On Vercel, import this repository:

- **Root directory**: `frontend` (Vite is detected automatically)
- **Environment variable**: `VITE_API_URL = https://<your-api>.azurewebsites.net` (no trailing slash)

`VITE_API_URL` is read at build time, so redeploy after changing it. SPA rewrites are already in `vercel.json` (and `public/_redirects` for Netlify). Vercel redeploys the frontend on every push.

### 4. Check it

- `https://<your-api>/health` returns `Healthy` (this includes a database check).
- The site loads, search returns results, and you can register and sign in. If the browser reports a CORS error, make sure `Cors__AllowedOrigins__0` matches the frontend URL exactly, with no trailing slash.

## Acknowledgements

Started from the concepts in Teddy Smith's ASP.NET Core + React "FinShark" tutorial, then redesigned and largely rewritten. Financial data from [Financial Modeling Prep](https://site.financialmodelingprep.com/); filings from [SEC EDGAR](https://www.sec.gov/edgar). For educational use, not investment advice.

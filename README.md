# OpenShelf

**A modern library management application built with React, TypeScript, Vite, and Supabase.**

OpenShelf helps libraries manage their book collections, readers, borrowing activity, and circulation records through a clean, responsive interface.

## Features

### Library management
- View and manage the book catalog.
- Search and sort books.
- Track book availability.
- Maintain reader records and membership information.
- View individual book and reader details.

### Borrowing and returns
- Check books out to registered readers.
- Record returned books.
- Track active, overdue, and returned loans.
- View borrowing history.

### Dashboard and reports
- Library overview and activity summaries.
- Borrowing statistics.
- Overdue loan information.
- Reader activity summaries.

### Role-based access
- Separate experiences for staff and readers.
- Staff tools for managing books, readers, and loans.
- Reader access to personal borrowing information and the catalog.
- Supabase Row Level Security for database access control.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Type safety |
| Vite | Development server and build tooling |
| Tailwind CSS | Styling |
| Supabase | Authentication and database |
| React Router | Application navigation |
| Lucide React | Icons |

## Requirements

Before running OpenShelf locally, install:

- Node.js (LTS recommended)
- npm
- An existing Supabase project configured for OpenShelf

## Getting Started

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd openshelf
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with your repository's clone URL.

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a file named `.env.local` in the project root.

Add your Supabase project settings:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

You can find these values in your Supabase project settings.

**Security:** Only use the Supabase publishable key in the frontend. Never expose or commit the service-role key. Variables beginning with `VITE_` are included in the browser build.

### 4. Start the development server

```bash
npm run dev
```

Vite will display the local development address in your terminal.

Open that address in your browser.

## Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run typecheck` | Run TypeScript checks |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |

## Supabase Configuration

OpenShelf connects to an existing Supabase project.

The application expects its database, authentication, access policies, and required database functions to be configured.

The project uses the following main tables:

- `profiles`
- `readers`
- `books`
- `loans`
- `audit_log`

Row Level Security (RLS) is important to the application's role-based access model. In particular, reader access must remain restricted to the reader's own records and borrowing information.

Required database functions and policies must be configured in Supabase before using the application.

## Project Structure

```text
openshelf/
├── public/
├── src/
│   ├── components/
│   │   ├── Layout.tsx
│   │   ├── LoansTable.tsx
│   │   ├── DetailList.tsx
│   │   ├── RecordForm.tsx
│   │   └── ui.tsx
│   ├── lib/
│   │   ├── auth.tsx
│   │   ├── schema.ts
│   │   ├── supabase.ts
│   │   └── loans.ts
│   ├── pages/
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Development and Build Verification

Before considering a change ready, run:

```bash
npm run typecheck
npm run build
```

Both commands should complete successfully.

The repository also includes a GitHub Actions workflow for automated checks.

## Deployment

OpenShelf produces a static production build in the `dist/` directory.

The project includes a `netlify.toml` configuration for the build command, publishing directory, and client-side route fallback.

Deployment should only happen after the application has passed its final development and verification checks.

## Security Notes

- Never commit `.env.local`.
- Never expose Supabase service-role credentials.
- Keep Row Level Security enabled.
- Enforce permissions through Supabase policies and secure database functions, not only frontend visibility.
- Verify reader-specific queries do not expose other readers' information.

## License

Add the project's chosen license before distributing or publishing it.

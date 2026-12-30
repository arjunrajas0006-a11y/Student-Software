# Student Software

Staff upload questions and create tests. Students log in, answer and get their results.

| Folder | What it is |
| --- | --- |
| `Backend` | Flask API, laid out like Yuva Yoga (`app/api/v1`, `models`, `services`, `utils`, `migrations`) |
| `Frontend` | React and Vite website (`pages`, `components`, `config`, `context`, `utils`) |

## Start

Double-click `start.bat`, then open http://localhost:5174. Other computers and phones on the same
network can use the "Network" address shown in the website window.

On a new database, `flask seed-admin` creates the username `admin` with the `INITIAL_ADMIN_PASSWORD` from
`Backend/.env`. That setting is used only once; changing it later does not change the password.
Change the password after logging in (My profile). Test logins are in `Backend/TEST_CREDENTIALS.md`.

## Set up on another computer

Needs Python 3.12 and Node.js.

```powershell
cd Backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env      # then fill in the two secrets and the admin password
.venv\Scripts\flask db upgrade
.venv\Scripts\flask seed-admin
.venv\Scripts\flask seed-demo   # optional sample data, only for an empty database; set DEMO_PASSWORD to choose its password
cd ..\Frontend
npm install
```

## Database

`DATABASE_URL` in `Backend/.env` chooses the database. It can be a local PostgreSQL
database or Neon; paste the Neon connection string as it is. If it is blank, a SQLite file in `Backend/instance` is used. After changing it,
run `flask db upgrade` and `flask seed-admin`.

Uploaded images are in `Backend/instance/uploads`. Back up the database and that folder together.

## Tests

`cd Backend` then `.venv\Scripts\python -m pytest`. The tests follow the checklist (T01 to T26)
and use a temporary database, not the real one.

## Rules worth knowing

- The timer runs on the server. A test never runs past its end date, even if it was started late.
- Correct answers are shown only if the test allows it, and only once the student has no attempts left
  or the test has ended.
- After a student starts a test, its questions, marks and duration are locked.
- Closing a test submits everyone still answering, and it cannot be opened again.
- Fill in the blank ignores capital letters and extra spaces. Spelling must match.

## Putting it online (Vercel)

Make two Vercel projects from the same GitHub repository.

| Project | Root Directory | Environment variables |
| --- | --- | --- |
| Backend | `Backend` | `DATABASE_URL`, `SECRET_KEY`, `JWT_SECRET_KEY`, `FRONTEND_ORIGIN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` |
| Frontend | `Frontend` | `VITE_API_BASE_URL` (backend address + `/api/v1`), `VITE_SCHOOL_NAME` (optional) |

- `FRONTEND_ORIGIN` is the website address. Redeploy a project after changing its variables.
- `Backend/vercel.json` runs the API in Ohio (`cle1`), next to the Neon database. If the database moves, change it.
- Vercel does not run migrations. Run `flask db upgrade` on your computer with `DATABASE_URL` set to Neon.

## Not in this version (marked V2)

Written answers and marking them, detailed reports, and Excel download of results.

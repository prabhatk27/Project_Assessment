# Project Running Instructions

Dependencies (`scorer\.venv`, `server\node_modules`, `client\node_modules`) are already installed, and default ports work without `.env` files.

Open **3 separate PowerShell terminals** in `C:\Users\prabh\OneDrive\Desktop\Project_Assignment` and run:

### Terminal 1 — Python Scorer (`http://127.0.0.1:8000`)

```powershell
cd scorer
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Terminal 2 — Node.js API (`http://localhost:5000`)

```powershell
npm --prefix server start
```

### Terminal 3 — React Frontend (`http://localhost:5173`)

```powershell
npm --prefix client run dev
```

Open **http://localhost:5173** in your browser.

---

### Optional: Run Tests

```powershell
cd scorer; .\.venv\Scripts\python.exe -m pytest -v
```

```powershell
npm --prefix server test
```

# VOWTRAIL Frontend ↔ Backend API Contract

This frontend is ready to run standalone in **Demo Mode** (`localStorage` + local Phrase-to-Proof simulation) and switch seamlessly to your teammates' **Python / FastAPI** backend via `js/api.js` or the **Backend Config** button in the top navigation bar.

---

## 1. Connecting the Backend

1. Start the FastAPI server (default expected URL: `http://localhost:8000`, CORS enabled for your frontend origin).
2. Expose a `GET /health` endpoint returning `200 OK` (`{"status": "ok"}`).
3. Open any VOWTRAIL page, click **Demo Mode** (top-right pill) → **Test /health** → check **Use Live Backend API** → **Save Settings** (or set `DEFAULT_CONFIG.USE_LIVE_BACKEND = true` in `js/api.js`).

All authenticated requests automatically attach:
```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

---

## 2. Endpoints Expected by `js/api.js`

Base prefix: `/api/v1`

### Auth
- **`POST /api/v1/auth/login`**
  - Request: `{ "email": "...", "password": "..." }`
  - Response: `{ "access_token": "<jwt>", "user": { "id": "...", "name": "...", "email": "...", "role": "..." } }`
- **`POST /api/v1/auth/register`**
  - Request: `{ "name": "...", "email": "...", "password": "...", "role": "..." }`
  - Response: `{ "access_token": "<jwt>", "user": { "id": "...", "name": "...", "email": "...", "role": "..." } }`

### Projects
- **`GET /api/v1/projects`** → returns `Project[]`
- **`GET /api/v1/projects/{id}`** → returns `Project`
- **`POST /api/v1/projects`**
  - Request: `{ "title": "...", "clientName": "...", "rawRequest": "..." }`
  - Response: full analyzed `Project` object
- **`DELETE /api/v1/projects/{id}`** → `204 No Content`

### Analysis, Ripples, Scenarios & Questions
- **`POST /api/v1/projects/{id}/analyze`**
  - Request: `{ "title": "...", "clientName": "...", "rawRequest": "..." }`
  - Response: updated `Project` object
- **`PATCH /api/v1/projects/{id}/scenarios/{rippleId}`**
  - Request: `{ "selectedOptionId": "..." }`
  - Response: updated `Project` object
- **`PATCH /api/v1/projects/{id}/questions/{questionId}`**
  - Request: `{ "answer": "..." }`
  - Response: updated `Project` object

### Smart Brief & Baseline Lock
- **`PUT /api/v1/projects/{id}/brief`**
  - Request: `{ "summary"?: "...", "deadline"?: "...", "definitionOfDone"?: "...", "checklist"?: ChecklistItem[] }`
  - Response: updated `Project` object
- **`POST /api/v1/projects/{id}/approve`**
  - Response: updated `Project` object with `baselineLocked: true`

### Scope Change Monitor
- **`POST /api/v1/projects/{id}/scope-check`**
  - Request: `{ "message": "..." }`
  - Response: updated `Project` object with new `scopeChanges` entry
- **`PATCH /api/v1/projects/{id}/scope-check/{changeId}`**
  - Request: `{ "status": "Accepted into Scope" | "Out-of-Scope Flagged" }`
  - Response: updated `Project` object

---

## 3. `Project` JSON Schema

```json
{
  "id": "proj-101",
  "title": "Website Development",
  "clientName": "Apex Studio",
  "rawRequest": "Build a modern website quickly...",
  "clarityScore": 65,
  "baselineLocked": false,
  "lockedAt": null,
  "updatedAt": "2026-12-12T07:10:00Z",
  "requirements": [
    {
      "id": "req-1",
      "title": "Core Web Deliverable",
      "status": "confirmed",
      "description": "Primary web application or website deliverable requested.",
      "proofQuote": "Build a modern website quickly.",
      "impactArea": "Architecture & Hosting"
    }
  ],
  "ripples": [
    {
      "id": "rip-1",
      "gapId": "req-2",
      "gapTitle": "Number of Pages & Sitemap",
      "gapStatus": "missing",
      "summary": "Exact page count and navigation hierarchy were never mentioned.",
      "affectedNodes": ["Navigation & IA", "Page Templates", "QA Testing"],
      "selectedOptionId": null,
      "options": [
        {
          "id": "req-2-opt-a",
          "label": "Single Landing Page",
          "effort": "Low (3–4 days)",
          "summary": "Focused 1-page scroll flow with CTA & form.",
          "deliverables": ["Hero, Services, Contact", "Fast launch"]
        }
      ]
    }
  ],
  "questions": [
    {
      "id": "q-1",
      "gapId": "req-2",
      "priority": "High",
      "question": "How many pages do you need at launch?",
      "impactNote": "Impacts: Design & Dev Effort",
      "answer": ""
    }
  ],
  "brief": {
    "summary": "...",
    "deadline": "Pending client confirmation",
    "definitionOfDone": "...",
    "checklist": [
      { "id": "chk-1", "text": "Implement Core Web Deliverable", "done": false }
    ]
  },
  "scopeChanges": [
    {
      "id": "chg-1",
      "message": "Also add a mobile app",
      "detectedAdditions": ["Native Mobile Application"],
      "rippleImpact": ["Requires baseline revision", "Estimated +4 dev days"],
      "status": "Out-of-Scope Flagged",
      "createdAt": "2026-12-12T07:15:00Z"
    }
  ]
}
```

# ReflectAI - Secure Journal & Reflection Assistant

An AI-powered mindfulness and reflection web application built with **React**, **TypeScript**, **Express**, **Firebase Authentication**, **Cloud Firestore**, and the **Gemini 3.6 Flash API**.

---

## 🔒 Threat Model & Security Architecture

ReflectAI implements zero-trust principles across all 5 Agentic Threat Zones:

| Threat Zone | Risk Identified | Implemented Countermeasure |
| :--- | :--- | :--- |
| **Input Surfaces** | Untrusted prompt injections, oversized payload attacks, malformed JSON | Strict schema validation, null-safe payload ingestion, length truncation, and parameterization. |
| **Planning & Reasoning** | System prompt escape, AI jailbreaks, misleading advice | Grounded system instructions isolating persona context from user-provided text; Socratic guardrails. |
| **Tool & API Execution** | SSRF, privilege escalation, server key leakage | Server-side API gateway hiding `GEMINI_API_KEY` from browser client; resilient fallback model ladder (`gemini-3.6-flash` &rarr; `gemini-3.1-flash-lite` &rarr; `gemini-flash-latest` &rarr; `gemini-3.7-flash`). |
| **Memory & State** | Cross-user data leakage, unauthorized read/write access to reflections | Strict owner-bound Firestore security rules (`request.auth.uid == userId`), isolated document paths (`/users/{userId}/journals/*`), and payload sanitization stripping `undefined` properties. |
| **Inter-System Comms** | Insecure token exposure, network tampering | Federated Google Sign-In via Firebase Auth; secure HTTPS/gRPC endpoints; zero password storage. |

---

## 🛠️ Tech Stack & Key Technologies

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide React, React Markdown.
- **Backend API**: Node.js, Express, `@google/genai` TypeScript SDK.
- **Authentication**: Firebase Authentication (Google Federated Identity).
- **Database**: Google Cloud Firestore (Strict Owner-Bound Partitioning).
- **AI Processing**: Gemini 3.6 Flash with automated multi-model fallback.
- **Hosting**: Google Cloud Run.

---

## 🚀 Getting Started Locally

### 1. Prerequisites
- Node.js (v20+ recommended)
- Firebase Project with Authentication (Google Provider) & Cloud Firestore enabled
- Gemini API Key

### 2. Environment Setup
Create a `.env` file in the root directory:
```env
GEMINI_API_KEY="your_gemini_api_key_here"
```

### 3. Install & Run
```bash
# Install dependencies
npm install

# Start local full-stack development server (runs on http://localhost:3000)
npm run dev
```

---

## 🛡️ Cloud Firestore Security Rules

Deploy the owner-bound security rules to ensure user data isolation:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Isolated User Profile & Root Document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // User Reflections & Journal Entries
    match /users/{userId}/journals/{journalId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Nested Messages
    match /users/{userId}/journals/{journalId}/messages/{messageId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Security & Auditing Interaction Logs
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## ☁️ Google Cloud Run Deployment & Secret Manager Setup

### 1. Enable Required GCP APIs
```bash
gcloud services enable run.googleapis.com secretmanager.googleapis.com firestore.googleapis.com
```

### 2. Secret Manager Bindings
Create and populate the secret securely:
```bash
# Create the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"

# Add secret version with your key
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Grant your Cloud Run runtime service account access to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 3. Deploy to Cloud Run
```bash
gcloud run deploy reflect-ai \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --port 3000
```

### 4. Apply Mandatory Campaign Verification Label
```bash
gcloud run services update reflect-ai \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## 🧪 Functional Walkthrough & Testing Protocol

To verify every capability of the application:

1. **Test Case 1: Landing Page & Unauthenticated State**
   - Navigate to `/`.
   - Verify that the hero page, features breakdown, and Google Sign-In button render with clean styling.
   - Confirm that no journal data is accessible before authentication.

2. **Test Case 2: Google Authentication**
   - Click **Continue with Google**.
   - Complete Google login popup.
   - Verify successful redirect to the private reflection workspace with user avatar, name, and email in the navbar.

3. **Test Case 3: Create Multi-Turn Reflection with Gemini**
   - Type a reflection prompt into the textarea: *"I am feeling conflicted between two project directions."*
   - Select mode: **Mindful Reflection** or **Brainstorm Ideas**.
   - Click **Send** (or press Enter).
   - Verify that your message renders instantly, the Gemini loading indicator appears, and Gemini 3.6 Flash generates thoughtful, formatted feedback with Socratic inquiry questions.

4. **Test Case 4: Cloud Firestore Persistence & User Isolation**
   - Inspect Firestore document under `/users/{YOUR_UID}/journals/{ENTRY_ID}`.
   - Confirm that both your prompt and Gemini's response are saved.
   - Open a separate incognito window, log in with a different Google account, and verify that the other user cannot see or query the first user's reflections.

5. **Test Case 5: AI Title & Executive Summary Generation**
   - In an active reflection, click **AI Synthesis**.
   - Confirm that Gemini analyzes the conversation and auto-generates a title, an executive summary card, and categorization tags.

6. **Test Case 6: Sidebar Navigation, Search, & Delete**
   - Create 2-3 reflections with different tags and moods.
   - Use the search bar to filter by keyword or tag.
   - Click the delete trash icon, confirm in the dialog, and verify real-time removal from Firestore.

7. **Test Case 7: Sign Out**
   - Click the **Sign Out** icon in the navbar.
   - Verify clean session termination and return to the landing page.

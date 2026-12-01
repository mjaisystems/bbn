# Bhudev Business Group

A **100% free** Brahmin Business Networking Directory built with React, Tailwind CSS, Vite, Google Firebase (Spark Free Plan), and browser-based Tesseract.js OCR.

## Key Features

1. **Smart Progressive Full-Profile Search**
   - Filters across **every field** of each business profile (Business Name, Tagline, Category, Services, Keywords, Full Description, City, Area, Owner Name, Samaj Chapter).
   - Progressive AND-matching as you type: `"dance"` -> `"dance teacher"` -> `"dance teacher ahmedabad"`.
   - Weighted relevance ranking and live keyword match highlighting.

2. **Autonomous Aadhaar Owner-Name Auto-Vetting**
   - Runs 100% in the owner's browser using `tesseract.js` (no paid server or external API).
   - Verifies that the entered **Owner Full Name** matches the uploaded Aadhaar card (Business Name can be anything).
   - Privacy-first: In Auto-Approve mode, the raw Aadhaar image is never stored after verification.

3. **Two Admin Approval Modes**
   - **Auto-Approve Mode (Default initially):** Aadhaar-verified businesses publish immediately and owners can make unlimited instant edits.
   - **Manual Approval Mode:** New registrations and profile edits go into the Admin review queue (`pendingDraft` preserves the live listing until an edit is approved).

4. **Autonomous Self-Service Image Uploads**
   - Business owners upload their own logos and up to 3 gallery photos; images are automatically resized and compressed to WebP/JPEG in the browser.

## Deploying 100% Free on Google Firebase (Spark Plan)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a free project (Spark Plan — no credit card required).
2. Enable **Authentication** -> Sign-in method -> enable **Email/Password** and **Google**.
3. Enable **Firestore Database** -> Create database in **Production mode**.
4. Register a **Web App** in Project Settings -> copy the config values into `.env` (see `.env.example`).
5. Deploy Security Rules & Website:
   ```bash
   npm install
   npm run build
   npx firebase-tools login
   npx firebase-tools init hosting firestore
   npx firebase-tools deploy
   ```
6. To grant Admin access in Firestore, add a document at `admins/{YOUR_FIREBASE_AUTH_UID}` (with `{ role: "admin" }`), and also add your email to `VITE_ADMIN_EMAILS` in `.env`.

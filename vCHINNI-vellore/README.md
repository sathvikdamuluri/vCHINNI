# vCHINNI — VIT Vellore

An independent, mobile-friendly student companion inspired by VSlop's daily academic workflow. It provides an interactive sample workspace as well as an experimental live connection to the Vellore campus portal.

## What is included

- Home with overall attendance, hidden/revealable CGPA, credits, timetable and exam summaries.
- Attendance by course, filters, semester switching and a class-by-class absence planner using a 75% threshold.
- Day-wise classes with start/end timings and slots, a consolidated weekly timeline, and registered course meetings.
- Weighted assessment marks, CGPA, credits and exam dates/venues/seats.
- Automatic image CAPTCHA suggestions with a manual correction option, temporary encrypted session cookies and a semester selector.
- Optional remembered sign-in on the current device, with a control to forget saved login details.
- Private administrator dashboard with verified registration numbers, first/last sign-in times, counts, and a recent activity list.
- Semester switching directly on Academics and Attendance. The main workspace keeps its selected semester.
- Menu with student identity, programme, school, email, hostel, room, mess, and proctor contact details where the VTOP profile provides them.
- Responsive navigation, a sample workspace, and a Vercel serverless API.

The sample data is fictional. vCHINNI is an independent project and is not an official VIT service. The academic endpoint paths and parsers were adapted from the MIT-licensed [UniCC](https://github.com/Arya4930/UniCC) Chennai project, with the proctor route referenced from [VTOP menu coverage](https://github.com/notdevank/vtop-mcp/blob/main/docs/coverage.md). Authenticated timing and profile responses may vary by Vellore semester and still need checking with your account. The timetable reads start and end times from the portal's own theory and lab header rows. Missing fields are displayed as unavailable.

## Run locally

Install [Node.js 24 LTS](https://nodejs.org/) if needed. Open PowerShell in the project folder.

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Click **Explore sample dashboard** to see the website immediately.

For your own live testing, create a local file named `.env` in the project folder. Generate a random secret using Node.

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the random output after `SESSION_SECRET=` in `.env`, then restart the development server. Keep that file private.

Use **Load VTOP sign-in**, fill in your own credentials, check the suggested CAPTCHA against the image, and sign in. If the image cannot be recognized, type the CAPTCHA yourself. Choose the semester to load the main workspace. The Academics and Attendance pages have independent semester selectors. Timetable offers Day and Week views. Open Menu for your profile and proctor details. If semester discovery fails, log in to the official portal directly, open Academics > Class Attendance, and inspect the semester dropdown to find the option's value. Enter it in vCHINNI. Live data is fetched on demand.

Select **Remember me on this device** before signing in if you want the app to refill your own registration number and password on the next visit. The saved login is encrypted with a device-local Web Crypto key and stored in that browser's IndexedDB. Use **Forget saved login** on the sign-in page or Menu to remove it.

## Private administrator dashboard

Generate a separate random administrator key:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set `ADMIN_KEY` to that value in your private local `.env` file along with `SESSION_SECRET`, then restart the development server. Open http://localhost:3000/admin.html and enter the administrator key. It's separate from your VTOP password.

The dashboard displays the registration number used in each successful VTOP sign-in, first and last sign-in times, total sign-ins per student, unique students, and recent successful activity. Times are displayed in IST. In local development the audit file is `.vchinni-audit.json` in the project folder and is excluded from Git. The optional `AUDIT_FILE` environment variable allows choosing another private local file outside `public/`.

For a deployed Vercel project, enable persistent storage as described below. Login auditing starts only after administrator access and storage are configured. Demo mode does not generate audit entries.

## Host on Vercel

1. Create a repository at [github.com/new](https://github.com/new). A private repository is fine. Name it `vchinni-vellore`.
2. Open the repository and click **uploading an existing file**. Upload the files and directories inside this project folder, retaining their structure. You can also use the commands below.

   ```powershell
   git init
   git add .
   git commit -m "Initial vCHINNI website"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/vchinni-vellore.git
   git push -u origin main
   ```

3. Sign in at [vercel.com](https://vercel.com/) with GitHub.
4. Choose **Add New > Project**, then import your repository. Keep Root Directory as the repository root.
5. Framework Preset should be **Other**. The included `vercel.json` sets Output Directory to `public` and configures the Node function. Leave install/build settings at their defaults, with no build command needed.
6. Under **Environment Variables** add `SESSION_SECRET` with the randomly generated value from the previous section. Use a new secret for production. Add it to Production and Preview if you want live login to work in both.
7. Click **Deploy**. Vercel will give you a `*.vercel.app` URL. Open it and test the sample dashboard.
8. Using your own account, test CAPTCHA retrieval, login, term selection, attendance, timetable, marks, credits and exam schedule. See Vercel's function logs if the service returns connection errors. VTOP can restrict or change its own access and authentication behaviors, and cloud access must be checked on the deployment itself.

### Enable the administrator dashboard on Vercel

1. Add a separate random `ADMIN_KEY` in your Vercel project's **Settings → Environment Variables**.
2. From Vercel's Storage or Marketplace page, connect an [Upstash Redis](https://upstash.com/docs/redis/howto/vercelintegration) database to the project. The integration adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically. For a manually created database, use `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` under Environment Variables.
3. Redeploy the project after setting the environment variables.
4. Open `https://YOUR-APP.vercel.app/admin.html` and enter your administrator key. Successful student sign-ins are recorded in Redis and visible there.

Keep the administrator key, session secret and Redis credentials in private environment settings. The included `.gitignore` protects the local environment file and local audit file from Git.

For subsequent changes, edit the project's files locally and push.

```powershell
git add .
git commit -m "Update vCHINNI"
git push
```

Vercel deploys each push to the production branch automatically.

Vercel references: [Git deployments](https://vercel.com/docs/git) and [project build settings](https://vercel.com/docs/builds/configure-a-build).

## Project layout

```text
public/
  index.html       Page shell
  style.css        Responsive dashboard styling
  app.js           Student workspace and interactive UI
  remember.js      Device-local remembered sign-in
  admin.html       Private admin sign-in/dashboard page
  admin.js         Admin dashboard interactions
api/
  vtop.js          Vercel function and encrypted session cookies
  admin.js         Administrator authentication and login audit
lib/
  vtop.js          Vellore portal connection and HTML parsers
  audit.js         Local or Redis-backed sign-in records
dev.mjs            Local development HTTP server
vercel.json        Deployment configuration
package.json       Dependencies and local script
```

## Data handling

Login details are sent by HTTPS to this deployment's API, which forwards them to the official Vellore hostname for that sign-in request. Passwords are kept on the device only when the user explicitly selects the remembered-sign-in option. The browser stores an encrypted credential record with a non-exportable Web Crypto key in IndexedDB. CAPTCHA recognition also runs in the student's browser. The administrator key is distinct from student credentials. Successful sign-ins are recorded using registration number and timestamp only. Academic data lives in the current browser page, and the encrypted session cookie expires after 30 minutes. Sign-out clears that cookie, while the user can explicitly forget their saved login.

## Attribution

The VTOP routes, parsing approach, and image CAPTCHA classifier are adapted from [UniCC](https://github.com/Arya4930/UniCC), copyright 2025 UniCC, under the MIT license included in this project. UniCC credits [ViBoot-Enhanced](https://github.com/arshsaxena/ViBoot-Enhanced/blob/main/js/captcha/captchaparser.js) for its CAPTCHA recognition approach. The campus dashboard's original design takes inspiration from [VSlop](https://vslopcc.vercel.app/).


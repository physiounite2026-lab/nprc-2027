NPRC 2027 - DEMONSTRATION WEBSITE (fictional event)

RUN ON WINDOWS (simplest)
1. Download physio2027.zip.
2. Right-click it > Extract All.
3. Keep index.html, styles.css and app.js in the same folder.
4. Right-click index.html > Open with > Google Chrome.
No installation or internet connection is needed.

SAVING THE CODE BY HAND
Paste each file into Notepad, choose Save as type "All files", encoding UTF-8,
and use the exact names index.html, styles.css and app.js.

RUN WITH A LOCAL SERVER (needed only for Google Sign-In)
1. Install Python from python.org.
2. Open the project folder, type cmd in the address bar, press Enter.
3. Run:  py -m http.server 8000 --bind 127.0.0.1
4. Open http://localhost:8000 in Chrome. Press Ctrl+C to stop.

ENABLE GOOGLE SIGN-IN (optional)
1. In Google Cloud Console, create a project and set up the OAuth consent screen.
2. Create an OAuth client ID of type "Web application".
3. Add Authorised JavaScript origins: http://localhost  and  http://localhost:8000
4. Paste the Client ID into GOOGLE_CLIENT_ID at the top of app.js. No client secret is used.
Note: with this enabled, a real Google account name can appear on screen.
Leave it off for classroom demonstrations.

DATA AND SECURITY
- No backend. Form entries are not sent to any server.
- Data is kept in sessionStorage and erased when the tab is closed, or with "Erase my demo data".
- Passwords are stored only as salted PBKDF2-SHA-256 hashes.
- Browser-only sign-in shows how hashing works; it is not real authentication.
  A production site needs server-side hashing (e.g. Argon2id), token verification,
  HTTPS and rate limiting.

USING IT FOR AWARENESS TRAINING
- Get approval from your institution first.
- Tell participants it is a simulation and ask them to use sample data.
- Do not send the link as if it were a real event, and do not remove the demo labels.

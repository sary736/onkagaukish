# Wedding Invitation - Omirserik & Gauhar

Mobile-friendly wedding invitation website with music, countdown, auto-scroll, RSVP survey, and shared wishes wall.

## Shared Wishes With Google Sheets

This is the easiest option for GitHub Pages.

1. Create a Google Sheet.
2. Copy the Sheet ID from the URL.
3. Open Extensions -> Apps Script.
4. Copy the code from `google-apps-script-wishes.gs`.
5. Replace `PASTE_GOOGLE_SHEET_ID_HERE` with your Sheet ID.
6. Deploy -> New deployment -> Web app.
7. Set:
   - Execute as: Me
   - Who has access: Anyone
8. Copy the Web app `/exec` URL.
9. Paste it into `firebase-config.js`:

```js
window.weddingGoogleScriptUrl = "https://script.google.com/macros/s/....../exec";
```

After this, every guest's wish will be saved to Google Sheets and shown to all guests on the website.

## Alternative: Firebase

You can also use Firebase Realtime Database. Paste Firebase config into `firebase-config.js`. If both Google Script and Firebase are configured, Google Sheets is used first.

Temporary rules for the wedding period:

```json
{
  "rules": {
    "wedding-wishes": {
      ".read": true,
      ".write": true
    }
  }
}
```

## GitHub Pages

Upload the files to GitHub, then enable GitHub Pages from repository settings. Use the root folder as the publishing source.

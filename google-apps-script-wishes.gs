// Google Apps Script backend for the wedding invitation wishes wall.
// 1) Google Sheets ашыңыз.
// 2) Extensions -> Apps Script.
// 3) Осы кодты қойыңыз.
// 4) SHEET_ID орнына Google Sheet ID қойыңыз.
// 5) Deploy -> New deployment -> Web app.
//    Execute as: Me
//    Who has access: Anyone
// 6) /exec URL-ін firebase-config.js ішіндегі window.weddingGoogleScriptUrl мәніне қойыңыз.

const SHEET_ID = "PASTE_GOOGLE_SHEET_ID_HERE";
const SHEET_NAME = "wishes";

function getSheet_() {
  const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["createdAt", "name", "attendance", "guestCount", "message", "submittedAt"]);
  }

  return sheet;
}

function clean_(value) {
  return String(value || "").trim().slice(0, 220);
}

function json_(payload, callback) {
  const text = JSON.stringify(payload);

  if (callback) {
    return ContentService
      .createTextOutput(`${callback}(${text});`)
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  return ContentService
    .createTextOutput(text)
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const params = e.parameter || {};
  const callback = params.callback || "";
  const sheet = getSheet_();
  const values = sheet.getDataRange().getValues();
  const rows = values.slice(1).reverse().slice(0, 30);
  const wishes = rows.map((row) => ({
    createdAt: row[0] || "",
    name: row[1] || "Қонақ",
    attendance: row[2] || "Жауап",
    guestCount: row[3] || "1",
    message: row[4] || "Ақ тілекпен!",
    submittedAt: row[5] || "",
  }));

  return json_({ ok: true, wishes }, callback);
}

function doPost(e) {
  const params = e.parameter || {};
  const sheet = getSheet_();

  sheet.appendRow([
    new Date().toISOString(),
    clean_(params.name) || "Қонақ",
    clean_(params.attendance) || "Жауап берілмеді",
    clean_(params.guestCount) || "1",
    clean_(params.message) || "Ақ тілекпен!",
    clean_(params.submittedAt) || new Date().toISOString(),
  ]);

  return json_({ ok: true });
}

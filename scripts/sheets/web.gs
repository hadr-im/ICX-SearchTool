/**
 * ICX Searchtool — the read-only link between the sheets and the website
 *
 * HOW TO USE IT
 *   1. In Apps Script press + next to "Files", choose "Script", and paste this file there.
 *      It stands beside the GV and the GT script, nothing in it has the same name.
 *   2. Run WEB_CHECK once. Google asks for a permission, then the log shows what the website will get.
 *   3. Deploy > New deployment > Web app.  Execute as: Me.  Who has access: Anyone.  Deploy.
 *   4. Copy the address that ends in /exec. The website reads that one.
 *   If the GV and the GT sheet are two different spreadsheets, do this in both of them.
 *
 * AFTER THAT
 *   A change in the sheets needs nothing: the website has it after five minutes at most.
 *   A change in THIS FILE needs Deploy > Manage deployments > the pencil > Version: New version. The address stays the same.
 *   WEB_EVERY_HOUR, run once, lets the GV and the GT script refresh the sheets by themselves, every hour.
 *
 * WHAT IT GIVES AWAY
 *   Only the columns in WEB.COLUMNS, as text. Nobody can write through it, and the token of EXPA is never in it.
 */

const WEB = {
  SHEETS: ["Opportunities 2026-2027", "GT Opportunities 2026-2027"], // those that are in this spreadsheet are read
  HEAD_ROW: 4,      // the titles
  SECONDS:  300,    // how long an answer is kept, so many visitors do not read the sheet again and again

  // what the website calls it: how its title in row 4 begins or what it contains
  COLUMNS: {
    product:       /^product/i,              // only in the GT sheet
    title:         /^(project|title)/i,
    provider:      /provider/i,
    status:        /^status/i,
    available:     /available/i,
    start:         /^start/i,
    end:           /^end/i,
    dates:         /flexible/i,
    fee:           /^initial/i,              // only in the GV sheet
    discount:      /discount/i,              // only in the GV sheet
    salary:        /^salary/i,               // only in the GT sheet
    unit:          /^currency/i,             // only in the GT sheet
    accommodation: /^accom/i,
    food:          /^food/i,
    transport:     /^transport/i,
    computer:      /^computer/i,
    jd:            /^jd/i
  },
  NEEDED: ["title", "provider", "available", "start", "end"]
};


/** What the website gets when it opens the link */
function doGet() {

  const cache = CacheService.getScriptCache();
  let text = cache.get("web");

  if (!text) {
    try {
      text = JSON.stringify(webAnswer_());
      if (text.length < 90000) cache.put("web", text, WEB.SECONDS); // Google keeps no more than 100 KB
    } catch (e) {
      text = JSON.stringify({ error: e.message });
    }
  }

  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}


/** Run this one by hand to see what the website gets */
function WEB_CHECK() {
  CacheService.getScriptCache().remove("web");
  const answer = webAnswer_();
  Logger.log(answer.rows.length + " opportunities, for " + answer.products.join(", "));
  answer.rows.slice(0, 5).forEach(row => Logger.log(JSON.stringify(row)));
}


/** Run this one once: from then on the sheets refresh themselves every hour */
function WEB_EVERY_HOUR() {
  const all = { GET_OPPORTUNITIES: typeof GET_OPPORTUNITIES, GET_GT_OPPORTUNITIES: typeof GET_GT_OPPORTUNITIES };
  Object.keys(all).filter(name => all[name] === "function").forEach(name => {
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === name).forEach(t => ScriptApp.deleteTrigger(t));
    ScriptApp.newTrigger(name).timeBased().everyHours(1).create();
    Logger.log(name + " now runs every hour");
  });
}


/* ─────────────────────────────── reading ───────────────────────────────── */

function webAnswer_() {

  const book   = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = WEB.SHEETS.map(name => book.getSheetByName(name)).filter(Boolean);
  if (sheets.length === 0) throw new Error('This spreadsheet has no sheet called "' + WEB.SHEETS.join('" or "') + '".');

  const products = [], rows = [];
  sheets.forEach(sheet => {
    const part = webSheet_(sheet, book.getSpreadsheetTimeZone());
    products.push.apply(products, part.products);
    rows.push.apply(rows, part.rows);
  });

  return { products: products, rows: rows };
}


function webSheet_(sheet, zone) {

  const width  = sheet.getLastColumn();
  const titles = sheet.getRange(WEB.HEAD_ROW, 1, 1, width).getValues()[0].map(t => String(t).trim());

  const at = {};
  Object.keys(WEB.COLUMNS).forEach(key => { at[key] = titles.findIndex(t => WEB.COLUMNS[key].test(t)); });
  const missing = WEB.NEEDED.filter(key => at[key] === -1);
  if (missing.length > 0) throw new Error('Row ' + WEB.HEAD_ROW + ' of "' + sheet.getName() + '" has no title for: ' + missing.join(", "));

  const products = at.product === -1 ? ["GV"] : ["GTa", "GTe"];
  const count    = sheet.getLastRow() - WEB.HEAD_ROW;
  if (count < 1) return { products: products, rows: [] };

  const cells = sheet.getRange(WEB.HEAD_ROW + 1, 1, count, width).getValues();
  const links = at.jd === -1 ? null : sheet.getRange(WEB.HEAD_ROW + 1, at.jd + 1, count, 1).getRichTextValues();
  const rows  = [];

  cells.forEach((cell, i) => {
    const id = String(cell[0]).trim();                                        // the ID is always in column A
    if (!/^\d+$/.test(id)) return;

    const row = { id: id, product: products[0] };
    Object.keys(at).forEach(key => {
      if (at[key] === -1) return;
      const value = cell[at[key]];
      row[key] = value instanceof Date ? Utilities.formatDate(value, zone, "yyyy-MM-dd") : typeof value === "number" ? value : String(value).trim();
    });
    if (links) row.jd = webLink_(row.jd, links[i][0]);

    if (row.title && row.start && row.end) rows.push(row);                    // a row the other script is just writing
  });

  return { products: products, rows: rows };
}


/** The address behind the JD booklet: typed in as it is, or behind a word ("Link") */
function webLink_(text, rich) {
  if (/^https?:\/\//i.test(text)) return text;
  if (!rich) return "";
  const url = rich.getLinkUrl() || (rich.getRuns().map(run => run.getLinkUrl()).find(Boolean)) || "";
  return /^https?:\/\//i.test(url) ? url : "";
}

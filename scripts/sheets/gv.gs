/**
 * iGV SearchTool — Opportunities importer
 *
 * COLUMN MAP (sheet "Opportunities 2026")
 *   A  ID ................ automated (hidden anchor — DO NOT edit by hand)
 *   B  Project ........... automated
 *   C  Opportunity Link .. automated
 *   D  Provider .......... automated
 *   E  Status ............ automated
 *   F  Total Slots ....... automated
 *   G  Available Slots ... automated
 *   H  Start date ........ automated
 *   I  End date .......... automated
 *   J  Fixed / Flexible .. STATIC (manual)
 *   K  Initial EP fees ... automated
 *   L  EP fees after disc. STATIC (manual)
 *   M  Accomodation ...... automated
 *   N  Food .............. automated
 *   O  Transportation .... automated
 *   P  Computer .......... automated
 *   Q  JD Booklet ........ STATIC (manual)
 *   R  Required .......... STATIC (manual)
 *   S  Preferred ......... STATIC (manual)
 *
 * HOW IT AVOIDS SHIFTING
 *   Every sheet row is identified by the opportunity ID in column A.
 *   The script never rewrites static cells and never moves existing rows:
 *     1. rows whose ID is gone from the API  -> the WHOLE row is deleted
 *     2. rows whose ID still exists          -> stay exactly where they are,
 *                                               only automated columns refresh
 *     3. IDs the sheet has never seen        -> a WHOLE new row is inserted at
 *                                               the top with blank static cells
 *   Because inserts and deletes are always whole rows, static and automated
 *   cells shift together and can never drift apart.
 *
 * SCOPE
 *   Only opportunities with status "open" are imported (see ALLOWED_STATUSES).
 *   When an opportunity leaves that status it stops being returned by
 *   buildRows_, so the reconciliation step deletes its row.
 */

const SHEET_NAME    = "Opportunities 2026-2027";
const START_ROW     = 5;    // first data row (row 4 is the header)
const LAST_COL      = 19;   // S
const TOKEN         = "PASTE_YOUR_EXPA_TOKEN_HERE"; // only here in Apps Script, never in the website or its repository
const LC_ID         = 270;
const EXCHANGE_RATE = 3.42;
const EXCLUDED_IDS  = ["1328018"];
const SLOT_CUTOFF   = "2026-01-01";

// Only these statuses are imported. Anything else (un_publish, under_review,
// expired, draft…) is skipped entirely, and if one of them was imported on an
// earlier run its whole row is deleted on the next run.
const ALLOWED_STATUSES = ["open"];

// Columns the script owns. Everything else is never touched.
const AUTO_A   = { col: 1,  width: 1 };  // A
const AUTO_BI  = { col: 2,  width: 8 };  // B:I
const AUTO_K   = { col: 11, width: 1 };  // K
const AUTO_MP  = { col: 13, width: 4 };  // M:P


function GET_OPPORTUNITIES() {

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Sheet "' + SHEET_NAME + '" not found.');

  const opportunities = fetchOpportunities_();
  const rows = buildRows_(opportunities);          // API order, newest first

  const apiById = {};
  rows.forEach(r => { apiById[r.id] = r; });

  // ── 1. Read the IDs currently in the sheet ──────────────────────────────
  let sheetIds = readSheetIds_(sheet);

  // An empty answer would delete every row, and with them all that was typed in by hand
  if (rows.length === 0 && sheetIds.some(id => id !== "")) {
    throw new Error("EXPA returned no open opportunity, so nothing was changed. If that is right, empty the sheet by hand.");
  }

  // ── 2. First run only: column A is empty, so stamp IDs positionally ─────
  //      (assumes the sheet is currently in the same order as the API)
  if (sheetIds.length > 0 && sheetIds.every(id => id === "")) {
    const n = Math.min(sheetIds.length, rows.length);
    if (n > 0) {
      sheet.getRange(START_ROW, 1, n, 1)
           .setValues(rows.slice(0, n).map(r => [r.id]));
      for (let i = 0; i < n; i++) sheetIds[i] = rows[i].id;
    }
  }

  // ── 3. Delete rows that are no longer in the API (whole row, both halves)
  sheetIds = deleteStaleRows_(sheet, sheetIds, apiById);

  // ── 4. Insert whole rows at the top for genuinely new opportunities ─────
  const known  = {};
  sheetIds.forEach(id => { known[id] = true; });
  const newOnes = rows.filter(r => !known[r.id]);

  if (newOnes.length > 0) {
    ensureRowExists_(sheet, START_ROW);
    const hadRows = sheetIds.length > 0;

    sheet.insertRowsBefore(START_ROW, newOnes.length);

    const freshRange = sheet.getRange(START_ROW, 1, newOnes.length, LAST_COL);

    // Copy look & feel (borders, banding, column J dropdown) from a real data
    // row so inserted rows don't inherit the header style.
    if (hadRows) {
      sheet.getRange(START_ROW + newOnes.length, 1, 1, LAST_COL)
           .copyTo(freshRange, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
      sheet.getRange(START_ROW + newOnes.length, 1, 1, LAST_COL)
           .copyTo(freshRange, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
    }

    // Brand new row => every cell blank, including the static ones, so the
    // people responsible can fill J, L and Q:S themselves.
    freshRange.clearContent();
    freshRange.setFontLine("none");

    sheet.getRange(START_ROW, 1, newOnes.length, 1)
         .setValues(newOnes.map(r => [r.id]));

    sheetIds = newOnes.map(r => r.id).concat(sheetIds);
  }

  if (sheetIds.length === 0) return;

  // ── 5. Refresh automated columns, in the order the sheet is now in ──────
  const ordered = sheetIds.map(id => apiById[id]);
  const count   = ordered.length;

  write_(sheet, AUTO_A,  count, ordered.map(r => [r.id]));
  write_(sheet, AUTO_BI, count, ordered.map(r => r.bi));
  write_(sheet, AUTO_K,  count, ordered.map(r => [r.feeEUR]));
  write_(sheet, AUTO_MP, count, ordered.map(r => r.mp));

  // ── 6. Strikethrough when no slots are left (automated columns only) ────
  const lines = ordered.map(r => (r.availableSlots === 0 ? "line-through" : "none"));
  setLines_(sheet, AUTO_BI, lines);
  setLines_(sheet, AUTO_K,  lines);
  setLines_(sheet, AUTO_MP, lines);

  applyProjectColors(sheet, count, START_ROW);
}


/* ──────────────────────────────── API ──────────────────────────────────── */

function fetchOpportunities_() {

  const payload = {
    query: `
      query getOpportunities($lcId: Int!) {
        opportunities(
          filters: { programmes: [7], committee: $lcId },
          per_page: 1000
        ) {
          data {
            id
            title
            status
            openings
            available_openings
            applicants_count
            project_fee
            organisation { name }
            slots { start_date end_date }
            logistics_info {
              accommodation_provided
              accommodation_covered
              accommodation_additional_info
              food_provided
              food_covered
              food_weekends
              no_of_meals
              transportation_provided
              transportation_covered
              transportation_weekends
              transportation_additional_info
              computer_provided
            }
          }
        }
      }
    `,
    variables: { lcId: LC_ID }
  };

  const response = UrlFetchApp.fetch(
    "https://gis-api.aiesec.org/graphql?access_token=" + TOKEN,
    { method: "post", contentType: "application/json", payload: JSON.stringify(payload) }
  );

  const json = JSON.parse(response.getContentText());

  if (json.errors) {
    Logger.log(JSON.stringify(json.errors));
    throw new Error("GraphQL error. Check logs.");
  }

  return (json.data && json.data.opportunities && json.data.opportunities.data) || [];
}


function buildRows_(opportunities) {

  const rows = [];

  opportunities
    .filter(op => EXCLUDED_IDS.indexOf(String(op.id)) === -1)
    .forEach(op => {

      if (ALLOWED_STATUSES.indexOf((op.status || "").toLowerCase()) === -1) return;

      let startDate = "", endDate = "", hasFutureSlot = false;

      if (op.slots && op.slots.length > 0) {
        const validSlots = op.slots.filter(s =>
          s.start_date && new Date(s.start_date) >= new Date(SLOT_CUTOFF)
        );
        if (validSlots.length > 0) {
          hasFutureSlot = true;
          validSlots.sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
          // the next slot that has not started yet. If all have started, the last one,
          // so the row and what was typed into it stay. The website leaves it out.
          const now  = new Date();
          const slot = validSlots.find(s => new Date(s.start_date) >= now) || validSlots[validSlots.length - 1];
          startDate = formatDate(slot.start_date);
          endDate   = formatDate(slot.end_date);
        }
      }

      // Open opportunities must have a slot starting on or after the cutoff.
      // (The old under_review exception is gone — that status is filtered out.)
      if (!hasFutureSlot) return;

      const id             = String(op.id);
      const link           = '=HYPERLINK("https://aiesec.org/opportunity/global-volunteer/' + id + '","Link")';
      const provider       = (op.organisation && op.organisation.name) || "";
      const totalSlots     = op.openings || 0;
      const availableSlots = op.available_openings || 0;
      const li             = op.logistics_info || {};

      let feeEUR = "";
      if (op.project_fee) {
        try {
          const feeObj = typeof op.project_fee === "string"
            ? JSON.parse(op.project_fee)
            : op.project_fee;
          if (feeObj && feeObj.fee) feeEUR = Math.round(feeObj.fee / EXCHANGE_RATE) + "€";
        } catch (e) {
          Logger.log("Fee parse error: " + op.project_fee);
        }
      }

      let accom = "Not provided";
      if (isYes_(li.accommodation_provided)) {
        accom = isYes_(li.accommodation_covered) ? "Provided & Covered" : "Provided (Not Covered)";
        if (li.accommodation_additional_info) accom += " - " + li.accommodation_additional_info;
      }

      let food = "";
      if (isYes_(li.food_provided) && li.no_of_meals) food = li.no_of_meals + " meal(s)";

      let transport = "Not provided";
      if (li.transportation_provided === "provided") {
        transport = li.transportation_covered === "covered"
          ? "Provided & Covered"
          : "Provided & Not Covered";
      }

      const computer = isYes_(li.computer_provided) ? "Provided" : "Not provided";

      rows.push({
        id: id,
        availableSlots: availableSlots,
        bi: [op.title, link, provider, op.status || "", totalSlots, availableSlots, startDate, endDate], // B:I
        feeEUR: feeEUR,                                                                                   // K
        mp: [accom, food, transport, computer]                                                            // M:P
      });
    });

  return rows;
}


/**
 * EXPA sends the benefits as text: "provided" or "covered" for yes, another text for no.
 * In JavaScript every text counts as true, "not_provided" too, so `if (li.computer_provided)`
 * was always true and the sheet always said "Provided".
 */
function isYes_(value) {
  if (value === true) return true;
  return ["provided", "covered", "true", "yes"].indexOf(String(value).trim().toLowerCase()) !== -1;
}


/** Run this one by hand to see what EXPA really sends (View > Logs). It changes nothing in the sheet. */
function CHECK_BENEFITS() {
  const seen = {};
  fetchOpportunities_().forEach(op => {
    const li = op.logistics_info || {};
    Object.keys(li).forEach(key => {
      if (key.indexOf("_provided") === -1 && key.indexOf("_covered") === -1) return;
      const value = JSON.stringify(li[key]);
      seen[key] = seen[key] || {};
      seen[key][value] = (seen[key][value] || 0) + 1;
    });
  });
  Logger.log(JSON.stringify(seen, null, 2));
}


/* ─────────────────────────────── sheet ─────────────────────────────────── */

function readSheetIds_(sheet) {
  const lastRow = sheet.getLastRow();
  const count   = Math.max(0, lastRow - START_ROW + 1);
  if (count === 0) return [];
  return sheet.getRange(START_ROW, 1, count, 1)
              .getValues()
              .map(r => String(r[0]).trim());
}


/**
 * Deletes every row whose ID is missing, duplicated, or no longer returned by
 * the API — the whole row goes, so the static cells of a dead opportunity
 * disappear with its automated cells. Deletions run bottom-up in contiguous
 * blocks so row numbers stay valid while deleting.
 */
function deleteStaleRows_(sheet, sheetIds, apiById) {

  const stale = [];
  const seen  = {};

  sheetIds.forEach((id, i) => {
    if (!id || !apiById[id] || seen[id]) stale.push(i);
    else seen[id] = true;
  });

  let i = stale.length - 1;
  while (i >= 0) {
    const blockEnd = i;
    while (i > 0 && stale[i - 1] === stale[i] - 1) i--;
    sheet.deleteRows(START_ROW + stale[i], blockEnd - i + 1);
    i--;
  }

  const removed = {};
  stale.forEach(idx => { removed[idx] = true; });
  return sheetIds.filter((_, idx) => !removed[idx]);
}


function ensureRowExists_(sheet, rowNum) {
  const max = sheet.getMaxRows();
  if (max < rowNum) sheet.insertRowsAfter(max, rowNum - max);
}


function write_(sheet, zone, count, values) {
  sheet.getRange(START_ROW, zone.col, count, zone.width).setValues(values);
}


function setLines_(sheet, zone, lines) {
  const grid = lines.map(l => new Array(zone.width).fill(l));
  sheet.getRange(START_ROW, zone.col, lines.length, zone.width).setFontLines(grid);
}


function formatDate(dateString) {
  if (!dateString) return "";
  return Utilities.formatDate(
    new Date(dateString),
    Session.getScriptTimeZone(),
    "yyyy-MM-dd"
  );
}


function applyProjectColors(sheet, rowCount, startRow) {

  if (rowCount <= 0) return;

  const colors = {
    "heartbeat": "#4C9F38",
    "fingerprint": "#C5192D",
    "global classroom": "#C5192D",
    "discover": "#C5192D",
    "happy bus": "#C5192D",
    "youth 4 impact": "#C5192D",
    "raise your voice": "#FF3A21",
    "skill up!": "#A21942",
    "on the map": "#A21942",
    "equify": "#DD1367",
    "eco city": "#B99319",
    "eat 4 change": "#B99319",
    "green leaders": "#3F7E44",
    "aquatica": "#0A97D9",
    "explorer": "#56C02B",
    "rooted": "#56C02B",
    "myself, my world": "#19486A",
    "scale up!": "#19486A"
  };

  const range       = sheet.getRange(startRow, 2, rowCount, 1);
  const values      = range.getValues();
  const backgrounds = [];
  const fontColors  = [];

  for (let i = 0; i < rowCount; i++) {
    const value = String(values[i][0]).toLowerCase();
    let bg = null, fc = null;
    for (const key in colors) {
      if (value.indexOf(key) !== -1) { bg = colors[key]; fc = "#FFFFFF"; break; }
    }
    backgrounds.push([bg]);
    fontColors.push([fc]);
  }

  range.setBackgrounds(backgrounds);
  range.setFontColors(fontColors);
}

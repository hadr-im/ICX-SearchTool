/**
 * iGT SearchTool — Global Talent and Global Teacher opportunities importer
 *
 * HOW TO USE IT
 *   1. Paste this file into Apps Script. It can live next to the GV script in
 *      the same spreadsheet, nothing in it has the same name.
 *   2. Put your EXPA token in GT.TOKEN below.
 *   3. Run GET_GT_OPPORTUNITIES. The first run creates the sheet with its
 *      headers, every later run refreshes it.
 *
 * COLUMNS
 *   The script finds its columns by the title in row 4. So the static columns can
 *   be moved, removed or added freely. Only the titles of the automated ones, and
 *   the ID in column A, have to stay. As the sheet is now:
 *   A  ID .................. automated (hidden anchor — DO NOT edit by hand)
 *   B  Product ............. automated (GTa or GTe)
 *   C  Title ............... automated
 *   D  Opportunity Link .... automated
 *   E  Opportunity Provider  automated
 *   F  Status .............. automated
 *   G  Total Slots ......... automated
 *   H  Available Slots ..... automated
 *   I  Start date .......... automated
 *   J  End date ............ automated
 *   K  Fixed / Flexible .... STATIC (manual)
 *   L  Salary .............. automated (a number)
 *   M  Currency / period ... automated ("TND per month")
 *   N  Accomodation ........ automated
 *   O  Food ................ automated
 *   P  Transportation ...... automated
 *   Q  Computer ............ automated
 *   R  JD Booklet .......... STATIC (manual)
 *   S  Required ............ STATIC (manual)
 *   T  Preferred ........... STATIC (manual)
 *
 * HOW IT AVOIDS SHIFTING
 *   The same way as the GV script: every row is identified by the ID in column
 *   A, static cells are never written, and rows are only inserted or deleted
 *   as a whole. An opportunity that is no longer "open" loses its whole row.
 */

const GT = {
  TOKEN:        "PASTE_YOUR_EXPA_TOKEN_HERE", // only here in Apps Script, never in the website or its repository
  SHEET_NAME:   "GT Opportunities 2026-2027",
  LC_ID:        270,
  EXCLUDED_IDS: [],
  SLOT_CUTOFF:  "2026-01-01",   // opportunities without any slot from this day on are left out
  ALLOWED_STATUSES: ["open"],
  START_ROW:    5,              // first data row (row 4 is the header)

  // the number of the programme on EXPA
  PROGRAMMES: {
    "8": { product: "GTa", path: "global-talent",  color: "#0cb9c1" },
    "9": { product: "GTe", path: "global-teacher", color: "#f48924" }
  },

  // `auto` names the value the script writes, a column without it is filled in by hand. Order and width count only when the script makes the sheet.
  COLUMNS: [
    { group: "",                                 title: "ID",                   width: 70,  auto: "id" },
    { group: "Opportunity information",          title: "Product",              width: 80,  auto: "product" },
    { group: "Opportunity information",          title: "Title",                width: 280, auto: "title" },
    { group: "Opportunity information",          title: "Opportunity Link",     width: 105, auto: "link" },
    { group: "Opportunity information",          title: "Opportunity Provider", width: 170, auto: "provider" },
    { group: "Opportunity information",          title: "Status",               width: 90,  auto: "status" },
    { group: "Opportunity information",          title: "#Total Slots",         width: 80,  auto: "totalSlots" },
    { group: "Opportunity information",          title: "#Available Slots",     width: 90,  auto: "availableSlots" },
    { group: "Dates",                            title: "Start date",           width: 105, auto: "startDate" },
    { group: "Dates",                            title: "End date",             width: 105, auto: "endDate" },
    { group: "Dates",                            title: "Fixed / Flexible",     width: 120, choices: ["Fixed", "Flexible"] },
    { group: "Salary",                           title: "Salary",               width: 90,  auto: "salary" },
    { group: "Salary",                           title: "Currency / period",    width: 140, auto: "salaryUnit" },
    { group: "Benefits",                         title: "Accomodation",         width: 160, auto: "accommodation" },
    { group: "Benefits",                         title: "Food",                 width: 130, auto: "food" },
    { group: "Benefits",                         title: "Transportation",       width: 160, auto: "transportation" },
    { group: "Benefits",                         title: "Computer",             width: 120, auto: "computer" },
    { group: "Booklet",                          title: "JD Booklet",           width: 220 },
    { group: "EP Profile",                       title: "Required",             width: 250 },
    { group: "EP Profile",                       title: "Preferred",            width: 250 }
  ]
};


/** Run this one, by hand or with a trigger. */
function GET_GT_OPPORTUNITIES() {

  const sheet = gtSheet_();
  const rows  = gtRows_(gtFetch_());               // API order, newest first
  let sheetIds = gtSheetIds_(sheet);

  // An empty answer would delete every row, and with them all that was typed in by hand
  if (rows.length === 0 && sheetIds.some(id => id !== "")) {
    throw new Error("EXPA returned no open GTa or GTe opportunity, so nothing was changed. If that is right, empty the sheet by hand.");
  }

  const apiById = {};
  rows.forEach(r => { apiById[r.id] = r; });

  // ── 1. Delete rows that are no longer in the API (whole rows) ───────────
  sheetIds = gtDeleteStale_(sheet, sheetIds, apiById);

  // ── 2. Insert whole rows at the top for new opportunities ───────────────
  const known = {};
  sheetIds.forEach(id => { known[id] = true; });
  const fresh = rows.filter(r => !known[r.id]);

  if (fresh.length > 0) {
    if (sheet.getMaxRows() < GT.START_ROW) sheet.insertRowsAfter(sheet.getMaxRows(), GT.START_ROW - sheet.getMaxRows());
    sheet.insertRowsBefore(GT.START_ROW, fresh.length);
    gtDress_(sheet, fresh.length);
    sheet.getRange(GT.START_ROW, 1, fresh.length, 1).setValues(fresh.map(r => [r.id]));
    sheetIds = fresh.map(r => r.id).concat(sheetIds);
  }

  if (sheetIds.length === 0) return;

  // ── 3. Refresh the automated columns, in the order the sheet is now in ──
  const ordered = sheetIds.map(id => apiById[id]);
  const lines   = ordered.map(r => (r.availableSlots === 0 ? "line-through" : "none")); // no slots left

  gtAutoZones_(sheet).forEach(zone => {
    const range = sheet.getRange(GT.START_ROW, zone.col, ordered.length, zone.keys.length);
    range.setValues(ordered.map(r => zone.keys.map(key => r[key])));
    range.setFontLines(lines.map(line => zone.keys.map(() => line)));
  });

  // the colour of the product, as the project has one in the GV sheet
  const product = sheet.getRange(GT.START_ROW, gtTitles_(sheet).indexOf("Product") + 1, ordered.length, 1);
  product.setBackgrounds(ordered.map(r => [r.color]));
  product.setFontColors(ordered.map(() => ["#ffffff"]));
}


/* ──────────────────────────────── API ──────────────────────────────────── */

function gtFetch_() {

  const payload = {
    query: `
      query getGtOpportunities($lcId: Int!) {
        opportunities(
          filters: { programmes: [${Object.keys(GT.PROGRAMMES).join(", ")}], committee: $lcId },
          per_page: 1000
        ) {
          data {
            id
            title
            status
            openings
            available_openings
            programme { id short_name_display }
            organisation { name }
            slots { start_date end_date }
            specifics_info {
              salary
              salary_periodicity
              salary_currency { alphabetic_code }
            }
            logistics_info {
              accommodation_provided
              accommodation_covered
              accommodation_additional_info
              food_provided
              food_covered
              no_of_meals
              transportation_provided
              transportation_covered
              computer_provided
            }
          }
        }
      }
    `,
    variables: { lcId: GT.LC_ID }
  };

  const response = UrlFetchApp.fetch(
    "https://gis-api.aiesec.org/graphql?access_token=" + encodeURIComponent(GT.TOKEN),
    { method: "post", contentType: "application/json", payload: JSON.stringify(payload), muteHttpExceptions: true }
  );

  const code = response.getResponseCode(), text = response.getContentText();
  if (code === 401 || code === 402 || code === 403) throw new Error("EXPA refused the token (" + code + "). Put a new one in GT.TOKEN.");
  if (code !== 200) throw new Error("EXPA answered with an error (" + code + "): " + text.slice(0, 300));

  const json = JSON.parse(text);
  if (json.errors) throw new Error("GraphQL error: " + json.errors.map(e => e.message).join(" | "));

  return (json.data && json.data.opportunities && json.data.opportunities.data) || [];
}


function gtRows_(opportunities) {

  const rows = [];

  opportunities.forEach(op => {

    const id = String(op.id);
    if (GT.EXCLUDED_IDS.indexOf(id) !== -1) return;
    if (GT.ALLOWED_STATUSES.indexOf((op.status || "").toLowerCase()) === -1) return;

    const programme = GT.PROGRAMMES[String(op.programme && op.programme.id)];
    if (!programme) return;

    const slot = gtSlot_(op.slots || []);
    if (!slot) return;

    const specifics = op.specifics_info || {};
    const logistics = op.logistics_info || {};
    const salary    = Number(specifics.salary) || "";

    rows.push({
      id:             id,
      product:        programme.product,
      color:          programme.color,
      title:          gtText_(op.title),
      link:           '=HYPERLINK("https://aiesec.org/opportunity/' + programme.path + "/" + id + '","Link")',
      provider:       gtText_(op.organisation && op.organisation.name),
      status:         op.status || "",
      totalSlots:     op.openings || 0,
      availableSlots: op.available_openings || 0,
      startDate:      gtDate_(slot.start_date),
      endDate:        gtDate_(slot.end_date),
      salary:         salary,
      salaryUnit:     salary === "" ? "" : gtUnit_(specifics),
      accommodation:  gtGiven_(logistics.accommodation_provided, logistics.accommodation_covered, logistics.accommodation_additional_info),
      food:           gtFood_(logistics),
      transportation: gtGiven_(logistics.transportation_provided, logistics.transportation_covered),
      computer:       gtYes_(logistics.computer_provided) ? "Provided" : "Not provided"
    });
  });

  return rows;
}


/** The next slot that has not started yet. If all have started, the last one, so the row and what was typed into it stay. */
function gtSlot_(slots) {
  const valid = slots
    .filter(s => s.start_date && new Date(s.start_date) >= new Date(GT.SLOT_CUTOFF))
    .sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
  const now = new Date();
  return valid.find(s => new Date(s.start_date) >= now) || valid[valid.length - 1] || null;
}


/**
 * EXPA sends the benefits as text: "provided" or "covered" for yes, another text for no.
 * In JavaScript every text counts as true, so it has to be compared.
 */
function gtYes_(value) {
  if (value === true) return true;
  return ["provided", "covered", "true", "yes"].indexOf(String(value).trim().toLowerCase()) !== -1;
}

/** The same wordings as in the GV sheet */
function gtGiven_(provided, covered, info) {
  if (!gtYes_(provided)) return "Not provided";
  return (gtYes_(covered) ? "Provided & Covered" : "Provided & Not Covered") + (info ? " - " + info : "");
}

/** "2 meal(s)". Many companies give food without a number of meals: then it is said in the words of the other benefits, never left empty */
function gtFood_(logistics) {
  const meals = parseInt(logistics.no_of_meals, 10) || 0;
  if (gtYes_(logistics.food_provided) && meals > 0) return meals + " meal(s)";
  return gtGiven_(logistics.food_provided, logistics.food_covered);
}

/** "TND per month" */
function gtUnit_(specifics) {
  const currency = (specifics.salary_currency && specifics.salary_currency.alphabetic_code) || "";
  const raw      = String(specifics.salary_periodicity || "").toLowerCase().replace(/^per[\s_]+/, "");
  const period   = { hourly: "hour", daily: "day", weekly: "week", monthly: "month", yearly: "year", annually: "year" }[raw] || raw;
  return [currency, period && "per " + period].filter(Boolean).join(" ");
}

/** Words typed by a company stay words: a title that starts with "=" or "+" would become a formula */
function gtText_(value) {
  const text = String(value == null ? "" : value).trim();
  return /^[=+]/.test(text) ? "'" + text : text;
}

function gtDate_(value) {
  return value ? Utilities.formatDate(new Date(value), Session.getScriptTimeZone(), "yyyy-MM-dd") : "";
}


/** Run this one by hand to see what EXPA really sends for the benefits (Execution log). It changes nothing in the sheet. */
function CHECK_GT_BENEFITS() {
  gtFetch_().forEach(op => Logger.log(op.id + "  " + op.title + "  " + JSON.stringify(op.logistics_info)));
}


/* ─────────────────────────────── sheet ─────────────────────────────────── */

/** The sheet, made with its headers if it is not there yet */
function gtSheet_() {

  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet  = book.getSheetByName(GT.SHEET_NAME);

  if (sheet && sheet.getLastRow() > 0) {
    const titles  = gtTitles_(sheet);
    const missing = GT.COLUMNS.filter(c => c.auto && titles.indexOf(c.title) === -1).map(c => c.title);
    if (missing.length > 0) throw new Error('Row ' + (GT.START_ROW - 1) + ' of "' + GT.SHEET_NAME + '" has no column "' + missing.join('", "') + '". Nothing was changed.');
    if (titles[0] !== "ID") throw new Error('Column A of "' + GT.SHEET_NAME + '" has to be "ID". Nothing was changed.');
    return sheet;
  }

  if (!sheet) sheet = book.insertSheet(GT.SHEET_NAME);

  const n = GT.COLUMNS.length, band = GT.START_ROW - 3, groups = GT.START_ROW - 2, head = GT.START_ROW - 1;

  sheet.getRange(1, 1, head, n)
       .setFontFamily("Montserrat").setFontColor("#ffffff")
       .setHorizontalAlignment("center").setVerticalAlignment("middle").setWrap(true);
  sheet.getRange(1, 1, 1, n).setBackground("#000000");
  sheet.getRange(band, 2, 1, n - 1).merge().setValue("Our GT Opportunities").setBackground("#0000ff").setFontSize(36).setFontWeight("bold");
  sheet.getRange(head, 1, 1, n).setValues([GT.COLUMNS.map(c => c.title)]).setBackground("#6d9eeb");

  for (let i = 1; i < n;) {                        // neighbours with the same group share one cell
    let end = i;
    while (end + 1 < n && GT.COLUMNS[end + 1].group === GT.COLUMNS[i].group) end++;
    sheet.getRange(groups, i + 1, 1, end - i + 1).merge().setValue(GT.COLUMNS[i].group).setBackground("#3d85c6").setFontSize(13).setFontWeight("bold");
    i = end + 1;
  }

  GT.COLUMNS.forEach((c, i) => sheet.setColumnWidth(i + 1, c.width));
  sheet.setRowHeight(1, 10);
  sheet.setRowHeight(band, 80);
  sheet.setRowHeight(head, 60);
  sheet.setFrozenRows(head);
  sheet.hideColumns(1);

  return sheet;
}


/** The titles in row 4, up to the last one */
function gtTitles_(sheet) {
  const titles = sheet.getRange(GT.START_ROW - 1, 1, 1, sheet.getLastColumn()).getValues()[0].map(t => String(t).trim());
  while (titles.length > 0 && titles[titles.length - 1] === "") titles.pop();
  return titles;
}


/** New rows look the same everywhere, and do not inherit the look of the header */
function gtDress_(sheet, count) {

  const titles = gtTitles_(sheet);
  const range  = sheet.getRange(GT.START_ROW, 1, count, titles.length);

  range.clearContent();
  range.setBackground("#efefef").setFontColor("#000000").setFontFamily("Montserrat").setFontSize(10)
       .setFontWeight("normal").setFontLine("none")
       .setHorizontalAlignment("center").setVerticalAlignment("middle").setWrap(true)
       .setBorder(true, true, true, true, true, true, "#ffffff", SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  GT.COLUMNS.forEach(c => {
    const at = titles.indexOf(c.title);
    if (at === -1) return;                         // a static column that was removed
    const column = sheet.getRange(GT.START_ROW, at + 1, count, 1);
    if (c.choices) column.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(c.choices, true).build());
    if (c.auto === "startDate" || c.auto === "endDate") column.setNumberFormat("yyyy-mm-dd");
    if (c.auto === "product") column.setFontWeight("bold");
  });

  sheet.setRowHeights(GT.START_ROW, count, 50);
}


function gtSheetIds_(sheet) {
  const count = Math.max(0, sheet.getLastRow() - GT.START_ROW + 1);
  if (count === 0) return [];
  return sheet.getRange(GT.START_ROW, 1, count, 1).getValues().map(r => String(r[0]).trim());
}


/** Deletes every row whose ID is missing, doubled or no longer in the API. From the bottom up, in blocks, so the row numbers stay right. */
function gtDeleteStale_(sheet, sheetIds, apiById) {

  const seen = {};
  const keep = sheetIds.map(id => {
    const ok = !!id && !!apiById[id] && !seen[id];
    seen[id] = true;
    return ok;
  });

  for (let end = keep.length - 1; end >= 0; end--) {
    if (keep[end]) continue;
    let start = end;
    while (start > 0 && !keep[start - 1]) start--;
    sheet.deleteRows(GT.START_ROW + start, end - start + 1);
    end = start;
  }

  return sheetIds.filter((_, i) => keep[i]);
}


/** The automated columns that stand side by side, so each group is written at once and the static ones are never touched */
function gtAutoZones_(sheet) {
  const autos = {};
  GT.COLUMNS.forEach(c => { if (c.auto) autos[c.title] = c.auto; });
  const zones = [];
  gtTitles_(sheet).forEach((title, i) => {
    const key = autos[title];
    if (!key) return;
    const last = zones[zones.length - 1];
    if (last && last.col + last.keys.length === i + 1) last.keys.push(key);
    else zones.push({ col: i + 1, keys: [key] });
  });
  return zones;
}

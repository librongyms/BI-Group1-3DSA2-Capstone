/**
 * DataCo new-orders backend (Google Apps Script + Google Sheets).
 *
 * What it does
 *  - POST: the website sends a new order here; each cart item becomes ONE ROW
 *          in the "Orders" sheet (same column names as the DataCo CSV).
 *  - GET:  the dashboard reads all new orders back as JSON.
 *
 * Setup: see SETUP-NEW-ORDERS.md (Steps 1 to 4).
 */

var SHEET_NAME = 'Orders';
// New order numbers continue after the last order in the historical dataset.
var LAST_HISTORICAL_ORDER_ID = 77204;
var LAST_HISTORICAL_ITEM_ID = 180519;

var HEADERS = [
  'Order Id', 'Order Item Id', 'order date (DateOrders)', 'Market', 'Shipping Mode',
  'Delivery Status', 'Order Status', 'Type', 'Category Name', 'Department Name',
  'Product Card Id', 'Product Name', 'Product Price', 'Order Item Quantity',
  'Order Item Discount', 'Sales', 'Order Item Total',
  'Days for shipment (scheduled)', 'Days for shipping (real)', 'Source'
];

var MARKETS = ['Africa', 'Europe', 'LATAM', 'Pacific Asia', 'USCA'];
var MODES = { 'Standard Class': 4, 'Second Class': 2, 'First Class': 1, 'Same Day': 0 };
var PAY_TYPES = ['DEBIT', 'TRANSFER', 'CASH', 'PAYMENT'];

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange('C:C').setNumberFormat('@'); // keep dates as text like the CSV
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function text_(v, max) { return String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').slice(0, max || 120); }
function num_(v, lo, hi) { var n = Number(v); if (!isFinite(n) || n < lo || n > hi) throw new Error('Bad number: ' + v); return n; }
function pad_(n) { return (n < 10 ? '0' : '') + n; }

/** Run this once from the editor (Run ▶ setup) to create the sheet and grant permission. */
function setup() { getSheet_(); }

/** Website -> sheet: save one order. */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // two customers at once still get different order numbers
  try {
    var o = JSON.parse(e.postData.contents);
    if (!o.items || !o.items.length || o.items.length > 50) throw new Error('Order has no items');
    var market = MARKETS.indexOf(o.market) >= 0 ? o.market : 'USCA';
    if (!(o.ship in MODES)) throw new Error('Unknown shipping mode');
    var pay = PAY_TYPES.indexOf(o.payType) >= 0 ? o.payType : 'DEBIT';

    var sh = getSheet_();
    var last = sh.getLastRow();
    var maxOrder = LAST_HISTORICAL_ORDER_ID, maxItem = LAST_HISTORICAL_ITEM_ID;
    if (last > 1) {
      sh.getRange(2, 1, last - 1, 2).getValues().forEach(function (r) {
        maxOrder = Math.max(maxOrder, Number(r[0]) || 0);
        maxItem = Math.max(maxItem, Number(r[1]) || 0);
      });
    }
    var orderId = maxOrder + 1;
    var now = new Date();
    var tz = Session.getScriptTimeZone();
    var date = Utilities.formatDate(now, tz, 'M/d/yyyy H:mm'); // same format as the DataCo CSV

    var rows = o.items.map(function (it, i) {
      var price = num_(it.price, 0, 100000);
      var qty = Math.round(num_(it.qty, 1, 99));
      var paid = num_(it.paid, 0, price);           // unit price after discount
      var sales = Math.round(price * qty * 100) / 100;
      var total = Math.round(paid * qty * 100) / 100;
      return [
        orderId, maxItem + 1 + i, date, market, o.ship,
        'Not yet shipped', 'PENDING', pay, text_(it.cat), text_(it.dep),
        Math.round(num_(it.pid, 0, 1e7)), text_(it.name), price, qty,
        Math.round((sales - total) * 100) / 100, sales, total,
        MODES[o.ship], '', 'Website'
      ];
    });
    sh.getRange(last + 1, 3, rows.length, 1).setNumberFormat('@');
    sh.getRange(last + 1, 1, rows.length, HEADERS.length).setValues(rows);
    return json_({ ok: true, orderId: orderId, date: date });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

/** Sheet -> dashboard: list every new order row. */
function doGet() {
  var sh = getSheet_();
  var values = sh.getDataRange().getDisplayValues();
  var head = values.shift() || [];
  var rows = values.filter(function (r) { return r[0]; }).map(function (r) {
    var o = {};
    head.forEach(function (h, i) { o[h] = r[i]; });
    return o;
  });
  return json_({ ok: true, rows: rows });
}

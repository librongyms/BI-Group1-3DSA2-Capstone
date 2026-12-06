# DataCo website with integrated dashboard

Open index.html and choose Insights. The dashboard is in dashboard/index.html and replaces the previous Tableau embed. Keep the dashboard folder beside index.html, app.js, and style.css. It can also be opened on its own. For hosting, upload this entire folder while preserving paths.

The dashboard uses the supplied DataCo CSV (180,519 order item rows, January 2015–January 2018). It provides Overview, Sales & Markets, Delivery, Customers & Orders, and Order Explorer, with year, market, and shipping-mode filters. Search, sorting, pagination, and CSV export work locally. Historical dashboard data is bundled in dashboard/data.js, without customer contact fields. New storefront orders are added live on top of this historical dataset: see the section below and SETUP-NEW-ORDERS.md.

To add the dashboard to another HTML page, copy the dashboard folder and place an iframe with src="dashboard/index.html", width="100%", title="DataCo Supply Chain Dashboard", and an initial height around 1300px. The existing app.js also listens for dashboard height messages to adjust the iframe as tabs change.

Edit dashboard/dashboard.css to change the palette and typography. The main color variables are at the start of the file. The font is Be Vietnam Pro, loaded from Google Fonts with a sans-serif fallback. Edit dashboard/dashboard.js for labels, tab structure, and charts. To refresh the historical data from another CSV with the same column names, the conversion script used for this package is included as dashboard/build_data.py; run it from the website folder with python3 dashboard/build_data.py path/to/data.csv. The output overwrites dashboard/data.js.

Validation against the supplied CSV: total sales $36,784,734.31; profit $3,966,902.97; 65,752 distinct orders; 36,048 late orders (54.8%). Revenue and profit sum order items. Delivery status and shipping days count distinct orders.


## KPI update
Seven KPI cards now show target, warning level and status. Cancelled/fraud uses order status CANCELED or SUSPECTED_FRAUD and distinct orders. Average delivery delay uses actual minus scheduled days per distinct order. Discount rate averages item discount rates. Repeat rate counts customers with multiple distinct orders within the filtered selection. Growth uses the last two consecutive selected historical months. Historical rows are limited to January 2015–January 2018; new website orders are added on top (see below).
The previous $7M and 3-day thresholds were removed. New charts include Sales vs Profit, monthly sales with margin, late-delivery heatmap and margin by discount band.

## Dashboard update: improved charts and Customers & Orders page

Changed files: `dashboard/dashboard.js`, `dashboard/dashboard.css` (originals saved as `dashboard.orig.js` and `dashboard.orig.css`). `data.js` is unchanged.

- Overview: seven-KPI scorecard, monthly sales bars with profit-margin line and 12% target (replaces the separate Sales vs Profit chart), delivery donut, sales by market.
- Monthly sales growth now compares the last two complete months. A month counts as incomplete when its sales are below 70% of the typical month (constant `PARTIAL` in `dashboard.js`), which excludes Nov 2017-Jan 2018 where the data tails off. Faded bars mark those months.
- Sales & Markets: profit margin by market or by category (12 lowest) with the 12% target, and a line chart of margin by discount band with the gap to target and item counts.
- Delivery: late-rate heatmap with an automatic reading note, shipping time with scheduled-day ticks, and average delivery delay by shipping mode on target/warning zones with status and order counts.
- Customers & Orders (new tab): cancelled/fraud rate by market, shipping mode or category; orders by order status; customers by number of orders; repeat rate after a late vs on-time first delivery (customers whose first order was on or before 2016-09-30, followed for 365 days; constant `FOLLOW`; ignores filters).
- Order Explorer: new Order status column.

Not possible with the current `data.js` (no department, customer segment or payment type fields): margin by department or segment, and fraud rate by payment type. To add them, extend `build_data.py` to include those columns, rebuild `data.js`, then reuse the `marginCard` and `flaggedCard` functions with the new field index.

## Live orders (Google Sheet)

Live order sheet: https://docs.google.com/spreadsheets/d/1TIkMyFLd5pPojtQw4A-wqOGB0E59TVwutT-xzIzmfS8/edit?usp=sharing

Every order placed on the website is saved as new rows in this Google Sheet (one row per order item, same columns as the DataCo CSV). The site sends orders there through the Apps Script web app URL in config.js (ordersApiUrl). The dashboard reads the same sheet each time it loads and adds those orders on top of the historical data, so the KPIs, charts and Order Explorer include them. Orders saved in the browser while the sheet couldn't be reached are sent to it automatically the next time the shop page opens.

## New website orders (live)

Orders placed on the storefront (**Place order**) are saved to a Google Sheet and appear in the dashboard within 30 seconds. Setup takes about 5 minutes: see `SETUP-NEW-ORDERS.md` (Google Apps Script code in `google-apps-script/Code.gs`, the URL goes in `config.js`). Without the sheet, orders are saved in the browser that placed them and the dashboard shows them in that browser only.

- New orders go into every KPI, chart and page, including the Customers & Orders page. The top bar shows how many there are, and Order Explorer marks them **NEW**. Choose **Year: 2026** to see only them.
- They start as delivery status "Not yet shipped" and order status `PENDING`. Edit the sheet (Delivery Status, Order Status, Days for shipping (real)) and the dashboard picks up the change on its next refresh.
- Profit is estimated from the category's historical profit margin. Discount rate comes from the sale price.
- Average delivery delay and shipping time count an order only once **Days for shipping (real)** is filled in.
- The website collects no customer details, so new orders are not counted in the repeat-customer KPI, the customers-by-orders chart or the late-delivery cohort.
- **Export CSV** lists new website orders first, with a `Source` column (`New website order` or `DataCo historical`). Choose Year: 2026 to export only the new orders.
- Track order finds new order numbers too (from the sheet, so it works on any device).
- To add the new orders to the CSV for SQL or Tableau, use `tools/append_new_orders.py` (see `SETUP-NEW-ORDERS.md`). `dashboard/build_data.py` now accepts those rows (blank actual days and customer IDs), and the dashboard does not count them twice.


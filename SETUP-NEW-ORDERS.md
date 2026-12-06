# Saving new orders to the data and the dashboard

When a customer clicks **Place order**, the order is now:

1. **Saved as new rows in a Google Sheet** (one row per item, same column names as the DataCo CSV).
2. **Shown on the Insights dashboard** automatically. The dashboard reads the sheet when it opens and again every 30 seconds, adds the new rows to the historical data, and every KPI, chart and the Order Explorer include them. New orders are marked **NEW**.

Why a Google Sheet? A website on its own can't write into a CSV file. It needs somewhere online to store data. A Google Sheet with a small "Apps Script" is free, needs no server, and you can open the sheet and see the orders appear.

> **Works even before setup:** if you skip the steps below, orders are saved in the browser only. The dashboard still shows them, but only on the same computer and browser that placed them. That is fine for a quick demo.

---

## Step 1. Make the Google Sheet (2 min)

1. Go to <https://sheets.new> (signed in to your Google account). Name it **DataCo New Orders**.
2. In the menu click **Extensions > Apps Script**. A code editor opens.
3. Delete everything in `Code.gs`, then paste in the whole file `google-apps-script/Code.gs` from this folder.
4. Click the **Save** icon.

## Step 2. Run setup once (1 min)

1. At the top of the editor, choose the function **setup** and click **Run ▶**.
2. Google asks for permission. Click **Review permissions**, pick your account, then **Advanced > Go to (project name) (unsafe) > Allow**. (It says "unsafe" only because you wrote the script yourself.)
3. Go back to the sheet: a tab called **Orders** with the column headers is now there.

## Step 3. Publish it as a web app (2 min)

1. In the Apps Script editor click **Deploy > New deployment**.
2. Click the gear next to "Select type" and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
4. Click **Deploy**, then **copy the Web app URL** (it ends in `/exec`).

## Step 4. Connect the website (1 min)

Open `config.js` in this folder and paste the URL between the quotes:

```js
window.DATACO_CONFIG = {
  ordersApiUrl: "https://script.google.com/macros/s/XXXXXXXX/exec"
};
```

Save, re-upload the website folder (or refresh it locally), and you're done.

## Test it

1. Add products to the cart, pick a delivery option, a market under **Deliver to**, and click **Place order**. You get an order number like **#77205**.
2. Look at the Google Sheet: the items are there as new rows.
3. Open **Insights**. The top right says "DataCo dataset + 1 new website order". Choose **Year: 2026** to see only the new orders, or open **Order Explorer** to see them with the **NEW** tag.
4. **Track order** also finds the new order number, even on another device.

---

## Good to know

- **Order numbers** continue after the last DataCo order (77204), so the first website order is 77205. The script locks the sheet while saving, so two customers ordering at once still get different numbers.
- **Profit is an estimate.** A new order has no real profit yet, so the dashboard uses that category's average profit margin from the historical data.
- **Delivery status starts as "Not yet shipped".** You can edit the sheet to update an order, for example set **Delivery Status** to `Shipping on time` or `Late delivery` and fill in **Days for shipping (real)**. The dashboard picks up the change on its next refresh and the late delivery rate updates.
- **If you change Code.gs later**, go to **Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy**. The URL stays the same.
- **Privacy:** no names, emails or addresses are collected. Anyone with the URL could send fake orders, which is acceptable for a class project but not for a real shop.

## Adding the new orders to the full dataset (SQL / Tableau)

The live dashboard already includes the new orders. If you also want them inside the main CSV, for example to re-import into MySQL or refresh the Tableau workbook:

1. In the Google Sheet: **File > Download > Comma-separated values (.csv)**, save it as `new_orders.csv`.
2. Run:
   ```
   python3 tools/append_new_orders.py new_orders.csv DataCoSupplyChainDataset.csv DataCo_with_new_orders.csv
   ```
   This makes a new file with the original 180,519 rows plus the new rows, using the same 53 columns. Columns the website doesn't collect (customer name, city, etc.) are left blank. The original CSV is not changed.
3. Use `DataCo_with_new_orders.csv` in your SQL scripts or Tableau like before. (Optional: `python3 dashboard/build_data.py DataCo_with_new_orders.csv` bakes them into the dashboard's data file. The dashboard won't count them twice.)

**Tableau option:** Tableau Public can also connect straight to a Google Sheet (Connect > Google Drive) and, when you publish, tick "Keep my data in sync" to refresh once a day. The built-in Insights dashboard updates every 30 seconds, so it's the better one to demo live.

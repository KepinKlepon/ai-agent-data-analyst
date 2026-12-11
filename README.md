# AI Agent for Data Analyst – Sales Dashboard

An interactive sales data analysis dashboard built using HTML, CSS, JavaScript, and Chart.js. This project explores how sales data can be transformed into meaningful business insights through data visualization and interactive filtering.

IBM Bob was used as an AI coding assistant during the development process.

## Project Overview

This project uses a sample sales dataset containing 200 records and 14 columns. The dashboard presents key sales performance metrics and visualizations to help users explore sales trends, regional performance, product categories, customer behavior, and sales channels.

## Features

### Interactive Data Filters
Users can filter the dashboard based on:
- Region
- Product Category
- Customer Type
- Sales Channel

### Key Performance Indicators (KPIs)
- **Total Revenue** – Total sales amount.
- **Total Transactions** – Number of sales records.
- **Total Quantity Sold** – Total units sold.
- **Average Discount** – Mean discount rate.

### Data Visualizations

The dashboard includes:
- Monthly Sales Trend
- Revenue per Region
- Revenue per Product Category
- Sales per Sales Representative
- Customer Type Distribution
- Payment Method Usage
- Sales Channel Distribution
- Discount vs. Sales Amount
- Top 10 Highest Sales Transactions
- Quantity Sold per Category

## Technology Stack

- **HTML5** – Dashboard structure.
- **CSS3** – Custom styling and layout.
- **JavaScript** – Data processing, filtering, and dashboard interactions.
- **Chart.js** – Data visualization.
- **Tailwind CSS** – UI styling framework.
- **IBM Bob** – AI-assisted development tool.

## Dataset

The project uses `200_sales_data.csv`, containing 200 sales records with 14 columns, including:

- Product ID
- Sale Date
- Sales Representative
- Region
- Sales Amount
- Quantity Sold
- Product Category
- Unit Cost
- Unit Price
- Customer Type
- Discount
- Payment Method
- Sales Channel

## Project Structure

```text
ai-agent-data-analyst/
├── README.md
├── index.html
├── script.js
├── style.css
├── 200_sales_data.csv
└── images/
    └── dashboard-preview.png
```

## How to Run

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open the integrated terminal.
4. Run a local HTTP server:

   ```bash
   python3 -m http.server 8000
   ```

5. Open your browser and visit:

   ```text
   http://127.0.0.1:8000/index.html
   ```

**Note:** Run the dashboard through a local HTTP server because JavaScript uses the Fetch API to load the CSV dataset.

## Dashboard Preview

![Sales Dashboard Preview](images/dashboard-preview.png)

## Author

**Kevin Herlangga**

Information Technology Graduate | Data Analytics & Business Intelligence


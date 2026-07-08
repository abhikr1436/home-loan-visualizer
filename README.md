# UCO Bank Home Loan Dashboard & Simulator

A premium, interactive web-based financial dashboard to visualize, simulate, and plan prepayments for your UCO Bank home loan.

This project parses the raw home loan facts and amortization schedules from your original bank document (`Monthly_Equated_Figure.xlsx`) and presents a gorgeous visual dashboard. You can instantly run "what-if" scenarios for various prepayment structures and see exactly how much time and interest you will save.

## Key Features
- **Key Metrics Overview**: Real-time KPI cards for Original Interest, Proposed Interest, Total Interest Saved, and New Payoff Date.
- **Dynamic Prepayment Controls**:
  - **Extra Monthly Top-up**: Adjust slider to increase your monthly payment.
  - **Annual Lump Sum**: Prepay a set amount once or twice a year in designated months.
  - **Custom One-time Prepayment**: Input a specific sum to pay at any month index.
- **Visual Charts**:
  - **Balance Path (Line Chart)**: Compare your remaining principal balance path over time.
  - **Cost Breakdown (Doughnut Charts)**: Compare original vs. proposed principal-to-interest split side-by-side.
  - **Annual Breakdown (Stacked Bar Chart)**: Inspect annual principal vs. interest breakdown for the simulator scenario.
- **Interactive Amortization Schedule**: Paginated, searchable list of all payments. Highlights rows where prepayments are applied.

---

## How to Access & Run Locally

### Option 1: Double-click to open
Simply double-click the [index.html](index.html) file on your computer. It will open directly in any modern browser. 
*Note: This project embeds the loan data inside [loan_data_embedded.js](loan_data_embedded.js) to prevent CORS blocks, meaning you do not need to run a local web server to view it.*

### Option 2: Run a local web server
If you prefer to serve the files, open a terminal in this folder and run:
```bash
python -m http.server 8000
```
Then navigate to [http://localhost:8000](http://localhost:8000) in your web browser.

---

## How to Publish to GitHub Pages (Access from Anywhere!)

To access this dashboard from your phone, tablet, or any browser anywhere in the world, you can host it for free on **GitHub Pages**.

### Step 1: Initialize Git and Commit
Open Git Bash, Command Prompt, or PowerShell in this project folder and run:
```bash
# Initialize git repository
git init

# Add all files to the repository
git add index.html style.css app.js loan_data_embedded.js loan_data.json Monthly_Equated_Figure.xlsx README.md

# Commit the files
git commit -m "Initial commit: Home Loan Dashboard"
```

### Step 2: Create a New Repo on GitHub
1. Log in to [GitHub](https://github.com).
2. Click the **New** repository button.
3. Name it (e.g., `uco-home-loan-dashboard`).
4. Keep it **Public** (required for the free tier of GitHub Pages) or Private (requires GitHub Pro/Enterprise for private Pages).
5. **Do not** initialize it with a README, gitignore, or license (since you already have files).
6. Click **Create repository**.

### Step 3: Link Local Git Repo & Push
Run the commands shown on your GitHub repository page:
```bash
# Rename default branch to main
git branch -M main

# Link your local repo to the remote GitHub repo (replace URL with your repository link)
git remote add origin https://github.com/YOUR_USERNAME/uco-home-loan-dashboard.git

# Push your files to GitHub
git push -u origin main
```

### Step 4: Enable GitHub Pages
1. Go to your repository on GitHub.
2. Click the **Settings** tab.
3. In the left sidebar under the "Code and automation" section, click **Pages**.
4. Under "Build and deployment", set the source to **Deploy from a branch**.
5. Under "Branch", select **main** and `/ (root)`, then click **Save**.
6. Wait 1-2 minutes. GitHub will display a message at the top of the Pages settings page: 
   > "Your site is live at `https://YOUR_USERNAME.github.io/uco-home-loan-dashboard/`"
7. Open that link on your phone or computer to access your interactive loan dashboard anytime!

// Main Application Javascript for UCO Home Loan Dashboard

document.addEventListener('DOMContentLoaded', () => {
  // Use embedded data if available, fallback to empty structure
  const loanData = window.LOAN_DATA || {
    account_no: "N/A",
    loan_amount: 2645000,
    loan_term_months: 360,
    num_epis: 358,
    emi: 19158.80,
    interest_rate: 7.85,
    total_interest: 4213850.40,
    processing_fee: 1062.00,
    pre_emi_interest: 28744.52,
    total_amount_payable: 6887594.92,
    commencement_date: "31-10-2026",
    schedule: []
  };

  // State Management
  const state = {
    extraMonthly: 0,
    annualPrepayAmount: 0,
    annualPrepayMonth1: 10, // October (commencement month)
    annualPrepayMonth2: 0,  // Disabled by default
    oneTimeAmount: 0,
    oneTimeMonth: 12,       // Month 12 by default
    currentPage: 1,
    rowsPerPage: 20,
    searchQuery: '',
    originalSummary: {
      totalInterest: loanData.total_interest,
      totalPayments: loanData.total_amount_payable,
      termMonths: loanData.num_epis,
      payoffDate: getPayoffDate(loanData.commencement_date, loanData.num_epis)
    },
    proposedSummary: {},
    proposedSchedule: []
  };

  // Chart Instances
  let originalPieChart = null;
  let proposedPieChart = null;
  let lineChart = null;
  let barChart = null;

  // Cache DOM Elements
  const els = {
    // KPI Values
    originalTotalInterest: document.getElementById('original-total-interest'),
    proposedTotalInterest: document.getElementById('proposed-total-interest'),
    interestSaved: document.getElementById('interest-saved'),
    timeSaved: document.getElementById('time-saved'),
    proposedPayoffDate: document.getElementById('proposed-payoff-date'),
    interestSavedPercent: document.getElementById('interest-saved-percent'),
    proposedTotalPayments: document.getElementById('proposed-total-payments'),
    
    // Sliders & Inputs
    extraMonthlySlider: document.getElementById('extra-monthly-slider'),
    extraMonthlyVal: document.getElementById('extra-monthly-val'),
    annualAmountSlider: document.getElementById('annual-amount-slider'),
    annualAmountVal: document.getElementById('annual-amount-val'),
    annualMonth1Select: document.getElementById('annual-month1'),
    annualMonth2Select: document.getElementById('annual-month2'),
    oneTimeAmountInput: document.getElementById('onetime-amount'),
    oneTimeMonthInput: document.getElementById('onetime-month'),
    
    // Table & Pagination
    tableBody: document.getElementById('amortization-table-body'),
    searchInput: document.getElementById('table-search'),
    btnPrevPage: document.getElementById('btn-prev'),
    btnNextPage: document.getElementById('btn-next'),
    pageIndicator: document.getElementById('page-indicator'),
    
    // Tab buttons
    tabButtons: document.querySelectorAll('.tab-btn'),
    tabContents: document.querySelectorAll('.chart-tab-content')
  };

  // Helper: Format currency in Indian Rupees format (lakh/crore style if wanted, or basic INR)
  function formatINR(num) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(num);
  }

  // Helper: Parse DD-MM-YYYY to Date object
  function parseDate(dateStr) {
    const parts = dateStr.split('-');
    return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
  }

  // Helper: Format Date as MMM YYYY
  function formatMonthYear(date) {
    return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }

  // Helper: Calculate Payoff Date
  function getPayoffDate(commencementDateStr, monthsToAdd) {
    const start = parseDate(commencementDateStr);
    start.setMonth(start.getMonth() + monthsToAdd - 1);
    return formatMonthYear(start);
  }

  // Helper: Get Month Name from 1-12
  function getMonthName(m) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[m - 1] || 'None';
  }

  // Recalculate schedule with prepayments
  function recalculate() {
    const baseAmount = loanData.loan_amount;
    const rate = loanData.interest_rate / 100;
    const monthlyRate = rate / 12;
    const baseEmi = loanData.emi;
    const commencementDate = parseDate(loanData.commencement_date);
    
    let balance = baseAmount;
    const proposedSchedule = [];
    let totalInterestPaid = 0;
    let idx = 1;
    
    while (balance > 0 && idx <= 480) { // Limit to 40 years to prevent infinite loop
      const interest = Math.round(balance * monthlyRate * 100) / 100;
      
      let emi = baseEmi;
      let regularPrincipal = emi - interest;
      
      if (balance + interest <= emi) {
        regularPrincipal = balance;
        emi = Math.round((balance + interest) * 100) / 100;
      }
      
      // Determine calendar month of this installment
      const currentPayDate = new Date(commencementDate.getTime());
      currentPayDate.setMonth(commencementDate.getMonth() + idx - 1);
      const calMonth = currentPayDate.getMonth() + 1; // 1-12
      
      // Calculate prepayments
      let extra = 0;
      
      // 1. Extra monthly
      extra += state.extraMonthly;
      
      // 2. Annual prepayments
      if (state.annualPrepayAmount > 0) {
        if (calMonth === state.annualPrepayMonth1 || calMonth === state.annualPrepayMonth2) {
          extra += state.annualPrepayAmount;
        }
      }
      
      // 3. One-time prepayment
      if (state.oneTimeAmount > 0 && idx === state.oneTimeMonth) {
        extra += state.oneTimeAmount;
      }
      
      // Cap prepayment so outstanding doesn't go negative
      const remainingAfterRegular = balance - regularPrincipal;
      if (extra > remainingAfterRegular) {
        extra = remainingAfterRegular;
      }
      
      const totalPrincipal = regularPrincipal + extra;
      const closingBalance = Math.max(0, Math.round((balance - totalPrincipal) * 100) / 100);
      
      totalInterestPaid += interest;
      
      proposedSchedule.push({
        idx: idx,
        outstanding: balance,
        principal: regularPrincipal,
        interest: interest,
        extra: extra,
        emi: emi,
        totalPayment: emi + extra,
        closing: closingBalance,
        date: new Date(currentPayDate)
      });
      
      balance = closingBalance;
      if (balance <= 0) break;
      idx++;
    }
    
    state.proposedSchedule = proposedSchedule;
    
    // Proposed calculations
    const finalTotalInterest = Math.round(totalInterestPaid * 100) / 100;
    const finalTotalPayments = baseAmount + finalTotalInterest + loanData.processing_fee + loanData.pre_emi_interest;
    const finalTerm = proposedSchedule.length;
    
    state.proposedSummary = {
      totalInterest: finalTotalInterest,
      totalPayments: finalTotalPayments,
      termMonths: finalTerm,
      payoffDate: getPayoffDate(loanData.commencement_date, finalTerm)
    };
    
    updateUI();
  }

  // Update UI Elements
  function updateUI() {
    const origInt = state.originalSummary.totalInterest;
    const propInt = state.proposedSummary.totalInterest;
    const intSaved = origInt - propInt;
    const timeSavedMonths = state.originalSummary.termMonths - state.proposedSummary.termMonths;
    
    // KPI Cards
    if (els.originalTotalInterest) els.originalTotalInterest.textContent = formatINR(origInt);
    if (els.proposedTotalInterest) els.proposedTotalInterest.textContent = formatINR(propInt);
    if (els.proposedTotalPayments) els.proposedTotalPayments.textContent = formatINR(state.proposedSummary.totalPayments);
    if (els.interestSaved) els.interestSaved.textContent = formatINR(intSaved);
    if (els.proposedPayoffDate) els.proposedPayoffDate.textContent = state.proposedSummary.payoffDate;
    
    // Time Saved badge text
    if (timeSavedMonths <= 0) {
      if (els.timeSaved) els.timeSaved.textContent = "0 Months";
    } else {
      const years = Math.floor(timeSavedMonths / 12);
      const remainingMonths = timeSavedMonths % 12;
      let timeStr = "";
      if (years > 0) timeStr += `${years} Yr${years > 1 ? 's' : ''} `;
      if (remainingMonths > 0) timeStr += `${remainingMonths} Mo${remainingMonths > 1 ? 's' : ''}`;
      if (els.timeSaved) els.timeSaved.textContent = timeStr.trim();
    }
    
    // Percentage Interest Saved
    const pctSaved = origInt > 0 ? Math.round((intSaved / origInt) * 100) : 0;
    if (els.interestSavedPercent) {
      els.interestSavedPercent.textContent = pctSaved > 0 ? `-${pctSaved}% Interest Saved` : 'No Savings';
      if (pctSaved > 0) {
        els.interestSavedPercent.className = "input-val-badge success";
      } else {
        els.interestSavedPercent.className = "input-val-badge";
      }
    }
    
    // Update charts & table
    renderTable();
    updateCharts();
  }

  // Render Table
  function renderTable() {
    const query = state.searchQuery.toLowerCase();
    
    // Filter schedule
    let filtered = state.proposedSchedule;
    if (query) {
      filtered = filtered.filter(row => {
        const rowYear = row.date.getFullYear().toString();
        const rowMonth = formatMonthYear(row.date).toLowerCase();
        return row.idx.toString() === query || 
               rowYear.includes(query) || 
               rowMonth.includes(query);
      });
    }
    
    const totalRows = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalRows / state.rowsPerPage));
    
    // Boundary check for page
    if (state.currentPage > totalPages) {
      state.currentPage = totalPages;
    }
    if (state.currentPage < 1) {
      state.currentPage = 1;
    }
    
    // Paginated slice
    const startIndex = (state.currentPage - 1) * state.rowsPerPage;
    const endIndex = Math.min(startIndex + state.rowsPerPage, totalRows);
    const pageRows = filtered.slice(startIndex, endIndex);
    
    // Render rows
    els.tableBody.innerHTML = '';
    
    if (pageRows.length === 0) {
      els.tableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; color: var(--text-dark); padding: 2rem;">
            No installments found matching your search.
          </td>
        </tr>
      `;
    } else {
      pageRows.forEach(row => {
        const tr = document.createElement('tr');
        if (row.extra > 0) {
          tr.className = 'prepayment-applied';
        }
        
        tr.innerHTML = `
          <td>${row.idx}</td>
          <td>${formatMonthYear(row.date)}</td>
          <td>${formatINR(row.outstanding)}</td>
          <td>${formatINR(row.principal)}</td>
          <td>${formatINR(row.interest)}</td>
          <td>
            ${row.extra > 0 ? `<span class="badge-prepay">${formatINR(row.extra)}</span>` : '—'}
          </td>
          <td><strong>${formatINR(row.closing)}</strong></td>
        `;
        els.tableBody.appendChild(tr);
      });
    }
    
    // Pagination UI Updates
    els.pageIndicator.textContent = `Page ${state.currentPage} of ${totalPages} (Total ${totalRows} entries)`;
    els.btnPrevPage.disabled = state.currentPage === 1;
    els.btnNextPage.disabled = state.currentPage === totalPages;
  }

  // Update Charts
  function updateCharts() {
    const origInt = state.originalSummary.totalInterest;
    const propInt = state.proposedSummary.totalInterest;
    const loanAmount = loanData.loan_amount;
    
    // 1. Doughnut Charts for breakdown comparison
    const pieConfig = (title, dataValues, colors) => ({
      type: 'doughnut',
      data: {
        labels: ['Principal Paid', 'Interest Paid'],
        datasets: [{
          data: dataValues,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: '#111827',
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#9ca3af',
              font: { family: 'Inter', size: 11 }
            }
          },
          title: {
            display: true,
            text: title,
            color: '#fff',
            font: { family: 'Outfit', size: 14, weight: '600' }
          }
        },
        cutout: '70%'
      }
    });

    if (originalPieChart) originalPieChart.destroy();
    originalPieChart = new Chart(document.getElementById('originalPieChart'), pieConfig(
      'Original Breakdown', 
      [loanAmount, origInt], 
      ['rgba(99, 102, 241, 0.85)', 'rgba(239, 68, 68, 0.85)']
    ));

    if (proposedPieChart) proposedPieChart.destroy();
    proposedPieChart = new Chart(document.getElementById('proposedPieChart'), pieConfig(
      'Proposed Breakdown', 
      [loanAmount, propInt], 
      ['rgba(99, 102, 241, 0.85)', 'rgba(245, 158, 11, 0.85)']
    ));
    
    // 2. Line Chart: Outstanding Balance Path Comparison
    const labels = [];
    const origPath = [];
    const propPath = [];
    
    // Create combined timeline
    const maxMonths = Math.max(loanData.schedule.length, state.proposedSchedule.length);
    for (let i = 0; i < maxMonths; i++) {
      if (i % 6 === 0 || i === maxMonths - 1) { // sample every 6 months to avoid label clutter
        const date = new Date(parseDate(loanData.commencement_date));
        date.setMonth(date.getMonth() + i);
        labels.push(formatMonthYear(date));
      } else {
        labels.push('');
      }
      
      // Original path
      if (i < loanData.schedule.length) {
        origPath.push(loanData.schedule[i].outstanding);
      } else {
        origPath.push(0);
      }
      
      // Proposed path
      if (i < state.proposedSchedule.length) {
        propPath.push(state.proposedSchedule[i].outstanding);
      } else {
        propPath.push(null); // allow line to cut off
      }
    }
    
    const lineData = {
      labels: labels.filter((_, idx) => idx % 6 === 0 || idx === maxMonths - 1),
      datasets: [
        {
          label: 'Original Path',
          data: origPath.filter((_, idx) => idx % 6 === 0 || idx === maxMonths - 1),
          borderColor: 'rgba(239, 68, 68, 0.8)',
          backgroundColor: 'rgba(239, 68, 68, 0.05)',
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          tension: 0.1
        },
        {
          label: 'Proposed Path',
          data: propPath.filter((_, idx) => idx % 6 === 0 || idx === maxMonths - 1),
          borderColor: 'rgba(16, 185, 129, 0.9)',
          backgroundColor: 'rgba(16, 185, 129, 0.08)',
          borderWidth: 3,
          pointRadius: 2,
          pointBackgroundColor: 'rgba(16, 185, 129, 1)',
          fill: true,
          tension: 0.1
        }
      ]
    };
    
    if (lineChart) lineChart.destroy();
    lineChart = new Chart(document.getElementById('lineChart'), {
      type: 'line',
      data: lineData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'top',
            labels: { color: '#9ca3af' }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) label += ': ';
                if (context.parsed.y !== null) {
                  label += formatINR(context.parsed.y);
                }
                return label;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { color: '#6b7280' }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { 
              color: '#6b7280',
              callback: function(value) {
                return (value / 100000).toFixed(1) + ' L';
              }
            }
          }
        }
      }
    });

    // 3. Bar Chart: Annual Principal vs Interest (Proposed Scenario)
    // Group schedule by year
    const annualData = {};
    state.proposedSchedule.forEach(row => {
      const year = row.date.getFullYear();
      if (!annualData[year]) {
        annualData[year] = { principal: 0, interest: 0 };
      }
      annualData[year].principal += row.principal + row.extra;
      annualData[year].interest += row.interest;
    });
    
    const barYears = Object.keys(annualData);
    const barPrincipal = barYears.map(y => annualData[y].principal);
    const barInterest = barYears.map(y => annualData[y].interest);
    
    const barData = {
      labels: barYears,
      datasets: [
        {
          label: 'Principal Paid',
          data: barPrincipal,
          backgroundColor: 'rgba(99, 102, 241, 0.8)',
          borderColor: 'rgba(99, 102, 241, 1)',
          borderWidth: 1
        },
        {
          label: 'Interest Paid',
          data: barInterest,
          backgroundColor: 'rgba(245, 158, 11, 0.8)',
          borderColor: 'rgba(245, 158, 11, 1)',
          borderWidth: 1
        }
      ]
    };
    
    if (barChart) barChart.destroy();
    barChart = new Chart(document.getElementById('barChart'), {
      type: 'bar',
      data: barData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: true,
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { color: '#6b7280' }
          },
          y: {
            stacked: true,
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { 
              color: '#6b7280',
              callback: function(value) {
                return (value / 100000).toFixed(1) + ' L';
              }
            }
          }
        },
        plugins: {
          legend: {
            position: 'top',
            labels: { color: '#9ca3af' }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) label += ': ';
                if (context.parsed.y !== null) {
                  label += formatINR(context.parsed.y);
                }
                return label;
              }
            }
          }
        }
      }
    });
  }

  // Bind Input Controls & Sliders
  function setupEventListeners() {
    // Extra Monthly Slider
    els.extraMonthlySlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      state.extraMonthly = val;
      els.extraMonthlyVal.textContent = formatINR(val);
      recalculate();
    });
    
    // Annual Prepayment Slider
    els.annualAmountSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      state.annualPrepayAmount = val;
      els.annualAmountVal.textContent = formatINR(val);
      recalculate();
    });
    
    // Annual Months
    els.annualMonth1Select.addEventListener('change', (e) => {
      state.annualPrepayMonth1 = parseInt(e.target.value);
      recalculate();
    });
    
    els.annualMonth2Select.addEventListener('change', (e) => {
      state.annualPrepayMonth2 = parseInt(e.target.value);
      recalculate();
    });
    
    // One time Prepayment Inputs
    els.oneTimeAmountInput.addEventListener('input', (e) => {
      let val = parseInt(e.target.value);
      if (isNaN(val) || val < 0) val = 0;
      state.oneTimeAmount = val;
      recalculate();
    });
    
    els.oneTimeMonthInput.addEventListener('input', (e) => {
      let val = parseInt(e.target.value);
      if (isNaN(val) || val < 1) val = 1;
      if (val > 360) val = 360;
      state.oneTimeMonth = val;
      recalculate();
    });
    
    // Table Search
    els.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim();
      state.currentPage = 1;
      renderTable();
    });
    
    // Pagination Buttons
    els.btnPrevPage.addEventListener('click', () => {
      if (state.currentPage > 1) {
        state.currentPage--;
        renderTable();
      }
    });
    
    els.btnNextPage.addEventListener('click', () => {
      const totalRows = state.proposedSchedule.length;
      const totalPages = Math.ceil(totalRows / state.rowsPerPage);
      if (state.currentPage < totalPages) {
        state.currentPage++;
        renderTable();
      }
    });
    
    // Tab switching
    els.tabButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetTab = e.currentTarget.getAttribute('data-tab');
        
        els.tabButtons.forEach(b => b.classList.remove('active'));
        els.tabContents.forEach(c => c.classList.remove('active'));
        
        e.currentTarget.classList.add('active');
        document.getElementById(targetTab).classList.add('active');
        
        // Resize charts to fit the newly visible containers
        setTimeout(() => {
          if (lineChart) lineChart.resize();
          if (originalPieChart) originalPieChart.resize();
          if (proposedPieChart) proposedPieChart.resize();
          if (barChart) barChart.resize();
        }, 10);
      });
    });
  }

  // Start Application
  function init() {
    // Populate header details from metadata
    document.getElementById('loan-acc-no').textContent = loanData.account_no;
    document.getElementById('loan-sanctioned').textContent = formatINR(loanData.loan_amount);
    document.getElementById('loan-interest-rate').textContent = `${loanData.interest_rate}%`;
    document.getElementById('loan-tenure').textContent = `${loanData.loan_term_months} Mo (${Math.floor(loanData.loan_term_months / 12)} Yrs)`;
    
    // Set dynamic limit for one-time installment month
    els.oneTimeMonthInput.setAttribute('max', loanData.num_epis);
    
    // Initialize slider text values
    els.extraMonthlyVal.textContent = formatINR(0);
    els.annualAmountVal.textContent = formatINR(0);
    
    // Populate dropdown selectors with month names
    for (let m = 1; m <= 12; m++) {
      const opt1 = document.createElement('option');
      opt1.value = m;
      opt1.textContent = getMonthName(m);
      if (m === 10) opt1.selected = true; // Default October
      els.annualMonth1Select.appendChild(opt1);
      
      const opt2 = document.createElement('option');
      opt2.value = m;
      opt2.textContent = getMonthName(m);
      if (m === 0) opt2.selected = true; // Default None
      els.annualMonth2Select.appendChild(opt2);
    }
    
    // Add "None" option to the second month dropdown
    const optNone = document.createElement('option');
    optNone.value = 0;
    optNone.textContent = 'None';
    optNone.selected = true;
    els.annualMonth2Select.insertBefore(optNone, els.annualMonth2Select.firstChild);
    
    // Run recalculations
    setupEventListeners();
    recalculate();
    
    // Create icons
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // Initialize
  init();
});

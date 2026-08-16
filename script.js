/**
 * GST Calculator Pro - Advanced Financial Calculation Engine
 * Handles inclusive/exclusive calculations, intra/inter-state tax splits,
 * dynamic SVG charts, amount in words conversion, history log, and receipt generation.
 */

(() => {
  'use strict';

  // ==========================================================================
  // Application State
  // ==========================================================================
  const state = {
    mode: 'exclusive', // 'exclusive' | 'inclusive'
    supplyType: 'intra', // 'intra' (CGST+SGST) | 'inter' (IGST)
    amount: 10000,
    rate: 18,
    currency: 'INR',
    currencySymbol: '₹',
    theme: localStorage.getItem('gst_theme') || 'dark',
    history: JSON.parse(localStorage.getItem('gst_calc_history') || '[]')
  };

  // Slab descriptions
  const SLAB_DESCRIPTIONS = {
    0: '<strong>0% Slab (Exempt):</strong> Fresh food, grains, salt, fresh milk, vegetables, agricultural services, postal services.',
    5: '<strong>5% Slab (Basic):</strong> Essential commodities, medicines, tea, sugar, spices, economy air travel, railway transport.',
    12: '<strong>12% Slab (Standard I):</strong> Computers, mobile phones, processed foods, ghee, butter, fruit juices, Ayurvedic remedies.',
    18: '<strong>18% Slab (Standard II):</strong> IT services, consumer electronics, banking, insurance, dining restaurants, capital goods.',
    28: '<strong>28% Slab (Luxury/Sin):</strong> Motor vehicles, luxury watches, air conditioners, cement, tobacco, gaming, pan masala.'
  };

  // SVG Donut Circumference (r = 38 => 2 * PI * 38 ≈ 238.761)
  const DONUT_CIRCUMFERENCE = 238.761;

  // ==========================================================================
  // DOM Elements Selection
  // ==========================================================================
  const dom = {
    // Mode Buttons
    btnModeExclusive: document.getElementById('mode-exclusive'),
    btnModeInclusive: document.getElementById('mode-inclusive'),
    
    // Supply Radios
    supplyIntra: document.getElementById('supply-intra'),
    supplyInter: document.getElementById('supply-inter'),
    supplyInfoBadge: document.getElementById('supply-info-badge'),
    supplyTag: document.getElementById('supply-tag'),

    // Input Fields
    amountInput: document.getElementById('amount-input'),
    amountLabel: document.getElementById('amount-label'),
    amountSubBadge: document.getElementById('amount-sub-badge'),
    amountPrefix: document.getElementById('amount-prefix'),
    btnClearAmount: document.getElementById('btn-clear-amount'),
    quickChips: document.querySelectorAll('.btn-chip'),

    // Rate Controls
    ratePills: document.querySelectorAll('.rate-pill'),
    selectedRatePill: document.getElementById('selected-rate-pill'),
    customRateContainer: document.getElementById('custom-rate-container'),
    customRateInput: document.getElementById('custom-rate-input'),
    btnApplyCustom: document.getElementById('btn-apply-custom'),
    slabDescText: document.getElementById('slab-desc-text'),

    // Advanced Section
    advancedToggle: document.getElementById('advanced-toggle'),
    advancedFields: document.getElementById('advanced-fields'),
    unitPriceInput: document.getElementById('input-unit-price'),
    quantityInput: document.getElementById('input-quantity'),
    discountInput: document.getElementById('input-discount'),
    unitPricePrefix: document.getElementById('unit-price-prefix'),
    btnSyncAmount: document.getElementById('btn-sync-amount'),

    // Action Buttons
    btnReset: document.getElementById('btn-reset'),
    btnSaveHistory: document.getElementById('btn-save-history'),
    btnOpenReceipt: document.getElementById('btn-open-receipt'),
    btnCopySummary: document.getElementById('btn-copy-summary'),
    btnCopyWA: document.getElementById('btn-copy-wa'),
    copyBtnText: document.getElementById('copy-btn-text'),

    // Currency & Theme
    currencySelect: document.getElementById('currency-select'),
    currencySymbolDisplay: document.getElementById('currency-symbol-display'),
    themeToggle: document.getElementById('theme-toggle'),

    // Results Display
    calcFormulaDisplay: document.getElementById('calc-formula-display'),
    resTotalAmount: document.getElementById('res-total-amount'),
    resAmountWords: document.getElementById('words-text'),
    resNetAmount: document.getElementById('res-net-amount'),
    resNetSub: document.getElementById('res-net-sub'),
    resGstAmount: document.getElementById('res-gst-amount'),
    resTaxRateSub: document.getElementById('res-tax-rate-sub'),
    resEffectiveRate: document.getElementById('res-effective-rate'),

    // Tax Split Components
    rowCgst: document.getElementById('row-cgst'),
    rowSgst: document.getElementById('row-sgst'),
    rowIgst: document.getElementById('row-igst'),
    cgstRateBadge: document.getElementById('cgst-rate-badge'),
    sgstRateBadge: document.getElementById('sgst-rate-badge'),
    igstRateBadge: document.getElementById('igst-rate-badge'),
    resCgstAmount: document.getElementById('res-cgst-amount'),
    resSgstAmount: document.getElementById('res-sgst-amount'),
    resIgstAmount: document.getElementById('res-igst-amount'),

    // Chart & Progress
    chartBaseCircle: document.getElementById('chart-base-circle'),
    chartTaxCircle: document.getElementById('chart-tax-circle'),
    chartCenterPercent: document.getElementById('chart-center-percent'),
    chartBasePercent: document.getElementById('chart-base-percent'),
    chartBaseAmount: document.getElementById('chart-base-amount'),
    chartTaxPercent: document.getElementById('chart-tax-percent'),
    chartTaxAmount: document.getElementById('chart-tax-amount'),
    barFillBase: document.getElementById('bar-fill-base'),
    barFillTax: document.getElementById('bar-fill-tax'),

    // History Table
    historyTableBody: document.getElementById('history-table-body'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnClearHistory: document.getElementById('btn-clear-history'),

    // Modal Elements
    receiptModal: document.getElementById('receipt-modal'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnPrintReceipt: document.getElementById('btn-print-receipt'),
    btnModalCopy: document.getElementById('btn-modal-copy'),
    rcId: document.getElementById('receipt-id'),
    rcDate: document.getElementById('receipt-date'),
    rcMode: document.getElementById('rc-mode'),
    rcSupply: document.getElementById('rc-supply'),
    rcRate: document.getElementById('rc-rate'),
    rcCurrency: document.getElementById('rc-currency'),
    rcNetBase: document.getElementById('rc-net-base'),
    rcRowCgst: document.getElementById('rc-row-cgst'),
    rcRowSgst: document.getElementById('rc-row-sgst'),
    rcRowIgst: document.getElementById('rc-row-igst'),
    rcCgstRate: document.getElementById('rc-cgst-rate'),
    rcCgstAmt: document.getElementById('rc-cgst-amt'),
    rcSgstRate: document.getElementById('rc-sgst-rate'),
    rcSgstAmt: document.getElementById('rc-sgst-amt'),
    rcIgstRate: document.getElementById('rc-igst-rate'),
    rcIgstAmt: document.getElementById('rc-igst-amt'),
    rcGrossTotal: document.getElementById('rc-gross-total'),
    rcWords: document.getElementById('rc-words'),

    // Toast Container
    toastContainer: document.getElementById('toast-container')
  };

  // ==========================================================================
  // Number Formatting & Currency Helpers
  // ==========================================================================
  
  /**
   * Formats a number according to the selected currency.
   * Supports Indian Numbering System for INR.
   */
  function formatCurrency(val, includeSymbol = true) {
    if (isNaN(val) || val === null) val = 0;
    const num = Math.abs(val);
    const prefix = val < 0 ? '-' : '';
    const sym = includeSymbol ? state.currencySymbol : '';

    if (state.currency === 'INR') {
      // Indian numbering format (e.g., 12,34,567.89)
      const parts = num.toFixed(2).split('.');
      let integerPart = parts[0];
      const decimalPart = parts[1];

      if (integerPart.length > 3) {
        const lastThree = integerPart.substring(integerPart.length - 3);
        const otherNumbers = integerPart.substring(0, integerPart.length - 3);
        integerPart = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
      }
      return `${prefix}${sym}${integerPart}.${decimalPart}`;
    } else {
      // Standard international format
      const formatted = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(num);
      return `${prefix}${sym}${formatted}`;
    }
  }

  /**
   * Converts numbers into English words (supports Indian Numbering format).
   */
  function numberToWords(amount) {
    if (isNaN(amount) || amount === 0) return 'Zero Rupees Only';
    
    const singleDigits = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    function convertTwoDigits(num) {
      if (num === 0) return '';
      if (num < 10) return singleDigits[num];
      if (num < 20) return teens[num - 10];
      return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? ' ' + singleDigits[num % 10] : '');
    }

    function convertThreeDigits(num) {
      const hundred = Math.floor(num / 100);
      const remainder = num % 100;
      let str = '';
      if (hundred > 0) {
        str += singleDigits[hundred] + ' Hundred';
        if (remainder > 0) str += ' and ';
      }
      if (remainder > 0) {
        str += convertTwoDigits(remainder);
      }
      return str;
    }

    const whole = Math.floor(Math.abs(amount));
    const fraction = Math.round((Math.abs(amount) - whole) * 100);

    let words = '';

    if (state.currency === 'INR') {
      // Indian system: Crores, Lakhs, Thousands, Hundreds
      const crore = Math.floor(whole / 10000000);
      const lakh = Math.floor((whole % 10000000) / 100000);
      const thousand = Math.floor((whole % 100000) / 1000);
      const remaining = whole % 1000;

      if (crore > 0) words += convertTwoDigits(crore) + ' Crore ';
      if (lakh > 0) words += convertTwoDigits(lakh) + ' Lakh ';
      if (thousand > 0) words += convertTwoDigits(thousand) + ' Thousand ';
      if (remaining > 0) words += convertThreeDigits(remaining);

      words = words.trim();
      if (!words) words = 'Zero';

      const currencyWord = amount >= 1 ? 'Rupees' : 'Rupee';
      words = `${words} ${currencyWord}`;

      if (fraction > 0) {
        words += ` and ${convertTwoDigits(fraction)} Paise`;
      }
      return words + ' Only';
    } else {
      // International System: Millions, Thousands
      const million = Math.floor(whole / 1000000);
      const thousand = Math.floor((whole % 1000000) / 1000);
      const remaining = whole % 1000;

      if (million > 0) words += convertThreeDigits(million) + ' Million ';
      if (thousand > 0) words += convertThreeDigits(thousand) + ' Thousand ';
      if (remaining > 0) words += convertThreeDigits(remaining);

      words = words.trim();
      if (!words) words = 'Zero';

      const currencyName = state.currency;
      words = `${words} ${currencyName}`;

      if (fraction > 0) {
        words += ` and ${convertTwoDigits(fraction)} Cents`;
      }
      return words + ' Only';
    }
  }

  // ==========================================================================
  // Core Calculation Engine
  // ==========================================================================
  function calculateGST() {
    const rawAmount = parseFloat(dom.amountInput.value) || 0;
    const rate = parseFloat(state.rate) || 0;
    const isExclusive = state.mode === 'exclusive';
    const isIntraState = state.supplyType === 'intra';

    let netAmount = 0;
    let gstAmount = 0;
    let totalGrossAmount = 0;

    if (isExclusive) {
      // GST Exclusive (Add GST to Net Amount)
      netAmount = rawAmount;
      gstAmount = (netAmount * rate) / 100;
      totalGrossAmount = netAmount + gstAmount;
    } else {
      // GST Inclusive (Extract GST from Total Gross Amount)
      totalGrossAmount = rawAmount;
      if (rate === 0) {
        netAmount = totalGrossAmount;
        gstAmount = 0;
      } else {
        netAmount = totalGrossAmount / (1 + rate / 100);
        gstAmount = totalGrossAmount - netAmount;
      }
    }

    // Split components
    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;
    const halfRate = rate / 2;

    if (isIntraState) {
      cgstAmount = gstAmount / 2;
      sgstAmount = gstAmount / 2;
      igstAmount = 0;
    } else {
      cgstAmount = 0;
      sgstAmount = 0;
      igstAmount = gstAmount;
    }

    // Percentage of Tax vs Base in final total
    const taxPercentOfTotal = totalGrossAmount > 0 ? (gstAmount / totalGrossAmount) * 100 : 0;
    const basePercentOfTotal = totalGrossAmount > 0 ? (netAmount / totalGrossAmount) * 100 : 100;
    const effectiveRate = netAmount > 0 ? (gstAmount / netAmount) * 100 : rate;

    return {
      mode: state.mode,
      supplyType: state.supplyType,
      rate,
      halfRate,
      rawAmount,
      netAmount,
      gstAmount,
      totalGrossAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      taxPercentOfTotal,
      basePercentOfTotal,
      effectiveRate
    };
  }

  // ==========================================================================
  // UI Render Updates
  // ==========================================================================
  function updateUI() {
    const calc = calculateGST();

    // 1. Update Labels & Formula
    if (state.mode === 'exclusive') {
      dom.amountLabel.textContent = 'Net Base Amount';
      dom.amountSubBadge.textContent = 'Pre-Tax';
      dom.resNetSub.textContent = 'Entered Base Value';
      dom.calcFormulaDisplay.textContent = `Calculation: Base (${formatCurrency(calc.netAmount)}) + ${calc.rate}% GST = Total Gross`;
    } else {
      dom.amountLabel.textContent = 'Gross Total Amount';
      dom.amountSubBadge.textContent = 'Tax-Inclusive';
      dom.resNetSub.textContent = 'Calculated Pre-Tax';
      dom.calcFormulaDisplay.textContent = `Calculation: Gross (${formatCurrency(calc.totalGrossAmount)}) - ${calc.rate}% GST = Net Base`;
    }

    // 2. Update Primary Metric Highlights
    dom.resTotalAmount.textContent = formatCurrency(calc.totalGrossAmount);
    dom.resNetAmount.textContent = formatCurrency(calc.netAmount);
    dom.resGstAmount.textContent = `${calc.gstAmount >= 0 ? '+' : ''}${formatCurrency(calc.gstAmount)}`;
    dom.resTaxRateSub.textContent = `at ${calc.rate.toFixed(2)}% GST`;
    dom.resEffectiveRate.textContent = `${calc.effectiveRate.toFixed(2)}%`;
    dom.resAmountWords.textContent = numberToWords(calc.totalGrossAmount);

    // 3. Update Supply Type Display & Split Rows
    if (state.supplyType === 'intra') {
      dom.supplyInfoBadge.textContent = 'Intra-State (CGST + SGST)';
      dom.supplyTag.textContent = 'INTRA-STATE';
      dom.rowCgst.classList.remove('hidden');
      dom.rowSgst.classList.remove('hidden');
      dom.rowIgst.classList.add('hidden');

      dom.cgstRateBadge.textContent = `${calc.halfRate.toFixed(1)}%`;
      dom.sgstRateBadge.textContent = `${calc.halfRate.toFixed(1)}%`;
      dom.resCgstAmount.textContent = formatCurrency(calc.cgstAmount);
      dom.resSgstAmount.textContent = formatCurrency(calc.sgstAmount);
    } else {
      dom.supplyInfoBadge.textContent = 'Inter-State (IGST)';
      dom.supplyTag.textContent = 'INTER-STATE';
      dom.rowCgst.classList.add('hidden');
      dom.rowSgst.classList.add('hidden');
      dom.rowIgst.classList.remove('hidden');

      dom.igstRateBadge.textContent = `${calc.rate.toFixed(1)}%`;
      dom.resIgstAmount.textContent = formatCurrency(calc.igstAmount);
    }

    // 4. Update Donut Chart and Visual Bars
    const taxFraction = calc.taxPercentOfTotal / 100;
    const taxDashOffset = DONUT_CIRCUMFERENCE * (1 - taxFraction);

    dom.chartTaxCircle.style.strokeDashoffset = isNaN(taxDashOffset) ? DONUT_CIRCUMFERENCE : taxDashOffset;
    dom.chartCenterPercent.textContent = `${calc.taxPercentOfTotal.toFixed(1)}%`;
    dom.chartBasePercent.textContent = `${calc.basePercentOfTotal.toFixed(1)}%`;
    dom.chartTaxPercent.textContent = `${calc.taxPercentOfTotal.toFixed(1)}%`;
    dom.chartBaseAmount.textContent = formatCurrency(calc.netAmount);
    dom.chartTaxAmount.textContent = formatCurrency(calc.gstAmount);

    dom.barFillBase.style.width = `${calc.basePercentOfTotal.toFixed(1)}%`;
    dom.barFillTax.style.width = `${calc.taxPercentOfTotal.toFixed(1)}%`;

    // 5. Update Slab Description
    if (SLAB_DESCRIPTIONS[state.rate] !== undefined) {
      dom.slabDescText.innerHTML = SLAB_DESCRIPTIONS[state.rate];
    } else {
      dom.slabDescText.innerHTML = `<strong>Custom Slab (${state.rate}%):</strong> User-specified tax rate applicable on specialized goods/services.`;
    }
  }

  // ==========================================================================
  // Calculation History Manager
  // ==========================================================================
  function saveToHistory() {
    const calc = calculateGST();
    if (calc.totalGrossAmount === 0 && calc.rawAmount === 0) {
      showToast('Please enter an amount before saving.', 'info');
      return;
    }

    const item = {
      id: 'GST-' + Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      date: new Date().toLocaleDateString(),
      mode: state.mode,
      supplyType: state.supplyType,
      rate: calc.rate,
      currency: state.currency,
      currencySymbol: state.currencySymbol,
      netAmount: calc.netAmount,
      gstAmount: calc.gstAmount,
      cgstAmount: calc.cgstAmount,
      sgstAmount: calc.sgstAmount,
      igstAmount: calc.igstAmount,
      totalGrossAmount: calc.totalGrossAmount
    };

    // Prepend to history, keep up to 25 items
    state.history.unshift(item);
    if (state.history.length > 25) state.history.pop();

    localStorage.setItem('gst_calc_history', JSON.stringify(state.history));
    renderHistoryTable();
    showToast('Calculation saved to history log!', 'success');
  }

  function renderHistoryTable() {
    if (!dom.historyTableBody) return;

    if (state.history.length === 0) {
      dom.historyTableBody.innerHTML = `
        <tr class="empty-state-row">
          <td colspan="8">
            <div class="empty-history-state">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <p>No saved calculations yet. Click <strong>"Save to History"</strong> above to store calculations.</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    dom.historyTableBody.innerHTML = state.history.map((item, index) => {
      const sym = item.currencySymbol || '₹';
      const taxBreakdownText = item.supplyType === 'intra'
        ? `CGST: ${sym}${item.cgstAmount.toFixed(2)} + SGST: ${sym}${item.sgstAmount.toFixed(2)}`
        : `IGST: ${sym}${item.igstAmount.toFixed(2)}`;

      return `
        <tr>
          <td>
            <div style="font-weight: 600; color: var(--text-primary); font-size: 0.8rem;">${item.timestamp}</div>
            <div style="font-size: 0.7rem; color: var(--text-muted);">${item.date}</div>
          </td>
          <td>
            <span class="info-badge" style="font-size: 0.68rem;">
              ${item.mode === 'exclusive' ? '+ Add GST' : '- Remove GST'}
            </span>
          </td>
          <td>
            <span style="font-size: 0.75rem; color: var(--text-secondary); font-weight: 600;">
              ${item.supplyType === 'intra' ? 'Intra (Same)' : 'Inter (Out)'}
            </span>
          </td>
          <td><strong>${item.rate}%</strong></td>
          <td>${sym}${item.netAmount.toFixed(2)}</td>
          <td style="color: var(--accent-tax); font-size: 0.78rem;">
            ${taxBreakdownText}
          </td>
          <td><strong>${sym}${item.totalGrossAmount.toFixed(2)}</strong></td>
          <td class="text-right">
            <button type="button" class="table-btn-load" data-index="${index}" title="Load this calculation back into calculator">
              Load
            </button>
            <button type="button" class="table-btn-delete" data-index="${index}" title="Delete entry" aria-label="Delete entry">
              &times;
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach load and delete events
    dom.historyTableBody.querySelectorAll('.table-btn-load').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.getAttribute('data-index'), 10);
        loadHistoryItem(idx);
      });
    });

    dom.historyTableBody.querySelectorAll('.table-btn-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.getAttribute('data-index'), 10);
        deleteHistoryItem(idx);
      });
    });
  }

  function loadHistoryItem(index) {
    const item = state.history[index];
    if (!item) return;

    // Set state
    setCalculationMode(item.mode);
    setSupplyType(item.supplyType);
    setGSTRate(item.rate);

    // Set amount
    dom.amountInput.value = item.mode === 'exclusive' ? item.netAmount : item.totalGrossAmount;
    
    // Set currency if different
    if (item.currency && item.currency !== state.currency) {
      dom.currencySelect.value = item.currency;
      handleCurrencyChange();
    }

    updateUI();
    showToast(`Loaded saved calculation (${item.rate}% GST)`, 'info');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function deleteHistoryItem(index) {
    state.history.splice(index, 1);
    localStorage.setItem('gst_calc_history', JSON.stringify(state.history));
    renderHistoryTable();
    showToast('Entry removed from history.', 'info');
  }

  function clearHistory() {
    if (state.history.length === 0) return;
    if (confirm('Are you sure you want to clear all calculation history?')) {
      state.history = [];
      localStorage.removeItem('gst_calc_history');
      renderHistoryTable();
      showToast('All history cleared.', 'info');
    }
  }

  function exportCSV() {
    if (state.history.length === 0) {
      showToast('No calculation history to export.', 'info');
      return;
    }

    const headers = ['Date', 'Time', 'Mode', 'Supply Type', 'GST Rate (%)', 'Currency', 'Net Base Amount', 'CGST Amount', 'SGST Amount', 'IGST Amount', 'Total GST Tax', 'Gross Total Amount'];
    const rows = state.history.map(item => [
      `"${item.date}"`,
      `"${item.timestamp}"`,
      `"${item.mode}"`,
      `"${item.supplyType}"`,
      item.rate,
      `"${item.currency}"`,
      item.netAmount.toFixed(2),
      item.cgstAmount.toFixed(2),
      item.sgstAmount.toFixed(2),
      item.igstAmount.toFixed(2),
      item.gstAmount.toFixed(2),
      item.totalGrossAmount.toFixed(2)
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `GST_Calculations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported CSV successfully!', 'success');
  }

  // ==========================================================================
  // Receipt Modal Generation
  // ==========================================================================
  function openReceiptModal() {
    const calc = calculateGST();
    const now = new Date();

    // Populate receipt details
    dom.rcId.textContent = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    dom.rcDate.textContent = now.toLocaleString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    dom.rcMode.textContent = state.mode === 'exclusive' ? 'GST Exclusive (Add GST)' : 'GST Inclusive (Remove GST)';
    dom.rcSupply.textContent = state.supplyType === 'intra' ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)';
    dom.rcRate.textContent = `${calc.rate.toFixed(2)}%`;
    dom.rcCurrency.textContent = `${state.currency} (${state.currencySymbol})`;

    dom.rcNetBase.textContent = formatCurrency(calc.netAmount);

    if (state.supplyType === 'intra') {
      dom.rcRowCgst.classList.remove('hidden');
      dom.rcRowSgst.classList.remove('hidden');
      dom.rcRowIgst.classList.add('hidden');
      dom.rcCgstRate.textContent = `${calc.halfRate.toFixed(1)}%`;
      dom.rcCgstAmt.textContent = formatCurrency(calc.cgstAmount);
      dom.rcSgstRate.textContent = `${calc.halfRate.toFixed(1)}%`;
      dom.rcSgstAmt.textContent = formatCurrency(calc.sgstAmount);
    } else {
      dom.rcRowCgst.classList.add('hidden');
      dom.rcRowSgst.classList.add('hidden');
      dom.rcRowIgst.classList.remove('hidden');
      dom.rcIgstRate.textContent = `${calc.rate.toFixed(1)}%`;
      dom.rcIgstAmt.textContent = formatCurrency(calc.igstAmount);
    }

    dom.rcGrossTotal.textContent = formatCurrency(calc.totalGrossAmount);
    dom.rcWords.textContent = numberToWords(calc.totalGrossAmount);

    dom.receiptModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeReceiptModal() {
    dom.receiptModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function printReceipt() {
    window.print();
  }

  // ==========================================================================
  // Copy to Clipboard & Share Helpers
  // ==========================================================================
  function generateSummaryText(forWhatsApp = false) {
    const calc = calculateGST();
    const sym = state.currencySymbol;
    const b = forWhatsApp ? '*' : '';

    let text = `${b}--- GST COMPUTATION SUMMARY ---${b}\n`;
    text += `Mode: ${state.mode === 'exclusive' ? 'GST Exclusive (Add)' : 'GST Inclusive (Remove)'}\n`;
    text += `Supply Type: ${state.supplyType === 'intra' ? 'Intra-State (Same State)' : 'Inter-State (Outside State)'}\n`;
    text += `GST Rate: ${calc.rate}%\n`;
    text += `--------------------------------\n`;
    text += `Net Base Amount: ${sym}${calc.netAmount.toFixed(2)}\n`;

    if (state.supplyType === 'intra') {
      text += `CGST (${calc.halfRate}%): ${sym}${calc.cgstAmount.toFixed(2)}\n`;
      text += `SGST (${calc.halfRate}%): ${sym}${calc.sgstAmount.toFixed(2)}\n`;
    } else {
      text += `IGST (${calc.rate}%): ${sym}${calc.igstAmount.toFixed(2)}\n`;
    }

    text += `Total GST Tax: ${sym}${calc.gstAmount.toFixed(2)}\n`;
    text += `--------------------------------\n`;
    text += `${b}Total Gross Amount: ${sym}${calc.totalGrossAmount.toFixed(2)}${b}\n`;
    text += `In Words: ${numberToWords(calc.totalGrossAmount)}\n`;
    text += `--------------------------------\n`;
    text += `Generated via GST Calculator Pro`;

    return text;
  }

  function copySummaryToClipboard() {
    const summary = generateSummaryText(false);
    navigator.clipboard.writeText(summary).then(() => {
      dom.copyBtnText.textContent = 'Copied!';
      showToast('Summary copied to clipboard!', 'success');
      setTimeout(() => {
        dom.copyBtnText.textContent = 'Copy Summary';
      }, 2500);
    }).catch(() => {
      showToast('Failed to copy to clipboard.', 'danger');
    });
  }

  function shareViaWhatsApp() {
    const text = encodeURIComponent(generateSummaryText(true));
    const waUrl = `https://api.whatsapp.com/send?text=${text}`;
    window.open(waUrl, '_blank');
  }

  function copyModalReceipt() {
    const summary = generateSummaryText(false);
    navigator.clipboard.writeText(summary).then(() => {
      showToast('Receipt details copied!', 'success');
    });
  }

  // ==========================================================================
  // Toast Notification System
  // ==========================================================================
  function showToast(message, type = 'info') {
    if (!dom.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    
    let iconSvg = '';
    if (type === 'success') {
      iconSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    } else if (type === 'danger') {
      iconSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ef4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
    } else {
      iconSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#6366f1" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
    }

    toast.innerHTML = `<span class="toast-icon">${iconSvg}</span> <span>${message}</span>`;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-leave');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 250);
    }, 3000);
  }

  // ==========================================================================
  // Event Handlers & State Setters
  // ==========================================================================
  function setCalculationMode(mode) {
    state.mode = mode;
    if (mode === 'exclusive') {
      dom.btnModeExclusive.classList.add('active');
      dom.btnModeExclusive.setAttribute('aria-selected', 'true');
      dom.btnModeInclusive.classList.remove('active');
      dom.btnModeInclusive.setAttribute('aria-selected', 'false');
    } else {
      dom.btnModeInclusive.classList.add('active');
      dom.btnModeInclusive.setAttribute('aria-selected', 'true');
      dom.btnModeExclusive.classList.remove('active');
      dom.btnModeExclusive.setAttribute('aria-selected', 'false');
    }
    updateUI();
  }

  function setSupplyType(type) {
    state.supplyType = type;
    if (type === 'intra') {
      dom.supplyIntra.checked = true;
    } else {
      dom.supplyInter.checked = true;
    }
    updateUI();
  }

  function setGSTRate(rate) {
    state.rate = parseFloat(rate);
    dom.selectedRatePill.textContent = `${state.rate}% GST`;

    // Highlight matching pill
    dom.ratePills.forEach(pill => {
      const pillRate = pill.getAttribute('data-rate');
      if (pillRate === String(rate)) {
        pill.classList.add('active');
      } else if (pillRate === 'custom' && ![0, 5, 12, 18, 28].includes(state.rate)) {
        pill.classList.add('active');
      } else {
        pill.classList.remove('active');
      }
    });

    // Toggle custom container
    if (![0, 5, 12, 18, 28].includes(state.rate)) {
      dom.customRateContainer.classList.remove('hidden');
      dom.customRateInput.value = state.rate;
    } else {
      dom.customRateContainer.classList.add('hidden');
    }

    updateUI();
  }

  function handleCurrencyChange() {
    const selectedOption = dom.currencySelect.options[dom.currencySelect.selectedIndex];
    state.currency = dom.currencySelect.value;
    state.currencySymbol = selectedOption.getAttribute('data-symbol') || '₹';

    dom.currencySymbolDisplay.textContent = state.currencySymbol;
    dom.amountPrefix.textContent = state.currencySymbol;
    dom.unitPricePrefix.textContent = state.currencySymbol;

    updateUI();
    renderHistoryTable();
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('gst_theme', state.theme);
  }

  function resetCalculator() {
    dom.amountInput.value = '10000';
    setCalculationMode('exclusive');
    setSupplyType('intra');
    setGSTRate(18);
    dom.unitPriceInput.value = '';
    dom.quantityInput.value = '1';
    dom.discountInput.value = '0';
    updateUI();
    showToast('Calculator reset to default parameters.', 'info');
  }

  function applyAdvancedItemCalculation() {
    const unitPrice = parseFloat(dom.unitPriceInput.value) || 0;
    const qty = parseFloat(dom.quantityInput.value) || 1;
    const discount = parseFloat(dom.discountInput.value) || 0;

    const subtotal = unitPrice * qty;
    const discountAmount = (subtotal * discount) / 100;
    const netBaseCalculated = Math.max(0, subtotal - discountAmount);

    dom.amountInput.value = netBaseCalculated.toFixed(2);
    updateUI();
    showToast(`Applied ${qty} × ${formatCurrency(unitPrice)} with ${discount}% discount.`, 'success');
  }

  // ==========================================================================
  // Initialization & Event Binding
  // ==========================================================================
  function initEvents() {
    // Mode toggles
    dom.btnModeExclusive.addEventListener('click', () => setCalculationMode('exclusive'));
    dom.btnModeInclusive.addEventListener('click', () => setCalculationMode('inclusive'));

    // Supply type radios
    dom.supplyIntra.addEventListener('change', () => setSupplyType('intra'));
    dom.supplyInter.addEventListener('change', () => setSupplyType('inter'));

    // Amount input typing
    dom.amountInput.addEventListener('input', updateUI);
    dom.btnClearAmount.addEventListener('click', () => {
      dom.amountInput.value = '';
      dom.amountInput.focus();
      updateUI();
    });

    // Quick presets
    dom.quickChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const addVal = chip.getAttribute('data-add');
        const setVal = chip.getAttribute('data-set');
        let current = parseFloat(dom.amountInput.value) || 0;

        if (addVal) {
          dom.amountInput.value = (current + parseFloat(addVal)).toFixed(0);
        } else if (setVal) {
          dom.amountInput.value = setVal;
        }
        updateUI();
      });
    });

    // Rate Pills
    dom.ratePills.forEach(pill => {
      pill.addEventListener('click', () => {
        const rateVal = pill.getAttribute('data-rate');
        if (rateVal === 'custom') {
          dom.customRateContainer.classList.toggle('hidden');
          if (!dom.customRateContainer.classList.contains('hidden')) {
            dom.customRateInput.focus();
          }
        } else {
          setGSTRate(parseFloat(rateVal));
        }
      });
    });

    // Custom Rate Apply
    dom.btnApplyCustom.addEventListener('click', () => {
      const val = parseFloat(dom.customRateInput.value);
      if (!isNaN(val) && val >= 0 && val <= 100) {
        setGSTRate(val);
      } else {
        showToast('Please enter a valid rate between 0% and 100%', 'danger');
      }
    });

    dom.customRateInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        dom.btnApplyCustom.click();
      }
    });

    // Advanced accordion toggle
    dom.advancedToggle.addEventListener('click', () => {
      const isExpanded = dom.advancedToggle.classList.toggle('expanded');
      dom.advancedToggle.setAttribute('aria-expanded', String(isExpanded));
      dom.advancedFields.classList.toggle('hidden', !isExpanded);
    });

    dom.btnSyncAmount.addEventListener('click', applyAdvancedItemCalculation);

    // Main action buttons
    dom.btnReset.addEventListener('click', resetCalculator);
    dom.btnSaveHistory.addEventListener('click', saveToHistory);
    dom.btnOpenReceipt.addEventListener('click', openReceiptModal);
    dom.btnCopySummary.addEventListener('click', copySummaryToClipboard);
    dom.btnCopyWA.addEventListener('click', shareViaWhatsApp);

    // Currency & Theme
    dom.currencySelect.addEventListener('change', handleCurrencyChange);
    dom.themeToggle.addEventListener('click', toggleTheme);

    // History controls
    dom.btnClearHistory.addEventListener('click', clearHistory);
    dom.btnExportCsv.addEventListener('click', exportCSV);

    // Modal controls
    dom.btnCloseModal.addEventListener('click', closeReceiptModal);
    dom.btnPrintReceipt.addEventListener('click', printReceipt);
    dom.btnModalCopy.addEventListener('click', copyModalReceipt);

    dom.receiptModal.addEventListener('click', (e) => {
      if (e.target === dom.receiptModal) {
        closeReceiptModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !dom.receiptModal.classList.contains('hidden')) {
        closeReceiptModal();
      }
    });
  }

  function initApp() {
    // 1. Set theme
    document.documentElement.setAttribute('data-theme', state.theme);

    // 2. Initialize events
    initEvents();

    // 3. Render initial calculations & history
    updateUI();
    renderHistoryTable();
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();

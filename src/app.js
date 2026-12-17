import {
  PRESETS,
  DEFAULT_FEES,
  REGION_FEES,
  calculateMargin,
  fmtCurrency,
  fmtPct,
} from './calculator.js';

/**
 * Paste your Gumroad, Lemon Squeezy, or Stripe Payment Link here ($19 Pro Vault).
 * Leave empty ('') during local testing to preview CSV export without redirect.
 */
const CHECKOUT_URL = 'https://tecmark1.gumroad.com/l/payoutpulse-pro';

const STORAGE_KEY = 'payoutpulse_saved_skus_v1';

const el = (id) => document.getElementById(id);

const inputs = {
  skuName: el('skuName'),
  listPrice: el('listPrice'),
  shippingCharged: el('shippingCharged'),
  discountPct: el('discountPct'),
  podBaseCost: el('podBaseCost'),
  podShippingCost: el('podShippingCost'),
  packagingCost: el('packagingCost'),
  adMode: el('adMode'),
  roas: el('roas'),
  fixedAdSpend: el('fixedAdSpend'),
  offsiteAdsPct: el('offsiteAdsPct'),
  returnRatePct: el('returnRatePct'),
  listingFee: el('listingFee'),
  transactionPct: el('transactionPct'),
  paymentPct: el('paymentPct'),
  paymentFixed: el('paymentFixed'),
  regulatoryPct: el('regulatoryPct'),
  targetMarginPct: el('targetMarginPct'),
  monthlyGoal: el('monthlyGoal'),
};

let savedSkus = loadSkus();
let lastResult = null;

function loadSkus() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistSkus() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSkus));
  } catch {
    // Ignore storage quota errors
  }
}

function readFormState() {
  return {
    skuName: inputs.skuName.value.trim() || 'Untitled SKU',
    listPrice: inputs.listPrice.value,
    shippingCharged: inputs.shippingCharged.value,
    discountPct: inputs.discountPct.value,
    podBaseCost: inputs.podBaseCost.value,
    podShippingCost: inputs.podShippingCost.value,
    packagingCost: inputs.packagingCost.value,
    adMode: inputs.adMode.value,
    roas: inputs.roas.value,
    fixedAdSpend: inputs.fixedAdSpend.value,
    offsiteAdsPct: inputs.offsiteAdsPct.value,
    returnRatePct: inputs.returnRatePct.value,
    listingFee: inputs.listingFee.value,
    transactionPct: inputs.transactionPct.value,
    paymentPct: inputs.paymentPct.value,
    paymentFixed: inputs.paymentFixed.value,
    regulatoryPct: inputs.regulatoryPct.value,
    targetMarginPct: inputs.targetMarginPct.value,
    monthlyGoal: inputs.monthlyGoal.value,
  };
}

function syncAdModeVisibility() {
  const mode = inputs.adMode.value;
  el('roasGroup').classList.toggle('hidden', mode !== 'roas');
  el('fixedAdGroup').classList.toggle('hidden', mode !== 'fixed');
}

function updateUI() {
  syncAdModeVisibility();
  const state = readFormState();
  const res = calculateMargin(state);
  lastResult = { ...res, skuName: state.skuName };

  // Discount badge
  el('discountPctBadge').textContent = `${res.discountPct}% off`;

  // Big KPI
  const netProfitEl = el('outNetProfit');
  netProfitEl.textContent = fmtCurrency(res.netProfit);
  netProfitEl.classList.remove('pos', 'neg');
  if (res.netProfit > 0) netProfitEl.classList.add('pos');
  if (res.netProfit < 0) netProfitEl.classList.add('neg');

  // Status Pill
  const badge = el('outStatusBadge');
  badge.textContent = res.statusLabel;
  badge.className = `status-pill status-${res.status}`;

  // Sub metrics
  el('outNetMargin').textContent = fmtPct(res.netMarginPct);
  el('outBreakEvenPrice').textContent = fmtCurrency(res.breakEvenItemPrice);
  el('outBreakEvenRoas').textContent =
    res.breakEvenRoas !== null ? `${res.breakEvenRoas.toFixed(2)}x` : 'N/A';

  // Advice Banner
  const advice = el('outAdvice');
  advice.className = 'advice-banner';
  if (res.grossRevenue === 0) {
    advice.textContent = 'Enter a listing price to simulate your Etsy unit economics.';
  } else if (res.netProfit < 0) {
    advice.classList.add('loss');
    const needed =
      res.breakEvenItemPrice !== null
        ? `Raise item price above ${fmtCurrency(res.breakEvenItemPrice)} (with ${fmtCurrency(res.shippingCharged)} shipping) just to break even.`
        : 'Your variable fees + ad spend exceed 100% of revenue. Lower ad spend or turn off Offsite Ads.';
    advice.textContent = `You lose ${fmtCurrency(Math.abs(res.netProfit))} per order. ${needed}`;
  } else if (res.netMarginPct < 15) {
    advice.classList.add('thin');
    const targetMsg =
      res.targetListPrice !== null
        ? `Price at ${fmtCurrency(res.targetListPrice)} to hit your ${res.targetMarginPct}% target margin.`
        : 'Consider bundling 2+ units to dilute fixed fees & shipping.';
    advice.textContent = `Margin is thin (${fmtPct(res.netMarginPct)}). A 15% sale or Offsite Ad could push this negative. ${targetMsg}`;
  } else {
    advice.classList.add('healthy');
    const targetMsg =
      res.targetListPrice !== null && res.listPrice < res.targetListPrice
        ? `To reach ${res.targetMarginPct}% margin, list at ${fmtCurrency(res.targetListPrice)}.`
        : `You have room to run a 10–15% Etsy sale or test paid ads.`;
    advice.textContent = `Strong unit economics (${fmtPct(res.netMarginPct)} net margin). ${targetMsg}`;
  }

  // Target price & Free Shipping equivalent hint
  el('outGross').textContent = fmtCurrency(res.grossRevenue);
  const hints = [];
  if (res.targetListPrice !== null) {
    hints.push(`${res.targetMarginPct}% margin: ${fmtCurrency(res.targetListPrice)}`);
  }
  if (res.freeShippingListPrice !== null) {
    hints.push(`Free-ship equiv: ${fmtCurrency(res.freeShippingListPrice)}`);
  }
  el('outTargetPriceHint').textContent = hints.join(' · ');

  // Monthly Goal & 2-Pack Bundle insights
  const goalEl = el('outGoalHint');
  if (res.ordersForGoal !== null) {
    goalEl.innerHTML = `Goal <strong>${fmtCurrency(res.monthlyGoal)}/mo</strong>: sell <strong>${res.ordersForGoal}</strong> orders/mo (~${res.ordersPerDayForGoal.toFixed(1)}/day)`;
  } else {
    goalEl.innerHTML = `Goal <strong>${fmtCurrency(res.monthlyGoal)}/mo</strong>: raise price above break-even first`;
  }

  const bundleEl = el('outBundleHint');
  if (res.grossRevenue > 0) {
    const diff = res.bundleNetProfit - res.netProfit * 2;
    const diffTag = diff > 0.05 ? ` (+${fmtCurrency(diff)} saved vs 2 single orders)` : '';
    bundleEl.innerHTML = `2-Pack Bundle: <strong>${fmtCurrency(res.bundleNetProfit)}</strong> net profit/order${diffTag}`;
  } else {
    bundleEl.textContent = '';
  }

  // Stacked Bar
  const denom = res.grossRevenue > 0 ? res.grossRevenue : 1;
  const pct = (v) => `${Math.max(0, Math.min(100, (v / denom) * 100)).toFixed(1)}%`;
  el('segCogs').style.width = pct(res.totalCogs);
  el('segFees').style.width = pct(res.totalEtsyFees);
  el('segAds').style.width = pct(res.adSpend);
  el('segReturns').style.width = pct(res.returnReserve);
  el('segProfit').style.width = pct(Math.max(0, res.netProfit));

  // Breakdown Table
  el('rowGross').textContent = fmtCurrency(res.grossRevenue);
  el('rowCogs').textContent = `-${fmtCurrency(res.totalCogs)}`;
  const baseFees = res.totalEtsyFees - res.offsiteAdsFee;
  el('rowBaseFees').textContent = `-${fmtCurrency(baseFees)}`;

  const offsiteWrap = el('rowOffsiteWrap');
  if (res.offsiteAdsFee > 0) {
    offsiteWrap.classList.remove('hidden');
    el('rowOffsite').textContent = `-${fmtCurrency(res.offsiteAdsFee)}`;
  } else {
    offsiteWrap.classList.add('hidden');
  }

  el('rowAds').textContent = `-${fmtCurrency(res.adSpend)}`;
  el('rowReturns').textContent = `-${fmtCurrency(res.returnReserve)}`;

  const rowProfit = el('rowProfit');
  rowProfit.textContent = fmtCurrency(res.netProfit);
  rowProfit.className = `num ${res.netProfit >= 0 ? 'pos' : 'neg'}`;
}

function applyPreset(key) {
  const preset = PRESETS[key];
  if (!preset) return;
  inputs.skuName.value = preset.name;
  inputs.listPrice.value = preset.listPrice.toFixed(2);
  inputs.discountPct.value = preset.discountPct;
  inputs.shippingCharged.value = preset.shippingCharged.toFixed(2);
  inputs.podBaseCost.value = preset.podBaseCost.toFixed(2);
  inputs.podShippingCost.value = preset.podShippingCost.toFixed(2);
  inputs.packagingCost.value = preset.packagingCost.toFixed(2);
  inputs.adMode.value = preset.adMode;
  inputs.roas.value = preset.roas;
  inputs.fixedAdSpend.value = preset.fixedAdSpend.toFixed(2);
  inputs.returnRatePct.value = preset.returnRatePct;
  inputs.offsiteAdsPct.value = String(preset.offsiteAdsPct);

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === key);
  });

  updateUI();
}

function renderSkuTable() {
  const section = el('skuSection');
  const tbody = el('skuTableBody');
  if (!savedSkus.length) {
    section.classList.add('hidden');
    tbody.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');

  tbody.innerHTML = savedSkus
    .map(
      (sku, idx) => `
    <tr>
      <td><strong>${escapeHtml(sku.skuName)}</strong></td>
      <td class="num">${fmtCurrency(sku.grossRevenue)}</td>
      <td class="num">${fmtCurrency(sku.totalCogs)}</td>
      <td class="num">${fmtCurrency(sku.totalEtsyFees)}</td>
      <td class="num">${fmtCurrency(sku.adSpend)}</td>
      <td class="num ${sku.netProfit >= 0 ? 'pos' : 'neg'}"><strong>${fmtCurrency(sku.netProfit)}</strong></td>
      <td class="num">${fmtPct(sku.netMarginPct)}</td>
      <td class="num">${fmtCurrency(sku.breakEvenItemPrice)}</td>
      <td class="num">
        <button type="button" class="link-btn" data-remove-sku="${idx}">Remove</button>
      </td>
    </tr>
  `
    )
    .join('');
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function exportCsv() {
  if (CHECKOUT_URL) {
    window.open(CHECKOUT_URL, '_blank', 'noopener');
    return;
  }
  if (!savedSkus.length) {
    alert('Save at least one SKU to the comparison table before exporting.');
    return;
  }
  const headers = [
    'SKU Name',
    'List Price',
    'Discount %',
    'Shipping Charged',
    'Gross Revenue',
    'Total COGS',
    'Total Etsy Fees',
    'Ad Spend',
    'Return Reserve',
    'Net Profit',
    'Net Margin %',
    'Break-Even Item Price',
    'Break-Even ROAS',
  ];
  const rows = savedSkus.map((s) => [
    `"${String(s.skuName).replaceAll('"', '""')}"`,
    s.listPrice.toFixed(2),
    s.discountPct,
    s.shippingCharged.toFixed(2),
    s.grossRevenue.toFixed(2),
    s.totalCogs.toFixed(2),
    s.totalEtsyFees.toFixed(2),
    s.adSpend.toFixed(2),
    s.returnReserve.toFixed(2),
    s.netProfit.toFixed(2),
    s.netMarginPct.toFixed(1),
    s.breakEvenItemPrice !== null ? s.breakEvenItemPrice.toFixed(2) : '',
    s.breakEvenRoas !== null ? s.breakEvenRoas.toFixed(2) : '',
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'payoutpulse-sku-profit-report.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// Event Bindings
Object.values(inputs).forEach((input) => {
  input.addEventListener('input', updateUI);
  input.addEventListener('change', updateUI);
});

document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
});

document.querySelectorAll('[data-discount]').forEach((btn) => {
  btn.addEventListener('click', () => {
    inputs.discountPct.value = btn.dataset.discount;
    updateUI();
  });
});

el('btnFreeShipping').addEventListener('click', () => {
  inputs.shippingCharged.value = '0.00';
  updateUI();
});

el('shopRegion').addEventListener('change', (e) => {
  const region = REGION_FEES[e.target.value];
  if (!region) return;
  inputs.paymentPct.value = region.paymentPct;
  inputs.paymentFixed.value = region.paymentFixed.toFixed(2);
  inputs.regulatoryPct.value = region.regulatoryPct;
  updateUI();
});

[inputs.paymentPct, inputs.paymentFixed, inputs.regulatoryPct].forEach((inp) => {
  inp.addEventListener('input', () => {
    el('shopRegion').value = 'custom';
  });
});

el('btnReset').addEventListener('click', () => {
  el('shopRegion').value = 'us';
  inputs.monthlyGoal.value = 1000;
  inputs.listingFee.value = DEFAULT_FEES.listingFee.toFixed(2);
  inputs.transactionPct.value = DEFAULT_FEES.transactionPct;
  inputs.paymentPct.value = DEFAULT_FEES.paymentPct;
  inputs.paymentFixed.value = DEFAULT_FEES.paymentFixed.toFixed(2);
  inputs.regulatoryPct.value = DEFAULT_FEES.regulatoryPct;
  inputs.targetMarginPct.value = 25;
  applyPreset('tee');
});

el('btnPrint').addEventListener('click', () => window.print());

el('btnCopySummary').addEventListener('click', async () => {
  if (!lastResult) return;
  const text = [
    `PayoutPulse Profit Summary — ${lastResult.skuName}`,
    `Buyer Pays: ${fmtCurrency(lastResult.grossRevenue)} (Price ${fmtCurrency(lastResult.effectiveItemPrice)} + Shipping ${fmtCurrency(lastResult.shippingCharged)})`,
    `COGS & Shipping: -${fmtCurrency(lastResult.totalCogs)}`,
    `Etsy Fees: -${fmtCurrency(lastResult.totalEtsyFees)}`,
    `Ad Spend: -${fmtCurrency(lastResult.adSpend)}`,
    `Return Reserve: -${fmtCurrency(lastResult.returnReserve)}`,
    `Net Profit: ${fmtCurrency(lastResult.netProfit)} (${fmtPct(lastResult.netMarginPct)})`,
    `Break-Even Price: ${fmtCurrency(lastResult.breakEvenItemPrice)}`,
  ].join('\n');

  try {
    await navigator.clipboard.writeText(text);
    el('btnCopySummary').textContent = 'Copied!';
    setTimeout(() => {
      el('btnCopySummary').textContent = 'Copy Summary';
    }, 1500);
  } catch {
    alert(text);
  }
});

el('btnSaveSku').addEventListener('click', () => {
  if (!lastResult) return;
  savedSkus.unshift(lastResult);
  if (savedSkus.length > 50) savedSkus.pop();
  persistSkus();
  renderSkuTable();
});

el('skuTableBody').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-remove-sku]');
  if (!btn) return;
  const idx = Number(btn.dataset.removeSku);
  savedSkus.splice(idx, 1);
  persistSkus();
  renderSkuTable();
});

el('btnClearSkus').addEventListener('click', () => {
  savedSkus = [];
  persistSkus();
  renderSkuTable();
});

el('btnExportCsv').addEventListener('click', exportCsv);

// Configure Checkout CTA if CHECKOUT_URL is set
if (CHECKOUT_URL) {
  const checkoutBtn = el('checkoutBtn');
  checkoutBtn.href = CHECKOUT_URL;
  checkoutBtn.target = '_blank';
  checkoutBtn.rel = 'noopener';
}

// Initial render
updateUI();
renderSkuTable();

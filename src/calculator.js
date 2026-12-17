/**
 * PayoutPulse — Etsy & Print-on-Demand Profit Calculation Engine
 * Pure, deterministic ES module with zero external dependencies.
 */

export const PRESETS = {
  tee: {
    name: 'POD Unisex Tee (Printify / Bella+Canvas 3001)',
    listPrice: 28.0,
    discountPct: 0,
    shippingCharged: 4.99,
    podBaseCost: 10.5,
    podShippingCost: 4.75,
    packagingCost: 0,
    adMode: 'roas',
    roas: 3.0,
    fixedAdSpend: 0,
    returnRatePct: 3.0,
    offsiteAdsPct: 0,
  },
  hoodie: {
    name: 'POD Heavyweight Hoodie (Gildan 18500)',
    listPrice: 48.0,
    discountPct: 0,
    shippingCharged: 6.99,
    podBaseCost: 21.5,
    podShippingCost: 6.99,
    packagingCost: 0,
    adMode: 'roas',
    roas: 3.2,
    fixedAdSpend: 0,
    returnRatePct: 3.5,
    offsiteAdsPct: 0,
  },
  mug: {
    name: 'POD 11oz Ceramic Mug',
    listPrice: 18.99,
    discountPct: 0,
    shippingCharged: 5.49,
    podBaseCost: 5.4,
    podShippingCost: 5.49,
    packagingCost: 0,
    adMode: 'organic',
    roas: 3.0,
    fixedAdSpend: 0,
    returnRatePct: 4.0,
    offsiteAdsPct: 0,
  },
  digital: {
    name: 'Digital Download / Printable Template',
    listPrice: 9.0,
    discountPct: 0,
    shippingCharged: 0,
    podBaseCost: 0,
    podShippingCost: 0,
    packagingCost: 0,
    adMode: 'organic',
    roas: 4.0,
    fixedAdSpend: 0,
    returnRatePct: 1.0,
    offsiteAdsPct: 0,
  },
};

export const DEFAULT_FEES = {
  listingFee: 0.2,
  transactionPct: 6.5,
  paymentPct: 3.0,
  paymentFixed: 0.25,
  regulatoryPct: 0.0,
};

export const REGION_FEES = {
  us: { label: 'United States (3% + $0.25)', paymentPct: 3.0, paymentFixed: 0.25, regulatoryPct: 0.0 },
  uk: { label: 'United Kingdom (4% + £0.20 + 0.32%)', paymentPct: 4.0, paymentFixed: 0.2, regulatoryPct: 0.32 },
  ca: { label: 'Canada (3% + $0.25)', paymentPct: 3.0, paymentFixed: 0.25, regulatoryPct: 0.0 },
  au: { label: 'Australia (3% + $0.25)', paymentPct: 3.0, paymentFixed: 0.25, regulatoryPct: 0.0 },
  eu: { label: 'European Union (4% + €0.30 + 0.4%)', paymentPct: 4.0, paymentFixed: 0.3, regulatoryPct: 0.4 },
};

function num(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/**
 * Calculate full unit economics, break-even price, break-even ROAS,
 * and target-margin pricing for an Etsy / POD product.
 */
export function calculateMargin(input) {
  const listPrice = num(input.listPrice);
  const discountPct = Math.min(99, num(input.discountPct));
  const effectiveItemPrice = listPrice * (1 - discountPct / 100);
  const shippingCharged = num(input.shippingCharged);
  const grossRevenue = effectiveItemPrice + shippingCharged;

  const podBaseCost = num(input.podBaseCost);
  const podShippingCost = num(input.podShippingCost);
  const packagingCost = num(input.packagingCost);
  const totalCogs = podBaseCost + podShippingCost + packagingCost;

  const listingFee = num(input.listingFee, DEFAULT_FEES.listingFee);
  const transactionPct = num(input.transactionPct, DEFAULT_FEES.transactionPct);
  const paymentPct = num(input.paymentPct, DEFAULT_FEES.paymentPct);
  const paymentFixed = num(input.paymentFixed, DEFAULT_FEES.paymentFixed);
  const offsiteAdsPct = num(input.offsiteAdsPct, 0);
  const regulatoryPct = num(input.regulatoryPct, 0);

  const returnRatePct = Math.min(95, num(input.returnRatePct));
  const returnRate = returnRatePct / 100;

  // Etsy fees on a non-refunded order
  const transactionFee = grossRevenue * (transactionPct / 100);
  const paymentFee = grossRevenue * (paymentPct / 100) + (grossRevenue > 0 ? paymentFixed : 0);
  // Etsy caps Offsite Ads fee at $100 per order
  const offsiteAdsFee = Math.min(100, grossRevenue * (offsiteAdsPct / 100));
  const regulatoryFee = grossRevenue * (regulatoryPct / 100);

  const variableFeeRate =
    (transactionPct + paymentPct + offsiteAdsPct + regulatoryPct) / 100;

  // Ad spend
  const adMode = input.adMode || 'organic';
  let adSpend = 0;
  let adRate = 0;
  let fixedAdSpend = 0;

  if (adMode === 'roas') {
    const roas = num(input.roas);
    if (roas > 0) {
      adRate = 1 / roas;
      adSpend = grossRevenue * adRate;
    }
  } else if (adMode === 'fixed') {
    fixedAdSpend = num(input.fixedAdSpend);
    adSpend = fixedAdSpend;
  }

  // Expected revenue after return/refund rate (Etsy refunds variable fees on full refunds, not listing fee)
  const netGrossAfterReturns = grossRevenue * (1 - returnRate);
  const returnReserve = grossRevenue * returnRate;

  const expectedVariableFees =
    (transactionFee + offsiteAdsFee + regulatoryFee + (grossRevenue > 0 ? grossRevenue * (paymentPct / 100) : 0)) *
    (1 - returnRate);
  const expectedPaymentFixed = (grossRevenue > 0 ? paymentFixed : 0) * (1 - returnRate);
  const totalEtsyFees = listingFee + expectedVariableFees + expectedPaymentFixed;

  const netProfit =
    grossRevenue -
    returnReserve -
    totalEtsyFees -
    totalCogs -
    adSpend;

  const netMarginPct = grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0;
  const roiOnCogsPct = totalCogs > 0 ? (netProfit / totalCogs) * 100 : 0;

  // Algebraic Break-Even & Target Margin calculations
  const fixedCosts =
    listingFee +
    totalCogs +
    fixedAdSpend +
    (grossRevenue > 0 ? paymentFixed * (1 - returnRate) : paymentFixed * (1 - returnRate));

  const contributionRate = (1 - returnRate) * (1 - variableFeeRate) - adRate;

  let breakEvenItemPrice = null;
  if (contributionRate > 0) {
    const breakEvenGross = fixedCosts / contributionRate;
    breakEvenItemPrice = Math.max(0, breakEvenGross - shippingCharged);
  }

  const targetMarginPct = Math.min(85, num(input.targetMarginPct, 25));
  const targetMarginRate = targetMarginPct / 100;
  let targetListPrice = null;
  const targetDenom = contributionRate - targetMarginRate;
  if (targetDenom > 0) {
    const targetGross = fixedCosts / targetDenom;
    const targetEffectiveItem = Math.max(0, targetGross - shippingCharged);
    targetListPrice =
      discountPct < 99 ? targetEffectiveItem / (1 - discountPct / 100) : null;
  }

  // Break-even ROAS (profit before ads)
  const profitBeforeAds =
    grossRevenue * (1 - returnRate) * (1 - variableFeeRate) -
    (grossRevenue > 0 ? paymentFixed * (1 - returnRate) : 0) -
    listingFee -
    totalCogs;

  const breakEvenRoas =
    profitBeforeAds > 0 && grossRevenue > 0
      ? grossRevenue / profitBeforeAds
      : null;

  // Equivalent item price if offering Free Shipping ($0 buyer shipping) for same net profit
  const freeShippingListPrice =
    shippingCharged > 0 && discountPct < 99
      ? (effectiveItemPrice + shippingCharged) / (1 - discountPct / 100)
      : null;

  // Monthly income goal calculation
  const monthlyGoal = num(input.monthlyGoal, 1000);
  const ordersForGoal = netProfit > 0 ? Math.ceil(monthlyGoal / netProfit) : null;
  const ordersPerDayForGoal = ordersForGoal !== null ? ordersForGoal / 30 : null;

  // 2-Pack Bundle comparison (2x item price, 1x listing & fixed fee, ~40% extra POD shipping)
  const bundleGross = effectiveItemPrice * 2 + shippingCharged;
  const bundleCogs = podBaseCost * 2 + podShippingCost * 1.4 + packagingCost;
  const bundleAdSpend =
    adMode === 'roas' && num(input.roas) > 0
      ? bundleGross / num(input.roas)
      : adMode === 'fixed'
        ? fixedAdSpend
        : 0;
  const bundleNetProfit =
    bundleGross * (1 - returnRate) * (1 - variableFeeRate) -
    (bundleGross > 0 ? paymentFixed * (1 - returnRate) : 0) -
    listingFee -
    bundleCogs -
    bundleAdSpend;

  // Health status
  let status = 'healthy';
  let statusLabel = 'Healthy Margin';
  if (grossRevenue === 0) {
    status = 'neutral';
    statusLabel = 'Enter a Price';
  } else if (netProfit < 0) {
    status = 'loss';
    statusLabel = 'Losing Money';
  } else if (netMarginPct < 15) {
    status = 'thin';
    statusLabel = 'Thin Margin (<15%)';
  } else if (netMarginPct < 25) {
    status = 'ok';
    statusLabel = 'Moderate (15–25%)';
  }

  return {
    listPrice,
    discountPct,
    effectiveItemPrice,
    shippingCharged,
    grossRevenue,
    podBaseCost,
    podShippingCost,
    packagingCost,
    totalCogs,
    listingFee,
    transactionFee: transactionFee * (1 - returnRate),
    paymentFee: (grossRevenue * (paymentPct / 100) + (grossRevenue > 0 ? paymentFixed : 0)) * (1 - returnRate),
    offsiteAdsFee: offsiteAdsFee * (1 - returnRate),
    regulatoryFee: regulatoryFee * (1 - returnRate),
    totalEtsyFees,
    adSpend,
    returnReserve,
    netProfit,
    netMarginPct,
    roiOnCogsPct,
    breakEvenItemPrice,
    breakEvenRoas,
    targetMarginPct,
    targetListPrice,
    freeShippingListPrice,
    monthlyGoal,
    ordersForGoal,
    ordersPerDayForGoal,
    bundleNetProfit,
    profitBeforeAds,
    status,
    statusLabel,
  };
}

/**
 * Format currency safely.
 */
export function fmtCurrency(amount) {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—';
  }
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${Math.abs(amount).toFixed(2)}`;
}

/**
 * Format percentage safely.
 */
export function fmtPct(val) {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return '—';
  }
  return `${val.toFixed(1)}%`;
}

const dayInMs = 86400000;
const analyticsDay = value => Date.parse(value + 'T00:00:00Z');
const analyticsDate = value => new Date(value).toISOString().slice(0, 10);
const rfmDefaults = { method:'fixed', percentiles:[20,40,60,80], riskDays:90, lostDays:180, recency:[30,60,90,180], frequency:[2,3,6,10], monetary:[15000000,45000000,120000000,250000000] };
const validSale = row => !row.status || ['confirmed','completed'].includes(row.status);
const rowValue = row => row.qty * row.price;

function calculateRfm(items, period, config) {
  const result = new Map();
  for (const row of items) {
    if (!validSale(row) || row.date > period.asOf) continue;
    let item = result.get(row.customer);
    if (!item) {
      item = { code:row.customer, last:row.date, orders:new Set(), m:0 };
      result.set(row.customer, item);
    }
    if (row.date > item.last) item.last = row.date;
    if (row.date >= period.start && row.date <= period.end) {
      item.orders.add(row.order);
      item.m += rowValue(row);
    }
  }
  const rows = [...result.values()].map(item => ({
    code:item.code, last:item.last, m:item.m, f:item.orders.size,
    r:Math.floor((analyticsDay(period.asOf) - analyticsDay(item.last)) / dayInMs)
  }));

  function quantileThresholds(key, direction) {
    const sorted = rows.map(row => row[key] * direction).sort((a,b) => a-b);
    return config.percentiles.map(p => sorted[Math.max(0, Math.ceil(sorted.length * p / 100) - 1)]);
  }
  const useQuantiles = config.method === 'quantile';
  const thresholds = useQuantiles ? {
    r:quantileThresholds('r', -1), f:quantileThresholds('f', 1), m:quantileThresholds('m', 1)
  } : null;
  const quantileScore = (value, minimums) => 1 + minimums.filter(threshold => value > threshold).length;
  for (const row of rows) {
    row.rScore = useQuantiles ? quantileScore(-row.r, thresholds.r) : 5 - config.recency.filter(t => row.r > t).length;
    row.fScore = useQuantiles ? quantileScore(row.f, thresholds.f) : 1 + config.frequency.filter(t => row.f >= t).length;
    row.mScore = useQuantiles ? quantileScore(row.m, thresholds.m) : 1 + config.monetary.filter(t => row.m >= t).length;
    row.score = '' + row.rScore + row.fScore + row.mScore;
    row.segment = row.r > config.lostDays ? 'lost' : row.r > config.riskDays ? 'risk' :
      row.rScore >= 4 && row.fScore >= 4 && row.mScore >= 4 && row.f >= 5 ? 'champion' :
      row.f >= 5 ? 'loyal' : row.f === 1 && row.r <= 45 ? 'new' : 'growing';
  }
  return rows.sort((a,b) => b.m-a.m || a.r-b.r || a.code.localeCompare(b.code));
}

const churnRiskDefaults = { highRatio:2, mediumRatio:1.3, minPurchaseDates:3, revenueWindowDays:364, signalWindowDays:180 };
function median(values) {
  const sorted = [...values].sort((a,b) => a-b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid-1] + sorted[mid]) / 2;
}

// Rule-based churn risk: cycle = median gap (days) between distinct purchase dates; ratio = days since last purchase / cycle.
// Needs >=3 distinct purchase dates to estimate a cycle; otherwise flagged 'insufficient' rather than guessed.
function calculateChurnRisk(items, asOf, config = churnRiskDefaults) {
  const asOfMs = analyticsDay(asOf);
  const revenueStart = analyticsDate(asOfMs - config.revenueWindowDays * dayInMs);
  const signalRecentStart = analyticsDate(asOfMs - config.signalWindowDays * dayInMs);
  const signalPriorStart = analyticsDate(asOfMs - 2 * config.signalWindowDays * dayInMs);
  const grouped = new Map();
  for (const row of items) {
    if (!validSale(row) || row.date > asOf) continue;
    let item = grouped.get(row.customer);
    if (!item) {
      item = { code:row.customer, dates:new Set(), orders:new Map(), recentRevenue:0,
        signalRecentOrders:new Set(), signalPriorOrders:new Set(), signalRecentValue:0, signalPriorValue:0 };
      grouped.set(row.customer, item);
    }
    item.dates.add(row.date);
    const order = item.orders.get(row.order) ?? { date:row.date, total:0 };
    order.total += rowValue(row);
    item.orders.set(row.order, order);
    if (row.date >= revenueStart) item.recentRevenue += rowValue(row);
    if (row.date >= signalRecentStart) { item.signalRecentOrders.add(row.order); item.signalRecentValue += rowValue(row); }
    else if (row.date >= signalPriorStart) { item.signalPriorOrders.add(row.order); item.signalPriorValue += rowValue(row); }
  }
  const result = [];
  for (const item of grouped.values()) {
    const dates = [...item.dates].sort();
    const last = dates[dates.length - 1];
    const first = dates[0];
    const daysSince = Math.floor((asOfMs - analyticsDay(last)) / dayInMs);
    const gaps = [];
    for (let i = 1; i < dates.length; i++) gaps.push(Math.floor((analyticsDay(dates[i]) - analyticsDay(dates[i-1])) / dayInMs));
    const insufficientCycle = dates.length < config.minPurchaseDates;
    const cycle = insufficientCycle ? null : median(gaps);
    const ratio = cycle ? daysSince / cycle : null;
    const riskLevel = insufficientCycle ? 'insufficient' : ratio >= config.highRatio ? 'high' : ratio >= config.mediumRatio ? 'medium' : 'low';
    const signalEligible = first <= signalPriorStart;
    result.push({
      code:item.code, last, daysSince, purchaseDates:dates.length, cycle, ratio, riskLevel, recentRevenue:item.recentRevenue,
      signalEligible,
      orderDecline:signalEligible ? item.signalRecentOrders.size < item.signalPriorOrders.size : null,
      valueDecline:signalEligible ? item.signalRecentValue < item.signalPriorValue : null,
      orders:[...item.orders.values()].sort((a,b) => a.date.localeCompare(b.date))
    });
  }
  return result.sort((a,b) => a.code.localeCompare(b.code));
}

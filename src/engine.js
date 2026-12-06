const DAY = 86_400_000;

export function normalizeTransactions(rows) {
  return rows.map((row) => {
    const date = new Date(row.date);
    return {
      ...row,
      date,
      weekday: date.getDay(),
      hour: date.getHours(),
      key: row.subcategory || row.category,
    };
  });
}

export function buildPreferenceProfile(rows) {
  const normalized = normalizeTransactions(rows);
  const groups = new Map();

  normalized.forEach((item) => {
    const current = groups.get(item.key) || { key: item.key, count: 0, total: 0, satisfaction: 0, latest: 0, weekdays: {} };
    current.count += 1;
    current.total += item.amount;
    current.satisfaction += item.satisfaction;
    current.latest = Math.max(current.latest, item.date.getTime());
    current.weekdays[item.weekday] = (current.weekdays[item.weekday] || 0) + 1;
    groups.set(item.key, current);
  });

  const maxCount = Math.max(...[...groups.values()].map((group) => group.count));
  return [...groups.values()]
    .map((group) => ({
      ...group,
      averageSpend: Math.round(group.total / group.count),
      averageSatisfaction: group.satisfaction / group.count,
      preference: Math.round((group.count / maxCount) * 65 + (group.satisfaction / group.count / 5) * 35),
    }))
    .sort((a, b) => b.preference - a.preference);
}

export function predictDemand(rows) {
  const normalized = normalizeTransactions(rows);
  const rules = [
    { key: "카페", label: "모닝 커피", weekday: 1, time: "월요일 오전 8시", base: 88 },
    { key: "라멘", label: "금요일 라멘", weekday: 5, time: "금요일 오후 7시", base: 94 },
    { key: "영화", label: "주말 영화", weekday: 6, time: "토요일 오후", base: 76 },
  ];

  return rules.map((rule) => {
    const matches = normalized.filter((item) => item.key === rule.key || item.category === rule.key);
    const weekdayHits = matches.filter((item) => item.weekday === rule.weekday).length;
    const consistency = matches.length ? weekdayHits / matches.length : 0;
    const confidence = Math.min(98, Math.round(rule.base * 0.65 + consistency * 35));
    return { ...rule, confidence, evidence: matches.length };
  }).sort((a, b) => b.confidence - a.confidence);
}

export function validateOffer(offer, expectedSpend = 13000) {
  const failures = [];
  if (expectedSpend < offer.minSpend) failures.push("최소 결제 금액 미달");
  if (offer.distanceKm > 3) failures.push("이용 반경 초과");
  return { eligible: failures.length === 0, failures };
}

export function rankOffers(rows, candidates) {
  const preferences = buildPreferenceProfile(rows);
  const demand = predictDemand(rows);
  const preferenceMap = new Map(preferences.map((item) => [item.key, item.preference]));
  const demandMap = new Map(demand.map((item) => [item.key, item.confidence]));

  return candidates.map((offer) => {
    const key = offer.subcategory || offer.category;
    const validation = validateOffer(offer);
    const preference = preferenceMap.get(key) || preferenceMap.get(offer.category) || 52;
    const demandScore = demandMap.get(key) || demandMap.get(offer.category) || 50;
    const savingScore = Math.min(100, offer.discount / 50);
    const distanceScore = Math.max(0, 100 - offer.distanceKm * 22);
    const score = validation.eligible
      ? Math.round(preference * 0.34 + demandScore * 0.34 + savingScore * 0.22 + distanceScore * 0.1)
      : 0;
    return { ...offer, score, validation, preference, demandScore };
  }).filter((offer) => offer.validation.eligible).sort((a, b) => b.score - a.score);
}


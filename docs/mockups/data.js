/* Sample data for the mockups. Same shape the spec describes: 25 deals, 15 open, 3 late. */
(function () {
  const TODAY = new Date(2026, 11, 22);
  const day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const daysBetween = (a, b) => Math.round((b - a) / 86400000);

  const STAGES = [
    { key: 'new', name: 'New', prob: 5, bg: '#CDD8DB', fg: '#073B4C' },
    { key: 'qualified', name: 'Qualified', prob: 20, bg: '#118AB2', fg: '#FFFFFF' },
    { key: 'proposal', name: 'Proposal', prob: 45, bg: '#FFC145', fg: '#073B4C' },
    { key: 'negotiation', name: 'Negotiation', prob: 70, bg: '#F78C6B', fg: '#073B4C' },
    { key: 'won', name: 'Won', prob: 100, bg: '#06D6A0', fg: '#073B4C' },
    { key: 'lost', name: 'Lost', prob: 0, bg: '#073B4C', fg: '#FFFFFF' },
  ];

  const RAW = {
    new: [
      ['Fleet tracking pilot', 'Northwind Logistics', 18000, '2027-02-12'],
      ['Analytics add-on', 'Brightwave Software', 12500, '2027-01-29'],
      ['Clinic booking system', 'Cedar Health Group', 34000, '2027-03-05'],
      ['Line monitoring sensors', 'Atlas Manufacturing', 22000, '2027-02-26'],
    ],
    qualified: [
      ['Store loyalty program', 'Lumen Retail', 28000, '2027-02-05'],
      ['Portfolio reporting', 'Summit Capital', 45000, '2027-01-22'],
      ['Solar monitoring', 'Evergreen Energy', 60000, '2027-03-12'],
      ['Staff training portal', 'Pioneer Academy', 15000, '2026-12-12'],
    ],
    proposal: [
      ['Warehouse routing', 'Northwind Logistics', 52000, '2027-01-15'],
      ['Platform license', 'Brightwave Software', 76000, '2027-01-08'],
      ['Patient intake forms', 'Cedar Health Group', 38000, '2026-12-09'],
      ['Quality dashboard', 'Atlas Manufacturing', 41000, '2027-01-29'],
    ],
    negotiation: [
      ['Point of sale refresh', 'Lumen Retail', 64000, '2026-12-18'],
      ['Risk reporting suite', 'Summit Capital', 88000, '2026-12-31'],
      ['Grid analytics', 'Evergreen Energy', 72000, '2027-01-14'],
    ],
    won: [
      ['Reporting suite', 'Summit Capital', 36000, '2026-12-04'],
      ['Checkout upgrade', 'Lumen Retail', 27500, '2026-11-14'],
      ['Plant sensors', 'Atlas Manufacturing', 42000, '2026-10-21'],
      ['Telehealth portal', 'Cedar Health Group', 18000, '2026-09-27'],
      ['Dashboard rollout', 'Brightwave Software', 31000, '2026-09-09'],
      ['Logistics API', 'Northwind Logistics', 24000, '2026-07-18'],
    ],
    lost: [
      ['Inventory sync', 'Lumen Retail', 47000, '2026-12-01'],
      ['Learning platform', 'Pioneer Academy', 33000, '2026-10-30'],
      ['Energy audit', 'Evergreen Energy', 21000, '2026-09-15'],
      ['Mobile app', 'Brightwave Software', 19500, '2026-08-12'],
    ],
  };

  const deals = [];
  STAGES.forEach((s) => {
    RAW[s.key].forEach(([name, org, value, close]) => {
      const closeDate = day(close);
      const open = s.key !== 'won' && s.key !== 'lost';
      deals.push({
        name, org, value, stage: s.key, prob: s.prob, closeDate,
        late: open && closeDate < TODAY,
        expected: Math.round((value * s.prob) / 100),
      });
    });
  });

  const byStage = {};
  STAGES.forEach((s) => {
    const list = deals.filter((d) => d.stage === s.key);
    byStage[s.key] = {
      deals: list,
      count: list.length,
      value: list.reduce((n, d) => n + d.value, 0),
      expected: list.reduce((n, d) => n + d.expected, 0),
    };
  });

  const open = deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost');
  const openValue = open.reduce((n, d) => n + d.value, 0);
  const openExpected = open.reduce((n, d) => n + d.expected, 0);

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const m = new Date(TODAY.getFullYear(), TODAY.getMonth() - i, 1);
    const won = deals.filter((d) => d.stage === 'won' && d.closeDate.getFullYear() === m.getFullYear() && d.closeDate.getMonth() === m.getMonth());
    months.push({
      label: m.toLocaleDateString('en-US', { month: 'short' }),
      revenue: won.reduce((n, d) => n + d.value, 0),
      won: won.length,
    });
  }
  const wonThisMonth = months[months.length - 1];

  const order = ['new', 'qualified', 'proposal', 'negotiation', 'won'];
  const funnel = order.map((k, i) => ({
    key: k,
    value: order.slice(i).reduce((n, kk) => n + byStage[kk].value, 0),
  }));

  const followUps = [
    ['Send revised quote', 'Patient intake forms', '2026-12-15'],
    ['Call Mia Chen about renewal', 'Cedar Health Group', '2026-12-18'],
    ['Confirm demo date', 'Staff training portal', '2026-12-19'],
    ['Email contract draft', 'Risk reporting suite', '2026-12-22'],
    ['Call Tom Alvarez', 'Grid analytics', '2026-12-23'],
    ['Check in with Priya Nair', 'Lumen Retail', '2026-12-29'],
    ['Send pricing', 'Solar monitoring', '2027-01-02'],
    ['Book site visit', 'Platform license', '2027-01-05'],
  ].map(([text, who, due]) => {
    const dueDate = day(due);
    const diff = daysBetween(TODAY, dueDate);
    let label;
    if (diff < 0) label = `${-diff} days overdue`;
    else if (diff === 0) label = 'Due today';
    else if (diff === 1) label = 'Tomorrow';
    else label = dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return { text, who, dueDate, overdue: diff < 0, label };
  });

  const activity = [
    ['call', 'Agreed terms on support hours', 'Risk reporting suite', 'Today, 9:40 am'],
    ['stage', 'Moved from Proposal to Negotiation', 'Grid analytics', 'Yesterday, 4:15 pm'],
    ['email', 'Sent security questionnaire', 'Platform license', 'Sat, 11:05 am'],
    ['note', 'Interested in a second site', 'Mia Chen', 'Fri, 2:30 pm'],
    ['stage', 'Moved from Qualified to Proposal', 'Warehouse routing', 'Thu, 10:00 am'],
    ['call', 'Walked through pricing tiers', 'Priya Nair', 'Wed, 3:45 pm'],
    ['stage', 'Moved from Negotiation to Won', 'Reporting suite', 'Dec 4, 1:10 pm'],
    ['email', 'Asked for two references', 'Quality dashboard', 'Dec 3, 9:20 am'],
    ['note', 'Budget approved for next quarter', 'Tom Alvarez', 'Dec 2, 4:00 pm'],
    ['stage', 'Moved from Negotiation to Lost', 'Inventory sync', 'Dec 1, 11:30 am'],
  ].map(([type, text, who, when]) => ({ type, text, who, when }));

  const usd = (n) => '$' + n.toLocaleString('en-US') + ' USD';
  const usdK = (n) => {
    if (n === 0) return '$0';
    const k = n / 1000;
    return '$' + (Number.isInteger(k) ? k : k.toFixed(1)) + 'K';
  };
  const shortDate = (dt) => dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const stageOf = (key) => STAGES.find((s) => s.key === key);
  const stageChip = (key) => {
    const s = stageOf(key);
    return `<span class="chip${s.fg === '#FFFFFF' ? ' white' : ''}" style="background:${s.bg};color:${s.fg}">${s.name}</span>`;
  };

  window.D = {
    TODAY, STAGES, deals, byStage, open, openValue, openExpected, months, wonThisMonth,
    funnel, followUps, activity, usd, usdK, shortDate, stageOf, stageChip,
    overdueCount: followUps.filter((f) => f.overdue).length,
  };
})();

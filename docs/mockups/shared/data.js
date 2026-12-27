// Sample data and figures shared by all the mockups. "Today" is fixed so screenshots do not change.
(function () {
  const TODAY = new Date(2026, 11, 26);
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const STAGES = [
    { name: "New", fill: "#06D6A0", ink: "#036B50", tint: "#E2F9F2", on: "#073B4C", p: 10 },
    { name: "Qualified", fill: "#FFC145", ink: "#8A5A00", tint: "#FFF4DC", on: "#073B4C", p: 25 },
    { name: "Proposal", fill: "#F78C6B", ink: "#A8431F", tint: "#FEEBE5", on: "#073B4C", p: 50 },
    { name: "Negotiation", fill: "#118AB2", ink: "#0C6A8A", tint: "#E1F1F6", on: "#FFFFFF", p: 75 },
    { name: "Won", fill: "#036B50", ink: "#036B50", tint: "#DFEEE9", on: "#FFFFFF", p: 100 },
    { name: "Lost", fill: "#9AAAB1", ink: "#4F6670", tint: "#E6ECEE", on: "#073B4C", p: 0 },
  ];
  const CONTACTS = {
    "Harbor Freight Lines": "Priya Nair", "Cedar Health Group": "Amara Okafor", "Olive and Oak": "Marco Ruiz",
    "Northfield Builders": "Grace Kim", "Brightway Trust": "Helen Cho", "Lumen Learning": "Ben Adler",
    "Sunridge Energy": "Ravi Shah", "Marlow Retail": "Dana Whitfield", "Keystone Insurance": "Sofia Lindqvist",
    "Fern Creative": "Tom Becker", "Valley Grain Co-op": "Joan Petersen",
  };

  const d = (month, day, year = 2026) => new Date(year, month - 1, day);
  const deal = (name, org, stage, value, close, extra = {}) => ({
    name, org, stage, value, close, contact: CONTACTS[org], reached: stage,
    p: STAGES.find(s => s.name === stage).p, ...extra,
  });

  const deals = [
    deal("Fleet tracking pilot", "Harbor Freight Lines", "New", 8500, d(2, 12, 2027)),
    deal("Clinic scheduling", "Cedar Health Group", "New", 14000, d(2, 26, 2027)),
    deal("Spring menu rollout", "Olive and Oak", "New", 6200, d(3, 5, 2027)),
    deal("Site safety package", "Northfield Builders", "New", 11800, d(3, 19, 2027)),
    deal("Donor portal", "Brightway Trust", "New", 9400, d(3, 30, 2027)),
    deal("Warehouse sensors", "Harbor Freight Lines", "Qualified", 27500, d(1, 29, 2027), { contact: "Luis Ortega" }),
    deal("Tutor marketplace", "Lumen Learning", "Qualified", 16000, d(2, 5, 2027)),
    deal("Solar monitoring", "Sunridge Energy", "Qualified", 32000, d(2, 19, 2027)),
    deal("Point of sale refresh", "Marlow Retail", "Qualified", 12500, d(12, 18)),
    deal("Patient intake forms", "Cedar Health Group", "Proposal", 22000, d(1, 15, 2027)),
    deal("Claims dashboard", "Keystone Insurance", "Proposal", 41000, d(1, 22, 2027)),
    deal("Studio booking system", "Fern Creative", "Proposal", 7800, d(12, 11)),
    deal("Yield reporting", "Valley Grain Co-op", "Proposal", 18500, d(2, 10, 2027)),
    deal("Annual support renewal", "Marlow Retail", "Negotiation", 36000, d(1, 8, 2027)),
    deal("Route planning", "Harbor Freight Lines", "Negotiation", 48000, d(1, 12, 2027)),
    deal("Curriculum licence", "Lumen Learning", "Negotiation", 19500, d(12, 30)),

    deal("Onboarding toolkit", "Keystone Insurance", "Won", 14500, d(1, 16)),
    deal("Grant tracker", "Brightway Trust", "Won", 12000, d(2, 9)),
    deal("Crew app", "Northfield Builders", "Won", 9800, d(2, 25)),
    deal("Loyalty program", "Marlow Retail", "Won", 18200, d(3, 11)),
    deal("Meter import", "Sunridge Energy", "Won", 26500, d(4, 14)),
    deal("Brand asset library", "Fern Creative", "Won", 8200, d(4, 28)),
    deal("Referral tracking", "Cedar Health Group", "Won", 17500, d(5, 8)),
    deal("Table booking", "Olive and Oak", "Won", 11600, d(5, 27)),
    deal("Dock scheduling", "Harbor Freight Lines", "Won", 24000, d(6, 10)),
    deal("Enrolment forms", "Lumen Learning", "Won", 15500, d(6, 23)),
    deal("Silo inventory", "Valley Grain Co-op", "Won", 33000, d(7, 15)),
    deal("Policy renewals", "Keystone Insurance", "Won", 38000, d(8, 6)),
    deal("Kitchen ordering", "Olive and Oak", "Won", 7600, d(8, 27)),
    deal("Field notes app", "Valley Grain Co-op", "Won", 23500, d(9, 7)),
    deal("Stock alerts", "Marlow Retail", "Won", 19000, d(9, 24)),
    deal("Permit manager", "Northfield Builders", "Won", 29500, d(10, 7)),
    deal("Route optimiser", "Harbor Freight Lines", "Won", 21000, d(10, 19)),
    deal("Volunteer rota", "Brightway Trust", "Won", 13800, d(10, 29)),
    deal("Panel maintenance", "Sunridge Energy", "Won", 42000, d(11, 12)),
    deal("Menu costing", "Olive and Oak", "Won", 11200, d(11, 24)),
    deal("Member billing", "Cedar Health Group", "Won", 31000, d(12, 4)),
    deal("Class planner", "Lumen Learning", "Won", 23500, d(12, 9)),
    deal("Proofing workflow", "Fern Creative", "Won", 12800, d(12, 17)),

    deal("Cold chain audit", "Olive and Oak", "Lost", 15000, d(5, 6), { reached: "Qualified" }),
    deal("Broker portal", "Keystone Insurance", "Lost", 34000, d(7, 22), { reached: "Proposal" }),
    deal("Bid management", "Northfield Builders", "Lost", 21500, d(9, 3), { reached: "Negotiation" }),
    deal("Parent messaging", "Lumen Learning", "Lost", 9000, d(10, 15), { reached: "New" }),
    deal("Usage forecasting", "Sunridge Energy", "Lost", 26000, d(11, 30), { reached: "Proposal" }),
  ];

  const followUps = [
    { what: "Send revised quote", who: "Priya Nair", about: "Route planning", due: d(12, 21), type: "email" },
    { what: "Call about sign-off", who: "Tom Becker", about: "Studio booking system", due: d(12, 23), type: "call" },
    { what: "Confirm renewal terms", who: "Dana Whitfield", about: "Annual support renewal", due: d(12, 28), type: "call" },
    { what: "Share sensor spec", who: "Luis Ortega", about: "Warehouse sensors", due: d(12, 31), type: "email" },
    { what: "Book intake demo", who: "Amara Okafor", about: "Patient intake forms", due: d(1, 5, 2027), type: "note" },
    { what: "Check budget date", who: "Sofia Lindqvist", about: "Claims dashboard", due: d(1, 8, 2027), type: "call" },
  ];

  const recent = [
    { kind: "move", text: "Moved from Proposal to Negotiation", about: "Curriculum licence", when: d(12, 24) },
    { kind: "call", text: "Agreed to a January start", about: "Route planning", when: d(12, 23) },
    { kind: "email", text: "Sent pricing options", about: "Claims dashboard", when: d(12, 22) },
    { kind: "move", text: "Moved from Negotiation to Won", about: "Proofing workflow", when: d(12, 17) },
    { kind: "note", text: "Wants a two-site trial first", about: "Warehouse sensors", when: d(12, 16) },
    { kind: "call", text: "Asked for references", about: "Patient intake forms", when: d(12, 15) },
    { kind: "move", text: "Moved from Qualified to Proposal", about: "Yield reporting", when: d(12, 14) },
    { kind: "email", text: "Confirmed the decision makers", about: "Annual support renewal", when: d(12, 10) },
    { kind: "move", text: "Moved from Negotiation to Won", about: "Class planner", when: d(12, 9) },
    { kind: "call", text: "Intro with the operations lead", about: "Solar monitoring", when: d(12, 8) },
  ];

  const sum = list => list.reduce((t, x) => t + x.value, 0);
  const expected = list => list.reduce((t, x) => t + x.value * x.p / 100, 0);
  const isOpen = x => x.stage !== "Won" && x.stage !== "Lost";
  const open = deals.filter(isOpen);
  const won = deals.filter(x => x.stage === "Won");
  const byStage = STAGES.map(s => {
    const list = deals.filter(x => x.stage === s.name);
    return { ...s, deals: list, total: sum(list), expected: expected(list) };
  });
  const monthly = MONTHS.map((m, i) => {
    const list = won.filter(x => x.close.getMonth() === i);
    return { label: m, count: list.length, value: sum(list) };
  });
  const rank = name => STAGES.findIndex(s => s.name === name);
  const funnel = STAGES.slice(0, 5).map((s, i) => {
    const list = deals.filter(x => rank(x.stage === "Lost" ? x.reached : x.stage) >= i);
    return { ...s, total: sum(list), count: list.length };
  });

  const money = v => "$" + Math.round(v).toLocaleString("en-US");
  const big = v => `<span class="cur">$</span>${Math.round(v).toLocaleString("en-US")}`;
  const short = v => v >= 1000 ? "$" + (v / 1000).toFixed(1).replace(/\.0$/, "") + "k" : money(v);
  const date = x => x.getDate() + " " + MONTHS[x.getMonth()] + (x.getFullYear() === 2026 ? "" : " " + x.getFullYear());

  window.M = {
    TODAY, STAGES, deals, followUps, recent, byStage, monthly, funnel, money, big, short, date,
    stage: name => STAGES.find(s => s.name === name),
    totals: {
      openValue: sum(open), openExpected: expected(open), openCount: open.length,
      wonYear: sum(won), wonYearCount: won.length,
      wonThisMonth: monthly[11].value, wonThisMonthCount: monthly[11].count,
      change: (monthly[11].value - monthly[10].value) / monthly[10].value * 100,
      overdue: followUps.filter(f => f.due < TODAY).length,
      upcoming: followUps.filter(f => f.due >= TODAY).length,
    },
    isLate: x => isOpen(x) && x.close < TODAY,
    isOverdue: f => f.due < TODAY,
  };
})();

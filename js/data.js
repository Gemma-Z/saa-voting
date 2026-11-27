// ============================================================
// Default seed data — 9 awards + sample candidates
// Edit award names / candidates later in admin.html.
// Award IDs are stable slugs (used in vote URLs & QR codes).
// ============================================================

const DEFAULT_DATA = {
  eventTitle: "2026 SAA Glory Moment",
  awards: [
    {
      id: "new-management-welcome",
      name: "New Management Welcome Award",
      candidates: [
        { id: "nmw-1", name: "Alice Chen", votes: 12 },
        { id: "nmw-2", name: "Bob Wang", votes: 8 },
        { id: "nmw-3", name: "Carol Liu", votes: 5 },
        { id: "nmw-4", name: "David Zhang", votes: 3 },
        { id: "nmw-5", name: "Emma Wong", votes: 1 }
      ]
    },
    {
      id: "sales-growth-excellence",
      name: "Sales Growth Excellence Award",
      candidates: [
        { id: "sge-1", name: "Frank Lee", votes: 15 },
        { id: "sge-2", name: "Grace Tang", votes: 9 },
        { id: "sge-3", name: "Henry Ma", votes: 6 },
        { id: "sge-4", name: "Iris Zhou", votes: 2 },
        { id: "sge-5", name: "Jack Chen", votes: 1 }
      ]
    },
    {
      id: "operational-excellence",
      name: "Operational Excellence Award",
      candidates: [
        { id: "ope-1", name: "Karen Wong", votes: 10 },
        { id: "ope-2", name: "Leo Liu", votes: 7 },
        { id: "ope-3", name: "Mia Zhang", votes: 4 },
        { id: "ope-4", name: "Noah Chen", votes: 2 },
        { id: "ope-5", name: "Olivia Ma", votes: 1 }
      ]
    },
    {
      id: "innovation-excellence",
      name: "Innovation Excellence Award",
      candidates: [
        { id: "inv-1", name: "Paul Tang", votes: 11 },
        { id: "inv-2", name: "Quinn Lee", votes: 6 },
        { id: "inv-3", name: "Ruby Wang", votes: 5 },
        { id: "inv-4", name: "Sam Zhou", votes: 3 },
        { id: "inv-5", name: "Tom Chen", votes: 0 }
      ]
    },
    {
      id: "leadership-excellence",
      name: "Leadership Excellence Award",
      candidates: [
        { id: "led-1", name: "Uma Liu", votes: 14 },
        { id: "led-2", name: "Victor Ma", votes: 8 },
        { id: "led-3", name: "Wendy Zhang", votes: 5 },
        { id: "led-4", name: "Xavier Chen", votes: 2 },
        { id: "led-5", name: "Yuki Wong", votes: 1 }
      ]
    },
    {
      id: "cost-improvement",
      name: "Outstanding Cost Improvement Award",
      candidates: [
        { id: "cos-1", name: "Aaron Lee", votes: 9 },
        { id: "cos-2", name: "Bella Tang", votes: 7 },
        { id: "cos-3", name: "Charles Wang", votes: 4 },
        { id: "cos-4", name: "Diana Zhou", votes: 2 },
        { id: "cos-5", name: "Evan Chen", votes: 1 }
      ]
    },
    {
      id: "outstanding-support",
      name: "Outstanding Support Award",
      candidates: [
        { id: "sup-1", name: "Fiona Liu", votes: 13 },
        { id: "sup-2", name: "George Ma", votes: 8 },
        { id: "sup-3", name: "Helen Zhang", votes: 5 },
        { id: "sup-4", name: "Ivan Chen", votes: 3 },
        { id: "sup-5", name: "Julia Wong", votes: 1 }
      ]
    },
    {
      id: "continuous-improvement",
      name: "Continuous Improvement Award",
      candidates: [
        { id: "ci-1", name: "Kevin Lee", votes: 10 },
        { id: "ci-2", name: "Lily Tang", votes: 7 },
        { id: "ci-3", name: "Mike Wang", votes: 4 },
        { id: "ci-4", name: "Nancy Zhou", votes: 2 },
        { id: "ci-5", name: "Oscar Chen", votes: 1 }
      ]
    },
    {
      id: "best-presenter",
      name: "Best Presenter Award",
      candidates: [
        { id: "bp-1", name: "Peter Liu", votes: 12 },
        { id: "bp-2", name: "Quinn Ma", votes: 9 },
        { id: "bp-3", name: "Rachel Zhang", votes: 6 },
        { id: "bp-4", name: "Steven Chen", votes: 3 },
        { id: "bp-5", name: "Tina Wong", votes: 1 }
      ]
    }
  ]
};

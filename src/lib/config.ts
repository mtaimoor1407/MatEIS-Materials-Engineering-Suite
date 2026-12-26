/** Course metadata, team roster, and repository links for MatEIS. */
export const SITE_CONFIG = {
  name: "MatEIS",
  fullName: "Materials Engineering Interactive Suite",
  tagline: "Phase diagrams, Ashby selection and corrosion prediction in one fast, interactive site.",
  course: {
    code: "CSC-214",
    title: "MATLAB and Python — OLE and CEP",
    semester: "3rd Semester, Session 2025–2029",
    program: "B.Sc. Metallurgy & Materials Engineering",
    institution: "University of the Punjab, Lahore",
    instructor: "Dr.-Ing. Waseem Amin",
  },
  /** Update these entries with your actual team members before final submission. */
  team: [
    { name: "Muhammad Usman", role: "Lead & Phase Diagrams (Session 2024)" },
    { name: "Ahmad Javed", role: "Materials Selection & Data (Session 2023)" },
    { name: "Muhammad Usman", role: "Corrosion & Documentation (Session 2026)" },
  ],
  links: {
    github: "https://github.com/mtaimoor1407/MatEIS-Materials-Engineering-Suite",
  },
  disclaimers: {
    textbook:
      "Typical textbook values (Callister & Rethwisch, MatWeb, Ashby, CRC). Digitised phase diagrams are approximate (±10 °C, ±1 wt%).",
    anode:
      "Indicative, mass-based sizing. A real design also checks anode resistance, current output at end of life and distribution (DNV-RP-B401, NACE SP0176).",
    privacy: "All calculations run in your browser. No data leaves your device.",
  },
  counts: {
    unitTests: 617,
    pythonTests: 438,
    modules: 3,
  },
} as const;

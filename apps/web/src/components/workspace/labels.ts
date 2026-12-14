export const INDUSTRY_OPTIONS: string[] = [
  "Distribution & Fulfillment",
  "RMG & Garments",
  "Construction Materials (Cement, Rod & Hardware)",
  "Supermarket & Retail Store",
  "Retail & E-Commerce",
  "FMCG & Cold Chain",
  "Manufacturing & Parts",
];

export const ROLE_LABELS: Record<string, string> = {
  owner: "Company Owner (Main Admin)",
  admin: "Company Administrator",
  hr: "Human Resources (HR Manager)",
  it: "IT & System Administrator",
  manager: "Department Manager",
  senior_employee: "Senior Employee (Can Approve Edits)",
  employee: "Staff Member / Employee",
  operator: "Warehouse Operator",
  viewer: "Read-Only Viewer",
};

export function formatRoleLabel(role: string): string {
  return ROLE_LABELS[role] || role;
}

export function formatHierarchyLevel(rank = 20): string {
  if (rank >= 100) return "Main Account Owner";
  if (rank >= 80) return "Company Administrator";
  if (rank >= 60) return "Department Manager / Lead";
  if (rank >= 40) return "Senior Reviewer";
  if (rank >= 20) return "Standard Staff";
  return "Read-Only";
}

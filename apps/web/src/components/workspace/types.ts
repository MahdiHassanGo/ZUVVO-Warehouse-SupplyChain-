export type WidgetConfig = {
  id: string;
  title: string;
  size: "sm" | "md" | "lg";
  enabled: boolean;
};

export type CustomPermissions = {
  allow?: string[];
  deny?: string[];
};

export type AuthMe = {
  user: {
    id: string;
    email: string;
    full_name: string;
    phone?: string;
    role: string;
    is_root_admin?: boolean;
    department?: string;
    hierarchy_rank?: number;
    manager_id?: string | null;
    custom_permissions?: CustomPermissions;
    mfa_enabled: boolean;
  };
  tenant: {
    id: string;
    name: string;
    slug: string;
    industry: string;
    enabled_modules: string[];
    currency?: string;
    product_fields?: string[];
    corporate_mode?: boolean;
    corporate_mode_enabled_at?: string | null;
    subscription_tier?: string;
    dashboard_config: {
      theme?: "cream" | "navy";
      widgets?: WidgetConfig[];
    };
  };
};

export type DashboardMetrics = {
  kpis: {
    total_skus: number;
    total_units: number;
    inventory_value: number;
    low_stock_count: number;
    total_warehouses: number;
    total_suppliers: number;
    open_purchase_orders: number;
    total_dispatches: number;
  };
  low_stock_items: Array<{
    product_id: string;
    sku: string;
    name: string;
    on_hand: number;
    reorder_point: number;
  }>;
  recent_movements: Array<{
    id: string;
    sku: string;
    movement_type: string;
    qty_delta: number;
    balance_after: number;
    note: string;
    created_at: string;
  }>;
};

export type ProductRow = {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  reorder_point: number;
  cost_price: number;
  selling_price: number;
  total_stock: number;
  attributes: Record<string, unknown>;
};

export type WarehouseLocationRow = {
  id: string;
  code: string;
  zone: string;
  aisle: string;
  bin: string;
  capacity: number;
};

export type WarehouseRow = {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
  is_active: boolean;
  locations: WarehouseLocationRow[];
};

export type SupplierRow = {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  lead_time_days: number;
  reliability_score: number;
};

export type PurchaseOrderRow = {
  id: string;
  po_number: string;
  supplier_id: string;
  supplier_name: string;
  warehouse_id: string;
  warehouse_name: string;
  status: string;
  approval_status?: string;
  created_by?: string | null;
  issued_by_name?: string;
  issued_by_phone?: string;
  issued_by_role?: string;
  issued_by_department?: string;
  expected_date: string;
  notes?: string;
  created_at: string;
  items: Array<{
    id: string;
    product_id: string;
    sku: string;
    product_name: string;
    ordered_qty: number;
    received_qty: number;
    unit_cost: number;
  }>;
};

export type InventoryRow = {
  id: string;
  product_id: string;
  sku: string;
  product_name: string;
  unit: string;
  reorder_point: number;
  warehouse_id: string;
  warehouse_code: string;
  warehouse_name: string;
  location_id: string | null;
  location_code: string;
  quantity_on_hand: number;
  reserved_qty: number;
};

export type TransferRow = {
  id: string;
  transfer_number: string;
  sku: string;
  product_name: string;
  from_warehouse: string;
  to_warehouse: string;
  quantity: number;
  status: string;
  created_at: string;
};

export type DispatchRow = {
  id: string;
  dispatch_number: string;
  warehouse_name: string;
  customer_id?: string | null;
  customer_name: string;
  destination: string;
  status: string;
  approval_status?: string;
  notes?: string;
  created_by?: string | null;
  issued_by_name?: string;
  issued_by_phone?: string;
  issued_by_role?: string;
  issued_by_department?: string;
  created_at: string;
  items: Array<{ sku: string; product_name: string; quantity: number }>;
};

export type ImportJobRow = {
  id: string;
  filename: string;
  status: string;
  target_entity: "products" | "suppliers" | "inventory";
  sheet_names: string[];
  detected_header_row: number;
  column_mapping: {
    columns: Record<string, string>;
    details?: Array<{
      source_column: string;
      canonical_field: string;
      data_type: string;
      confidence: number;
      transformation: string;
    }>;
    detected_language?: string;
    provider_mode?: string;
    notes?: string[];
    approved_reused?: string[];
    semantic_candidates?: Record<
      string,
      Array<{
        entity_type: string;
        canonical_field: string | null;
        similarity: number;
      }>
    >;
  };
  quality_issues: Array<{ row: number; severity: string; issue: string }>;
  preview_rows: Array<Record<string, string>>;
  summary: Record<string, number>;
  error_report: Array<{ row: number; error: string }>;
  created_at: string;
  approved_at: string | null;
};

export type CompanyDataProfile = {
  company_name: string;
  configured_industry: string;
  inferred_sector: string;
  industry_mismatch: boolean;
  detected_signals: string[];
  counts: {
    products: number;
    warehouses: number;
    suppliers: number;
    customers: number;
    open_purchase_orders: number;
    dispatches: number;
    total_units: number;
  };
  top_categories: Array<{ category: string; count: number }>;
  units_used: string[];
  attribute_keys: string[];
  sample_buyers: string[];
  sample_vendors: string[];
  workflow_readiness: {
    has_products: boolean;
    has_warehouses: boolean;
    has_suppliers: boolean;
    has_customers: boolean;
    can_create_purchase_orders: boolean;
    can_dispatch_orders: boolean;
    missing_steps: string[];
  };
  operational_needs: string[];
};

export type AIInsights = {
  summary: string;
  reorder_recommendations: Array<{
    sku: string;
    product_name: string;
    current_stock: number;
    reorder_point: number;
    suggested_order_qty: number;
    urgency: string;
    reason: string;
  }>;
  optimization_actions: string[];
  provider_mode: string;
  mvp_note: string;
  company_profile?: CompanyDataProfile;
};

export type AIUsage = {
  spent_usd: number;
  cap_usd: number;
  remaining_usd: number;
  calls: Array<{
    id: string;
    operation: string;
    model: string;
    input_tokens: number;
    output_tokens: number;
    cost_usd: number;
    created_at: string;
  }>;
};

export type TeamUserRow = {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: string;
  is_root_admin?: boolean;
  department?: string;
  hierarchy_rank?: number;
  manager_id?: string | null;
  custom_permissions?: CustomPermissions;
  is_active: boolean;
  mfa_enabled: boolean;
};

export type CustomerRow = {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  approval_status: string;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
};

export type ApprovalRequestRow = {
  id: string;
  resource_type: "customer" | "dispatch_order" | "purchase_order";
  resource_id: string;
  requested_by: string;
  requester_name: string;
  requester_department: string;
  assigned_approver_name: string | null;
  min_approver_rank: number;
  current_snapshot: Record<string, unknown>;
  proposed_changes: Record<string, unknown>;
  reason: string;
  status: "pending" | "approved" | "rejected";
  can_decide: boolean;
  reviewed_by_name: string | null;
  review_note: string;
  created_at: string;
  reviewed_at: string | null;
};

export type SupportAccessRow = {
  id: string;
  requested_by_email: string;
  reason: string;
  scopes: string[];
  status: "pending" | "approved" | "denied" | "revoked" | "expired";
  is_active: boolean;
  duration_minutes: number;
  approved_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

export type PermissionsCatalog = {
  roles: Array<{ role: string; rank: number; permissions: string[] }>;
  departments: string[];
  granular_permissions: string[];
  industries?: string[];
};

export type AuditLogRow = {
  id: string;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string;
  details: Record<string, unknown>;
  created_at: string;
};

export type KnowledgeDocRow = {
  id: string;
  title: string;
  doc_type: string;
  content_preview: string;
  warehouse_id: string | null;
  required_permission: string;
  created_at: string;
};

export type AssistantMessageRow = {
  id: string;
  question: string;
  route_used: "sql" | "vector" | "hybrid";
  answer: string;
  citations: Array<{
    source_type: string;
    ref: string;
    summary?: string;
    similarity?: number;
    methods?: string[];
  }>;
  provider_mode: string;
  created_at: string;
};

export type EmbeddingStatusRow = {
  provider_mode: string;
  model_name: string;
  model_version: string;
  dimension: number;
  total_records: number;
  counts_by_entity: Record<string, number>;
  dictionary_entries: number;
  approved_mappings: number;
  knowledge_documents: number;
};

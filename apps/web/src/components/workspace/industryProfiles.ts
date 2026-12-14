import type { ProductRow } from "./types";
import type { Lang } from "./i18n";

export type SectionKey =
  | "dashboard"
  | "products"
  | "warehouses"
  | "suppliers"
  | "customers"
  | "procurement"
  | "inventory"
  | "reports"
  | "imports"
  | "ai";

export type SectionGuideCopy = {
  title: string;
  subtitle: string;
  steps: [string, string, string];
  tip: string;
};

export type IndustryProfile = {
  sector: string;
  configuredIndustry: string;
  inferredSector: string;
  mismatchDetected: boolean;
  detectedSignals: string[];
  badgeLabel: string;
  navLabels: Record<SectionKey, string>;
  terms: {
    itemSingular: string;
    itemPlural: string;
    itemCodeLabel: string;
    warehouseSingular: string;
    warehousePlural: string;
    supplierSingular: string;
    supplierPlural: string;
    customerSingular: string;
    customerPlural: string;
    unitPlaceholder: string;
    categoryPlaceholder: string;
  };
  examples: {
    sku: string;
    productName: string;
    category: string;
    unit: string;
    warehouseCode: string;
    warehouseName: string;
    city: string;
    rackCode: string;
    supplierCode: string;
    supplierName: string;
    customerName: string;
    destination: string;
  };
  guides: Record<SectionKey, SectionGuideCopy>;
  aiStarterQuestions: Array<{ label: string; question: string }>;
};

const SECTOR_MATCHERS: Array<{ sector: string; keywords: string[] }> = [
  {
    sector: "RMG & Garments",
    keywords: ["knit", "woven", "denim", "fabric", "sewing", "trim", "zipper", "gsm", "buyer", "style_no", "thread", "mill"],
  },
  {
    sector: "Construction Materials (Cement, Rod & Hardware)",
    keywords: ["cement", "rod", "rebar", "steel", "brick", "sand", "stone", "hardware", "paint", "pipe", "tile"],
  },
  {
    sector: "Supermarket & Retail Store",
    keywords: ["grocery", "dairy", "beverage", "snack", "bakery", "produce", "household", "aisle", "supermarket"],
  },
  {
    sector: "FMCG & Cold Chain",
    keywords: ["cold", "frozen", "chilled", "temperature", "batch", "expiry", "perishable", "fmcg"],
  },
  {
    sector: "Manufacturing & Parts",
    keywords: ["pneumatic", "valve", "extrusion", "lubricant", "bearing", "bolt", "spare", "machine_line", "hydraulic"],
  },
];

const PROFILES: Record<string, Omit<IndustryProfile, "configuredIndustry" | "inferredSector" | "mismatchDetected" | "detectedSignals">> = {
  "RMG & Garments": {
    sector: "RMG & Garments",
    badgeLabel: "RMG & Garments Factory Operations",
    navLabels: {
      dashboard: "Factory Overview",
      products: "Fabrics, Trims & Accessories",
      warehouses: "Factory Stores & Bonded Warehouses",
      suppliers: "Mills & Trim Vendors",
      customers: "Garment Buyers & Approvals",
      procurement: "Mill Orders & Goods Receiving",
      inventory: "Store Stock & Floor Transfers",
      reports: "Buyer Dispatches & Gate Memos",
      imports: "Excel & CSV Upload",
      ai: "AI Assistant & Insights",
    },
    terms: {
      itemSingular: "Fabric / Trim Item",
      itemPlural: "Fabrics, Threads & Trims",
      itemCodeLabel: "Item / Lot Code",
      warehouseSingular: "Factory Store / Bonded Warehouse",
      warehousePlural: "Factory Stores & Bonded Warehouses",
      supplierSingular: "Mill / Trim Vendor",
      supplierPlural: "Mills & Trim Vendors",
      customerSingular: "Garment Buyer",
      customerPlural: "Garment Buyers",
      unitPlaceholder: "kg, yard, cone, pcs",
      categoryPlaceholder: "Knit Fabric, Woven, Zippers & Trims",
    },
    examples: {
      sku: "JMN-FAB-101",
      productName: "1x1 Rib Knit Collar Fabric 240 GSM",
      category: "Knit Fabric",
      unit: "kg",
      warehouseCode: "CTG-BOND",
      warehouseName: "Chattogram Bonded Fabric Store",
      city: "Chattogram",
      rackCode: "RACK-F01",
      supplierCode: "MILL-NOMAN",
      supplierName: "Noman Terry & Spinning Mill",
      customerName: "Mango Spain / Inditex",
      destination: "Chattogram Port Gate 4",
    },
    guides: {
      dashboard: {
        title: "RMG Factory Store Control Center",
        subtitle: "Monitor knit & woven fabric lots, sewing threads, trim buffers, and buyer dispatches in real time.",
        steps: [
          "Upload your mixed Bangla/English fabric or trim CSV in Excel & CSV Upload (ZUVVO auto-adds stores, mills, and buyers).",
          "Order low-buffer fabrics or zippers in Mill Orders & Goods Receiving before sewing lines run out.",
          "Print signed Receiving Memos and Buyer Dispatch Gate Passes with staff phone numbers attached.",
        ],
        tip: "Columns like Buyer, Style No, GSM Spec, Sewing Line, and Vendor / Mill are automatically preserved and searchable by AI.",
      },
      products: {
        title: "Fabrics, Threads, Zippers & Packing Catalog",
        subtitle: "All garment manufacturing materials with item codes, reorder safety buffers, GSM specs, buyers, and mills.",
        steps: [
          "Use Search to filter by item code, fabric name, category (Knit Fabric, Sewing Thread), or buyer style.",
          "Add missing fabrics/trims manually above or bulk-import hundreds of rows via Excel & CSV Upload.",
          "Keep Minimum Level accurate so AI warns you before Cutting or Sewing lines face shortages.",
        ],
        tip: "Click any category or item badge to verify Buyer, Style No, GSM, and Sewing Line imported from your sheet.",
      },
      warehouses: {
        title: "Factory Stores, Bonded Zones & Floor Racks",
        subtitle: "Manage central fabric godowns, EPZ bonded stores, finishing floors, and rack/bin coordinates.",
        steps: [
          "Create each physical store or bonded unit (e.g., CTG-BOND, SAVAR-EPZ, GZP-KNIT) with its city.",
          "Optionally add Zone, Aisle, and Rack bins so storekeepers locate dye lots quickly.",
          "Stores listed in uploaded CSV files are also created automatically on import approval.",
        ],
        tip: "Need warehouse-restricted staff? Assign a default warehouse to a user under Settings, Team & Security.",
      },
      suppliers: {
        title: "Textile Mills, Dyeing Houses & Trim Vendors",
        subtitle: "Manage yarn/fabric mills, zipper & label vendors, lead times, and delivery reliability.",
        steps: [
          "Register mills and trim suppliers with lead time in days and contact numbers.",
          "Any Vendor / Mill column in an approved Excel/CSV upload is extracted here automatically.",
          "Once at least one Mill/Vendor exists here, you can issue Purchase Orders immediately.",
        ],
        tip: "Track true mill lead times in days so AI alerts flag slow-delivering mills before shipment deadlines.",
      },
      customers: {
        title: "Garment Buyers & Pending Edit Approvals",
        subtitle: "Track international buyers and buying houses, plus staff edit approvals under Corporate Mode.",
        steps: [
          "Add buying houses or garment buyers manually, or auto-extract them from your Buyer column during CSV upload.",
          "If Corporate Mode is active, staff edits go to Senior Employee/Manager review here.",
          "Select saved buyers automatically when issuing Buyer Dispatches & Gate Memos.",
        ],
        tip: "Staff members can add buyers and dispatches without exposing delete privileges in Corporate Mode.",
      },
      procurement: {
        title: "Mill Purchase Orders & Fabric/Trim Receiving",
        subtitle: "Issue replenishment orders to fabric mills or trim suppliers, receive deliveries into bonded stores, and print verified memos.",
        steps: [
          "Choose 1) Mill/Trim Vendor, 2) Receiving Factory Store/Warehouse, and 3) Fabric or Trim Item.",
          "Enter Order Quantity (kg, yards, cones, or pcs) and agreed Unit Cost, then click Create Mill Order.",
          "When trucks arrive at the factory gate, enter received quantities and click Receive Goods to add stock automatically.",
        ],
        tip: "Every Purchase Order lets you print an official Memo showing the exact staff member and phone number who placed it.",
      },
      inventory: {
        title: "Factory Floor Balances & Inter-Store Transfers",
        subtitle: "Inspect live fabric/trim stock per store, adjust physical audit counts, and move lots between godowns.",
        steps: [
          "Select an item and factory store in Cycle Stock Adjustment to fix physical count differences (+ or -).",
          "Use Inter-Store Stock Transfer to move goods from Central Store to Cutting or Sewing floor stores.",
          "Every movement writes a permanent audit row to the Stock Ledger.",
        ],
        tip: "Negative adjustments are automatically blocked from driving stock below zero.",
      },
      reports: {
        title: "Buyer Dispatch Orders, Gate Memos & Export Reports",
        subtitle: "Issue outgoing deliveries to buyers or subcontractors, print signed Gate Pass Memos, and export Excel/CSV.",
        steps: [
          "Pick the source Factory Store, Fabric/Garment Item, saved Buyer (or enter a new one), and Delivery Address.",
          "Click Issue Dispatch Order to deduct stock safely and log your verified staff name & phone.",
          "Click Print Memo on any dispatch row for a clean printable gate pass / delivery challan.",
        ],
        tip: "Download full stock valuations and ledger tables anytime using Export Excel File or Export CSV.",
      },
      imports: {
        title: "Upload Mixed Bangla & English RMG Excel/CSV Files",
        subtitle: "Drop raw knit, woven, trim, or packing sheets — ZUVVO maps headers and creates stores, mills, buyers, and opening stock automatically.",
        steps: [
          "Drag and drop your .xlsx or .csv file (Bangla numerals like ১৫০ and mixed headers work automatically).",
          "Review the column mapping table (SKU, Item Name, Quantity, Warehouse, Vendor/Mill, Buyer, GSM, Sewing Line).",
          "Click Approve & Commit to Database — ZUVVO saves items, opening stock, warehouses, mills, and buyers in one step.",
        ],
        tip: "Original spreadsheets stay encrypted at rest using dedicated company encryption keys.",
      },
      ai: {
        title: "RMG Operations AI Assistant & Insights",
        subtitle: "Ask questions about your fabric lots, buyer orders, sewing-line trims, mill delays, and company setup.",
        steps: [
          "Check Company & Data Profile below to verify how AI sees your categories, buyers, mills, and custom specs.",
          "Ask the AI Assistant anything in English or Bangla (e.g., which trims are below minimum buffer).",
          "Upload receiving inspection rules or buyer compliance SOPs in the Knowledge Base for instant answers.",
        ],
        tip: "AI combines live inventory queries with smart search over your RMG catalog and SOPs.",
      },
    },
    aiStarterQuestions: [
      { label: "Which trims & fabrics are critically low?", question: "Which RMG fabrics or trims are below their minimum stock level and what should we order from mills?" },
      { label: "How does our factory data operate?", question: "Inspect our uploaded company data and explain how our business operates and what we need next." },
      { label: "Stock by bonded & factory stores", question: "Summarize available inventory across all warehouses and bonded stores." },
      { label: "Fabric/trim movement audit", question: "Compare last 30 days inventory movement vs prior month and list dormant stock." },
    ],
  },

  "Construction Materials (Cement, Rod & Hardware)": {
    sector: "Construction Materials (Cement, Rod & Hardware)",
    badgeLabel: "Cement, Steel Rod & Hardware Yard",
    navLabels: {
      dashboard: "Yard & Depot Overview",
      products: "Cement, Steel Rods & Hardware",
      warehouses: "Depots & Stock Yards",
      suppliers: "Mills & Wholesalers",
      customers: "Contractors & Site Clients",
      procurement: "Mill Orders & Truck Receiving",
      inventory: "Yard Balances & Transfers",
      reports: "Site Dispatches, Memos & Reports",
      imports: "Excel & CSV Upload",
      ai: "AI Assistant & Insights",
    },
    terms: {
      itemSingular: "Material / Product",
      itemPlural: "Cement, Rod & Hardware Items",
      itemCodeLabel: "Material Code",
      warehouseSingular: "Depot / Storage Shed",
      warehousePlural: "Depots & Storage Sheds",
      supplierSingular: "Manufacturer / Mill",
      supplierPlural: "Manufacturers & Mills",
      customerSingular: "Contractor / Builder",
      customerPlural: "Contractors & Builders",
      unitPlaceholder: "bag, ton, coil, pcs",
      categoryPlaceholder: "Portland Cement, MS Rod 60G, Hardware",
    },
    examples: {
      sku: "CEM-PCC-50",
      productName: "Ordinary Portland Cement 50kg Bag",
      category: "Cement",
      unit: "bag",
      warehouseCode: "SHED-01",
      warehouseName: "Gazipur Covered Cement Shed",
      city: "Gazipur",
      rackCode: "BAY-A1",
      supplierCode: "MILL-HOLCIM",
      supplierName: "LafargeHolcim Bangladesh",
      customerName: "Padma Civil Contractors",
      destination: "Uttara Sector 14 Site",
    },
    guides: {
      dashboard: {
        title: "Construction Depot Overview",
        subtitle: "Monitor bag counts, steel tonnage, depot sheds, and contractor deliveries at a glance.",
        steps: [
          "Import your stock sheet or add Cement, Rod, and Hardware items with minimum reorder buffers.",
          "Create Mill Purchase Orders when cement or rebar bags drop near minimum warning thresholds.",
          "Issue site dispatches and print signed Delivery Memos for truck drivers and site engineers.",
        ],
        tip: "Use separate Warehouses for covered moisture-free Cement Sheds vs open Steel Rod Yards.",
      },
      products: {
        title: "Cement, Rebar & Hardware Catalog",
        subtitle: "Manage brands, bar diameters/grades, bag weights, minimum safety stock, and unit costs.",
        steps: [
          "Add items using clear codes (e.g., CEM-50KG, ROD-16MM) and units (bag, ton, pcs).",
          "Upload your existing register via Excel & CSV Upload if you have dozens of hardware items.",
          "Set Minimum Level to prevent stock-outs during peak construction season.",
        ],
        tip: "Custom attributes like Grade, Batch, or Brand from Excel stay neatly displayed on each item.",
      },
      warehouses: {
        title: "Depots, Cement Sheds & Open Yards",
        subtitle: "Track separate covered storage sheds, steel yards, and retail counter locations.",
        steps: [
          "Create each shed or depot (e.g., SHED-01, YARD-STEEL) with city/location.",
          "Add bay/stack zones for quick forklift and labor loading.",
          "Keep sheds synced when transferring material between main depot and project site store.",
        ],
        tip: "Each depot tracks independent stock balances and transfer history.",
      },
      suppliers: {
        title: "Cement Plants, Steel Mills & Distributors",
        subtitle: "Track supplier contact details, delivery lead times in days, and reliability scores.",
        steps: [
          "Add mills and wholesalers before placing restock Purchase Orders.",
          "Record accurate lead days (e.g., 3–7 days) so reorder suggestions arrive on time.",
          "Suppliers mentioned in uploaded CSV files are also captured automatically.",
        ],
        tip: "Keep emergency backup mills listed for monsoon supply spikes.",
      },
      customers: {
        title: "Contractors, Developers & Retail Clients",
        subtitle: "Manage construction firms, hardware dealers, and edit approvals under Corporate Mode.",
        steps: [
          "Register repeat contractors with site address and phone contact.",
          "Staff edits in Corporate Mode go through Senior approval automatically.",
          "Select saved contractors on Dispatch Orders to prefill site delivery destinations.",
        ],
        tip: "Dispatches lock in issuer name & phone so drivers have a verified point of contact.",
      },
      procurement: {
        title: "Mill Restock Orders & Truck Receiving",
        subtitle: "Order cement bags or steel tonnage from mills, record truck unloading into sheds, and print memos.",
        steps: [
          "Choose 1) Manufacturer/Mill, 2) Receiving Shed/Yard, and 3) Cement or Hardware Item.",
          "Enter Order Quantity (bags/tons) and Unit Cost, then click Create Order.",
          "When trucks unload, enter received quantity and click Receive Goods to add stock immediately.",
        ],
        tip: "Print verified Purchase Memos for gatekeepers and accounts verification.",
      },
      inventory: {
        title: "Depot Balances & Inter-Depot Transfers",
        subtitle: "Audit bag/ton balances, adjust damaged or moisture-loss counts, and transfer between yards.",
        steps: [
          "Use Stock Adjustment to record physical count audits or damaged bags (- qty).",
          "Use Inter-Depot Transfer to move loads from Main Depot to Branch Yard.",
          "Review recent transfer logs right below the forms.",
        ],
        tip: "Every adjustment records a permanent timestamped audit entry.",
      },
      reports: {
        title: "Site Delivery Dispatches, Memos & Reports",
        subtitle: "Send truckloads to contractor sites, print signed delivery memos, and export Excel ledgers.",
        steps: [
          "Select source Shed/Yard, Material, Contractor, Site Destination, and Quantity.",
          "Click Dispatch Order to deduct stock atomically.",
          "Click Print Memo on any row to print a delivery challan showing issuer name and phone.",
        ],
        tip: "Export CSV or Excel snapshots anytime for daily sales reconciliation.",
      },
      imports: {
        title: "Import Cement, Rod & Hardware Spreadsheets",
        subtitle: "Upload Excel/CSV stock books in English or Bangla with automatic warehouse and vendor extraction.",
        steps: [
          "Upload your .xlsx or .csv file containing item codes, stock counts, sheds, and vendor mills.",
          "Check detected column mappings and data-quality warnings.",
          "Approve import to populate items, warehouses, suppliers, and opening balances.",
        ],
        tip: "Mixed Bangla/English numbers and currency symbols (৳1,250) clean automatically.",
      },
      ai: {
        title: "Construction Supply AI Assistant & Insights",
        subtitle: "Ask AI about cement/rod shortages, depot balances, contractor volume, or yard SOPs.",
        steps: [
          "Review your Company & Data Profile summary to see detected materials and reorder risks.",
          "Click any starter prompt or ask custom questions about stock, mills, or dispatches.",
          "Upload unloading or moisture-inspection SOPs in the Knowledge Base.",
        ],
        tip: "AI distinguishes live stock figures from rule-based reorder alerts.",
      },
    },
    aiStarterQuestions: [
      { label: "Low-stock cement & steel alerts", question: "Which construction materials are below minimum stock and how much should we reorder?" },
      { label: "Stock by depot & shed", question: "Summarize current stock across all storage sheds and yards." },
      { label: "How our business data looks", question: "Inspect our uploaded company data and explain how our business operates and what we need next." },
      { label: "Top contractors & deliveries", question: "Who are our largest contractors or customers by dispatched volume?" },
    ],
  },

  "Supermarket & Retail Store": {
    sector: "Supermarket & Retail Store",
    badgeLabel: "Supermarket & Retail Operations",
    navLabels: {
      dashboard: "Store Overview",
      products: "Store Items & Shelf Catalog",
      warehouses: "Store Rooms & Sales Floors",
      suppliers: "Wholesalers & Distributors",
      customers: "Wholesale & Member Buyers",
      procurement: "Restock Orders & Receiving",
      inventory: "Shelf Stock & Backroom Transfers",
      reports: "Dispatches, Memos & Exports",
      imports: "Excel & CSV Upload",
      ai: "AI Assistant & Insights",
    },
    terms: {
      itemSingular: "Store Item",
      itemPlural: "Store Items",
      itemCodeLabel: "Barcode / Item Code",
      warehouseSingular: "Store / Backroom",
      warehousePlural: "Stores & Backrooms",
      supplierSingular: "Distributor / Vendor",
      supplierPlural: "Distributors & Vendors",
      customerSingular: "Customer / Wholesale Buyer",
      customerPlural: "Customers & Wholesale Buyers",
      unitPlaceholder: "pcs, pack, bottle, kg",
      categoryPlaceholder: "Grocery, Dairy, Beverages, Household",
    },
    examples: {
      sku: "GRO-OIL-1L",
      productName: "Fortified Soybean Oil 1L Bottle",
      category: "Grocery",
      unit: "bottle",
      warehouseCode: "STORE-DHK1",
      warehouseName: "Dhanmondi Flagship Store",
      city: "Dhaka",
      rackCode: "AISLE-B2",
      supplierCode: "DIST-METRO",
      supplierName: "City Consumer Distributors",
      customerName: "Corporate Pantry Account",
      destination: "Banani Road 11",
    },
    guides: {
      dashboard: {
        title: "Supermarket Store Control Center",
        subtitle: "Watch fast-moving groceries, backroom reserves, low-shelf warnings, and vendor restocks.",
        steps: [
          "Import your POS or inventory sheet in Excel & CSV Upload to bring items and stock online fast.",
          "Check Low Stock Warnings to create Distributor Purchase Orders before shelves go empty.",
          "Transfer stock from Backroom Storage to Store Floor cleanly in Inventory & Transfers.",
        ],
        tip: "Set higher Minimum Levels on fast-moving staples like oil, rice, dairy, and beverages.",
      },
      products: {
        title: "Store Products & Barcode Catalog",
        subtitle: "Track store barcodes, shelf categories, pack units, minimum levels, and purchase/selling prices.",
        steps: [
          "Search by barcode, product name, or aisle category.",
          "Add individual products above or upload bulk product lists via Excel.",
          "Verify Extra Details like brand, shelf aisle, or pack size imported from spreadsheets.",
        ],
        tip: "Keep Minimum Level realistic to trigger early restock warnings.",
      },
      warehouses: {
        title: "Retail Branches & Backroom Storage",
        subtitle: "Organize main cold/dry backrooms, retail branches, and aisle/shelf bins.",
        steps: [
          "Create each retail store branch and central backroom warehouse.",
          "Add aisle/bin tags so staff can find reserve cartons immediately.",
          "Warehouses named in uploaded sheets appear here automatically.",
        ],
        tip: "Assign branch-only access to floor staff in Settings if needed.",
      },
      suppliers: {
        title: "FMCG Distributors & Wholesale Vendors",
        subtitle: "Keep distributor contact numbers, delivery lead times, and supply reliability handy.",
        steps: [
          "Add wholesalers and FMCG distributors you reorder from weekly.",
          "Set Lead Time (days) to avoid missed promotional weekends.",
          "Vendors column in uploaded Excel files automatically populates this list.",
        ],
        tip: "Always log vendor phone numbers for fast rush deliveries.",
      },
      customers: {
        title: "Bulk Buyers, Cafes & Account Customers",
        subtitle: "Track B2B pantry accounts, bulk retail buyers, and team approval workflows.",
        steps: [
          "Save repeat bulk customers with delivery addresses and phone numbers.",
          "Corporate Mode routes employee edits through Senior review before saving.",
          "Pick saved accounts directly on Dispatch Orders.",
        ],
        tip: "Printable memos make cash-on-delivery and corporate handover effortless.",
      },
      procurement: {
        title: "Distributor Purchase Orders & Delivery Receiving",
        subtitle: "Order replenishment stock from distributors, check off delivered cartons into backroom stock, and print memos.",
        steps: [
          "Select 1) Distributor/Vendor, 2) Store/Backroom, and 3) Store Product.",
          "Enter Order Quantity and Unit Cost, then click Create Order.",
          "When delivery vans arrive, verify counts and click Receive Goods to stock shelves immediately.",
        ],
        tip: "Each purchase order tracks exact quantities received vs ordered.",
      },
      inventory: {
        title: "Shelf Balances & Backroom-to-Branch Transfers",
        subtitle: "Track stock across branches/backrooms, adjust shrinkage/damage, and move cartons between locations.",
        steps: [
          "Apply cycle count or spoilage adjustments (+/-) anytime under Adjustment.",
          "Move cartons between Central Backroom and Branch Stores via Transfer Stock.",
          "Monitor real-time bin quantities in the table below.",
        ],
        tip: "Ledger adjustments preserve audit notes for monthly shrinkage review.",
      },
      reports: {
        title: "Bulk Dispatches, Printable Memos & Exports",
        subtitle: "Record bulk customer dispatches, print delivery memos, and export CSV/Excel inventory reports.",
        steps: [
          "Choose source Store/Backroom, Product, Customer, Destination, and Quantity.",
          "Submit Dispatch to update stock immediately.",
          "Click Print Memo to print an official delivery receipt with issuer phone contact.",
        ],
        tip: "Export Excel files daily for accounting or tax audits.",
      },
      imports: {
        title: "Bulk Store Excel & CSV Import",
        subtitle: "Upload mixed English/Bangla supermarket stock sheets — stores, distributors, and quantities map automatically.",
        steps: [
          "Upload your .xlsx or .csv file.",
          "Verify column mappings (Code, Product, Category, Quantity, Warehouse, Vendor).",
          "Approve import to populate shelves, backrooms, and distributors together.",
        ],
        tip: "You can re-upload updated sheets safely; existing item codes update instead of duplicating.",
      },
      ai: {
        title: "Retail AI Assistant & Smart Replenishment",
        subtitle: "Ask which shelves need immediate restock, find slow-moving items, or check distributor orders.",
        steps: [
          "Check your Company & Data Profile summary to verify detected categories and stock health.",
          "Ask questions in plain English or Bangla about reorders, dormant stock, or receiving rules.",
          "Upload store receiving or expiry-rotation policies into the Knowledge Base.",
        ],
        tip: "AI identifies 60-day dormant stock so you can discount slow-moving goods.",
      },
    },
    aiStarterQuestions: [
      { label: "Which store items need urgent restock?", question: "Which supermarket products are below minimum stock level and what should we reorder?" },
      { label: "Slow-moving items (60 days)", question: "Show products with no movement in the last 60 days so we can clear shelf space." },
      { label: "Stock across branches & backrooms", question: "Summarize current stock across all stores and backrooms." },
      { label: "Inspect our company setup", question: "Inspect our uploaded company data and explain how our business operates and what we need next." },
    ],
  },

  DEFAULT: {
    sector: "Distribution & Fulfillment",
    badgeLabel: "Warehouse & Supply Chain Operations",
    navLabels: {
      dashboard: "Dashboard Overview",
      products: "Products & Item Catalog",
      warehouses: "Warehouses & Storage",
      suppliers: "Suppliers & Vendors",
      customers: "Customers & Approvals",
      procurement: "Purchase Orders & Receiving",
      inventory: "Inventory & Stock Transfers",
      reports: "Dispatch Memos & Reports",
      imports: "Excel & CSV Upload",
      ai: "AI Assistant & Insights",
    },
    terms: {
      itemSingular: "Product / Item",
      itemPlural: "Products & Items",
      itemCodeLabel: "Item Code",
      warehouseSingular: "Warehouse",
      warehousePlural: "Warehouses",
      supplierSingular: "Supplier / Vendor",
      supplierPlural: "Suppliers & Vendors",
      customerSingular: "Customer / Buyer",
      customerPlural: "Customers & Buyers",
      unitPlaceholder: "pcs, kg, box",
      categoryPlaceholder: "General, Raw Materials, Packaging",
    },
    examples: {
      sku: "ITEM-101",
      productName: "Standard Industrial Component",
      category: "General",
      unit: "pcs",
      warehouseCode: "WH-MAIN",
      warehouseName: "Main Central Warehouse",
      city: "Dhaka",
      rackCode: "BIN-A01",
      supplierCode: "SUP-01",
      supplierName: "Primary Supply Partner",
      customerName: "Enterprise Client Ltd",
      destination: "Dhaka Central Hub",
    },
    guides: {
      dashboard: {
        title: "Warehouse Operations Control Center",
        subtitle: "Monitor inventory totals, storage sites, open orders, and low-stock warnings in one view.",
        steps: [
          "Upload your Excel/CSV spreadsheet or add Products, Warehouses, and Suppliers.",
          "Place Purchase Orders and click Receive Goods to increase live warehouse stock.",
          "Issue Customer Dispatches and print official Memos with verified staff attribution.",
        ],
        tip: "Set your exact industry in Settings, Team & Security so ZUVVO tailors forms and AI to your business.",
      },
      products: {
        title: "Products & Item Catalog",
        subtitle: "All tracked company items with item codes, categories, minimum reorder levels, and spreadsheet attributes.",
        steps: [
          "Search by item code, product name, or category.",
          "Add items directly above or upload Excel/CSV spreadsheets for bulk setup.",
          "Configure Minimum Level so low-stock warnings appear automatically.",
        ],
        tip: "Extra columns uploaded via Excel appear as clean attribute tags on each item.",
      },
      warehouses: {
        title: "Warehouses & Storage Locations",
        subtitle: "Manage physical warehouse sites, storage zones, aisles, and rack coordinates.",
        steps: [
          "Add every physical warehouse site with a short unique code (e.g., WH-MAIN, DHK-01).",
          "Add rack/bin locations inside each warehouse for structured putaway.",
          "Warehouses found inside uploaded Excel/CSV files are created automatically.",
        ],
        tip: "Use multiple warehouses to unlock Inter-Warehouse Stock Transfers.",
      },
      suppliers: {
        title: "Suppliers & Vendors Directory",
        subtitle: "Manage supplier contacts, lead times in days, and reliability tracking.",
        steps: [
          "Add at least one Supplier so you can create Purchase Orders.",
          "Record accurate lead days and contact phone/email.",
          "Vendor or Mill columns in uploaded spreadsheets are also extracted here automatically.",
        ],
        tip: "Reliable supplier data improves AI replenishment suggestions.",
      },
      customers: {
        title: "Customers & Edit Approvals",
        subtitle: "Manage buyer accounts and review pending staff edits under Corporate Mode.",
        steps: [
          "Register repeat customers with phone and delivery address.",
          "Under Corporate Mode, employee edits require Senior Employee or Manager approval here.",
          "Select saved customers during Dispatch to prefill shipping details.",
        ],
        tip: "Buyers uploaded in spreadsheets are imported cleanly with creator audit records.",
      },
      procurement: {
        title: "Purchase Orders & Goods Receiving",
        subtitle: "Create vendor replenishment orders, receive arriving shipments into warehouse stock, and print memos.",
        steps: [
          "Select 1) Supplier / Vendor, 2) Receiving Warehouse, and 3) Product Item.",
          "Enter Order Quantity and Unit Cost, then click Create Purchase Order.",
          "When stock arrives, enter received quantities and click Receive Goods to add stock immediately.",
        ],
        tip: "Missing a Supplier or Warehouse? Add one directly below or switch to Suppliers / Warehouses.",
      },
      inventory: {
        title: "Inventory Balances & Inter-Warehouse Transfers",
        subtitle: "Inspect live stock by warehouse, apply count adjustments, and transfer stock safely.",
        steps: [
          "Use Stock Adjustment (+/-) to reconcile physical cycle counts.",
          "Use Inter-Warehouse Transfer to move stock between two configured warehouses.",
          "Every action writes a permanent entry to the Stock Ledger.",
        ],
        tip: "Transfers validate available on-hand quantities atomically so stock never goes negative.",
      },
      reports: {
        title: "Dispatch Orders, Printable Memos & Reports",
        subtitle: "Ship items to customers, print verified delivery memos, and download CSV or Excel reports.",
        steps: [
          "Pick source Warehouse, Item, saved Customer (or custom buyer), Destination, and Quantity.",
          "Click Dispatch Order to deduct stock and record your staff attribution.",
          "Use Print Memo for a clean delivery memo or Export Excel/CSV for offline reporting.",
        ],
        tip: "Every dispatch memo locks the logged-in issuer's name and phone number.",
      },
      imports: {
        title: "AI Excel & CSV Upload",
        subtitle: "Upload Bangla, English, or messy mixed spreadsheets — ZUVVO maps headers and extracts stock automatically.",
        steps: [
          "Drop your .xlsx or .csv file above (noise header rows and Bangla digits like ১৫০ are handled cleanly).",
          "Review detected column mappings and data-quality notes.",
          "Click Approve & Commit — items, stock, warehouses, suppliers, and buyers populate automatically.",
        ],
        tip: "Uploaded spreadsheets remain encrypted at rest using dedicated company encryption keys.",
      },
      ai: {
        title: "AI Assistant, Hybrid RAG & Insights",
        subtitle: "Inspect AI's understanding of your business data and ask operational questions.",
        steps: [
          "Inspect the Company & Data Profile card to see detected sectors, categories, and readiness checks.",
          "Ask the AI Assistant in plain English or Bangla about stock, reorders, suppliers, or SOPs.",
          "Upload internal warehouse SOPs in the Knowledge Base for grounded document search.",
        ],
        tip: "All AI usage tracks strictly against your workspace onboarding budget.",
      },
    },
    aiStarterQuestions: [
      { label: "Low stock & reorder priorities", question: "Which products are below their minimum stock level and what should we reorder?" },
      { label: "Inspect how our business operates", question: "Inspect our uploaded company data and explain how our business operates and what we need next." },
      { label: "Warehouse stock overview", question: "Summarize current inventory across all warehouses." },
      { label: "60-day dormant products", question: "Show products with no movement in the last 60 days." },
    ],
  },
};

type LocalizedSectorBn = {
  badgeLabel: string;
  navLabels: Record<SectionKey, string>;
  terms: IndustryProfile["terms"];
  guides: Record<SectionKey, SectionGuideCopy>;
  aiStarterQuestions: Array<{ label: string; question: string }>;
};

const PROFILES_BN: Record<string, LocalizedSectorBn> = {
  "RMG & Garments": {
    badgeLabel: "আরএমজি ও গার্মেন্টস ফ্যাক্টরি মোড",
    navLabels: {
      dashboard: "ফ্যাক্টরি একনজরে",
      products: "কাপড়, সুতা ও ট্রিমস ক্যাটালগ",
      warehouses: "ফ্যাক্টরি স্টোর ও বন্ডেড গুদাম",
      suppliers: "মিল ও ট্রিম সাপ্লায়ার",
      customers: "গার্মেন্টস বায়ার ও অনুমোদন",
      procurement: "মিল অর্ডার ও মালামাল গ্রহণ",
      inventory: "স্টক ব্যালেন্স ও ফ্লোর স্থানান্তর",
      reports: "বায়ার ডিসপ্যাচ ও গেট মেমো",
      imports: "এক্সেল ও সিএসভি আপলোড",
      ai: "এআই সহকারী ও বিশ্লেষণ",
    },
    terms: {
      itemSingular: "কাপড় / ট্রিমস পণ্য",
      itemPlural: "কাপড়, সুতা ও ট্রিমস",
      itemCodeLabel: "আইটেম / লট কোড",
      warehouseSingular: "ফ্যাক্টরি স্টোর / বন্ডেড গুদাম",
      warehousePlural: "ফ্যাক্টরি স্টোর ও বন্ডেড গুদাম",
      supplierSingular: "মিল / ট্রিম সাপ্লায়ার",
      supplierPlural: "মিল ও ট্রিম সাপ্লায়ার",
      customerSingular: "গার্মেন্টস বায়ার",
      customerPlural: "গার্মেন্টস বায়ার",
      unitPlaceholder: "কেজি, গজ, কোন, পিস",
      categoryPlaceholder: "নিট ফেব্রিক, ওভেন, জিপার ও ট্রিমস",
    },
    guides: {
      dashboard: {
        title: "আরএমজি ফ্যাক্টরি স্টোর কন্ট্রোল সেন্টার",
        subtitle: "নিট ও ওভেন কাপড়ের লট, সুইং থ্রেড, ট্রিমস বাফার এবং বায়ার ডিসপ্যাচ একনজরে দেখুন।",
        steps: [
          "এক্সেল ও সিএসভি আপলোড পাতায় আপনার বাংলা/ইংরেজি ফাইল দিন — ZUVVO স্টোর, মিল ও বায়ার অটোমেটিক তৈরি করবে।",
          "সুইং লাইনে সংকট হওয়ার আগেই মিল অর্ডার ও মালামাল গ্রহণ থেকে কম স্টকের কাপড় বা জিপার অর্ডার দিন।",
          "স্বাক্ষরিত রিসিভিং মেমো ও বায়ার গেট পাস কর্মীর মোবাইল নম্বরসহ প্রিন্ট করুন।",
        ],
        tip: "শিটের Buyer, Style No, GSM Spec, Sewing Line এবং Vendor/Mill কলামগুলো এআই নিজেই পড়ে ও খুঁজে বের করে।",
      },
      products: {
        title: "কাপড়, সুতা, জিপার ও প্যাকিং ক্যাটালগ",
        subtitle: "সব গার্মেন্টস কাঁচামাল, আইটেম কোড, ন্যূনতম স্টক সতর্কতা, জিএসএম ও বায়ারের তথ্য।",
        steps: [
          "সার্চ বক্সে কোড, কাপড়ের নাম, ক্যাটাগরি বা বায়ারের স্টাইল দিয়ে খুঁজুন।",
          "উপরে নতুন পণ্য যোগ করুন অথবা এক্সেল/সিএসভি আপলোড দিয়ে একসাথে শত শত পণ্য আনুন।",
          "ন্যূনতম স্টক সীমা ঠিক রাখুন যাতে কাটিং বা সুইং লাইনে মাল ফুরানোর আগে এআই সতর্ক করে।",
        ],
        tip: "প্রতিটি পণ্যের পাশে Buyer, Style No, GSM ও Sewing Line সুন্দর ট্যাগ আকারে দেখা যায়।",
      },
      warehouses: {
        title: "ফ্যাক্টরি স্টোর, বন্ডেড জোন ও ফ্লোর র‍্যাক",
        subtitle: "সেন্ট্রাল ফেব্রিক গুদাম, ইপিজেড বন্ডেড স্টোর, ফিনিশিং ফ্লোর এবং র‍্যাক/বিন পরিচালনা করুন।",
        steps: [
          "প্রতিটি স্টোর বা বন্ডেড ইউনিট (যেমন CTG-BOND, SAVAR-EPZ, GZP-KNIT) শহরের নামসহ তৈরি করুন।",
          "ডাই লট দ্রুত খুঁজে পেতে জোন, আইল ও র‍্যাক বিন যোগ করুন।",
          "আপলোড করা সিএসভি ফাইলে থাকা গুদামগুলো অনুমোদনের সাথে সাথেই অটোমেটিক যুক্ত হয়।",
        ],
        tip: "সেটিংস থেকে চাইলে নির্দিষ্ট কর্মীকে শুধুমাত্র একটি স্টোরের দায়িত্ব দিতে পারবেন।",
      },
      suppliers: {
        title: "টেক্সটাইল মিল, ডাইং হাউস ও ট্রিম সাপ্লায়ার",
        subtitle: "সুতা ও কাপড়ের মিল, জিপার ও লেবেল সাপ্লায়ার, ডেলিভারি সময় ও বিশ্বাসযোগ্যতা দেখুন।",
        steps: [
          "ডেলিভারি দিন (লিড টাইম) ও যোগাযোগ নম্বরসহ মিল এবং সাপ্লায়ার যুক্ত করুন।",
          "এক্সেল বা সিএসভি ফাইলের Vendor / Mill কলাম থেকে সাপ্লায়ার অটোমেটিক এখানে চলে আসে।",
          "অন্তত একটি মিল বা সাপ্লায়ার থাকলে সাথে সাথেই ক্রয় আদেশ (পারচেজ অর্ডার) দেওয়া যায়।",
        ],
        tip: "সঠিক ডেলিভারি দিন দিলে শিপমেন্টের আগেই এআই আপনাকে রিঅর্ডার মনে করিয়ে দেবে।",
      },
      customers: {
        title: "গার্মেন্টস বায়ার ও এডিট অনুমোদন",
        subtitle: "আন্তর্জাতিক বায়ার ও বাইং হাউস পরিচালনা এবং কর্পোরেট মোডে কর্মীদের এডিট অনুমোদন।",
        steps: [
          "বায়িং হাউস বা বায়ার হাতে যোগ করুন অথবা সিএসভি আপলোডের Buyer কলাম থেকে অটোমেটিক আনুন।",
          "কর্পোরেট মোড চালু থাকলে কর্মীদের পরিবর্তন সিনিয়র বা ম্যানেজারের অনুমোদনের জন্য এখানে আসে।",
          "বায়ার ডিসপ্যাচ করার সময় সেভ করা বায়ার এক ক্লিকেই বেছে নিন।",
        ],
        tip: "কর্পোরেট মোডে কর্মীরা নতুন বায়ার ও অর্ডার যোগ করতে পারলেও মুছে ফেলা সম্পূর্ণ বন্ধ থাকে।",
      },
      procurement: {
        title: "মিল ক্রয় আদেশ (অর্ডার) ও মালামাল গ্রহণ",
        subtitle: "মিল বা ট্রিম সাপ্লায়ারকে অর্ডার দিন, ডেলিভারি এলে বন্ডেড স্টোরে গ্রহণ করুন এবং ভেরিফায়েড মেমো প্রিন্ট করুন।",
        steps: [
          "১) মিল / সাপ্লায়ার, ২) যে ফ্যাক্টরি স্টোরে মাল ঢুকবে এবং ৩) কাপড় বা ট্রিমস পণ্য বেছে নিন।",
          "অর্ডারের পরিমাণ (কেজি, গজ, কোন বা পিস) ও প্রতি ইউনিট দাম লিখে ক্রয় আদেশ তৈরি করুন।",
          "ফ্যাক্টরি গেটে ট্রাক এলে প্রাপ্ত পরিমাণ লিখে 'মালামাল বুঝে নিন' চাপলেই স্টক বেড়ে যাবে।",
        ],
        tip: "প্রতিটি অর্ডারের প্রিন্ট মেমোতে অর্ডারকারীর আসল নাম ও মোবাইল নম্বর স্থায়ীভাবে লেখা থাকে।",
      },
      inventory: {
        title: "স্টোর ব্যালেন্স ও আন্তঃগুদাম স্থানান্তর",
        subtitle: "প্রতি স্টোরের লাইভ স্টক দেখুন, স্টক গণনার হিসাব সংশোধন করুন এবং এক গুদাম থেকে অন্য গুদামে পাঠান।",
        steps: [
          "বাস্তব গণনার সাথে স্টক মেলাতে 'স্টক হিসাব সংশোধন' (+ বা -) ব্যবহার করুন।",
          "সেন্ট্রাল স্টোর থেকে কাটিং বা সুইং ফ্লোরে মাল পাঠাতে 'স্টক স্থানান্তর' ব্যবহার করুন।",
          "প্রতিটি লেনদেন স্থায়ীভাবে স্টক লেজারে সংরক্ষিত থাকে।",
        ],
        tip: "মজুদের চেয়ে বেশি বিয়োগ বা স্থানান্তর সিস্টেম নিজেই আটকে দেয় যাতে ভুল না হয়।",
      },
      reports: {
        title: "বায়ার ডেলিভারি অর্ডার, গেট মেমো ও রিপোর্ট",
        subtitle: "বায়ার বা সাব-কন্ট্রাক্টরের কাছে ডেলিভারি পাঠান, স্বাক্ষরিত গেট মেমো প্রিন্ট করুন এবং এক্সেল ডাউনলোড করুন।",
        steps: [
          "কোন স্টোর থেকে কোন পণ্য যাবে, বায়ার ও গন্তব্যের ঠিকানা এবং পরিমাণ দিন।",
          "ডিসপ্যাচ দিন ক্লিক করলে সাথে সাথে স্টক কমবে এবং আপনার নাম-নম্বর রেকর্ড হবে।",
          "যেকোনো সারির 'মেমো প্রিন্ট' চাপলে চালান ও গেট পাস প্রিন্ট করার পেজ খুলবে।",
        ],
        tip: "অ্যাকাউন্টিংয়ের জন্য যেকোনো সময় সম্পূর্ণ স্টক এক্সেল (.xlsx) বা সিএসভি ডাউনলোড করতে পারবেন।",
      },
      imports: {
        title: "বাংলা ও ইংরেজি মিশ্রিত আরএমজি এক্সেল/সিএসভি আপলোড",
        subtitle: "নিট, ওভেন, ট্রিমস বা প্যাকিং শিট দিন — ZUVVO কলাম চিনে স্টোর, মিল, বায়ার ও স্টক অটোমেটিক সেভ করবে।",
        steps: [
          "আপনার .xlsx বা .csv ফাইল এখানে ছাড়ুন (বাংলা সংখ্যা যেমন ১৫০ ও বাংলা-ইংরেজি হেডার কাজ করে)।",
          "সনাক্ত করা কলাম ম্যাপিং (পণ্য কোড, নাম, পরিমাণ, গুদাম, মিল, বায়ার, জিএসএম) যাচাই করুন।",
          "'অনুমোদন করে ডাটাবেসে সেভ করুন' চাপলে পণ্য, স্টক, স্টোর, মিল ও বায়ার একসাথে সেভ হবে।",
        ],
        tip: "মূল এক্সেল ফাইল প্রতিটি কোম্পানির আলাদা এনক্রিপশন চাবি দিয়ে সুরক্ষিত থাকে।",
      },
      ai: {
        title: "আরএমজি এআই সহকারী ও বুদ্ধিমান বিশ্লেষণ",
        subtitle: "কাপড়ের লট, বায়ার অর্ডার, সুইং লাইনের ট্রিমস, মিলের দেরি এবং কোম্পানির সেটআপ নিয়ে বাংলায় বা ইংরেজিতে প্রশ্ন করুন।",
        steps: [
          "নিচে 'কোম্পানি ও ডাটা বিশ্লেষণ' দেখে নিশ্চিত হোন এআই আপনার ব্যবসার ধরন ঠিকমতো বুঝেছে কিনা।",
          "এআই সহকারীকে স্টক, কম-মজুদ বা জরুরি অর্ডার নিয়ে প্রশ্ন করুন।",
          "কোম্পানির নিয়মাবলিতে রিসিভিং বা কোয়ালিটি চেকিং এসওপি আপলোড করলে তাৎক্ষণিক উত্তর পাবেন।",
        ],
        tip: "এআই আপনার লাইভ ডাটাবেস হিসাব এবং আপলোড করা নথিপত্র একসাথে বিশ্লেষণ করে উত্তর দেয়।",
      },
    },
    aiStarterQuestions: [
      { label: "কোন কাপড় ও ট্রিমস কম আছে?", question: "আমাদের কোন কোন আরএমজি কাপড় বা ট্রিমস ন্যূনতম স্টকের নিচে আছে এবং কোন মিলে অর্ডার দিতে হবে?" },
      { label: "আমাদের ফ্যাক্টরি ডাটা বিশ্লেষণ", question: "আমাদের আপলোড করা ডাটা দেখে বলুন কোম্পানি কীভাবে চলে এবং পরের জরুরি কাজ কী?" },
      { label: "সব বন্ডেড ও ফ্যাক্টরি স্টোরের স্টক", question: "আমাদের সব গুদাম ও বন্ডেড স্টোরে বর্তমানে মোট কত স্টক আছে তার তালিকা দিন।" },
      { label: "৬০ দিনে নড়াচড়া না হওয়া স্টক", question: "গত ৬০ দিনে কোনো লেনদেন হয়নি এমন পণ্যগুলো দেখান এবং গত মাসের সাথে তুলনা করুন।" },
    ],
  },

  "Construction Materials (Cement, Rod & Hardware)": {
    badgeLabel: "সিমেন্ট, রড ও হার্ডওয়্যার ডিপো মোড",
    navLabels: {
      dashboard: "ডিপো ও ইয়ার্ড একনজরে",
      products: "সিমেন্ট, রড ও হার্ডওয়্যার",
      warehouses: "ডিপো, শেড ও স্টক ইয়ার্ড",
      suppliers: "মিল ও হোলসেলার",
      customers: "ঠিকাদার ও সাইট ক্রেতা",
      procurement: "মিল অর্ডার ও ট্রাক গ্রহণ",
      inventory: "ইয়ার্ড স্টক ও স্থানান্তর",
      reports: "সাইট ডেলিভারি মেমো ও রিপোর্ট",
      imports: "এক্সেল ও সিএসভি আপলোড",
      ai: "এআই সহকারী ও বিশ্লেষণ",
    },
    terms: {
      itemSingular: "নির্মাণ সামগ্রী / পণ্য",
      itemPlural: "সিমেন্ট, রড ও হার্ডওয়্যার",
      itemCodeLabel: "মালপত্র কোড",
      warehouseSingular: "ডিপো / সিমেন্ট শেড",
      warehousePlural: "ডিপো ও স্টোরেজ শেড",
      supplierSingular: "মিল / ডিলার",
      supplierPlural: "সিমেন্ট ও স্টিল মিল",
      customerSingular: "ঠিকাদার / ক্রেতা",
      customerPlural: "ঠিকাদার ও সাইট ক্রেতা",
      unitPlaceholder: "ব্যাগ, টন, কয়েল, পিস",
      categoryPlaceholder: "পোর্টল্যান্ড সিমেন্ট, এমএস রড, হার্ডওয়্যার",
    },
    guides: {
      dashboard: {
        title: "নির্মাণ সামগ্রী ডিপো কন্ট্রোল সেন্টার",
        subtitle: "সিমেন্ট ব্যাগ, রডের টন হিসাব, শেডের মজুদ এবং সাইট ডেলিভারি একনজরে দেখুন।",
        steps: [
          "স্টক শিট আপলোড করুন অথবা সিমেন্ট, রড ও হার্ডওয়্যার পণ্য ন্যূনতম সতর্কতাসহ যোগ করুন।",
          "মজুদ কমে গেলে মিল অর্ডার তৈরি করে ডিপোতে ট্রাক রিসিভ করুন।",
          "ঠিকাদারদের সাইটে মাল পাঠিয়ে ড্রাইভারের জন্য স্বাক্ষরিত চালান মেমো প্রিন্ট করুন।",
        ],
        tip: "শুকনো সিমেন্ট শেড ও খোলা রড ইয়ার্ড আলাদা গুদাম হিসেবে রাখলে হিসাব পরিষ্কার থাকে।",
      },
      products: {
        title: "সিমেন্ট, রড ও হার্ডওয়্যার ক্যাটালগ",
        subtitle: "ব্র্যান্ড, রডের গ্রেড ও সাইজ, বস্তার ওজন এবং ন্যূনতম সতর্কতা সীমা পরিচালনা করুন।",
        steps: [
          "সহজ কোড (যেমন CEM-50KG, ROD-16MM) ও একক (ব্যাগ, টন, পিস) দিয়ে পণ্য যোগ করুন।",
          "বেশি পণ্য থাকলে এক্সেল/সিএসভি আপলোড থেকে একসাথে ইমপোর্ট করুন।",
          "নির্মাণ মৌসুমে সংকট এড়াতে সঠিক ন্যূনতম স্টক সীমা সেট করুন।",
        ],
        tip: "এক্সেলের গ্রেড, ব্যাচ বা ব্র্যান্ড কলাম প্রতিটি পণ্যের সাথে দেখা যায়।",
      },
      warehouses: {
        title: "ডিপো, কভার্ড সিমেন্ট শেড ও ইয়ার্ড",
        subtitle: "আলাদা সিমেন্ট গোডাউন, স্টিল ইয়ার্ড ও খুচরা বিক্রয়কেন্দ্র পরিচালনা করুন।",
        steps: [
          "প্রতিটি শেড বা ডিপো কোড ও শহরের নামসহ তৈরি করুন।",
          "সহজে লোড-আনলোডের জন্য বে বা তাকের অবস্থান যোগ করুন।",
          "সিএসভিতে থাকা ডিপো কোড অনুমোদনের সাথেই তৈরি হয়ে যায়।",
        ],
        tip: "প্রতিটি শেডের আলাদা স্টক ব্যালেন্স ও স্থানান্তর হিসাব থাকে।",
      },
      suppliers: {
        title: "সিমেন্ট কারখানা, স্টিল মিল ও ডিস্ট্রিবিউটর",
        subtitle: "মিলের ফোন নম্বর, ডেলিভারি সময় (দিন) এবং নির্ভরযোগ্যতা সংরক্ষণ করুন।",
        steps: [
          "ক্রয় আদেশ দেওয়ার আগে আপনার প্রধান সিমেন্ট ও রড মিলগুলো যোগ করুন।",
          "লিড টাইম (যেমন ৩-৭ দিন) লিখে রাখলে এআই সময়মতো রিঅর্ডার পরামর্শ দেবে।",
          "সিএসভি শিটের ভেন্ডর কলাম থেকেও সাপ্লায়ার অটোমেটিক যুক্ত হয়।",
        ],
        tip: "বর্ষা বা জরুরি সময়ের জন্য বিকল্প সাপ্লায়ার সেভ করে রাখুন।",
      },
      customers: {
        title: "ঠিকাদার, ডেভেলপার ও খুচরা ক্রেতা",
        subtitle: "নিয়মিত কন্ট্রাক্টরদের সাইট ঠিকানা ও কর্পোরেট এডিট অনুমোদন দেখুন।",
        steps: [
          "ঠিকাদারের মোবাইল নম্বর ও সাইটের ঠিকানাসহ তালিকাভুক্ত করুন।",
          "কর্পোরেট মোডে কর্মীদের পরিবর্তন সিনিয়রের অনুমোদনে সেভ হয়।",
          "ডেলিভারি করার সময় সেভ করা ঠিকাদার এক ক্লিকেই বেছে নিন।",
        ],
        tip: "প্রতিটি ডেলিভারি মেমোতে কর্মীর নম্বর থাকায় ট্রাক ড্রাইভার সহজে যোগাযোগ করতে পারেন।",
      },
      procurement: {
        title: "মিল রিঅর্ডার ও ট্রাক মালামাল গ্রহণ",
        subtitle: "মিল থেকে সিমেন্ট ব্যাগ বা রড অর্ডার দিন, ডিপোতে ট্রাক নামার পর স্টকে তুলুন এবং মেমো প্রিন্ট করুন।",
        steps: [
          "১) মিল / সাপ্লায়ার, ২) ডিপো / শেড এবং ৩) সিমেন্ট বা রড আইটেম বেছে নিন।",
          "অর্ডারের পরিমাণ (ব্যাগ বা টন) ও প্রতি ইউনিট দাম দিয়ে অর্ডার তৈরি করুন।",
          "ট্রাক আনলোড হলে প্রাপ্ত সংখ্যা লিখে 'মালামাল বুঝে নিন' চাপুন।",
        ],
        tip: "গেটকিপার ও হিসাব বিভাগের জন্য প্রতিটি অর্ডারের প্রিন্ট মেমো ব্যবহার করুন।",
      },
      inventory: {
        title: "ডিপো স্টক ও আন্তঃইয়ার্ড স্থানান্তর",
        subtitle: "মালপত্রের মজুদ পরীক্ষা করুন, নষ্ট ব্যাগ বাদ দিন এবং শাখা ডিপোতে পাঠান।",
        steps: [
          "হিসাব সংশোধনে (+ যোগ / - বিয়োগ) বাস্তব মজুদ ও ড্যামেজ ঠিক করুন।",
          "প্রধান ডিপো থেকে সাইট বা শাখা ইয়ার্ডে স্টক স্থানান্তর করুন।",
          "নিচের টেবিলে সব লেনদেনের ইতিহাস দেখুন।",
        ],
        tip: "প্রতিটি সংশোধনের স্থায়ী অডিট রেকর্ড সংরক্ষিত থাকে।",
      },
      reports: {
        title: "সাইট ডেলিভারি চালান, প্রিন্ট মেমো ও রিপোর্ট",
        subtitle: "প্রজেক্ট সাইটে মাল পাঠান, চালান মেমো প্রিন্ট করুন এবং এক্সেল শিট ডাউনলোড করুন।",
        steps: [
          "কোন শেড থেকে কোন মাল, ঠিকাদার, সাইটের ঠিকানা ও পরিমাণ বেছে নিন।",
          "ডিসপ্যাচ দিন চাপলে সাথে সাথে স্টক কমে মেমো তৈরি হবে।",
          "প্রিন্ট মেমো চাপলে ডেলিভারি চালান প্রিন্ট করতে পারবেন।",
        ],
        tip: "দৈনিক বিক্রির হিসাব মেলাতে এক্সেল (.xlsx) বা সিএসভি এক্সপোর্ট করুন।",
      },
      imports: {
        title: "সিমেন্ট, রড ও হার্ডওয়্যার এক্সেল/সিএসভি আপলোড",
        subtitle: "বাংলা বা ইংরেজি স্টক রেজিস্টার আপলোড করুন — শেড, মিল ও মজুদ অটোমেটিক সেভ হবে।",
        steps: [
          "কোড, পরিমাণ, ডিপো ও মিলের নামসহ .xlsx বা .csv ফাইল আপলোড করুন।",
          "কলাম ম্যাপিং ও ডাটার মান ঠিক আছে কিনা যাচাই করুন।",
          "অনুমোদন করলে সব মালপত্র, ডিপো ও মিল একসাথে ডাটাবেসে যোগ হবে।",
        ],
        tip: "বাংলা সংখ্যা ও টাকার চিহ্ন (৳১,২৫০) সিস্টেম নিজেই পরিষ্কার করে নেয়।",
      },
      ai: {
        title: "নির্মাণ সামগ্রী এআই সহকারী ও বিশ্লেষণ",
        subtitle: "কম থাকা সিমেন্ট/রড, ডিপোর মজুদ বা ডেলিভারি নিয়ে বাংলায় প্রশ্ন করুন।",
        steps: [
          "আপলোড করা ডাটার সারাংশ দেখে কোম্পানির অবস্থান বুঝে নিন।",
          "ক্লিকযোগ্য প্রশ্ন বেছে নিন বা নিজে টাইপ করে জিজ্ঞাসা করুন।",
          "মাল নামানোর নিয়ম বা কোয়ালিটি এসওপি ডকুমেন্টে সেভ করুন।",
        ],
        tip: "এআই লাইভ মজুদ ও নিয়মভিত্তিক রিঅর্ডার পরামর্শ আলাদা করে দেখায়।",
      },
    },
    aiStarterQuestions: [
      { label: "কোন সিমেন্ট ও রডের স্টক কম?", question: "আমাদের কোন কোন সিমেন্ট, রড বা হার্ডওয়্যার ন্যূনতম সীমার নিচে আছে?" },
      { label: "সব ডিপো ও শেডের মজুদ", question: "আমাদের সব ডিপো ও সিমেন্ট শেডে মোট কত মজুদ আছে দেখান।" },
      { label: "আমাদের ডাটা বিশ্লেষণ", question: "আপলোড করা ডাটা অনুযায়ী আমাদের ব্যবসা কীভাবে চলে এবং কী করণীয়?" },
      { label: "শীর্ষ ঠিকাদার ও ডেলিভারি", question: "আমাদের সবচেয়ে বড় ঠিকাদার বা ক্রেতা কারা?" },
    ],
  },

  "Supermarket & Retail Store": {
    badgeLabel: "সুপারমার্কেট ও খুচরা দোকান মোড",
    navLabels: {
      dashboard: "স্টোর একনজরে",
      products: "দোকানের পণ্য ও বারকোড",
      warehouses: "বিক্রয় ফ্লোর ও স্টোর রুম",
      suppliers: "ডিস্ট্রিবিউটর ও হোলসেলার",
      customers: "হোলসেল ও নিয়মিত ক্রেতা",
      procurement: "রিঅর্ডার ও ডেলিভারি গ্রহণ",
      inventory: "শেলফ স্টক ও ব্যাকরুম স্থানান্তর",
      reports: "ডিসপ্যাচ, মেমো ও রিপোর্ট",
      imports: "এক্সেল ও সিএসভি আপলোড",
      ai: "এআই সহকারী ও বিশ্লেষণ",
    },
    terms: {
      itemSingular: "দোকানের পণ্য",
      itemPlural: "দোকানের পণ্যসমূহ",
      itemCodeLabel: "বারকোড / পণ্য কোড",
      warehouseSingular: "স্টোর / ব্যাকরুম",
      warehousePlural: "দোকান ও ব্যাকরুম",
      supplierSingular: "ডিস্ট্রিবিউটর / ভেন্ডর",
      supplierPlural: "ডিস্ট্রিবিউটর ও হোলসেলার",
      customerSingular: "ক্রেতা / হোলসেল গ্রাহক",
      customerPlural: "ক্রেতা ও গ্রাহক",
      unitPlaceholder: "পিস, প্যাক, বোতল, কেজি",
      categoryPlaceholder: "মুদি, ডেইরি, পানীয়, গৃহস্থালি",
    },
    guides: {
      dashboard: {
        title: "সুপারমার্কেট স্টোর কন্ট্রোল সেন্টার",
        subtitle: "দ্রুত বিক্রিত মুদি পণ্য, ব্যাকরুম স্টক, কম-মজুদ সতর্কতা ও সাপ্লায়ার অর্ডার দেখুন।",
        steps: [
          "এক্সেল বা পিওএস শিট আপলোড করে দ্রুত দোকানের পণ্য ও মজুদ যুক্ত করুন।",
          "শেলফ খালি হওয়ার আগেই কম-স্টক তালিকা দেখে ডিস্ট্রিবিউটর অর্ডার দিন।",
          "ব্যাকরুম গুদাম থেকে বিক্রয় ফ্লোরে স্টক স্থানান্তর করুন।",
        ],
        tip: "চাল, তেল, দুধ ও পানীয়ের মতো দ্রুত চলা পণ্যে ন্যূনতম স্টক সীমা বেশি রাখুন।",
      },
      products: {
        title: "দোকানের পণ্য ও বারকোড ক্যাটালগ",
        subtitle: "বারকোড, আইল ক্যাটাগরি, প্যাক একক, ন্যূনতম সীমা ও কেনা-বেচা দাম দেখুন।",
        steps: [
          "বারকোড, পণ্যের নাম বা ক্যাটাগরি দিয়ে খুঁজুন।",
          "উপরে নতুন পণ্য যোগ করুন বা এক্সেল দিয়ে একসাথে ইমপোর্ট করুন।",
          "ব্র্যান্ড বা প্যাকের ধরন পণ্যের পাশে সহজে দেখে নিন।",
        ],
        tip: "সঠিক ন্যূনতম সীমা দিলে পণ্য ফুরানোর আগেই সতর্কবার্তা পাবেন।",
      },
      warehouses: {
        title: "শাখা দোকান ও ব্যাকরুম স্টোরেজ",
        subtitle: "ড্রাই ও কোল্ড ব্যাকরুম, শাখা স্টোর ও আইল/তাক পরিচালনা করুন।",
        steps: [
          "প্রতিটি শাখা দোকান ও কেন্দ্রীয় ব্যাকরুম যুক্ত করুন।",
          "দ্রুত কার্টন খুঁজে পেতে আইল বা বিন নম্বর দিন।",
          "এক্সেলে থাকা স্টোর কোড অনুমোদনের সাথেই তৈরি হয়ে যায়।",
        ],
        tip: "প্রয়োজনে ফ্লোর কর্মীকে নির্দিষ্ট শাখার অনুমতি দিতে পারেন।",
      },
      suppliers: {
        title: "এফএমসিজি ডিস্ট্রিবিউটর ও পাইকারি বিক্রেতা",
        subtitle: "সপ্তাহিক সাপ্লায়ারের ফোন নম্বর, ডেলিভারি দিন ও নির্ভরযোগ্যতা সংরক্ষণ করুন।",
        steps: [
          "সপ্তাহিক পণ্য নেওয়া ডিস্ট্রিবিউটরদের নাম ও ফোন যোগ করুন।",
          "লিড টাইম দিন দিয়ে রাখলে ছুটির দিনের আগেই অর্ডার মনে করানো হবে।",
          "এক্সেলের ভেন্ডর কলাম থেকে সাপ্লায়ার অটোমেটিক চলে আসে।",
        ],
        tip: "জরুরি চাহিদার জন্য ভেন্ডরের সরাসরি মোবাইল নম্বর সেভ রাখুন।",
      },
      customers: {
        title: "পাইকারি ক্রেতা, ক্যাফে ও কর্পোরেট গ্রাহক",
        subtitle: "নিয়মিত পাইকারি গ্রাহক এবং কর্মীদের এডিট অনুমোদন ব্যবস্থাপনা।",
        steps: [
          "ডেলিভারি ঠিকানা ও ফোন নম্বরসহ নিয়মিত গ্রাহকদের সেভ করুন।",
          "কর্পোরেট মোডে কর্মীদের পরিবর্তন সিনিয়রের অনুমোদনে কার্যকর হয়।",
          "ডিসপ্যাচের সময় তালিকা থেকে গ্রাহক বেছে নিন।",
        ],
        tip: "ক্যাশ-অন-ডেলিভারি বা কর্পোরেট বিলের জন্য প্রিন্ট মেমো খুব সহজ।",
      },
      procurement: {
        title: "ডিস্ট্রিবিউটর অর্ডার ও পণ্য গ্রহণ",
        subtitle: "ডিস্ট্রিবিউটরের কাছে অর্ডার দিন, ভ্যান থেকে কার্টন বুঝে নিয়ে স্টকে তুলুন ও মেমো প্রিন্ট করুন।",
        steps: [
          "১) ডিস্ট্রিবিউটর, ২) স্টোর/ব্যাকরুম এবং ৩) পণ্য বেছে নিন।",
          "পরিমাণ ও কেনা দাম দিয়ে ক্রয় আদেশ তৈরি করুন।",
          "ডেলিভারি এলে কার্টন গুনে 'মালামাল বুঝে নিন' ক্লিক করলেই স্টক বেড়ে যাবে।",
        ],
        tip: "অর্ডার করা ও প্রাপ্ত পরিমাণের হিসাব প্রতিটি অর্ডারে পরিষ্কার থাকে।",
      },
      inventory: {
        title: "শেলফ স্টক ও ব্যাকরুম থেকে দোকানে স্থানান্তর",
        subtitle: "ব্যাকরুম ও শাখার স্টক দেখুন, নষ্ট পণ্য বাদ দিন এবং কার্টন স্থানান্তর করুন।",
        steps: [
          "গণনার গরমিল বা মেয়াদোত্তীর্ণ পণ্য সংশোধনে (- বিয়োগ) ব্যবহার করুন।",
          "কেন্দ্রীয় ব্যাকরুম থেকে শাখা দোকানে পণ্য পাঠাতে স্থানান্তর ব্যবহার করুন।",
          "প্রতিটি পণ্যের বর্তমান মজুদ নিচে দেখুন।",
        ],
        tip: "মাসিক নষ্ট বা ঘাটতির হিসাব নোটসহ লেজারে থেকে যায়।",
      },
      reports: {
        title: "বাল্ক ডেলিভারি, প্রিন্ট মেমো ও এক্সপোর্ট রিপোর্ট",
        subtitle: "পাইকারি ডেলিভারি রেকর্ড করুন, মেমো প্রিন্ট করুন এবং এক্সেল ডাউনলোড করুন।",
        steps: [
          "কোন স্টোর, পণ্য, ক্রেতা, ঠিকানা ও পরিমাণ বেছে নিন।",
          "ডিসপ্যাচ দিন চাপলে স্টক সাথে সাথে কমে যাবে।",
          "ডেলিভারি রসিদ হিসেবে মেমো প্রিন্ট করুন বা এক্সেল নামিয়ে নিন।",
        ],
        tip: "হিসাব মেলানোর জন্য প্রতিদিন এক্সেল বা সিএসভি ডাউনলোড করতে পারেন।",
      },
      imports: {
        title: "সুপারমার্কেট এক্সেল ও সিএসভি আপলোড",
        subtitle: "বাংলা বা ইংরেজি পণ্যের তালিকা আপলোড করুন — দোকান ও ডিস্ট্রিবিউটর অটোমেটিক তৈরি হবে।",
        steps: [
          "আপনার .xlsx বা .csv ফাইল আপলোড করুন।",
          "বারকোড, নাম, ক্যাটাগরি, পরিমাণ ও ভেন্ডর কলাম ঠিক আছে কিনা দেখুন।",
          "অনুমোদন করলেই পণ্য, ব্যাকরুম ও সাপ্লায়ার একসাথে সেভ হবে।",
        ],
        tip: "একই কোডের নতুন ফাইল আপলোড করলে ডুপ্লিকেট না হয়ে মজুদ আপডেট হয়।",
      },
      ai: {
        title: "রিটেইল এআই সহকারী ও স্মার্ট রিঅর্ডার",
        subtitle: "কোন শেলফ দ্রুত খালি হচ্ছে, কোন পণ্য বিক্রি হচ্ছে না বা ডিস্ট্রিবিউটরের অবস্থা জানুন।",
        steps: [
          "কোম্পানি ও ডাটা প্রোফাইল দেখে স্টোরের ধরন যাচাই করুন।",
          "বাংলায় বা ইংরেজিতে রিঅর্ডার বা ধীরগতির পণ্য সম্পর্কে প্রশ্ন করুন।",
          "স্টোরের নীতিমালা বা এক্সপায়ারি নিয়ম এসওপি হিসেবে সেভ করুন।",
        ],
        tip: "৬০ দিন বিক্রি না হওয়া পণ্য চিহ্নিত করে ডিসকাউন্ট দেওয়ার সিদ্ধান্ত নিতে পারবেন।",
      },
    },
    aiStarterQuestions: [
      { label: "কোন পণ্যগুলো দ্রুত আনতে হবে?", question: "সুপারমার্কেটের কোন পণ্যগুলো ন্যূনতম স্টকের নিচে আছে এবং কতগুলো অর্ডার করতে হবে?" },
      { label: "৬০ দিন বিক্রি না হওয়া পণ্য", question: "গত ৬০ দিনে কোনো নড়াচড়া হয়নি এমন পণ্যগুলো দেখান।" },
      { label: "সব শাখা ও ব্যাকরুমের স্টক", question: "সব দোকান ও ব্যাকরুমের বর্তমান মজুদ দেখান।" },
      { label: "ব্যবসার ডাটা বিশ্লেষণ", question: "আমাদের আপলোড করা ডাটা অনুযায়ী ব্যবসা কীভাবে চলে এবং পরবর্তী করণীয় কী?" },
    ],
  },

  DEFAULT: {
    badgeLabel: "গুদাম ও সাপ্লাই চেইন অপারেশন",
    navLabels: {
      dashboard: "ড্যাশবোর্ড একনজরে",
      products: "পণ্য ও আইটেম ক্যাটালগ",
      warehouses: "গুদাম ও স্টোরেজ",
      suppliers: "সাপ্লায়ার ও ভেন্ডর",
      customers: "ক্রেতা ও অনুমোদন",
      procurement: "ক্রয় আদেশ ও মালামাল গ্রহণ",
      inventory: "স্টক ব্যালেন্স ও স্থানান্তর",
      reports: "ডেলিভারি মেমো ও রিপোর্ট",
      imports: "এক্সেল ও সিএসভি আপলোড",
      ai: "এআই সহকারী ও বিশ্লেষণ",
    },
    terms: {
      itemSingular: "পণ্য / আইটেম",
      itemPlural: "পণ্য ও আইটেমসমূহ",
      itemCodeLabel: "পণ্য কোড",
      warehouseSingular: "গুদাম / স্টোর",
      warehousePlural: "গুদামসমূহ",
      supplierSingular: "সাপ্লায়ার / ভেন্ডর",
      supplierPlural: "সাপ্লায়ার ও ভেন্ডর",
      customerSingular: "ক্রেতা / গ্রাহক",
      customerPlural: "ক্রেতা ও গ্রাহক",
      unitPlaceholder: "পিস, কেজি, বক্স",
      categoryPlaceholder: "সাধারণ, কাঁচামাল, প্যাকিং",
    },
    guides: {
      dashboard: {
        title: "গুদাম পরিচালনা কন্ট্রোল সেন্টার",
        subtitle: "সব পণ্যের মজুদ, গুদাম, খোলা অর্ডার ও কম-স্টক সতর্কতা একনজরে দেখুন।",
        steps: [
          "এক্সেল/সিএসভি ফাইল আপলোড করুন অথবা পণ্য, গুদাম ও সাপ্লায়ার যোগ করুন।",
          "ক্রয় আদেশ তৈরি করে মালামাল গ্রহণ করলেই লাইভ স্টক বেড়ে যাবে।",
          "ক্রেতার কাছে মাল পাঠিয়ে কর্মীর মোবাইল নম্বরসহ অফিসিয়াল মেমো প্রিন্ট করুন।",
        ],
        tip: "সেটিংসে গিয়ে সঠিক ব্যবসার ধরন বেছে নিলে সম্পূর্ণ ড্যাশবোর্ড আপনার ব্যবসার মতো হয়ে যাবে।",
      },
      products: {
        title: "পণ্য ও আইটেম ক্যাটালগ",
        subtitle: "পণ্য কোড, ক্যাটাগরি, ন্যূনতম স্টক সতর্কতা ও এক্সেল থেকে আসা অতিরিক্ত তথ্য।",
        steps: [
          "পণ্য কোড, নাম বা ক্যাটাগরি দিয়ে দ্রুত খুঁজুন।",
          "উপরে এককভাবে পণ্য যোগ করুন অথবা এক্সেল দিয়ে একসাথে আপলোড করুন।",
          "সর্বনিম্ন স্টক সীমা ঠিক করলে কম-মজুদ সতর্কতা অটোমেটিক পাবেন।",
        ],
        tip: "এক্সেলের অতিরিক্ত কলাম প্রতিটি পণ্যের পাশে সুন্দরভাবে দেখা যায়।",
      },
      warehouses: {
        title: "গুদাম ও স্টোরেজ লোকেশন",
        subtitle: "কোম্পানির গুদাম, জোন, আইল ও র‍্যাক/বিন অবস্থান পরিচালনা করুন।",
        steps: [
          "সংক্ষিপ্ত কোড (যেমন WH-MAIN, DHK-01) দিয়ে প্রতিটি গুদাম যোগ করুন।",
          "পণ্য গুছিয়ে রাখতে র‍্যাক ও বিন কোড যোগ করুন।",
          "আপলোড করা এক্সেলে থাকা গুদামগুলো অটোমেটিক তৈরি হয়।",
        ],
        tip: "একাধিক গুদাম থাকলে এক গুদাম থেকে অন্য গুদামে স্টক স্থানান্তর করতে পারবেন।",
      },
      suppliers: {
        title: "সাপ্লায়ার ও ভেন্ডর তালিকা",
        subtitle: "সাপ্লায়ারের যোগাযোগের তথ্য, ডেলিভারি সময় ও নির্ভরযোগ্যতা।",
        steps: [
          "ক্রয় আদেশ দিতে হলে অন্তত একজন সাপ্লায়ার যোগ করুন।",
          "সঠিক ডেলিভারি দিন ও মোবাইল নম্বর লিখে রাখুন।",
          "এক্সেলের ভেন্ডর/মিল কলাম থেকেও সাপ্লায়ার অটোমেটিক যুক্ত হয়।",
        ],
        tip: "সঠিক তথ্য দিলে এআই সময়মতো রিঅর্ডার পরামর্শ দিতে পারে।",
      },
      customers: {
        title: "ক্রেতা ও এডিট অনুমোদন",
        subtitle: "নিয়মিত ক্রেতার তালিকা এবং কর্পোরেট মোডে কর্মীদের এডিট অনুমোদন।",
        steps: [
          "ফোন নম্বর ও ঠিকানাসহ ক্রেতা যোগ করুন।",
          "কর্পোরেট মোডে কর্মীদের পরিবর্তন সিনিয়রের অনুমোদনে কার্যকর হয়।",
          "ডিসপ্যাচ করার সময় তালিকা থেকে ক্রেতা সহজেই নির্বাচন করুন।",
        ],
        tip: "এক্সেলের বায়ার/ক্রেতা কলাম থেকেও গ্রাহক তালিকা তৈরি হয়।",
      },
      procurement: {
        title: "ক্রয় আদেশ (অর্ডার) ও মালামাল গ্রহণ",
        subtitle: "সাপ্লায়ারকে অর্ডার দিন, মাল এলে গুদামে গ্রহণ করুন এবং ভেরিফায়েড মেমো প্রিন্ট করুন।",
        steps: [
          "১) সাপ্লায়ার, ২) গুদাম এবং ৩) পণ্য বেছে নিন।",
          "অর্ডারের পরিমাণ ও প্রতি ইউনিট দাম লিখে ক্রয় আদেশ তৈরি করুন।",
          "মালামাল এলে প্রাপ্ত পরিমাণ লিখে 'মালামাল বুঝে নিন' চাপুন।",
        ],
        tip: "সাপ্লায়ার বা গুদাম না থাকলে উপরের দ্রুত-সেটআপ বক্সেই তৈরি করতে পারবেন।",
      },
      inventory: {
        title: "স্টক ব্যালেন্স ও আন্তঃগুদাম স্থানান্তর",
        subtitle: "গুদাম অনুযায়ী লাইভ মজুদ, স্টক সংশোধন ও স্থানান্তর পরিচালনা করুন।",
        steps: [
          "বাস্তব গণনা মেলাতে স্টক সংশোধন (+ যোগ / - বিয়োগ) ব্যবহার করুন।",
          "এক গুদাম থেকে অন্য গুদামে পাঠাতে স্টক স্থানান্তর ফর্ম ব্যবহার করুন।",
          "প্রতিটি কাজ স্থায়ী স্টক লেজারে সংরক্ষিত থাকে।",
        ],
        tip: "মজুদের চেয়ে বেশি বিয়োগ সিস্টেম নিজেই আটকে দেয়।",
      },
      reports: {
        title: "ডেলিভারি অর্ডার, প্রিন্ট মেমো ও রিপোর্ট",
        subtitle: "ক্রেতাকে মাল পাঠান, স্বাক্ষরিত মেমো প্রিন্ট করুন ও সিএসভি/এক্সেল নামান।",
        steps: [
          "গুদাম, পণ্য, ক্রেতা, ঠিকানা ও পরিমাণ নির্বাচন করুন।",
          "ডিসপ্যাচ দিন ক্লিক করলে স্টক কমে যাবে ও অর্ডার রেকর্ড হবে।",
          "যেকোনো অর্ডারের 'মেমো প্রিন্ট' চাপলে প্রিন্ট-রেডি চালান পাবেন।",
        ],
        tip: "প্রতিটি মেমোতে লগইন থাকা কর্মীর নাম ও নম্বর স্বয়ংক্রিয়ভাবে যুক্ত হয়।",
      },
      imports: {
        title: "এআই এক্সেল ও সিএসভি আপলোড",
        subtitle: "বাংলা, ইংরেজি বা মিশ্রিত এক্সেল ফাইল দিন — ZUVVO কলাম বুঝে স্টক ও তথ্য সাজিয়ে নেবে।",
        steps: [
          "আপনার .xlsx বা .csv ফাইল এখানে দিন (বাংলা সংখ্যা ১৫০ ও মিশ্র হেডার কাজ করে)।",
          "কলাম ম্যাপিং ও ডাটার মান যাচাই করুন।",
          "অনুমোদন করলেই পণ্য, মজুদ, গুদাম, সাপ্লায়ার ও ক্রেতা সেভ হবে।",
        ],
        tip: "ভুল ফাইল আপলোড করলে অ্যাডমিন যেকোনো সময় ডাটা মুছে নতুন ফাইল দিতে পারবেন।",
      },
      ai: {
        title: "এআই সহকারী ও হাইব্রিড বিশ্লেষণ",
        subtitle: "আপনার কোম্পানির ডাটা, স্টক ও নিয়মাবলি নিয়ে বাংলায় বা ইংরেজিতে প্রশ্ন করুন।",
        steps: [
          "নিচে দেখুন এআই আপনার আপলোড করা ডাটা কীভাবে বিশ্লেষণ করেছে।",
          "পণ্য সংকট, সাপ্লায়ার বা গুদাম নিয়ে প্রশ্ন লিখুন বা দ্রুত প্রশ্ন বেছে নিন।",
          "কোম্পানির নিয়মাবলি আপলোড করলে এআই তা থেকে উত্তর দেবে।",
        ],
        tip: "সব এআই খরচ নির্ধারিত $১.০০ বাজেটের ভেতরেই নিয়ন্ত্রিত থাকে।",
      },
    },
    aiStarterQuestions: [
      { label: "কোন পণ্যগুলো রিঅর্ডার করতে হবে?", question: "কোন পণ্যগুলোর স্টক ন্যূনতম সীমার নিচে আছে এবং কতগুলো অর্ডার করতে হবে?" },
      { label: "আমাদের কোম্পানির ডাটা বিশ্লেষণ", question: "আমাদের আপলোড করা ডাটা দেখে বলুন কোম্পানি কীভাবে চলে এবং পরের ধাপ কী?" },
      { label: "সব গুদামের স্টকের সারাংশ", question: "সব গুদামে বর্তমানে কোন পণ্যের কত মজুদ আছে দেখান।" },
      { label: "৬০ দিন লেনদেন না হওয়া পণ্য", question: "গত ৬০ দিনে কোনো স্টক লেনদেন হয়নি এমন পণ্যগুলো দেখান।" },
    ],
  },
};

export function inferSectorFromProducts(configuredIndustry: string, products: ProductRow[] = []): {
  inferredSector: string;
  detectedSignals: string[];
} {
  if (!products.length) {
    return { inferredSector: configuredIndustry || "Distribution & Fulfillment", detectedSignals: [] };
  }
  const corpus = products
    .slice(0, 120)
    .map((p) => `${p.name} ${p.category} ${Object.keys(p.attributes || {}).join(" ")}`.toLowerCase())
    .join(" ");

  let bestSector = configuredIndustry || "Distribution & Fulfillment";
  let bestHits: string[] = [];
  for (const matcher of SECTOR_MATCHERS) {
    const hits = matcher.keywords.filter((kw) => corpus.includes(kw));
    if (hits.length >= 2 && hits.length > bestHits.length) {
      bestSector = matcher.sector;
      bestHits = hits.slice(0, 5);
    }
  }
  return { inferredSector: bestSector, detectedSignals: bestHits };
}

export function getIndustryProfile(
  configuredIndustry?: string,
  products: ProductRow[] = [],
  lang: Lang = "en"
): IndustryProfile {
  const configured = configuredIndustry || "Distribution & Fulfillment";
  const { inferredSector, detectedSignals } = inferSectorFromProducts(configured, products);
  const effectiveSector = detectedSignals.length >= 2 ? inferredSector : configured;
  const template = PROFILES[effectiveSector] || PROFILES[configured] || PROFILES.DEFAULT;
  const bnOverlay = lang === "bn" ? PROFILES_BN[effectiveSector] || PROFILES_BN[configured] || PROFILES_BN.DEFAULT : null;

  return {
    ...template,
    ...(bnOverlay || {}),
    configuredIndustry: configured,
    inferredSector: effectiveSector,
    mismatchDetected: Boolean(detectedSignals.length >= 2 && inferredSector !== configured),
    detectedSignals,
  };
}

export function formatAttributeEntries(attributes: Record<string, unknown> | undefined | null): Array<{ label: string; value: string }> {
  if (!attributes) return [];
  return Object.entries(attributes)
    .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== "")
    .map(([key, val]) => ({
      label: key
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim(),
      value: String(val).trim(),
    }));
}

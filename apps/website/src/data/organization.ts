import type { Personnel } from "@/data/personnel";

export type OrganizationNodeType = "board" | "director" | "advisory" | "deputy-director" | "department" | "team" | "branch";
export type OrganizationRelationType = "reporting" | "coordination" | "advisory";

export type OrganizationNode = {
  id: string;
  parentId: string | null;
  nameVi: string;
  nameEn: string | null;
  nodeType: OrganizationNodeType;
  personnelIds: Personnel["id"][];
  displayOrder: number;
  isCollapsible: boolean;
  isPublished: boolean;
  position?: { x: number; y: number };
};

export type OrganizationRelationship = {
  id: string;
  sourceId: string;
  targetId: string;
  relationshipType: Exclude<OrganizationRelationType, "reporting">;
  isTwoWay?: boolean;
  label: string;
};

export const organizationNodes: OrganizationNode[] = [
  { id: "board", parentId: null, nameVi: "Hội đồng quản trị", nameEn: "Board of Directors", nodeType: "board", personnelIds: [], displayOrder: 1, isCollapsible: false, isPublished: true, position: { x: 640, y: 28 } },
  { id: "director", parentId: "board", nameVi: "Giám đốc Công ty", nameEn: "Director", nodeType: "director", personnelIds: ["nguyen-minh-nhat"], displayOrder: 2, isCollapsible: false, isPublished: true, position: { x: 640, y: 148 } },
  { id: "advisory", parentId: null, nameVi: "Hội đồng cố vấn", nameEn: "Advisory Council", nodeType: "advisory", personnelIds: [], displayOrder: 3, isCollapsible: false, isPublished: true, position: { x: 1080, y: 148 } },
  { id: "deputy-company", parentId: "director", nameVi: "Phó Giám đốc Công ty", nameEn: "Deputy Director", nodeType: "deputy-director", personnelIds: ["le-van-dat"], displayOrder: 4, isCollapsible: false, isPublished: true, position: { x: 40, y: 310 } },
  { id: "deputy-technical", parentId: "director", nameVi: "Phó Giám đốc kỹ thuật", nameEn: "Deputy Director of Engineering", nodeType: "deputy-director", personnelIds: [], displayOrder: 5, isCollapsible: false, isPublished: true, position: { x: 640, y: 310 } },
  { id: "hanoi-branch", parentId: "director", nameVi: "Chi nhánh Công ty Phú Mỹ tại Hà Nội", nameEn: "Phu My Hanoi Branch", nodeType: "branch", personnelIds: [], displayOrder: 6, isCollapsible: false, isPublished: true, position: { x: 1200, y: 310 } },

  { id: "finance-planning", parentId: "deputy-company", nameVi: "Phòng Kế hoạch - Tài chính", nameEn: "Planning & Finance Department", nodeType: "department", personnelIds: [], displayOrder: 7, isCollapsible: true, isPublished: true, position: { x: 40, y: 485 } },
  { id: "planning", parentId: "deputy-technical", nameVi: "Phòng Quy hoạch", nameEn: "Planning Department", nodeType: "department", personnelIds: ["dinh-van-duc"], displayOrder: 8, isCollapsible: true, isPublished: true, position: { x: 330, y: 485 } },
  { id: "construction-engineering", parentId: "deputy-technical", nameVi: "Phòng Kỹ thuật Xây dựng", nameEn: "Construction Engineering Department", nodeType: "department", personnelIds: [], displayOrder: 9, isCollapsible: true, isPublished: true, position: { x: 620, y: 485 } },
  { id: "survey-engineering", parentId: "deputy-technical", nameVi: "Phòng Kỹ thuật Khảo sát", nameEn: "Survey Engineering Department", nodeType: "department", personnelIds: [], displayOrder: 10, isCollapsible: true, isPublished: true, position: { x: 910, y: 485 } },
  { id: "laboratory", parentId: "deputy-technical", nameVi: "Phòng Thí nghiệm Vật liệu xây dựng và Địa kỹ thuật", nameEn: "Construction Materials & Geotechnical Laboratory", nodeType: "department", personnelIds: ["huynh-quoc-duong-thanh"], displayOrder: 11, isCollapsible: true, isPublished: true, position: { x: 1200, y: 485 } },

  { id: "finance-team", parentId: "finance-planning", nameVi: "Tổ Tài chính - Kế toán", nameEn: "Finance & Accounting Team", nodeType: "team", personnelIds: [], displayOrder: 12, isCollapsible: false, isPublished: true },
  { id: "contract-team", parentId: "finance-planning", nameVi: "Tổ Kế hoạch và Quản lý hợp đồng", nameEn: "Planning & Contract Management Team", nodeType: "team", personnelIds: [], displayOrder: 13, isCollapsible: false, isPublished: true },
  { id: "strategy-team", parentId: "planning", nameVi: "Tổ Nghiên cứu chiến lược", nameEn: "Strategy Research Team", nodeType: "team", personnelIds: [], displayOrder: 14, isCollapsible: false, isPublished: true },
  { id: "mapping-team", parentId: "planning", nameVi: "Tổ Sơ đồ, bản đồ", nameEn: "Diagram & Mapping Team", nodeType: "team", personnelIds: [], displayOrder: 15, isCollapsible: false, isPublished: true },
  { id: "design-team", parentId: "construction-engineering", nameVi: "Tổ Tư vấn thiết kế", nameEn: "Design Consultancy Team", nodeType: "team", personnelIds: [], displayOrder: 16, isCollapsible: false, isPublished: true },
  { id: "supervision-team", parentId: "construction-engineering", nameVi: "Tổ Tư vấn giám sát và Quản lý dự án", nameEn: "Supervision & Project Management Team", nodeType: "team", personnelIds: [], displayOrder: 17, isCollapsible: false, isPublished: true },
  { id: "construction-team", parentId: "construction-engineering", nameVi: "Tổ Thi công xây dựng", nameEn: "Construction Team", nodeType: "team", personnelIds: [], displayOrder: 18, isCollapsible: false, isPublished: true },
  { id: "soft-ground-team", parentId: "construction-engineering", nameVi: "Tổ Thi công nền đất yếu", nameEn: "Soft Ground Construction Team", nodeType: "team", personnelIds: [], displayOrder: 19, isCollapsible: false, isPublished: true },
  { id: "topographic-team", parentId: "survey-engineering", nameVi: "Tổ Khảo sát địa hình", nameEn: "Topographic Survey Team", nodeType: "team", personnelIds: [], displayOrder: 20, isCollapsible: false, isPublished: true },
  { id: "hydrometeorology-team", parentId: "survey-engineering", nameVi: "Tổ Khảo sát khí tượng - Thủy văn", nameEn: "Meteorological & Hydrological Survey Team", nodeType: "team", personnelIds: [], displayOrder: 21, isCollapsible: false, isPublished: true },
  { id: "geotechnical-team", parentId: "survey-engineering", nameVi: "Tổ Khảo sát địa kỹ thuật", nameEn: "Geotechnical Survey Team", nodeType: "team", personnelIds: [], displayOrder: 22, isCollapsible: false, isPublished: true },
  { id: "field-lab-team", parentId: "laboratory", nameVi: "Tổ Thí nghiệm hiện trường", nameEn: "Field Testing Team", nodeType: "team", personnelIds: [], displayOrder: 23, isCollapsible: false, isPublished: true },
  { id: "laboratory-team", parentId: "laboratory", nameVi: "Tổ Thí nghiệm trong phòng", nameEn: "Laboratory Testing Team", nodeType: "team", personnelIds: [], displayOrder: 24, isCollapsible: false, isPublished: true },
];

export const organizationRelationships: OrganizationRelationship[] = [
  { id: "director-advisory", sourceId: "director", targetId: "advisory", relationshipType: "advisory", label: "Cố vấn và phối hợp" },
  { id: "deputies-coordination", sourceId: "deputy-company", targetId: "deputy-technical", relationshipType: "coordination", isTwoWay: true, label: "Phối hợp hai chiều" },
];

export const organizationDepartments = organizationNodes.filter((node) => node.nodeType === "department");

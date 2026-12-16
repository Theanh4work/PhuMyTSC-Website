export type PersonnelGroup = "executive" | "hanoi-office" | "department-management";

export type Personnel = {
  id: string;
  slug: string;
  fullName: string;
  positionVi: string;
  positionEn: string;
  groupId: PersonnelGroup;
  departmentId: string | null;
  departmentLabel?: string;
  qualification: string | null;
  education: string[];
  certificates: string[];
  imageUrl: string | null;
  imageAlt: string;
  biography: string | null;
  displayOrder: number;
  isPublished: boolean;
};

export const personnel: Personnel[] = [
  {
    id: "nguyen-minh-nhat", slug: "nguyen-minh-nhat", fullName: "Nguyễn Minh Nhật",
    positionVi: "Giám đốc", positionEn: "Director", groupId: "executive", departmentId: null,
    qualification: "Thạc sĩ Quản trị kinh doanh (MBA)",
    education: ["Chuyên ngành Địa chất công trình & Địa kỹ thuật, Trường Đại học Mỏ - Địa chất."],
    certificates: ["Chứng chỉ hành nghề kỹ sư hoạt động ngành địa chất công trình."],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 1, isPublished: true,
  },
  {
    id: "le-van-dat", slug: "le-van-dat", fullName: "Lê Văn Đạt",
    positionVi: "Phó Giám đốc", positionEn: "Deputy Director", groupId: "executive", departmentId: null,
    qualification: "Kỹ sư Địa chất", education: [], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 2, isPublished: true,
  },
  {
    id: "pham-viet-chung", slug: "pham-viet-chung", fullName: "Phạm Việt Chung",
    positionVi: "Trưởng Văn phòng đại diện", positionEn: "Head of Representative Office", groupId: "hanoi-office", departmentId: null,
    qualification: "Địa chất công trình & Địa kỹ thuật",
    education: ["Trường Đại học Mỏ - Địa chất."], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 3, isPublished: true,
  },
  {
    id: "dau-thanh-tu", slug: "dau-thanh-tu", fullName: "Đậu Thanh Tú",
    positionVi: "Phó Văn phòng đại diện", positionEn: "Deputy Head of Representative Office", groupId: "hanoi-office", departmentId: null,
    qualification: "Địa chất công trình & Địa kỹ thuật",
    education: ["Trường Đại học Mỏ - Địa chất."], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 4, isPublished: true,
  },
  {
    id: "phan-viet-dung", slug: "phan-viet-dung", fullName: "Phan Việt Dũng",
    positionVi: "Phụ trách phòng thí nghiệm", positionEn: "Laboratory Supervisor", groupId: "hanoi-office", departmentId: null,
    qualification: "Kỹ sư Địa chất", education: [], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 5, isPublished: true,
  },
  {
    id: "nguyen-dinh-khiem", slug: "nguyen-dinh-khiem", fullName: "Nguyễn Đình Khiêm",
    positionVi: "Phụ trách phòng thí nghiệm", positionEn: "Laboratory Supervisor", groupId: "hanoi-office", departmentId: null,
    qualification: "Kỹ sư Địa chất", education: [], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 6, isPublished: true,
  },
  {
    id: "dinh-van-duc", slug: "dinh-van-duc", fullName: "Đinh Văn Đức",
    positionVi: "Trưởng phòng Quy hoạch", positionEn: "Head of Planning Department", groupId: "department-management", departmentId: "planning",
    qualification: "Thạc sĩ Kinh tế", education: [], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 7, isPublished: true,
  },
  {
    id: "dang-dinh-huong", slug: "dang-dinh-huong", fullName: "Đặng Đình Hướng",
    positionVi: "Trưởng phòng Khảo sát", positionEn: "Head of Survey Department", groupId: "department-management", departmentId: null, departmentLabel: "Phòng Địa chất công trình",
    qualification: "Địa chất công trình & Địa kỹ thuật",
    education: ["Trường Đại học Mỏ - Địa chất."], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 8, isPublished: true,
  },
  {
    id: "dao-quang-hung", slug: "dao-quang-hung", fullName: "Đào Quang Hưng",
    positionVi: "Quản lý hiện trường", positionEn: "Field Operations Manager", groupId: "department-management", departmentId: null, departmentLabel: "Phòng Địa chất công trình",
    qualification: "Địa chất công trình & Địa kỹ thuật",
    education: ["Trường Đại học Mỏ - Địa chất."], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 9, isPublished: true,
  },
  {
    id: "huynh-quoc-duong-thanh", slug: "huynh-quoc-duong-thanh", fullName: "Huỳnh Quốc Dương Thanh",
    positionVi: "Trưởng phòng Thí nghiệm", positionEn: "Head of Laboratory", groupId: "department-management", departmentId: "laboratory",
    qualification: "Kỹ sư Địa chất", education: [],
    certificates: ["Phương pháp xác định các tính chất cơ - lý bê tông và vật liệu xây dựng.", "Quản lý phòng thí nghiệm chuyên ngành xây dựng."],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 10, isPublished: true,
  },
  {
    id: "nguyen-dac-vuong", slug: "nguyen-dac-vuong", fullName: "Nguyễn Đắc Vương",
    positionVi: "Trưởng phòng Địa hình công trình", positionEn: "Head of Topographic Survey Department", groupId: "department-management", departmentId: null, departmentLabel: "Phòng Địa hình công trình",
    qualification: "Kỹ sư chuyên ngành Trắc địa", education: [], certificates: [],
    imageUrl: null, imageAlt: "", biography: null, displayOrder: 11, isPublished: true,
  },
];

export const personnelGroups: { id: PersonnelGroup; title: string; englishTitle: string; description: string }[] = [
  { id: "executive", title: "Ban Giám đốc", englishTitle: "Executive Leadership", description: "Đội ngũ điều hành công ty." },
  { id: "hanoi-office", title: "Chi nhánh công ty", englishTitle: "Company Branch", description: "Nhân sự phụ trách chi nhánh và hoạt động chuyên môn tại Hà Nội." },
  { id: "department-management", title: "Đội ngũ quản lý chuyên môn", englishTitle: "Technical & Department Management", description: "Nhân sự quản lý các phòng chuyên môn và hoạt động hiện trường." },
];

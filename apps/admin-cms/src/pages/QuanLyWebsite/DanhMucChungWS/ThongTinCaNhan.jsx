import React, { useCallback, useEffect, useState } from 'react';
import {
  Breadcrumb,
  Button,
  Card,
  Col,
  Form,
  Input,
  message,
  Row,
  Tabs,
  Typography,
  Image,
  Table,
  Modal,
  Space,
  Popconfirm
} from 'antd';
import {
  SaveOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import {
  User,
  Phone,
  Mail,
  Globe,
  MapPin,
  Clock,
  Briefcase,
  Facebook,
  Youtube,
  Compass,
  MessageSquare,
  Map,
  CreditCard,
  WalletCards
} from 'lucide-react';
import { getImageUrlFromToken, lv_LoadDataAPI, uploadImageToTokenSystem } from '../../../services/apiServices';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import styles from '../QuanLyNoiDung/QLWeb.module.css';
import profileStyles from './ThongTinCaNhan.module.css';
import ThongBaoTheoPTTT from './ThongBaoTheoPTTT';
import CauHinhThanhToanOnline from './CauHinhThanhToanOnline';

const { Text } = Typography;
const { TextArea } = Input;
const { TabPane } = Tabs;

const TABLE_NAME = 'wb_lv0112';
const PUBLIC_URL = process.env.PUBLIC_URL || '';

const SOCIAL_LINK_FIELDS = [
  {
    field: 'lv034',
    label: 'Facebook',
    defaultName: 'Facebook',
    placeholder: 'https://facebook.com/yourpage',
    brandIcon: `${PUBLIC_URL}/icon/facebook.png`,
    icon: <Facebook size={14} style={{ color: '#1890ff' }} />,
  },
  {
    field: 'lv035',
    label: 'YouTube',
    defaultName: 'YouTube',
    placeholder: 'https://youtube.com/c/yourchannel',
    brandIcon: `${PUBLIC_URL}/icon/youtube.png`,
    icon: <Youtube size={14} style={{ color: '#ff4d4f' }} />,
  },
  {
    field: 'lv036',
    label: 'Zalo',
    defaultName: 'Zalo',
    placeholder: 'https://zalo.me/your-id',
    brandIcon: `${PUBLIC_URL}/icon/zalo.webp`,
    icon: <MessageSquare size={14} style={{ color: '#096dd9' }} />,
  },
  {
    field: 'lv037',
    label: 'LinkedIn',
    defaultName: 'LinkedIn',
    placeholder: 'https://linkedin.com/company/yourcompany',
    brandIcon: `${PUBLIC_URL}/icon/linkedin.png`,
    icon: <Globe size={14} style={{ color: '#0077b5' }} />,
  },
  {
    field: 'lv038',
    label: 'TikTok',
    defaultName: 'TikTok',
    placeholder: 'https://www.tiktok.com/@yourcompany',
    brandIcon: `${PUBLIC_URL}/icon/tiktok.avif`,
    icon: <Globe size={14} style={{ color: '#111827' }} />,
  },
];

const getDisplayText = (value, fallback = 'Chưa cấu hình') => {
  const text = String(value || '').trim();
  return text || fallback;
};

const parseSocialLinks = (value, defaultName) => {
  const rawValue = String(value || '').trim();
  if (!rawValue) {
    return [{ name: defaultName, url: '' }];
  }

  return rawValue
    .replace(/\s+\/\s+(?=https?:\/\/)/gi, ';')
    .split(/[;\n,]+/)
    .map((item, index) => {
      const rawItem = item.trim();
      if (!rawItem) return null;

      const separator = rawItem.includes('|') ? '|' : rawItem.includes('::') ? '::' : null;
      if (!separator) {
        return {
          name: index === 0 ? defaultName : `${defaultName} ${index + 1}`,
          url: rawItem,
        };
      }

      const [name, ...urlParts] = rawItem.split(separator);
      return {
        name: name.trim() || `${defaultName} ${index + 1}`,
        url: urlParts.join(separator).trim(),
      };
    })
    .filter(Boolean);
};

const serializeSocialLinks = (items = []) => {
  return items
    .map((item) => ({
      name: String(item?.name || '').trim(),
      url: String(item?.url || '').trim(),
    }))
    .filter((item) => item.url)
    .map((item) => `${item.name || 'Liên kết'}|${item.url}`)
    .join('; ');
};

const getDefaultSocialLinks = () => {
  return SOCIAL_LINK_FIELDS.reduce((acc, item) => {
    acc[item.field] = [{ name: item.defaultName, url: '' }];
    return acc;
  }, {});
};

const ThongTinCaNhan = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileRecord, setProfileRecord] = useState(null);

  // Image Upload State
  const [logoToken, setLogoToken] = useState('');
  const [uploadingField, setUploadingField] = useState('');

  // Branch Management State
  const [branches, setBranches] = useState([]);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [editingBranchIndex, setEditingBranchIndex] = useState(null);
  const [branchForm] = Form.useForm();

  // Load Profile Data
  const loadProfileData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData');
      const dataRows = Array.isArray(result) ? result : (result?.data || []);

      if (dataRows.length > 0) {
        const record = dataRows[0]; // Lấy bản ghi đầu tiên
        const socialLinks = SOCIAL_LINK_FIELDS.reduce((acc, item) => {
          acc[item.field] = parseSocialLinks(record[item.field], item.defaultName);
          return acc;
        }, {});

        setProfileRecord(record);
        form.setFieldsValue({ ...record, socialLinks });
        setLogoToken(record.lv019 || '');

        // Parse chi nhánh
        if (record.lv045) {
          try {
            setBranches(JSON.parse(record.lv045));
          } catch (e) {
            console.error('Error parsing branches JSON:', e);
            setBranches([]);
          }
        } else {
          setBranches([]);
        }
      } else {
        // Khởi tạo form trống nếu chưa có bản ghi
        form.resetFields();
        form.setFieldsValue({ socialLinks: getDefaultSocialLinks() });
        setLogoToken('');
        setBranches([]);
      }
    } catch (error) {
      console.error('Lỗi khi tải thông tin cá nhân:', error);
      message.error('Không thể tải thông tin cấu hình');
    } finally {
      setLoading(false);
    }
  }, [form]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  // Handle image uploads for token-based image fields in wb_lv0112.
  const handleTokenImageUpload = async (file, fieldName, currentToken, setToken, label) => {
    setUploadingField(fieldName);
    try {
      const res = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (res.success && res.token) {
        setToken(res.token);
        form.setFieldsValue({ [fieldName]: res.token });
        message.success(`Tải ảnh ${label} lên hệ thống thành công!`);
      } else {
        message.error(res.message || 'Lỗi tải ảnh');
      }
    } catch (error) {
      console.error(`Lỗi upload ${label}:`, error);
      message.error('Lỗi khi kết nối với máy chủ tải ảnh');
    } finally {
      setUploadingField('');
    }
    return false; // Ngăn Antd tự upload
  };

  // Submit Main Form
  const handleFormSubmit = async (values) => {
    setSaving(true);
    try {
      // Tabs không active có thể chưa đăng ký field tại thời điểm submit.
      // Lấy toàn bộ store của Form và dùng bản ghi đã load làm dữ liệu nền,
      // để các field không được chỉnh sửa không bị gửi lên dưới dạng rỗng.
      const allFormValues = form.getFieldsValue(true);
      const { socialLinks = {}, ...formValues } = {
        ...values,
        ...allFormValues,
      };
      const submitValues = Object.keys(formValues).reduce((acc, field) => {
        if (formValues[field] !== undefined) {
          acc[field] = formValues[field];
        }
        return acc;
      }, { ...profileRecord });
      const payload = {
        ...submitValues,
        lv019: logoToken,
        lv045: JSON.stringify(branches)
      };

      SOCIAL_LINK_FIELDS.forEach((item) => {
        const links = socialLinks[item.field] ?? parseSocialLinks(
          profileRecord?.[item.field],
          item.defaultName
        );
        payload[item.field] = serializeSocialLinks(links);
      });

      let action = 'createWebsiteRecord';
      if (profileRecord && profileRecord.lv001) {
        payload.lv001 = profileRecord.lv001;
        action = 'updateWebsiteRecord';
      } else {
        payload.lv001 = 1; // Mặc định ID = 1
        payload.lv002 = 1;
        payload.lv040 = 'active';
        payload.lv041 = 1;
      }

      const result = await lv_LoadDataAPI(TABLE_NAME, action, payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể lưu thay đổi');
      }

      message.success('Cập nhật thông tin cấu hình thành công!');
      await loadProfileData();
    } catch (error) {
      console.error('Lỗi lưu form:', error);
      message.error(error.message || 'Thao tác lưu thông tin thất bại');
    } finally {
      setSaving(false);
    }
  };

  // Branch operations
  const openAddBranch = () => {
    setEditingBranchIndex(null);
    branchForm.resetFields();
    setIsBranchModalOpen(true);
  };

  const openEditBranch = (index, record) => {
    setEditingBranchIndex(index);
    branchForm.setFieldsValue(record);
    setIsBranchModalOpen(true);
  };

  const deleteBranch = (index) => {
    const updated = branches.filter((_, idx) => idx !== index);
    setBranches(updated);
    message.success('Xóa chi nhánh thành công');
  };

  const saveBranch = (values) => {
    if (editingBranchIndex !== null) {
      // Sửa chi nhánh
      const updated = [...branches];
      updated[editingBranchIndex] = values;
      setBranches(updated);
      message.success('Cập nhật chi nhánh thành công');
    } else {
      // Thêm chi nhánh mới
      setBranches([...branches, values]);
      message.success('Thêm chi nhánh mới thành công');
    }
    setIsBranchModalOpen(false);
  };

  const branchColumns = [
    {
      title: 'Tên chi nhánh / Văn phòng',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <span style={{ fontWeight: 600 }}>{text}</span>,
    },
    {
      title: 'Địa chỉ chi nhánh',
      dataIndex: 'address',
      key: 'address',
    },
    {
      title: 'Điện thoại liên hệ',
      dataIndex: 'phone',
      key: 'phone',
      width: 180,
    },
    {
      title: 'Hành động',
      key: 'actions',
      width: 120,
      align: 'center',
      render: (_, record, index) => (
        <Space size="middle">
          <Button
            type="text"
            icon={<EditOutlined style={{ color: '#1890ff' }} />}
            onClick={() => openEditBranch(index, record)}
          />
          <Popconfirm
            title="Xác nhận xóa chi nhánh này?"
            okText="Xóa"
            cancelText="Hủy"
            onConfirm={() => deleteBranch(index)}
          >
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const renderSocialLinksField = ({ field, label, defaultName, placeholder, icon, brandIcon }) => (
    <Col xs={24} lg={12} key={field}>
      <Form.Item
        label={(
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <img
              src={brandIcon}
              alt=""
              style={{ width: 18, height: 18, objectFit: 'contain', borderRadius: 4 }}
            />
            <span>Link {label}</span>
          </span>
        )}
        style={{ marginBottom: 8 }}
      >
        <Form.List name={['socialLinks', field]}>
          {(fields, { add, remove }) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {fields.map(({ key, name, ...restField }, index) => (
                <Row key={key} gutter={6} align="middle" wrap={false}>
                  <Col flex="135px">
                    <Form.Item
                      {...restField}
                      name={[name, 'name']}
                      style={{ marginBottom: 0 }}
                    >
                      <Input size="middle" placeholder="Tên hiển thị" prefix={icon} />
                    </Form.Item>
                  </Col>
                  <Col flex="auto">
                    <Form.Item
                      {...restField}
                      name={[name, 'url']}
                      style={{ marginBottom: 0 }}
                    >
                      <Input size="middle" placeholder={placeholder} />
                    </Form.Item>
                  </Col>
                  <Col flex="32px">
                    <Button
                      danger
                      size="middle"
                      type="text"
                      icon={<DeleteOutlined />}
                      onClick={() => remove(name)}
                      disabled={fields.length === 1 && index === 0}
                    />
                  </Col>
                </Row>
              ))}
              <Button
                type="dashed"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => add({ name: `${defaultName} ${fields.length + 1}`, url: '' })}
                style={{ alignSelf: 'flex-start' }}
              >
                Thêm link {label}
              </Button>
            </div>
          )}
        </Form.List>
      </Form.Item>
    </Col>
  );

  return (
    <div className={`${styles.khoContainer} ${profileStyles.profilePage}`}>
      <Breadcrumb
        className={styles.pageBreadcrumb}
        items={[{ title: 'Quản lý Website' }, { title: 'Cấu hình chung' }, { title: 'Thông tin hồ sơ' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <User size={15} />
          <span>Thông tin hồ sơ & Công ty</span>
        </div>
        <div className={styles.toolbarDivider} />
        <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
          Thao tác:
        </span>
        <Button
          type="primary"
          size="small"
          icon={<SaveOutlined style={{ fontSize: 12 }} />}
          loading={saving}
          onClick={() => form.submit()}
        >
          Lưu thay đổi
        </Button>

        <Button
          size="small"
          icon={<ReloadOutlined style={{ fontSize: 12 }} />}
          onClick={() => { loadProfileData(); message.success('Đã làm mới dữ liệu'); }}
          disabled={saving}
        >
          Hủy thay đổi
        </Button>
      </div>

      <div className={profileStyles.profileHero}>
        <div className={profileStyles.heroIdentity}>
          <div className={profileStyles.logoPreview}>
            {logoToken ? (
              <Image
                src={getImageUrlFromToken(logoToken)}
                alt="Logo công ty"
                preview={false}
                fallback="https://placehold.co/150x90?text=Logo"
              />
            ) : (
              <Briefcase size={32} />
            )}
          </div>
          <div className={profileStyles.heroCopy}>
            <Text className={profileStyles.heroEyebrow}>Hồ sơ website</Text>
            <h2>{getDisplayText(form.getFieldValue('lv005') || profileRecord?.lv005, 'Thông tin doanh nghiệp')}</h2>
            <p>{getDisplayText(form.getFieldValue('lv004') || profileRecord?.lv004, 'Cập nhật thông tin hiển thị trên website và hệ thống bán hàng.')}</p>
          </div>
        </div>
        <div className={profileStyles.heroStats}>
          <div>
            <span>Hotline</span>
            <strong>{getDisplayText(profileRecord?.lv015, '--')}</strong>
          </div>
          <div>
            <span>Email</span>
            <strong>{getDisplayText(profileRecord?.lv014, '--')}</strong>
          </div>
          <div>
            <span>Chi nhánh</span>
            <strong>{branches.length}</strong>
          </div>
        </div>
      </div>

      <Card className={`${styles.mainCard} ${profileStyles.profileCard}`} loading={loading}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFormSubmit}
          requiredMark={true}
          className={profileStyles.profileForm}
        >
          <Tabs defaultActiveKey="1" type="card" className={`${styles.configTabs} ${profileStyles.profileTabs}`}>
            {/* Tab 1: Thông tin chung */}
            <TabPane
              tab={
                <span>
                  <Briefcase size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                  Thông tin chung
                </span>
              }
              key="1"
            >
              <Row gutter={[24, 18]} className={profileStyles.tabPanel}>
                <Col xs={24} md={16}>
                  <Row gutter={16}>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        name="lv003"
                        label="Mã công ty / Company code"
                        rules={[{ required: true, message: 'Nhập mã công ty!' }]}
                      >
                        <Input placeholder="Ví dụ: SOF, ELH" prefix={<User size={14} style={{ opacity: 0.5 }} />} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        name="lv005"
                        label="Tên viết tắt / Thương hiệu"
                        rules={[{ required: true, message: 'Nhập tên viết tắt!' }]}
                      >
                        <Input placeholder="Ví dụ: SOF" />
                      </Form.Item>
                    </Col>
                    <Col xs={24}>
                      <Form.Item
                        name="lv004"
                        label="Tên công ty"
                        rules={[{ required: true, message: 'Nhập tên công ty!' }]}
                      >
                        <Input placeholder="Ví dụ: Công ty TNHH SOF" />
                      </Form.Item>
                    </Col>
                    <Col xs={24}>
                      <Form.Item
                        name="lv006"
                        label="Tên pháp lý / Legal name"
                      >
                        <Input placeholder="Ví dụ: Công ty TNHH SOF" />
                      </Form.Item>
                    </Col>
                    <Col xs={24}>
                      <Form.Item
                        name="lv028"
                        label="Mô tả giới thiệu ngắn"
                        help="Nội dung này dùng cho phần mô tả công ty ở footer, trang liên hệ hoặc các khu vực giới thiệu ngắn."
                      >
                        <TextArea rows={3} placeholder="Nhập đoạn giới thiệu ngắn về doanh nghiệp..." />
                      </Form.Item>
                    </Col>
                  </Row>
                </Col>

                <Col xs={24} md={8}>
                  <Form.Item label="Logo công ty" className={profileStyles.logoFormItem}>
                    <div className={profileStyles.logoBox}>
                      {logoToken ? (
                        <Image
                          src={getImageUrlFromToken(logoToken)}
                          alt="Logo Preview"
                          fallback="https://placehold.co/150x150?text=No+Logo"
                        />
                      ) : (
                        <div className={profileStyles.emptyLogo}>
                          <Briefcase size={30} />
                          <span>Chưa có logo</span>
                        </div>
                      )}
                    </div>
                    <TokenImageUpload
                      onTokenApply={(token) => {
                        setLogoToken(token);
                        form.setFieldsValue({ lv019: token });
                      }}
                      buttonText={logoToken ? 'Thay đổi Logo' : 'Tải lên Logo'}
                      loading={uploadingField === 'lv019'}
                      uploadProps={{
                        beforeUpload: (file) => handleTokenImageUpload(file, 'lv019', logoToken, setLogoToken, 'logo'),
                        showUploadList: false,
                      }}
                    />
                  </Form.Item>
                </Col>

              </Row>
            </TabPane>

            {/* Tab 2: Thông tin liên hệ */}
            <TabPane
              tab={
                <span>
                  <Phone size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                  Thông tin liên hệ
                </span>
              }
              key="2"
            >
              <Row gutter={[16, 12]} className={profileStyles.tabPanel}>
                <Col xs={24} sm={12} md={8}>
	                  <Form.Item
	                    name="lv015"
	                    label="Số điện thoại Hotline"
	                    rules={[{ required: true, message: 'Nhập hotline!' }]}
	                  >
                    <Input placeholder="Ví dụ: 0869.99.22.79 / 0915 706 937" prefix={<Phone size={14} style={{ opacity: 0.5 }} />} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
	                  <Form.Item 
	                    name="lv016" 
	                    label="Điện thoại bàn"
	                  >
                    <Input placeholder="Ví dụ: 028.38.152.465 / 028.38.152.466" prefix={<Phone size={14} style={{ opacity: 0.5 }} />} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item name="lv017" label="Fax">
                    <Input placeholder="Ví dụ: 028.38.152.364" prefix={<Phone size={14} style={{ opacity: 0.5 }} />} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
	                  <Form.Item
	                    name="lv014"
	                    label="Địa chỉ Email nhận tin"
	                    rules={[{ required: true, message: 'Nhập email!' }]}
	                  >
                    <Input placeholder="Ví dụ: sales@elh.vn / info@elh.vn" prefix={<Mail size={14} style={{ opacity: 0.5 }} />} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item
                    name="lv018"
                    label="Địa chỉ Website"
                    rules={[{ required: true, message: 'Nhập website!' }]}
                  >
                    <Input placeholder="Ví dụ: https://www.sof.com.vn" prefix={<Globe size={14} style={{ opacity: 0.5 }} />} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={12}>
                  <Form.Item
                    name="lv039"
                    label="Giờ làm việc"
                  >
                    <Input placeholder="Ví dụ: Thứ 2 - Thứ 7: 08:00 - 17:30" prefix={<Clock size={14} style={{ opacity: 0.5 }} />} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={12}>
                  <Form.Item
                    name="lv022"
                    label="Địa chỉ cửa hàng / Văn phòng"
                    rules={[{ required: true, message: 'Nhập địa chỉ rút gọn!' }]}
                  >
                    <Input placeholder="Ví dụ: Phường Tân Thới Hiệp, TP.HCM" prefix={<MapPin size={14} style={{ opacity: 0.5 }} />} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Form.Item name="lv023" label="Tỉnh / Thành phố">
                    <Input placeholder="Ví dụ: TP. Hồ Chí Minh" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Form.Item name="lv024" label="Quận / Huyện">
                    <Input placeholder="Ví dụ: Tân Phú" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Form.Item name="lv025" label="Phường / Xã">
                    <Input placeholder="Ví dụ: Phường Tây Thạnh" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Form.Item name="lv026" label="Mã bưu chính">
                    <Input placeholder="Ví dụ: 700000" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="lv027"
                    label="Địa chỉ đầy đủ để xuất mail/chứng từ"
                    rules={[{ required: true, message: 'Nhập địa chỉ đầy đủ!' }]}
                  >
	                    <TextArea rows={2} placeholder="Nhập địa chỉ trụ sở giao dịch chi tiết..." />
	                  </Form.Item>
	                </Col>
	                <Col xs={24}>
	                  <div style={{
	                    border: '1px solid #d9ecff',
	                    background: '#f5fbff',
	                    borderRadius: 10,
	                    padding: '12px 14px',
	                    color: '#456176',
	                    fontSize: 13,
	                    lineHeight: 1.6,
	                  }}>
	                    <strong style={{ color: '#197dd3' }}>Ghi chú:</strong> Có thể nhập nhiều hotline, điện thoại bàn hoặc email bằng cách phân cách bằng dấu gạch chéo
	                    {' '}<strong>/</strong>{' '}hoặc dấu phẩy <strong>,</strong>. Địa chỉ đầy đủ nên nhập rõ số nhà, đường, phường/xã, quận/huyện và tỉnh/thành phố để hiển thị chính xác trên website, email và chứng từ.
	                  </div>
	                </Col>
	              </Row>
            </TabPane>

            {/* Tab 3: Pháp lý doanh nghiệp */}
            <TabPane
              tab={
                <span>
                  <Briefcase size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                  Pháp lý doanh nghiệp
                </span>
              }
              key="3"
            >
              <Row gutter={[16, 12]} className={profileStyles.tabPanel}>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item name="lv007" label="Mã số thuế">
                    <Input placeholder="Ví dụ: 0310690184" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item name="lv008" label="Số GPKD / Giấy phép">
                    <Input placeholder="Ví dụ: 0310690184" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item name="lv009" label="Ngày cấp giấy phép">
                    <Input type="date" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item name="lv010" label="Nơi cấp giấy phép">
                    <Input placeholder="Ví dụ: Sở kế hoạch và Đầu tư TPHCM" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item name="lv011" label="Người đại diện pháp luật">
                    <Input placeholder="Nhập họ tên người đại diện" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item name="lv012" label="Chức vụ người đại diện">
                    <Input placeholder="Ví dụ: Giám đốc" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Form.Item name="lv013" label="Ngày thành lập">
                    <Input type="date" />
                  </Form.Item>
                </Col>
              </Row>
            </TabPane>

            {/* Tab 4: MXH & Bản đồ */}
            <TabPane
              tab={
                <span>
                  <Map size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                  MXH & Bản đồ
                </span>
              }
              key="4"
            >
              <Row gutter={[16, 12]} className={profileStyles.tabPanel}>
	                <Col xs={24}>
	                  <Text type="secondary" style={{ fontSize: 12 }}>
	                    Có thể nhập nhiều tài khoản cho từng mạng xã hội. Mỗi dòng gồm tên hiển thị và đường dẫn.
	                  </Text>
	                </Col>
	                {SOCIAL_LINK_FIELDS.map(renderSocialLinksField)}
	                <Col xs={24}>
                  <Form.Item
                    name="lv033"
                    label="Mã nhúng bản đồ Google Map (Iframe Embed)"
                    help="Dán toàn bộ thẻ <iframe> lấy từ chức năng chia sẻ bản đồ của Google Maps"
                  >
                    <TextArea rows={4} placeholder='Ví dụ: <iframe src="https://www.google.com/maps/embed..." ...></iframe>' />
                  </Form.Item>
                </Col>
              </Row>
            </TabPane>

            {/* Tab 5: Danh sách chi nhánh */}
            <TabPane
              tab={
                <span>
                  <Compass size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                  Quản lý Chi nhánh
                </span>
              }
              key="5"
            >
              <div className={profileStyles.branchHeader}>
                <Text type="secondary">Cấu hình các chi nhánh văn phòng trực thuộc của công ty trên toàn quốc</Text>
                <Button type="primary" icon={<PlusOutlined />} onClick={openAddBranch}>
                  Thêm chi nhánh
                </Button>
              </div>

              <Table
                dataSource={branches.map((b, i) => ({ ...b, key: i }))}
                columns={branchColumns}
                pagination={false}
                bordered={true}
                scroll={{ x: 'max-content', y: 420 }}
                locale={{ emptyText: 'Chưa có chi nhánh nào được thêm' }}
              />
            </TabPane>

            <TabPane
              tab={
                <span>
                  <CreditCard size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                  Thông báo theo PTTT
                </span>
              }
              key="6"
            >
              <ThongBaoTheoPTTT />
            </TabPane>

            <TabPane
              tab={
                <span>
                  <WalletCards size={16} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                  Cấu hình thanh toán trực tuyến
                </span>
              }
              key="7"
            >
              <CauHinhThanhToanOnline />
            </TabPane>
          </Tabs>
        </Form>
      </Card>

      {/* Branch Editor Modal */}
      <Modal
        title={editingBranchIndex !== null ? 'Cập nhật Chi nhánh' : 'Thêm Chi nhánh mới'}
        open={isBranchModalOpen}
        onCancel={() => setIsBranchModalOpen(false)}
        footer={null}
        centered
        destroyOnClose
      >
        <Form
          form={branchForm}
          layout="vertical"
          onFinish={saveBranch}
        >
          <Form.Item
            name="name"
            label="Tên chi nhánh / Văn phòng"
            rules={[{ required: true, message: 'Nhập tên chi nhánh!' }]}
          >
            <Input placeholder="Ví dụ: Chi nhánh Đà Nẵng" />
          </Form.Item>
          <Form.Item
            name="address"
            label="Địa chỉ chi nhánh"
            rules={[{ required: true, message: 'Nhập địa chỉ!' }]}
          >
            <TextArea rows={2} placeholder="Nhập địa chỉ đầy đủ của chi nhánh..." />
          </Form.Item>
          <Form.Item
            name="phone"
            label="Điện thoại liên hệ"
            rules={[{ required: true, message: 'Nhập số điện thoại!' }]}
          >
            <Input placeholder="Ví dụ: 0236 7300 0799" />
          </Form.Item>

          <Form.Item style={{ display: 'flex', justifyContent: 'flex-end', margin: 0, marginTop: '24px' }}>
            <Space>
              <Button onClick={() => setIsBranchModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit">Xác nhận</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ThongTinCaNhan;

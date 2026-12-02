import { ReloadOutlined } from '@ant-design/icons';
import { Breadcrumb, Button, Card, message, Space, Table, Tag } from 'antd';
import { Database } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const LichSuDungVoucher = ({ voucher = null }) => {
  const voucherId = voucher?.lv001 || null; const voucherCode = voucher?.lv002 || '—'; const [data, setData] = useState([]); const [loading, setLoading] = useState(false);
  const load = useCallback(async () => { setLoading(true); try { const result = await lv_LoadDataAPI('wb_lv0211', 'loadWebsiteData', voucherId ? { voucherId } : {}); if (result?.success === false) throw new Error(result.message); setData(Array.isArray(result) ? result : result?.data || []); } catch (error) { message.error(error.message || 'Không thể tải lịch sử'); } finally { setLoading(false); } }, [voucherId]);
  useEffect(() => { load(); }, [load]);
  return <div className={styles.khoContainer}><Breadcrumb className={styles.pageBreadcrumb} items={[{ title: 'Voucher' }, { title: `Lịch sử: ${voucherCode}` }]} /><div className={styles.compactToolbar}><div className={styles.toolbarTitle}><Database size={15} /><span>Lịch sử sử dụng — {voucherCode}</span></div><div className={styles.toolbarDivider} /><Space><Button size="small" icon={<ReloadOutlined />} onClick={load}>Làm mới</Button></Space></div><Card className={styles.mainCard}><Table loading={loading} dataSource={data} rowKey="lv001" columns={[{ title: 'Usage ID', dataIndex: 'lv001' }, { title: 'Email khách', dataIndex: 'lv004' }, { title: 'Khách hàng', dataIndex: 'lv005' }, { title: 'Mã đơn', dataIndex: 'lv006' }, { title: 'Giảm giá', dataIndex: 'lv008', render: (x) => `${Number(x || 0).toLocaleString('vi-VN')} đ` }, { title: 'Trạng thái', dataIndex: 'lv007', render: (x) => <Tag color={Number(x) === 2 ? 'green' : Number(x) === 1 ? 'blue' : 'default'}>{Number(x) === 2 ? 'Hoàn tất' : Number(x) === 1 ? 'Đang giữ' : 'Đã hủy'}</Tag> }, { title: 'Giữ đến', dataIndex: 'lv010' }]} /></Card></div>;
};
export default LichSuDungVoucher;

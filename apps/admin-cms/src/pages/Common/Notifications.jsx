import React, { useMemo, useState } from 'react';
import { Button, Card, Divider, Empty, List, Space, Tag, Typography } from 'antd';
import { Bell, ExternalLink } from 'lucide-react';
import { useTabs } from '../../contexts/TabContext';
import {
  formatNotificationTime,
  groupNotificationsByDay,
  markNotificationAsRead,
  readStoredNotifications,
  saveStoredNotifications,
} from '../../utils/notificationStorage';

const { Title, Text } = Typography;

export default function Notifications() {
  const { addTab } = useTabs();
  const [notifications, setNotifications] = useState(() => readStoredNotifications());
  const groups = useMemo(() => groupNotificationsByDay(notifications), [notifications]);

  const openNotification = (item) => {
    const nextItems = markNotificationAsRead(notifications, item.key);
    setNotifications(nextItems);
    saveStoredNotifications(nextItems);
    const query = item.highlightId ? `?highlight=${encodeURIComponent(item.highlightId)}` : '';
    addTab(`${item.path}${query}`);
  };

  const clearAll = () => { setNotifications([]); saveStoredNotifications([]); };

  return (
    <div className="notifications-page" style={{ padding: 24, minHeight: '100%', background: '#f5f7fa' }}>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <Title level={3} style={{ margin: 0 }}>Thông báo</Title>
            <Text type="secondary">Các cảnh báo được lưu tối đa 7 ngày.</Text>
          </div>
          <Space>
            <Button danger onClick={clearAll}>Xóa tất cả thông báo</Button>
            <Bell size={24} color="#ff4d4f" />
          </Space>
        </div>

        {!notifications.length ? (
          <Empty description="Không có thông báo trong 7 ngày gần đây" />
        ) : groups.map((group, groupIndex) => (
          <React.Fragment key={group.key}>
            {groupIndex > 0 && <Divider orientation="left">{group.key}</Divider>}
            {groupIndex === 0 && <Divider orientation="left">{group.key}</Divider>}
            <List
              itemLayout="horizontal"
              dataSource={group.items}
              renderItem={(item) => (
                <List.Item
                  actions={[<Button type="link" icon={<ExternalLink size={14} />} onClick={() => openNotification(item)}>Mở trang</Button>]}
                >
                  <List.Item.Meta
                    avatar={<Bell size={18} color="#ff4d4f" />}
                    title={item.title}
                    description={(
                      <span>
                        {item.description} · {formatNotificationTime(item.createdAt)}
                      </span>
                    )}
                  />
                  <Tag color={item.type?.startsWith('voucher') ? 'orange' : 'blue'}>
                    {item.type?.startsWith('voucher') ? 'Voucher' : 'Dữ liệu mới'}
                  </Tag>
                </List.Item>
              )}
            />
          </React.Fragment>
        ))}
      </Card>
    </div>
  );
}

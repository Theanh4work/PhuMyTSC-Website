import React, { useState } from 'react';
import { Button, Input, message, Popover, Space, Tooltip, Upload } from 'antd';
import { LinkOutlined, UploadOutlined } from '@ant-design/icons';

const extractImageToken = (value) => {
  const rawValue = String(value || '').trim();
  if (!rawValue) return '';

  try {
    const parsedUrl = new URL(rawValue);
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    return decodeURIComponent(pathParts[pathParts.length - 1] || rawValue);
  } catch (_error) {
    return rawValue.replace(/^\/?loadimage\//, '').replace(/^\/?token\//, '');
  }
};

const TokenImageUpload = ({
  fileList,
  customRequest,
  onRemove,
  onTokenApply,
  buttonText = 'Tải ảnh lên',
  tokenButtonText = 'Dán token',
  loading = false,
  uploadButtonProps = {},
  tokenButtonProps = {},
  uploadProps = {},
  disabled = false,
  uploadIconOnly = false,
  tokenIconOnly = false,
  children,
}) => {
  const [open, setOpen] = useState(false);
  const [tokenValue, setTokenValue] = useState('');

  const applyToken = () => {
    const token = extractImageToken(tokenValue);
    if (!token) {
      message.warning('Vui lòng nhập token ảnh');
      return;
    }

    onTokenApply?.(token);
    setTokenValue('');
    setOpen(false);
    message.success('Đã dùng token ảnh có sẵn');
  };

  const tokenEditor = (
    <Space.Compact style={{ width: 360 }}>
      <Input
        autoFocus
        allowClear
        value={tokenValue}
        placeholder="Dán token hoặc link /loadimage/token"
        onChange={(event) => setTokenValue(event.target.value)}
        onPressEnter={applyToken}
      />
      <Button type="primary" onClick={applyToken}>
        Dùng
      </Button>
    </Space.Compact>
  );

  return (
    <Space wrap size={8}>
      <Upload
        listType="picture"
        fileList={fileList}
        customRequest={customRequest}
        onRemove={onRemove}
        accept="image/*"
        maxCount={1}
        disabled={disabled || loading}
        {...uploadProps}
      >
        {children || (
          <Tooltip title={buttonText} placement="bottom">
            <Button icon={<UploadOutlined />} loading={loading} disabled={disabled} {...uploadButtonProps}>
              {uploadIconOnly ? null : buttonText}
            </Button>
          </Tooltip>
        )}
      </Upload>
      <Popover
        trigger="click"
        open={open}
        onOpenChange={setOpen}
        content={tokenEditor}
        title="Dùng token ảnh có sẵn"
      >
        <Tooltip title={tokenButtonText} placement="bottom">
          <Button icon={<LinkOutlined />} disabled={disabled} {...tokenButtonProps}>
            {tokenIconOnly ? null : tokenButtonText}
          </Button>
        </Tooltip>
      </Popover>
    </Space>
  );
};

export default TokenImageUpload;

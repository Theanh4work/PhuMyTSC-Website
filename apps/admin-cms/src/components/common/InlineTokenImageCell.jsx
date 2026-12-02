import { CopyOutlined, ExportOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Image, Popover, Tooltip, message } from 'antd';
import { useEffect, useState } from 'react';
import TokenImageUpload from './TokenImageUpload';
import { getImageUrlFromToken, uploadImageToTokenSystem } from '../../services/apiServices';

const FRAME_STYLE = {
  width: 90,
  height: 76,
  display: 'inline-flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'flex-start',
  gap: 4,
};

const InlineTokenImageCell = ({
  token,
  onSaveToken,
  width = 56,
  height = 50,
  label = 'hình ảnh',
  fallbackText = 'Chưa có ảnh',
  disabled = false,
}) => {
  const [uploading, setUploading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = token ? getImageUrlFromToken(token) : '';
  useEffect(() => setImageFailed(false), [token]);

  const copyImageLink = async () => {
    if (!imageUrl) return;
    try {
      await navigator.clipboard.writeText(imageUrl);
      message.success('Đã sao chép địa chỉ hình ảnh.');
    } catch (error) {
      message.error('Không thể sao chép địa chỉ hình ảnh.');
    }
  };

  const saveToken = async (nextToken) => {
    if (!nextToken || nextToken === token) return;
    await onSaveToken(nextToken);
  };

  const handleUpload = async ({ file, onSuccess, onError }) => {
    setUploading(true);
    try {
      const result = await uploadImageToTokenSystem(file, token || '', 'auto');
      if (!result.success || !result.token) {
        throw new Error(result.message || 'Không thể tải ảnh lên.');
      }
      await saveToken(result.token);
      message.success(`Đã thay ${label} thành công.`);
      onSuccess?.('ok');
    } catch (error) {
      message.error(error.message || `Không thể thay ${label}.`);
      onError?.(error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.stopPropagation()}
      style={FRAME_STYLE}
    >
      <div
        style={{
          width,
          height,
          border: '1px solid #d9d9d9',
          borderRadius: 6,
          background: '#f5f5f5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {imageUrl && !imageFailed ? (
          <Image
            preview
            src={imageUrl}
            width={width}
            height={height}
            alt={label}
            onError={() => setImageFailed(true)}
            style={{ objectFit: 'cover' }}
          />
        ) : (
          <span style={{ color: '#999', fontSize: 10, textAlign: 'center', lineHeight: 1.2, padding: 4 }}>
            {fallbackText}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, height: 22 }}>
        {imageUrl && (
          <>
            <Tooltip title="Sao chép địa chỉ hình ảnh">
            <Button type="text" size="small" icon={<CopyOutlined style={{ fontSize: 11, color: '#1890ff' }} />} onClick={(event) => { event.stopPropagation(); copyImageLink(); }} style={{ width: 20, height: 22, padding: 0 }} />
            </Tooltip>
            <Tooltip title="Mở trong tab mới">
            <Button type="text" size="small" icon={<ExportOutlined style={{ fontSize: 11, color: '#fa8c16' }} />} onClick={(event) => { event.stopPropagation(); window.open(imageUrl, '_blank'); }} style={{ width: 20, height: 22, padding: 0 }} />
            </Tooltip>
          </>
        )}
        <Popover
          trigger="click"
          placement="right"
          title={`Thay ${label}`}
          content={(
            <div onClick={(event) => event.stopPropagation()}>
              <TokenImageUpload
                fileList={[]}
                customRequest={handleUpload}
                onTokenApply={saveToken}
                buttonText={`Chọn ${label}`}
                tokenButtonText="Dán token"
                loading={uploading}
                disabled={disabled}
                uploadButtonProps={{ size: 'small' }}
                tokenButtonProps={{ size: 'small' }}
                uploadProps={{ showUploadList: false }}
              />
            </div>
          )}
        >
          <Tooltip title={`Thay ${label}`}>
            <Button type="text" size="small" disabled={disabled} icon={<UploadOutlined style={{ fontSize: 12, color: '#722ed1' }} />} title={`Thay ${label}`} onClick={(event) => event.stopPropagation()} style={{ width: 20, height: 22, padding: 0 }} />
          </Tooltip>
        </Popover>
      </div>
    </div>
  );
};

export default InlineTokenImageCell;

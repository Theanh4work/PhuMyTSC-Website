import React, { useState, useEffect } from 'react';
import { Card, Input, Button, Space, Switch, Alert, Form } from 'antd';
import { PlusOutlined, DeleteOutlined, CodeOutlined, FormOutlined } from '@ant-design/icons';
import styles from './StructuredJsonEditor.module.css';

const StructuredJsonEditor = ({ value, onChange }) => {
  const [parsedData, setParsedData] = useState(null);
  const [rawText, setRawText] = useState('');
  const [rawMode, setRawMode] = useState(false);
  const [jsonError, setJsonError] = useState(null);

  // Sync internal state with external value
  useEffect(() => {
    if (!value) {
      setParsedData(null);
      setRawText('');
      return;
    }

    // Don't re-parse if the current rawText matched value (to avoid cursor jump)
    if (value === rawText) return;

    try {
      const parsed = JSON.parse(value);
      setParsedData(parsed);
      setRawText(JSON.stringify(parsed, null, 2));
      setJsonError(null);
    } catch (e) {
      setParsedData(null);
      setRawText(value);
      setJsonError('Nội dung hiện tại không phải định dạng JSON hợp lệ.');
    }
  }, [value]);

  const updateParent = (data) => {
    const jsonStr = JSON.stringify(data);
    setRawText(JSON.stringify(data, null, 2));
    onChange?.(jsonStr);
  };

  const handleFieldChange = (key, val) => {
    const updated = { ...parsedData, [key]: val };
    setParsedData(updated);
    updateParent(updated);
  };

  const handleArrayFieldChange = (arrayKey, index, fieldKey, val) => {
    const list = [...(parsedData[arrayKey] || [])];
    list[index] = { ...list[index], [fieldKey]: val };
    const updated = { ...parsedData, [arrayKey]: list };
    setParsedData(updated);
    updateParent(updated);
  };

  const addArrayItem = (arrayKey, defaultFields) => {
    const list = [...(parsedData[arrayKey] || [])];
    list.push(defaultFields);
    const updated = { ...parsedData, [arrayKey]: list };
    setParsedData(updated);
    updateParent(updated);
  };

  const removeArrayItem = (arrayKey, index) => {
    const list = [...(parsedData[arrayKey] || [])];
    list.splice(index, 1);
    const updated = { ...parsedData, [arrayKey]: list };
    setParsedData(updated);
    updateParent(updated);
  };

  const handleRawChange = (e) => {
    const val = e.target.value;
    setRawText(val);
    onChange?.(val);
    try {
      const parsed = JSON.parse(val);
      setParsedData(parsed);
      setJsonError(null);
    } catch (err) {
      setJsonError('Định dạng JSON không hợp lệ: ' + err.message);
    }
  };

  // Helper to check if a value is an array of objects
  const isArrayOfObjects = (val) => {
    return Array.isArray(val) && val.length > 0 && typeof val[0] === 'object';
  };

  if (!parsedData || rawMode) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <span className={styles.title}>Cấu hình nội dung (Raw JSON)</span>
          <Button
            type="primary"
            icon={<FormOutlined />}
            size="small"
            disabled={!!jsonError}
            onClick={() => setRawMode(false)}
          >
            Chế độ Form
          </Button>
        </div>
        {jsonError && (
          <Alert message={jsonError} type="error" showIcon style={{ marginBottom: 12 }} />
        )}
        <Input.TextArea
          value={rawText}
          onChange={handleRawChange}
          rows={15}
          className={styles.rawTextarea}
          placeholder="Nhập chuỗi JSON cấu hình..."
        />
      </div>
    );
  }

  // Identify scalar fields and array fields
  const keys = Object.keys(parsedData);
  const scalars = keys.filter(k => typeof parsedData[k] !== 'object');
  const arrays = keys.filter(k => isArrayOfObjects(parsedData[k]));

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.title}>Cấu hình nội dung (Giao diện V3)</span>
        <Button
          icon={<CodeOutlined />}
          size="small"
          onClick={() => setRawMode(true)}
        >
          JSON Code
        </Button>
      </div>

      {/* Render simple key-value fields */}
      {scalars.length > 0 && (
        <Card size="small" title="Thông tin cơ bản" className={styles.basicCard}>
          {scalars.map((key) => {
            const labelName = key.charAt(0).toUpperCase() + key.slice(1);
            return (
              <Form.Item key={key} label={labelName} style={{ marginBottom: 12 }}>
                {key.toLowerCase().includes('desc') || key.toLowerCase().includes('detail') ? (
                  <Input.TextArea
                    value={parsedData[key]}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                    rows={3}
                  />
                ) : (
                  <Input
                    value={parsedData[key]}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                  />
                )}
              </Form.Item>
            );
          })}
        </Card>
      )}

      {/* Render array fields (e.g. statistics items or workflow steps) */}
      {arrays.map((arrayKey) => {
        const list = parsedData[arrayKey] || [];
        const labelName = arrayKey.charAt(0).toUpperCase() + arrayKey.slice(1);
        
        // Define default fields based on first item
        const sample = list[0] || {};
        const defaultItem = {};
        Object.keys(sample).forEach(k => {
          defaultItem[k] = typeof sample[k] === 'number' ? 0 : '';
        });

        return (
          <div key={arrayKey} className={styles.arrayWrapper}>
            <div className={styles.arrayHeader}>
              <h4>Danh sách {labelName}</h4>
              <Button
                type="dashed"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => addArrayItem(arrayKey, defaultItem)}
              >
                Thêm mục mới
              </Button>
            </div>

            {list.map((item, index) => (
              <Card
                key={index}
                size="small"
                className={styles.arrayCard}
                extra={
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => removeArrayItem(arrayKey, index)}
                  />
                }
                title={`Mục #${index + 1}`}
              >
                {Object.keys(item).map((itemKey) => {
                  const subLabel = itemKey.charAt(0).toUpperCase() + itemKey.slice(1);
                  return (
                    <Form.Item key={itemKey} label={subLabel} style={{ marginBottom: 12 }}>
                      {itemKey === 'desc' || itemKey === 'description' ? (
                        <Input.TextArea
                          value={item[itemKey]}
                          onChange={(e) => handleArrayFieldChange(arrayKey, index, itemKey, e.target.value)}
                          rows={2}
                        />
                      ) : (
                        <Input
                          value={item[itemKey]}
                          onChange={(e) => handleArrayFieldChange(arrayKey, index, itemKey, e.target.value)}
                        />
                      )}
                    </Form.Item>
                  );
                })}
              </Card>
            ))}
          </div>
        );
      })}
    </div>
  );
};

export default StructuredJsonEditor;

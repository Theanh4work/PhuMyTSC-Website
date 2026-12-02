import React, { useEffect, useMemo, useState } from 'react';
import { Button, Divider, Select } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { lv_LoadDataAPI } from '../../services/apiServices';

const SelectLoaiSanPham = ({ exclude, mode, value, onChange, onAddNew, refreshKey, ...props }) => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isError, setIsError] = useState(false);

    useEffect(() => {
        let mounted = true;
        setLoading(true);
        setIsError(false);

        lv_LoadDataAPI('wb_lv0026', 'loadWebsiteData', {
            exclude: exclude || '',
            curPage: 1,
            maxRows: 1000,
        })
            .then((response) => {
                if (!mounted) return;
                const list = Array.isArray(response) ? response : response?.data || response?.rows || [];
                const vietnameseUnits = list.filter((item) => String(item.lv003 || 'vi').toLowerCase() === 'vi');
                setData(vietnameseUnits.map((item) => ({ ...item, key: `${item.lv002 || ''}-${item.lv003 || ''}` })));
            })
            .catch(() => {
                if (mounted) setIsError(true);
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, [exclude, refreshKey]);

    const normalizedValue = useMemo(() => {
        if (mode === 'multiple' && typeof value === 'string') {
            return value.split(',').map((item) => item.trim()).filter(Boolean);
        }
        return value;
    }, [mode, value]);

    const handleChange = (nextValue, option) => {
        if (mode === 'multiple') {
            onChange?.(Array.isArray(nextValue) ? nextValue.join(',') : '', option);
            return;
        }
        onChange?.(nextValue, option);
    };

    const renderDropdown = (menu) => {
        if (!onAddNew) return menu;

        return (
            <>
                {menu}
                <Divider style={{ margin: '8px 0' }} />
                <Button
                    type="link"
                    block
                    icon={<PlusOutlined />}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={onAddNew}
                >
                    Thêm đơn vị tính
                </Button>
            </>
        );
    };

    return (
        <Select
            {...props}
            mode={mode}
            value={normalizedValue}
            onChange={handleChange}
            loading={loading}
            showSearch
            allowClear
            optionFilterProp="children"
            status={isError ? 'error' : props.status}
            dropdownRender={renderDropdown}
            filterOption={(input, option) =>
                (option?.children ?? '').toLowerCase().includes(input.toLowerCase())
            }
        >
            {data.map((item) => (
                <Select.Option key={`${item.lv002 || ''}-${item.lv003 || ''}`} value={String(item.lv002 || '')} item={item}>
                    {item.lv004 || item.lv002}
                </Select.Option>
            ))}
        </Select>
    );
};

export default SelectLoaiSanPham;

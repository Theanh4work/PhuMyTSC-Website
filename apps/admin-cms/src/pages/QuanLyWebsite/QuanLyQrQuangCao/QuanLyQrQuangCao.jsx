import { CopyOutlined, DeleteOutlined, EditOutlined, QrcodeOutlined, PlusOutlined, ReloadOutlined, DownloadOutlined } from '@ant-design/icons';
import { Button, Card, Checkbox, DatePicker, Drawer, Form, Input, InputNumber, message, Popconfirm, Select, Space, Switch, Table, Tabs, Tag, Tooltip } from 'antd';
import { QRCodeCanvas } from 'qrcode.react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { Database, Search } from 'lucide-react';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const TABLE = 'wb_lv0080';
const EMPTY = { lv002:'',lv003:'',lv004:'',lv005:'',lv006:'',lv007:'',lv008:'demo_free',lv009:'',lv010:'',lv012:null,lv013:null,lv014:'',lv015:'',lv021:1,lv022:0 };
const trackingToken = (value='') => {
  const raw = String(value || '').trim();
  try { const parsed = new URL(raw); const token = parsed.searchParams.get('t'); if (token) return token; } catch {}
  return raw.match(/(?:^|[?&/])t(?:=|\/)([A-Za-z0-9_-]{12,200})(?:$|[&#?])/i)?.[1] || '';
};
const trackingInput = value => { const token = trackingToken(value); return token ? `t=${token}` : ''; };
const pricingPath = value => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try { const parsed = new URL(raw, 'https://sof.com.vn'); return parsed.pathname.startsWith('/san-pham/') ? parsed.pathname : ''; }
  catch { return raw.startsWith('/san-pham/') ? raw.split(/[?#]/)[0] : ''; }
};
const inferPlanFromProductCode = (code='') => {
  const match = String(code).toUpperCase().match(/(?:^|\.)(BS|PR|FU)(?:\.|$)/);
  return match ? ({BS:'basic',PR:'pro',FU:'full'}[match[1]]) : '';
};
const websiteOrigin = () => {
  const configured = String(process.env.REACT_APP_WEBSITE_ORIGIN || '').trim();
  if (configured) return configured.replace(/\/$/, '');
  if (typeof window !== 'undefined' && ['localhost','127.0.0.1'].includes(window.location.hostname)) return 'http://localhost:3000';
  return 'https://sof.com.vn';
};
const destinationFor = (row) => {
  const token = trackingToken(row?.lv009);
  if (!token || !row?.lv011 || !row?.lv010) return '';
  const url = new URL(row.lv010, websiteOrigin());
  url.searchParams.set('t', token);
  url.searchParams.set('qr', row.lv011);
  return url.toString();
};
const dateForApi = value => value ? value.format('YYYY-MM-DD HH:mm:ss') : '';

export default function QuanLyQrQuangCao() {
  const [form] = Form.useForm();
  const [rows,setRows] = useState([]); const [products,setProducts] = useState([]); const [loading,setLoading] = useState(false);
  const selectedProductId = Form.useWatch('lv004', form);
  const selectedProduct = products.find(product=>String(product.id)===String(selectedProductId));
  const [search,setSearch] = useState(''); const [drawer,setDrawer] = useState(false); const [editing,setEditing] = useState(null);
  const [autoPricingUrl,setAutoPricingUrl] = useState(true);
  const [createMode,setCreateMode] = useState('automatic');
  const [campaigns,setCampaigns] = useState([]); const [campaignsLoading,setCampaignsLoading] = useState(false);
  const [sourceCampaign,setSourceCampaign] = useState(''); const [sourceChannel,setSourceChannel] = useState('');
  const [sourcePosts,setSourcePosts] = useState([]); const [postsLoading,setPostsLoading] = useState(false);
  const [sourcePost,setSourcePost] = useState(null); const [sourceProduct,setSourceProduct] = useState(null);
  const [preview,setPreview] = useState(null); const [saving,setSaving] = useState(false); const canvasRef = useRef(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const load = useCallback(async (curPage = 1, maxRows = 20) => {
    curPage = Number.isFinite(Number(curPage)) ? Math.max(1, Number(curPage)) : 1;
    maxRows = Number.isFinite(Number(maxRows)) ? Math.max(1, Number(maxRows)) : 20;
    setLoading(true);
    try {
      const [list,lookups] = await Promise.all([
        lv_LoadDataAPI(TABLE,'loadQrList',{searchText:search.trim(),curPage,maxRows,prefTable:TABLE}),
        lv_LoadDataAPI(TABLE,'loadQrLookups',{})
      ]);
      if (list?.success === false) throw new Error(list?.message || 'Không tải được danh sách QR');
      const qrRows = Array.isArray(list) ? list : (list?.data || list?.rows || []);
      setRows(qrRows); setSelectedRowKeys([]); if (lookups?.success) setProducts(lookups.products || []);
      return qrRows;
    } catch(e) { message.error(e.message || 'Lỗi tải dữ liệu QR'); } finally { setLoading(false); }
  },[search]);
  useEffect(()=>{load();},[load]);

  useEffect(()=>{
    if (!drawer || createMode !== 'automatic' || campaigns.length || campaignsLoading) return;
    let active = true;
    setCampaignsLoading(true);
    lv_LoadDataAPI(TABLE,'loadCrmCampaigns',{}).then(result=>{
      if (!result?.success) throw new Error(result?.message || 'Không tải được chiến dịch CRM');
      if (active) setCampaigns(result.rows || []);
    }).catch(error=>{
      if (active) message.error(error.message || 'Lỗi tải chiến dịch CRM');
    }).finally(()=>{ if (active) setCampaignsLoading(false); });
    return ()=>{ active = false; };
  },[drawer,createMode,campaigns.length]);

  useEffect(()=>{
    if (!drawer || createMode !== 'automatic' || !sourceCampaign || !sourceChannel) {
      setSourcePosts([]); setPostsLoading(false);
      return undefined;
    }
    let active = true;
    setPostsLoading(true); setSourcePosts([]); setSourcePost(null); setSourceProduct(null);
    lv_LoadDataAPI(TABLE,'loadCrmCampaignPosts',{campaignCode:sourceCampaign,channel:sourceChannel}).then(result=>{
      if (!result?.success) throw new Error(result?.message || 'Không tải được bài đăng của chiến dịch');
      if (active) setSourcePosts(result.rows || []);
    }).catch(error=>{
      if (active) message.error(error.message || 'Lỗi tải bài đăng CRM');
    }).finally(()=>{ if (active) setPostsLoading(false); });
    return ()=>{ active = false; };
  },[drawer,createMode,sourceCampaign,sourceChannel]);

  const openForm = record => {
    setEditing(record || null);
    setCreateMode(record ? 'manual' : 'automatic');
    setSourceCampaign(''); setSourceChannel(''); setSourcePosts([]); setSourcePost(null); setSourceProduct(null);
    const product = record ? products.find(x=>String(x.id)===String(record.lv004)) : null;
    const useAutoPricing = record ? pricingPath(product?.pricingUrl) === pricingPath(record.lv010) : true;
    setAutoPricingUrl(useAutoPricing);
    const values = record ? {...record,lv009:trackingInput(record.lv009),lv010:useAutoPricing?pricingPath(product?.pricingUrl):record.lv010,lv007:record.lv007,lv012:record.lv012?dayjs(record.lv012):null,lv013:record.lv013?dayjs(record.lv013):null,lv021:Number(record.lv021)===1,lv022:Number(record.lv022)||0} : {...EMPTY,lv021:true};
    form.setFieldsValue(values); setDrawer(true);
  };
  const changeCreateMode = mode => {
    if (mode === 'automatic') {
      const campaignCode = sourceCampaign || form.getFieldValue('lv003') || '';
      const campaign = campaigns.find(item=>String(item.campaignCode)===String(campaignCode));
      setSourceCampaign(campaignCode);
      form.setFieldsValue({lv003:campaignCode,lv014:campaign?.employeeCode || ''});
    }
    else setCampaignsLoading(false);
    setCreateMode(mode);
  };
  const closeForm = () => { setDrawer(false); setEditing(null); setCampaignsLoading(false); setSourceCampaign(''); setSourceChannel(''); setSourcePosts([]); setSourcePost(null); setSourceProduct(null); form.resetFields(); };
  const clearAutoProductFields = () => {
    form.setFieldsValue({lv004:'',lv005:'',lv006:'',lv007:'',lv009:'',lv010:''});
    setSourcePost(null); setSourceProduct(null);
  };
  const onSourceCampaign = campaignCode => {
    const campaign = campaigns.find(item=>String(item.campaignCode)===String(campaignCode));
    setSourceCampaign(campaignCode || ''); setSourceChannel(''); setSourcePosts([]);
    form.setFieldsValue({lv003:campaignCode || '',lv014:campaign?.employeeCode || ''}); clearAutoProductFields();
  };
  const onSourceChannel = channel => { setSourceChannel(channel || ''); setSourcePosts([]); clearAutoProductFields(); };
  const onSourcePost = postId => {
    const post = sourcePosts.find(item=>String(item.postId)===String(postId));
    const product = post && (products.find(item=>String(item.id)===String(post.productId)) || products.find(item=>String(item.code).toUpperCase()===String(post.productCode).toUpperCase()));
    const plan = inferPlanFromProductCode(product?.code || post?.productCode || '');
    if (!post || !product || !plan || !trackingToken(post.trackingUrl)) {
      clearAutoProductFields();
      if (post) message.error('Bài đăng không có sản phẩm website, gói hoặc tracking link hợp lệ.');
      return;
    }
    setSourcePost(post); setSourceProduct(product);
    form.setFieldsValue({lv003:post.campaignCode || sourceCampaign,lv004:String(product.id),lv005:product.code,lv006:product.name,lv007:plan,lv009:post.trackingUrl,lv010:product.pricingUrl || post.productPath || ''});
  };
  const onProduct = id => {
    const product = products.find(x=>String(x.id)===String(id));
    if (product) form.setFieldsValue({lv005:product.code,lv006:product.name,lv007:inferPlanFromProductCode(product.code),...(autoPricingUrl?{lv010:pricingPath(product.pricingUrl)}:{})});
  };
  const toggleAutoPricingUrl = checked => {
    setAutoPricingUrl(checked);
    if (checked) {
      const product = products.find(x=>String(x.id)===String(form.getFieldValue('lv004')));
      form.setFieldsValue({lv010:pricingPath(product?.pricingUrl)});
    }
  };
  const handleProductCodeChange = event => {
    form.setFieldsValue({lv007:inferPlanFromProductCode(event.target.value)});
  };
  const validatePlan = (_,value) => {
    const inferred = inferPlanFromProductCode(form.getFieldValue('lv005'));
    if (!inferred) return Promise.reject(new Error('Mã sản phẩm phải có mã gói .BS., .PR. hoặc .FU.'));
    if (String(value||'').trim().toLowerCase() !== inferred) return Promise.reject(new Error(`Mã sản phẩm này thuộc gói ${inferred.toUpperCase()}.`));
    return Promise.resolve();
  };
  const save = async values => {
    if (createMode === 'automatic' && (!sourceCampaign || !sourceChannel || !sourcePost || !sourceProduct)) {
      message.error('Vui lòng chọn chiến dịch, kênh và bài đăng có sản phẩm tracking.');
      return;
    }
    setSaving(true);
    try {
      const payload = {...values,lv010:pricingPath(values.lv010),pricingAuto:createMode==='automatic'?0:(autoPricingUrl?1:0),lv007:Array.isArray(values.lv007)?values.lv007[0]:values.lv007,lv012:dateForApi(values.lv012),lv013:dateForApi(values.lv013),lv021:values.lv021?1:0,lv022:Number(values.lv022)||0};
      const result = await lv_LoadDataAPI(TABLE,editing?'updateQr':'createQr',editing?{...payload,lv001:editing.lv001}:payload);
      if (!result?.success) throw new Error(result?.message || 'Không lưu được QR');
      message.success(editing?'Đã cập nhật QR':'Đã tạo QR. Có thể mở xem và tải ảnh để in.'); closeForm(); const refreshed=await load();
      if (!editing && result.token) setPreview(refreshed?.find(x=>String(x.lv001)===String(result.id)) || {...payload,lv001:result.id,lv009:result.trackingUrl,lv010:result.pricingUrl||payload.lv010,lv011:result.token});
    } catch(e) { message.error(e.message || 'Không lưu được QR'); } finally { setSaving(false); }
  };
  const flag = async (row,field,value) => {
    try { const r=await lv_LoadDataAPI(TABLE,'setQrFlag',{lv001:row.lv001,field,value:value?1:0}); if(!r?.success) throw new Error(r?.message); message.success(r.message); load(); }
    catch(e){message.error(e.message||'Không đổi được trạng thái');}
  };
  const remove = async row => {
    try { const r=await lv_LoadDataAPI(TABLE,'deleteQr',{ids:[row.lv001]}); if(!r?.success) throw new Error(r?.message); message.success(r.message); load(); }
    catch(e){message.error(e.message||'Không xóa được QR');}
  };
  const selectedRows = rows.filter(row => selectedRowKeys.includes(String(row.lv001)));
  const selectedHasLocked = selectedRows.some(row => Number(row.lv020) === 1);
  const deleteSelected = async () => {
    try {
      const result = await lv_LoadDataAPI(TABLE,'deleteQr',{ids:selectedRows.map(row=>row.lv001)});
      if (!result?.success) throw new Error(result?.message || 'Không xóa được QR đã chọn');
      message.success(result.message || 'Đã xóa các QR đã chọn'); await load();
    } catch(error) { message.error(error.message || 'Không xóa được QR đã chọn'); }
  };
  const copyLink = async row => { const url=destinationFor(row); if(!url) return message.error('Thiếu URL tracking hoặc token QR.'); await navigator.clipboard.writeText(url); message.success('Đã sao chép link đích của QR.'); };
  const downloadQr = () => {
    const canvas=canvasRef.current; if(!canvas || !preview) return;
    const link=document.createElement('a'); link.download=`qr-${preview.lv003 || preview.lv001 || 'campaign'}.png`; link.href=canvas.toDataURL('image/png'); link.click();
  };
  const columns = useMemo(()=>[
    {title:'Mã',dataIndex:'lv001',key:'lv001',width:78,align:'center',sorter:(a,b)=>Number(a.lv001)-Number(b.lv001)},
    {title:'Tên QR',dataIndex:'lv002',key:'lv002',width:190,ellipsis:true,sorter:(a,b)=>String(a.lv002).localeCompare(String(b.lv002))},
    {title:'Chiến dịch',dataIndex:'lv003',key:'lv003',width:145,ellipsis:true,render:v=>v||'—'},
    {title:'Mã sản phẩm',dataIndex:'lv005',key:'lv005',width:150,ellipsis:true},
    {title:'Tên sản phẩm',dataIndex:'lv006',key:'lv006',width:190,ellipsis:true},
    {title:'Gói',dataIndex:'lv007',key:'lv007',width:100,align:'center',render:v=><Tag color={v==='full'?'purple':v==='pro'?'blue':'default'}>{String(v||'—').toUpperCase()}</Tag>},
    {title:'Loại demo',dataIndex:'lv008',key:'lv008',width:150,align:'center',render:v=><Tag color={v==='demo_paid'?'gold':v==='demo_trial'?'blue':'green'}>{v==='demo_paid'?'Có phí':v==='demo_trial'?'Dùng thử tức thì':'Miễn phí'}</Tag>},
    {title:'Lượt dùng',dataIndex:'lv023',key:'lv023',width:115,align:'center',render:(v,r)=>Number(r.lv022)>0?`${Number(v)||0} / ${Number(r.lv022)}`:`${Number(v)||0} / ∞`},
    {title:'Đang chạy',dataIndex:'lv021',key:'lv021',width:105,align:'center',render:(v,r)=><Switch checked={Number(v)===1} checkedChildren="Chạy" unCheckedChildren="Dừng" onChange={value=>flag(r,'lv021',value)} />},
    {title:'Khóa',dataIndex:'lv020',key:'lv020',width:95,align:'center',render:(v,r)=><Switch checked={Number(v)===1} checkedChildren="Khóa" unCheckedChildren="Mở" onChange={value=>flag(r,'lv020',value)} />},
    {title:'URL tracking CRM',dataIndex:'lv009',key:'lv009',width:190,ellipsis:true,render:v=>v?<Tooltip title={v}><a href={v} target="_blank" rel="noreferrer">Mở tracking</a></Tooltip>:'—'},
    {title:'URL pricing',dataIndex:'lv010',key:'lv010',width:190,ellipsis:true,render:v=>v?<a href={v} target="_blank" rel="noreferrer">{v}</a>:'—'},
    {title:'Bắt đầu',dataIndex:'lv012',key:'lv012',width:155,render:v=>v||'Bắt đầu ngay'},
    {title:'Hết hạn',dataIndex:'lv013',key:'lv013',width:155,render:v=>v||'Không hết hạn'},
    {title:'Nhân viên',dataIndex:'lv014',key:'lv014',width:125,render:v=>v||'—'},
    {title:'Ghi chú',dataIndex:'lv015',key:'lv015',width:210,ellipsis:true,render:v=>v?<Tooltip title={v}><span>{v}</span></Tooltip>:'—'},
    {title:'Người tạo',dataIndex:'lv016',key:'lv016',width:130},
    {title:'Ngày tạo',dataIndex:'lv017',key:'lv017',width:160},
    {title:'Người sửa',dataIndex:'lv018',key:'lv018',width:130,render:v=>v||'—'},
    {title:'Ngày sửa',dataIndex:'lv019',key:'lv019',width:160,render:v=>v||'—'},
  ],[flag]);

  const actionColumn = {title:'Thao tác',key:'actions',width:145,fixed:'right',align:'center',render:(_,r)=><Space size={4}><Tooltip title="Xem QR"><Button size="small" icon={<QrcodeOutlined/>} onClick={()=>setPreview(r)}/></Tooltip><Tooltip title={Number(r.lv020)===1?'QR đang khóa':'Sửa'}><Button size="small" icon={<EditOutlined/>} disabled={Number(r.lv020)===1} onClick={()=>openForm(r)}/></Tooltip><Popconfirm title="Xóa mã QR này?" onConfirm={()=>remove(r)}><Button size="small" danger icon={<DeleteOutlined/>} disabled={Number(r.lv020)===1}/></Popconfirm></Space>};

  const cmsTableColumns = useCmsTableColumns({tableName:TABLE,columns,requiredKeys:['lv001'],onReload:load,pageSize:20,hasQuickRow:false});
  const displayColumns = [...cmsTableColumns.displayColumns,actionColumn];

  return <div className={styles.khoContainer}>
    <div className={styles.compactToolbar}>
      <div className={styles.toolbarTitle}><Database size={15}/><span>Quản lý QR quảng cáo</span></div>
      <div className={styles.toolbarDivider}/>
      <span style={{fontSize:12,color:'#197dd3',fontWeight:600,whiteSpace:'nowrap'}}>Thao tác:</span>
      <Button size="small" type="primary" icon={<PlusOutlined/>} onClick={()=>openForm()}>Thêm</Button>
      <Tooltip title={selectedHasLocked?'QR đang khóa, hãy mở khóa trước khi sửa':''}>
        <span><Button size="small" icon={<EditOutlined/>} disabled={selectedRows.length!==1||selectedHasLocked} onClick={()=>openForm(selectedRows[0])}>Sửa</Button></span>
      </Tooltip>
      <Popconfirm title={`Xóa ${selectedRows.length} QR đã chọn?`} onConfirm={deleteSelected} disabled={!selectedRows.length||selectedHasLocked}>
        <Button size="small" danger icon={<DeleteOutlined/>} disabled={!selectedRows.length||selectedHasLocked}>Xóa</Button>
      </Popconfirm>
      <Tooltip title="Làm mới dữ liệu"><Button size="small" icon={<ReloadOutlined/>} onClick={() => load()}>Làm mới</Button></Tooltip>
      <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
        {selectedRows.length>0&&<span style={{fontSize:12,color:'#8c8c8c'}}>Đã chọn <b>{selectedRows.length}</b> dòng</span>}
        {cmsTableColumns.selector}
      </div>
    </div>
    <Card className={styles.mainCard}>
      <div className={styles.filterSection} style={{display:'flex',alignItems:'center',gap:12}}>
        <Input size="small" allowClear prefix={<Search size={14}/>} placeholder="Tìm tên, mã chiến dịch, sản phẩm, gói..." value={search} onChange={event=>setSearch(event.target.value||'')} onPressEnter={() => load()} style={{width:340}}/>
        <Tag color="blue">{cmsTableColumns.meta?.total??rows.length} QR</Tag>
      </div>
      <Table
        rowKey={record=>String(record.lv001)}
        loading={loading}
        dataSource={rows}
        columns={displayColumns}
        rowSelection={{fixed:true,columnWidth:42,selectedRowKeys,onChange:setSelectedRowKeys}}
        scroll={{x:'max-content',y:'calc(100vh - 350px)'}}
        tableLayout="fixed"
        onRow={record=>({onDoubleClick:()=>{if(Number(record.lv020)!==1)openForm(record);}})}
        pagination={{...cmsTableColumns.paginationProps,total:cmsTableColumns.meta?.total??rows.length,showTotal:total=>`Tổng ${total} QR`}}
      />
    </Card>
    <Drawer title={editing?`Sửa QR #${editing.lv001}`:'Tạo QR quảng cáo'} open={drawer} onClose={closeForm} width="min(920px, 100vw)" className={styles.qrCreateDrawer} destroyOnClose footer={<Space style={{float:'right'}}><Button onClick={closeForm}>Hủy</Button><Button type='primary' loading={saving} onClick={()=>form.submit()}>Lưu QR</Button></Space>}>
      {editing&&Number(editing.lv020)===1&&<Tag color='red'>Đang khóa. Mở khóa ở danh sách trước khi sửa.</Tag>}
      <Form form={form} layout='vertical' initialValues={EMPTY} onFinish={save} className={styles.qrCompactForm}>
        <Form.Item name='lv002' label='Tên mã QR' rules={[{required:true}]}><Input maxLength={255} placeholder='Ví dụ: Tờ rơi Cafe Basic - tháng 10'/></Form.Item>
        <Tabs size='small' className={styles.qrModeTabs} activeKey={createMode} onChange={changeCreateMode} items={[{key:'automatic',label:'Tạo QR tự động'},{key:'manual',label:'Tạo QR thủ công'}]} />
        {createMode==='automatic' ? <div className={styles.qrFieldGrid}>
          <Form.Item name='lv003' label='Chiến dịch CRM' rules={[{required:true,message:'Chọn chiến dịch CRM'}]}>
            <Select showSearch optionFilterProp='label' loading={campaignsLoading} onChange={onSourceCampaign} placeholder='Chọn chiến dịch' options={campaigns.map(item=>({value:item.campaignCode,label:`${item.campaignCode} - ${item.name}`}))}/>
          </Form.Item>
          <Form.Item label='Kênh đăng' required>
            <Select value={sourceChannel || undefined} onChange={onSourceChannel} disabled={!sourceCampaign} placeholder='Chọn kênh' options={[{value:'facebook',label:'Facebook'},{value:'tiktok',label:'TikTok'},{value:'zalo',label:'Zalo'},{value:'other',label:'Khác'}]}/>
          </Form.Item>
          <Form.Item label='Bài đăng chiến dịch' required>
            <Select showSearch optionFilterProp='label' loading={postsLoading} disabled={!sourceChannel || postsLoading} value={sourcePost?.postId || undefined} onChange={onSourcePost} placeholder={sourceChannel?'Chọn bài đăng có tracking sản phẩm':'Chọn chiến dịch và kênh trước'} notFoundContent={postsLoading?'Đang tải bài đăng...':'Không có bài đăng gắn sản phẩm và tracking hợp lệ'} options={sourcePosts.map(item=>({value:item.postId,label:`${item.postTitle || `Bài đăng ${item.postId}`} · ${item.productName}`}))}/>
          </Form.Item>
          {sourcePost&&<div className={styles.qrGridFull} style={{margin:'-4px 0 6px',color:'#8c8c8c',fontSize:12}}>Ngày đăng CRM: {sourcePost.publishDate || 'Chưa đặt ngày đăng'} · Mã bài: {sourcePost.postId}</div>}
          <Form.Item className={styles.qrGridFull} label='Sản phẩm website'><Input readOnly value={sourceProduct ? `${sourceProduct.code} - ${sourceProduct.name}` : ''} placeholder='Tự điền theo bài đăng đã chọn'/></Form.Item>
          <div className={styles.qrGridFull}><div className={styles.qrFieldPair}>
            <Form.Item label='Gói' style={{flex:1}}><Input readOnly value={inferPlanFromProductCode(sourceProduct?.code || '')}/></Form.Item>
            <Form.Item label='URL tracking CRM' style={{flex:2}}><Input readOnly value={sourcePost?.trackingUrl || ''}/></Form.Item>
          </div></div>
          <Form.Item className={styles.qrGridFull} label='URL pricing sản phẩm'><Input readOnly value={sourceProduct?.pricingUrl || sourcePost?.productPath || ''}/></Form.Item>
          <Form.Item name='lv004' hidden><Input/></Form.Item><Form.Item name='lv005' hidden><Input/></Form.Item>
          <Form.Item name='lv006' hidden><Input/></Form.Item><Form.Item name='lv007' hidden><Input/></Form.Item>
          <Form.Item name='lv009' hidden><Input/></Form.Item><Form.Item name='lv010' hidden><Input/></Form.Item>
        </div> : <div className={styles.qrFieldGrid}>
          <Form.Item name='lv003' label='Mã chiến dịch'><Input maxLength={100}/></Form.Item>
          <Form.Item className={styles.qrGridSpan2} name='lv004' label='Sản phẩm website' rules={[{required:true}]}><Select showSearch optionFilterProp='label' options={products.map(p=>({value:String(p.id),label:`${p.code} - ${p.name}`}))} onChange={onProduct} placeholder='Chọn sản phẩm'/></Form.Item>
          <div className={styles.qrGridFull}><div className={styles.qrFieldPair}><Form.Item name='lv005' label='Mã sản phẩm' rules={[{required:true}]} style={{flex:1,minWidth:0}}><Input onChange={handleProductCodeChange}/></Form.Item><Form.Item name='lv006' label='Tên sản phẩm' rules={[{required:true}]} style={{flex:2,minWidth:0}}><Input/></Form.Item></div></div>
          <div className={styles.qrGridFull}><div className={styles.qrFieldPair}><Form.Item name='lv007' label='Gói' rules={[{required:true,validator:validatePlan}]} style={{flex:1,minWidth:0}}><Input style={{width:'100%'}} placeholder='Tự điền theo .BS. / .PR. / .FU.'/></Form.Item><Form.Item name='lv009' label='Tracking token' rules={[{required:true},{validator:(_,v)=>trackingToken(v)?Promise.resolve():Promise.reject(new Error('Nhập theo dạng t={token} hoặc t/{token}.'))}]} style={{flex:2,minWidth:0}}><Input placeholder='t={token} hoặc t/{token}'/></Form.Item></div></div>
          <Form.Item label='URL trang pricing' style={{marginBottom:8}}><Checkbox checked={autoPricingUrl} onChange={event=>toggleAutoPricingUrl(event.target.checked)}>Load link tự động từ sản phẩm</Checkbox></Form.Item>
          <Form.Item className={styles.qrGridSpan2} label='Dữ liệu URL gốc của sản phẩm' style={{marginBottom:8}}><Input readOnly value={selectedProduct?.pricingUrl || ''} placeholder='Chọn sản phẩm để xem giá trị lv102'/></Form.Item>
          <Form.Item className={styles.qrGridFull} name='lv010' rules={[{required:true,message:'Không tìm thấy URL pricing của sản phẩm; bỏ chọn tự động để nhập thủ công.'},{validator:(_,v)=>pricingPath(v)?.startsWith('/san-pham/')?Promise.resolve():Promise.reject(new Error('Nhập đường dẫn nội bộ /san-pham/...'))}]}><Input disabled={autoPricingUrl} placeholder='/san-pham/phan-mem-cafe/pricing'/></Form.Item>
        </div>}
        <div className={styles.qrFieldGrid}>
        <Form.Item name='lv008' label='Loại demo' rules={[{required:true}]}><Select options={[{value:'demo_free',label:'Demo miễn phí'},{value:'demo_paid',label:'Demo có phí'},{value:'demo_trial',label:'Dùng thử tức thì qua QR'}]}/></Form.Item>
        <div className={styles.qrGridFull}><div className={styles.qrFieldPairEqual}><Form.Item name='lv012' label='Bắt đầu hiệu lực' style={{flex:1}}><DatePicker className={styles.currentTimePlaceholder} showTime format='DD/MM/YYYY HH:mm:ss' placeholder={editing?'Chọn ngày giờ bắt đầu':dayjs().format('DD/MM/YYYY HH:mm:ss')} style={{width:'100%'}}/></Form.Item><Form.Item name='lv013' label='Ngày hết hạn (để trống nếu không hạn)' style={{flex:1}}><DatePicker showTime style={{width:'100%'}}/></Form.Item></div></div>
        <Form.Item name='lv022' label='Lượt sử dụng tối đa' extra='Nhập 0 để không giới hạn; QR tự tạm dừng khi đạt giới hạn.' rules={[{required:true,type:'number',min:0,max:1000000,message:'Nhập từ 0 đến 1.000.000'}]}><InputNumber style={{width:'100%'}} min={0} max={1000000} precision={0}/></Form.Item>
        <Form.Item name='lv014' label='Nhân viên được gán'><Input maxLength={100} placeholder='Mã nhân viên'/></Form.Item>
        <Form.Item className={styles.qrGridSpan2} name='lv015' label='Ghi chú'><Input.TextArea rows={2} maxLength={1000}/></Form.Item>
        <Form.Item name='lv021' label='QR hoạt động' valuePropName='checked'><Switch checkedChildren='Active' unCheckedChildren='Tạm dừng'/></Form.Item>
        </div>
      </Form>
    </Drawer>
    <Drawer title={`QR xem trước${preview?.lv002?` - ${preview.lv002}`:''}`} open={!!preview} onClose={()=>setPreview(null)} width={420}>
      {preview&&<div style={{textAlign:'center'}}>
        <QRCodeCanvas ref={canvasRef} value={destinationFor(preview)||'https://sof.vn'} size={280} level='H' includeMargin />
        <p><b>{preview.lv006} · {preview.lv007} · {preview.lv008==='demo_paid'?'Demo có phí':preview.lv008==='demo_trial'?'Dùng thử tức thì':'Demo miễn phí'}</b></p>
        <Input.TextArea readOnly autoSize={{minRows:2,maxRows:4}} value={destinationFor(preview)}/>
        <Space style={{marginTop:16}}><Button icon={<CopyOutlined/>} onClick={()=>copyLink(preview)}>Sao chép link</Button><Button type='primary' icon={<DownloadOutlined/>} onClick={downloadQr}>Tải PNG để in</Button></Space>
      </div>}
    </Drawer>
  </div>;
}

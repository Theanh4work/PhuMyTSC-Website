import React from 'react';
import { Form, Input, Button, Card, Typography, message, Steps, Modal } from 'antd';
import { Lock, Shield, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './DoiMatKhau.css';

const { Title, Text } = Typography;
const { Step } = Steps;

const DoiMatKhau = () => {
  const [form] = Form.useForm();
  const [currentStep, setCurrentStep] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [reauthCountdown, setReauthCountdown] = React.useState(null);
  const { user, changePassword, logout } = useAuth();

  const finishReauthentication = React.useCallback(async () => {
    setReauthCountdown(null);
    await logout();
  }, [logout]);

  React.useEffect(() => {
    if (reauthCountdown === null) return undefined;
    if (reauthCountdown <= 0) {
      finishReauthentication();
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setReauthCountdown((countdown) => countdown - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [reauthCountdown, finishReauthentication]);

  const handleChangePassword = async (values) => {
    setLoading(true);
    try {
      if (values.currentPassword === values.newPassword) {
        throw new Error('Mật khẩu mới không được trùng với mật khẩu cũ!');
      }
      const result = await changePassword(values.currentPassword, values.newPassword, values.confirmPassword);
      if (!result?.success) throw new Error(result?.message || 'Đổi mật khẩu thất bại');
      message.success('Đổi mật khẩu thành công!');
      setCurrentStep(2);
      form.resetFields();
      setReauthCountdown(3);
    } catch (error) {
      message.error('Đổi mật khẩu thất bại! Vui lòng kiểm tra lại mật khẩu hiện tại.');
    } finally {
      setLoading(false);
    }
  };

  const validatePasswordConfirm = ({ getFieldValue }) => ({
    validator(_, value) {
      if (!value || getFieldValue('newPassword') === value) {
        return Promise.resolve();
      }
      return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
    },
  });

  const steps = [
    {
      title: 'Xác thực',
      description: 'Nhập mật khẩu hiện tại',
    },
    {
      title: 'Mật khẩu mới',
      description: 'Nhập mật khẩu mới',
    },
    {
      title: 'Hoàn thành',
      description: 'Đổi mật khẩu thành công',
    },
  ];

  return (
    <div className="password-page">
      <Modal
        open={reauthCountdown !== null}
        title="Đổi mật khẩu thành công"
        centered
        closable={false}
        maskClosable={false}
        keyboard={false}
        footer={[
          <Button key="login" type="primary" onClick={finishReauthentication}>
            Quay lại trang đăng nhập
          </Button>,
        ]}
      >
        <p>Hệ thống yêu cầu xác thực lại.</p>
        <p>Ứng dụng sẽ chuyển sang trang đăng nhập trong {reauthCountdown} giây.</p>
      </Modal>
      <Card className="password-card" bordered={false}>
        <div className="password-header">
          <div className="password-header-icon">
            <Lock size={22} strokeWidth={2.2} />
          </div>
          <div className="password-header-copy">
            <Title level={3} className="password-title">Đổi mật khẩu</Title>
            <Text className="password-subtitle">
              Cập nhật mật khẩu để bảo vệ tài khoản của bạn.
            </Text>
            <div className="password-account">
              <span>Tài khoản</span>
              <strong>{user?.username || user?.taiKhoan || '—'}</strong>
            </div>
          </div>
        </div>

        <div className="password-content">
          <Steps current={currentStep} className="password-steps" responsive>
            {steps.map((step, index) => (
              <Step
                key={index}
                title={step.title}
                description={step.description}
                icon={currentStep === 2 && index === 2 ? <CheckCircle size={16} /> : undefined}
              />
            ))}
          </Steps>

          {currentStep < 2 && (
            <Form
              form={form}
              layout="vertical"
              onFinish={handleChangePassword}
              className="password-form"
            >
                <Form.Item
                  label="Mật khẩu hiện tại"
                  name="currentPassword"
                  rules={[
                    { required: true, message: 'Vui lòng nhập mật khẩu hiện tại!' }
                  ]}
                >
                  <Input.Password
                    prefix={<Shield size={16} />}
                    placeholder="Nhập mật khẩu hiện tại"
                    size="large"
                  />
                </Form.Item>

                <Form.Item
                  label="Mật khẩu mới"
                  name="newPassword"
                  rules={[
                    { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
                    { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự!' },
                    {
                      pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/,
                      message: 'Mật khẩu phải có chữ hoa, chữ thường, số và ký tự đặc biệt!'
                    }
                  ]}
                >
                  <Input.Password
                    prefix={<Lock size={16} />}
                    placeholder="Nhập mật khẩu mới"
                    size="large"
                  />
                </Form.Item>

                <Form.Item
                  label="Xác nhận mật khẩu mới"
                  name="confirmPassword"
                  dependencies={['newPassword']}
                  rules={[
                    { required: true, message: 'Vui lòng xác nhận mật khẩu mới!' },
                    validatePasswordConfirm
                  ]}
                >
                  <Input.Password
                    prefix={<Lock size={16} />}
                    placeholder="Nhập lại mật khẩu mới"
                    size="large"
                  />
                </Form.Item>

              <div className="password-rules">
                <div className="password-rules-title">
                  <Shield size={16} />
                  <strong>Yêu cầu mật khẩu mới</strong>
                </div>
                <ul>
                  <li>Ít nhất 6 ký tự</li>
                  <li>Ít nhất 1 chữ hoa (A-Z)</li>
                  <li>Ít nhất 1 chữ thường (a-z)</li>
                  <li>Ít nhất 1 chữ số (0-9)</li>
                  <li>Ít nhất 1 ký tự đặc biệt</li>
                </ul>
              </div>

              <Form.Item className="password-actions-item">
                <div className="password-actions">
                  <Button className="password-reset" onClick={() => form.resetFields()}>
                    Đặt lại
                  </Button>
                  <Button
                    className="password-submit"
                    type="primary"
                    htmlType="submit"
                    loading={loading}
                  >
                    Đổi mật khẩu
                  </Button>
                </div>
              </Form.Item>
            </Form>
          )}

          {currentStep === 2 && (
            <div className="password-success">
              <div className="password-success-icon"><CheckCircle size={30} /></div>
              <Title level={4}>Đổi mật khẩu thành công!</Title>
              <Text>
                Mật khẩu của bạn đã được cập nhật. Vui lòng đăng nhập lại với mật khẩu mới.
              </Text>
              <Button
                className="password-submit password-repeat"
                type="primary"
                onClick={() => {
                  setCurrentStep(0);
                  form.resetFields();
                  setReauthCountdown(null);
                }}
              >
                Đổi mật khẩu lần nữa
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default DoiMatKhau;

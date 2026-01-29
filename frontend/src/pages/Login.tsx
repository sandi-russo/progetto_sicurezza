import React, { useState } from "react";
import { Form, Input, Button, Card, message, Typography, Layout } from "antd";
import { UserOutlined, LockOutlined, BankOutlined } from "@ant-design/icons";
import { api } from "../api";
import { useNavigate } from "react-router-dom";

const { Title, Text } = Typography;

interface LoginValues {
  email: string;
  password: string;
}

const Login: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values: LoginValues) => {
    setLoading(true);
    try {
      const formData = new URLSearchParams();
      formData.append("username", values.email);
      formData.append("password", values.password);

      const response = await api.post("/login", formData, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });

      sessionStorage.setItem("token", response.data.access_token);
      message.success("Autenticazione riuscita");
      navigate("/dashboard");
    } catch (error) {
      console.error("Login fallito:", error);
      message.error("Credenziali non valide o errore del server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout style={{ minHeight: "100vh", background: "#001529", display: "flex", justifyContent: "center", alignItems: "center" }}>
      <Card 
        style={{ width: 400, textAlign: "center", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.5)" }}
        bordered={false}
      >
        <div style={{ marginBottom: 20 }}>
            <BankOutlined style={{ fontSize: '48px', color: '#1890ff' }} />
        </div>
        <Title level={2}>Fort Knox Access</Title>
        <Text type="secondary">Inserisci le credenziali sicure</Text>

        <Form
          name="login"
          onFinish={onFinish}
          layout="vertical"
          size="large"
          style={{ marginTop: 30 }}
        >
          <Form.Item
            name="email"
            rules={[{ required: true, message: "Inserire l'email utente" }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Email Utente" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: "Inserire la password" }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Password" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading} style={{ height: "45px", fontSize: "16px" }}>
              ACCEDI
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </Layout>
  );
};

export default Login;
import React, { useState } from "react";
import { Form, Input, Button, Card, message, Typography } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";
import { api } from "../services/api";
import { useNavigate } from "react-router-dom";

const { Title } = Typography;

// Definiamo il "tipo" dei dati che arrivano dal form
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
      message.success("Bentornato nella Fortezza!");
      navigate("/dashboard");
    } catch (error) {
      // Usiamo la variabile error stampandola in console (così il linter è felice)
      console.error("Login fallito:", error);
      message.error("Credenziali errate o server offline");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        background: "#001529",
      }}
    >
      <Card style={{ width: 400, textAlign: "center" }}>
        <Title level={2}>Fort Knox 🔒</Title>
        <p>Accesso Sicuro</p>

        <Form name="login" onFinish={onFinish} layout="vertical" size="large">
          <Form.Item
            name="email"
            rules={[{ required: true, message: "Serve la mail!" }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Email" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: "Serve la password!" }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Password" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              Accedi
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default Login;

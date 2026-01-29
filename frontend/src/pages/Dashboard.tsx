import React, { useEffect, useState, useCallback } from 'react';
import { Card, Row, Col, Statistic, Button, Upload, message, Input, Modal, Typography, Tag, Divider, Layout, Spin, Form } from 'antd';
import { 
  UploadOutlined, 
  SyncOutlined, 
  SafetyCertificateOutlined, 
  BankOutlined, 
  FileProtectOutlined, 
  LogoutOutlined,
  KeyOutlined,
  TransactionOutlined,
  UserOutlined
} from '@ant-design/icons';
import { api } from '../api';
import { useNavigate } from 'react-router-dom';

const { Text, Paragraph, Title } = Typography;
const { Header, Content } = Layout;

// --- INTERFACCE ---
interface UserFile {
  id: number;
  filename: string;
}

interface User {
  email: string;
  balance: number;
  public_key: string;
  encrypted_private_key: string;
  files: UserFile[];
}

interface CustomUploadProps {
  file: File;
}

const Dashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [transferData, setTransferData] = useState({ email: '', amount: 0 });
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      navigate('/');
      return;
    }

    try {
      const res = await api.get('/users/me'); 
      setUser(res.data);
    } catch (error) {
      console.error("Errore fetch dashboard:", error);
      message.error('Sessione scaduta o non valida');
      sessionStorage.removeItem('token'); 
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [navigate]); 

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUpload = async (options: unknown) => {
    const { file } = options as CustomUploadProps;
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    
    try {
      await api.post('/upload-identity', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      message.success('File caricato e cifrato con successo');
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Errore durante l\'upload');
    }
  };

  const handleTransfer = async () => {
    if (transferData.amount <= 0) {
        message.warning("Inserire un importo valido");
        return;
    }
    try {
      await api.post('/transfer', {
        receiver_email: transferData.email,
        amount: parseFloat(transferData.amount.toString())
      });
      message.success('Transazione eseguita');
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Errore transazione');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    navigate('/');
  };

  if (loading) {
    return (
        <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f0f2f5' }}>
            <Spin size="large" />
        </div>
    );
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
        <Header style={{ background: '#001529', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px' }}>
            <div style={{ color: 'white', fontSize: '20px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <SafetyCertificateOutlined style={{ color: '#52c41a' }} /> Fort Knox Dashboard
            </div>
            <Button type="primary" danger icon={<LogoutOutlined />} onClick={handleLogout}>
                Disconnetti
            </Button>
        </Header>

        <Content style={{ padding: '30px', background: '#f0f2f5' }}>
            <Row gutter={[16, 16]}>
                <Col span={8}>
                <Card bordered={false} style={{ height: '100%' }}>
                    <Statistic 
                        title="Saldo Wallet Disponibile" 
                        value={user?.balance} 
                        precision={2} 
                        prefix={<BankOutlined />} 
                        suffix="EUR" 
                        valueStyle={{ color: '#3f8600', fontWeight: 'bold' }}
                    />
                    <Divider />
                    <Button type="primary" block icon={<TransactionOutlined />} size="large" onClick={() => setIsModalOpen(true)}>
                        Nuovo Bonifico Sicuro
                    </Button>
                </Card>
                </Col>

                <Col span={16}>
                <Card title={<><KeyOutlined /> Identità Crittografica (RSA-2048)</>} bordered={false} style={{ height: '100%' }}>
                    <Text strong>Email Utente:</Text> 
                    <div style={{ marginBottom: 15 }}><Text code>{user?.email}</Text></div>
                    
                    <Text strong>Chiave Pubblica (Condivisibile):</Text>
                    <Paragraph copyable ellipsis={{ rows: 2 }} style={{ background: '#fafafa', padding: 10, borderRadius: 4, border: '1px solid #d9d9d9' }}>
                        {user?.public_key}
                    </Paragraph>
                    
                    <Text strong>Chiave Privata (Cifrata AES-GCM nel DB):</Text>
                    <Paragraph ellipsis={{ rows: 1 }} type="secondary" style={{ fontStyle: 'italic' }}>
                        {user?.encrypted_private_key}
                    </Paragraph>
                </Card>
                </Col>
            </Row>

            {/* Area Documentale risolta con Title + Divider per evitare errori di tipo */}
            <Title level={4} style={{ marginTop: 30, marginBottom: 10 }}>Area Documentale</Title>
            <Divider style={{ marginTop: 0, marginBottom: 20 }} />

            <Row gutter={[16, 16]}>
                <Col span={12}>
                <Card title="Cassaforte Documenti (AES Encryption)" extra={<FileProtectOutlined />}>
                    <Upload 
                        customRequest={handleUpload} 
                        showUploadList={false}
                    >
                    <Button icon={<UploadOutlined />}>Carica Documento Cifrato</Button>
                    </Upload>
                    
                    <div style={{ marginTop: 20 }}>
                    <Text strong>File Protetti nel DB:</Text>
                    {user?.files && user.files.length > 0 ? (
                        <ul style={{ paddingLeft: 20, marginTop: 10 }}>
                            {user.files.map((f: UserFile) => (
                            <li key={f.id} style={{ marginBottom: 5 }}>
                                {f.filename} <Tag color="blue">AES-256</Tag>
                            </li>
                            ))}
                        </ul>
                    ) : (
                        <p style={{ color: '#999', marginTop: 10 }}>Nessun documento presente.</p>
                    )}
                    </div>
                </Card>
                </Col>

                <Col span={12}>
                <Card title="Audit Log Transazioni">
                    <div style={{ textAlign: 'center', color: '#999', padding: '20px 0' }}>
                        <SyncOutlined spin style={{ fontSize: '24px', marginBottom: '10px' }} />
                        <p>Sincronizzazione Blockchain Locale in corso...</p>
                    </div>
                </Card>
                </Col>
            </Row>
        </Content>

        <Modal 
            title="Esegui Bonifico Sicuro" 
            open={isModalOpen} 
            onOk={handleTransfer} 
            onCancel={() => setIsModalOpen(false)}
            okText="Firma e Invia"
            cancelText="Annulla"
        >
            <Paragraph>
                L'operazione verrà firmata digitalmente con la chiave RSA.
            </Paragraph>
            <Form layout="vertical">
                <Form.Item label="Destinatario (Email)">
                    <Input 
                        prefix={<UserOutlined />} 
                        placeholder="email@destinatario.com" 
                        onChange={e => setTransferData({...transferData, email: e.target.value})} 
                    />
                </Form.Item>
                <Form.Item label="Importo (€)">
                    <Input 
                        prefix="€" 
                        type="number" 
                        placeholder="0.00" 
                        onChange={e => setTransferData({...transferData, amount: Number(e.target.value)})} 
                    />
                </Form.Item>
            </Form>
        </Modal>
    </Layout>
  );
};

export default Dashboard;
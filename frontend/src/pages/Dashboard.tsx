import React, { useEffect, useState, useCallback } from 'react';
import { Card, Row, Col, Statistic, Button, Upload, message, Input, Modal, Typography, Tag, Divider } from 'antd';
import type { UploadFile } from 'antd'; 
import { UploadOutlined, SyncOutlined, SafetyCertificateOutlined, BankOutlined, FileProtectOutlined } from '@ant-design/icons';
import { api } from '../services/api';
import { useNavigate } from 'react-router-dom';

const { Title, Text, Paragraph } = Typography;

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

const Dashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [transferData, setTransferData] = useState({ email: '', amount: 0 });
  const navigate = useNavigate();

  // 1. SOLUZIONE PULITA: Usiamo useCallback
  // Questo "congela" la funzione fetchData. React la ricrea solo se 'navigate' cambia.
  // Così possiamo metterla come dipendenza dell'useEffect senza causare loop infiniti.
  const fetchData = useCallback(async () => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const res = await api.get('/users/me'); 
      setUser(res.data);
    } catch (error) {
      console.error("Errore fetch dashboard:", error);
      message.error('Sessione scaduta');
      sessionStorage.removeItem('token'); 
      navigate('/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]); 

  // 2. ORA È CORRETTO: L'array delle dipendenze contiene [fetchData]
  // Non serve nessun commento eslint-disable perché abbiamo seguito le regole di React.
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Gestione Upload File
  const handleUpload = async (info: { file: UploadFile }) => {
    const realFile = info.file.originFileObj;
    if (!realFile) return;

    const formData = new FormData();
    formData.append('file', realFile);
    
    try {
      await api.post('/upload-identity', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      message.success('File caricato e CIFRATO (AES) con successo!');
      fetchData(); 
    } catch (err) {
      console.error(err);
      message.error('Errore upload');
    }
  };

  // Gestione Bonifico
  const handleTransfer = async () => {
    try {
      await api.post('/transfer', {
        receiver_email: transferData.email,
        amount: parseFloat(transferData.amount.toString())
      });
      message.success('Transazione FIRMATA DIGITALMENTE (RSA)!');
      setIsModalOpen(false);
      fetchData(); 
    } catch (err) {
      console.error(err);
      message.error('Errore transazione o fondi insufficienti');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    navigate('/login');
  };

  if (loading) return <div style={{padding: 50, textAlign: 'center'}}><SyncOutlined spin /> Caricamento Fortezza...</div>;

  return (
    <div style={{ padding: '30px', background: '#f0f2f5', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <Title level={2}><SafetyCertificateOutlined /> Fort Knox Dashboard</Title>
        <Button onClick={handleLogout}>Esci</Button>
      </div>

      <Row gutter={16}>
        <Col span={8}>
          <Card>
            <Statistic 
              title="Saldo Wallet" 
              value={user?.balance} 
              precision={2} 
              prefix={<BankOutlined />} 
              suffix="Coin" 
              valueStyle={{ color: '#3f8600' }}
            />
            <Button type="primary" style={{ marginTop: 16 }} onClick={() => setIsModalOpen(true)}>
              Nuovo Bonifico Sicuro
            </Button>
          </Card>
        </Col>
        <Col span={16}>
          <Card title="Identità Crittografica (RSA-2048)">
            <Text strong>La tua Email:</Text> <Text code>{user?.email}</Text>
            <Divider style={{ margin: '10px 0' }} />
            <Text strong>La tua Chiave Pubblica (Visibile):</Text>
            <Paragraph copyable ellipsis={{ rows: 2 }}>{user?.public_key}</Paragraph>
            <Text strong>La tua Chiave Privata (Cifrata AES nel DB):</Text>
            <Paragraph ellipsis={{ rows: 1 }} type="secondary">
              {user?.encrypted_private_key} (Illeggibile senza la Master Key del Server)
            </Paragraph>
          </Card>
        </Col>
      </Row>

      <Divider />

      <Row gutter={16}>
        <Col span={12}>
          <Card title="Cassaforte Documenti (AES Encryption)" extra={<FileProtectOutlined />}>
            <Upload beforeUpload={() => false} onChange={({file}) => handleUpload({file})} showUploadList={false}>
              <Button icon={<UploadOutlined />}>Carica Documento Cifrato</Button>
            </Upload>
            <div style={{ marginTop: 20 }}>
              <Text strong>File nel DB:</Text>
              <ul>
                {user?.files?.map((f: UserFile) => (
                  <li key={f.id}>{f.filename} <Tag color="blue">AES-256</Tag></li>
                ))}
              </ul>
            </div>
          </Card>
        </Col>

        <Col span={12}>
          <Card title="Storico Transazioni (Firmate)">
             <Text type="secondary">Le transazioni sono salvate nella Blockchain locale (DB).</Text>
          </Card>
        </Col>
      </Row>

      <Modal title="Esegui Bonifico Sicuro" open={isModalOpen} onOk={handleTransfer} onCancel={() => setIsModalOpen(false)}>
        <p>L'operazione sarà firmata con la tua Chiave Privata RSA.</p>
        <Input placeholder="Email Destinatario" style={{ marginBottom: 10 }} onChange={e => setTransferData({...transferData, email: e.target.value})} />
        <Input placeholder="Importo" type="number" onChange={e => setTransferData({...transferData, amount: Number(e.target.value)})} />
      </Modal>
    </div>
  );
};

export default Dashboard;
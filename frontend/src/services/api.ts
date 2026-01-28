import axios from 'axios';

// L'indirizzo del tuo Backend Python (controlla che la porta sia 8001)
const API_URL = 'http://127.0.0.1:8001';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// --- INTERCEPTOR (Il Maggiordomo) ---
// Prima di ogni richiesta, controlla se abbiamo un pass (Token) in tasca.
// Se sì, lo allega alla richiesta così il backend non ci dà "401 Unauthorized".
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
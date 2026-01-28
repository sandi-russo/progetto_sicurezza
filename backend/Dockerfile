# 1. Usiamo un'immagine base di Python leggera (Linux)
FROM python:3.10-slim

# 2. Impostiamo la cartella di lavoro dentro il container
WORKDIR /app

# 3. Installiamo le dipendenze di sistema necessarie per la crittografia
# (gcc e libpq-dev servono per compilare alcune librerie python)
RUN apt-get update && apt-get install -y \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# 4. Copiamo solo i requirements (per sfruttare la cache di Docker)
COPY requirements.txt .

# 5. Installiamo le librerie Python
RUN pip install --no-cache-dir -r requirements.txt

# 6. Copiamo tutto il resto del codice backend dentro il container
COPY . .

# 7. Esponiamo la porta 8001
EXPOSE 8001

# 8. Comando di avvio (Uvicorn)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
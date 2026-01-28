from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from jose import JWTError, jwt
from datetime import datetime
import hashlib, base64, os
import models, database, auth, crypto

# Crea le tabelle nel DB
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

# config CORS
origins = [
    "http://localhost:5173",      # L'indirizzo standard di Vite/React
    "http://127.0.0.1:5173",      # Variante IP
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# Funzione per capire chi è l'utente loggato
def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(database.get_db)):
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        if email is None: raise HTTPException(status_code=401)
    except JWTError:
        raise HTTPException(status_code=401, detail="Token non valido")
    
    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None: raise HTTPException(status_code=401)
    return user

class UserCreate(BaseModel):
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str
    
class TransactionCreate(BaseModel):
    receiver_email: str
    amount: float

# --- API ---

# API PER OTTENERE I DATI DEL PROFILO (Dashboard)
@app.get("/users/me")
def read_users_me(current_user: models.User = Depends(get_current_user)):
    # Restituiamo tutto, anche le chiavi (tanto la privata è cifrata)
    return current_user

@app.post("/register")
def register(user: UserCreate, db: Session = Depends(database.get_db)):
    if db.query(models.User).filter(models.User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email già usata")
    
    # 1. Hash Password
    hashed_pwd = auth.hash_password(user.password)
    
    # 2. Generazione Chiavi RSA (Asimmetrica)
    priv_pem, pub_pem = crypto.generate_rsa_keys()
    
    # 3. Cifratura Chiave Privata (Simmetrica - AES)
    # Proteggiamo la chiave privata prima di scriverla nel DB
    enc_priv_key = crypto.encrypt_data(priv_pem)
    
    # Salviamo le chiavi come stringhe (decodifica bytes -> stringa)
    # Nota: salviamo la chiave privata cifrata in base64 per poterla scrivere nel DB come testo
    enc_priv_key_str = base64.b64encode(enc_priv_key).decode('utf-8')
    pub_key_str = pub_pem.decode('utf-8')

    # 4. Creazione Utente con Wallet
    new_user = models.User(
        email=user.email, 
        hashed_password=hashed_pwd,
        public_key=pub_key_str,
        encrypted_private_key=enc_priv_key_str,
        balance=100.0 # Bonus di benvenuto :)
    )
    
    db.add(new_user)
    db.commit()
    return {"message": "Utente registrato e Wallet creato (RSA Keypair generated)"}

@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Credenziali errate")
    
    token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}

@app.post("/upload-identity")
def upload_identity(
    file: UploadFile = File(...), 
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(database.get_db)
):
    # Cifratura
    content = file.file.read()
    encrypted_content = crypto.encrypt_data(content)
    
    # Salvataggio su disco
    os.makedirs("uploaded_files", exist_ok=True)
    file_path = f"uploaded_files/{current_user.id}_{file.filename}.enc"
    
    with open(file_path, "wb") as f:
        f.write(encrypted_content)
        
    # Salvataggio nel DB
    new_file = models.UserFile(filename=file.filename, file_path=file_path, owner_id=current_user.id)
    db.add(new_file)
    db.commit()
    
    return {"message": "File cifrato e caricato!"}


@app.post("/transfer")
def transfer_money(
    tx_data: TransactionCreate, 
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(database.get_db)
):
    # 1. Controlli di base
    if tx_data.amount <= 0:
        raise HTTPException(status_code=400, detail="L'importo deve essere positivo")
    if current_user.balance < tx_data.amount:
        raise HTTPException(status_code=400, detail="Fondi insufficienti")
    
    receiver = db.query(models.User).filter(models.User.email == tx_data.receiver_email).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Destinatario non trovato")
    if receiver.id == current_user.id:
        raise HTTPException(status_code=400, detail="Non puoi inviarti soldi da solo")

    # 2. DECIFRA LA CHIAVE PRIVATA DELL'UTENTE
    # Per firmare, il server deve momentaneamente decifrare la chiave privata
    try:
        encrypted_priv = base64.b64decode(current_user.encrypted_private_key)
        # Decifra usando la chiave maestra AES
        decrypted_priv_pem = crypto.decrypt_data(encrypted_priv)
    except Exception:
        raise HTTPException(status_code=500, detail="Errore interno: impossibile decifrare la chiave privata")

    # 3. CREA I DATI DELLA TRANSAZIONE (Il "contratto")
    # Includiamo timestamp per evitare "Replay Attacks"
    timestamp = datetime.utcnow().isoformat()
    transaction_content = f"{current_user.email}->{receiver.email}:{tx_data.amount}:{timestamp}"
    
    # 4. FIRMA DIGITALE (RSA)
    # Usiamo la chiave privata appena decifrata per firmare il contratto
    signature = crypto.sign_transaction(decrypted_priv_pem, transaction_content)
    signature_b64 = base64.b64encode(signature).decode('utf-8')

    # 5. HASHING DELLA TRANSAZIONE (SHA-256)
    # Creiamo un ID univoco per la transazione
    tx_hash = hashlib.sha256(transaction_content.encode()).hexdigest()

    # 6. ESECUZIONE (Aggiorna i saldi nel DB)
    current_user.balance -= tx_data.amount
    receiver.balance += tx_data.amount
    
    # 7. SALVATAGGIO STORICO
    new_tx = models.Transaction(
        sender_id=current_user.id,
        receiver_id=receiver.id,
        amount=tx_data.amount,
        transaction_hash=tx_hash,
        signature=signature_b64,
        timestamp=datetime.utcnow()
    )
    
    db.add(new_tx)
    db.commit()
    
    return {
        "message": "Transazione eseguita e firmata digitalmente!",
        "tx_hash": tx_hash,
        "signature": signature_b64
    }
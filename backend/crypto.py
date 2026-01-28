from cryptography.fernet import Fernet
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import serialization, hashes
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path="../.env")

# --- 1. CRITTOGRAFIA SIMMETRICA (AES) ---
# Serve per cifrare i file e per proteggere la Chiave Privata RSA nel Database.
# Se non c'è una chiave nel file .env, ne generiamo una temporanea (per sviluppo)
env_key = os.getenv("AES_SECRET_KEY") 
if not env_key:
    # Fallback per evitare crash se non l'hai ancora messa nel .env
    key = Fernet.generate_key() 
else:
    key = env_key.encode()

cipher_suite = Fernet(key)

def encrypt_data(data: bytes) -> bytes:
    """Cifra qualsiasi dato (file o chiavi private)"""
    return cipher_suite.encrypt(data)

def decrypt_data(encrypted_data: bytes) -> bytes:
    """Decifra i dati"""
    return cipher_suite.decrypt(encrypted_data)

# --- 2. CRITTOGRAFIA ASIMMETRICA (RSA) ---

def generate_rsa_keys():
    """
    Genera una coppia di chiavi: Privata (segreta) e Pubblica (condivisibile).
    Viene eseguita quando un utente si registra.
    """
    private_key = rsa.generate_private_key(
        public_exponent=65537,
        key_size=2048,
    )
    public_key = private_key.public_key()

    # Trasformiamo la chiave privata in testo (PEM) per salvarla
    pem_private = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption()
    )

    # Trasformiamo la chiave pubblica in testo (PEM)
    pem_public = public_key.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo
    )

    return pem_private, pem_public

def sign_transaction(private_key_pem: bytes, transaction_data: str) -> bytes:
    """
    Usa la chiave PRIVATA per firmare digitalmente i dati della transazione.
    Crea un "timbro" unico impossibile da falsificare.
    """
    # 1. Carichiamo la chiave privata dal formato testo
    private_key = serialization.load_pem_private_key(private_key_pem, password=None)
    
    # 2. Creiamo la firma
    signature = private_key.sign(
        transaction_data.encode('utf-8'),
        padding.PSS(
            mgf=padding.MGF1(hashes.SHA256()),
            salt_length=padding.PSS.MAX_LENGTH
        ),
        hashes.SHA256()
    )
    return signature

def verify_signature(public_key_pem: bytes, transaction_data: str, signature: bytes) -> bool:
    """
    Usa la chiave PUBBLICA per controllare se la firma è valida.
    """
    public_key = serialization.load_pem_public_key(public_key_pem)
    try:
        public_key.verify(
            signature,
            transaction_data.encode('utf-8'),
            padding.PSS(
                mgf=padding.MGF1(hashes.SHA256()),
                salt_length=padding.PSS.MAX_LENGTH
            ),
            hashes.SHA256()
        )
        return True # Firma valida!
    except Exception:
        return False # Firma falsa o dati manomessi!
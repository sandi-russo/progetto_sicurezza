from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Float, DateTime
from sqlalchemy.orm import relationship
from database import Base
import datetime

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    is_active = Column(Boolean, default=True)
    
    # --- NUOVI CAMPI RSA ---
    # La chiave pubblica è visibile a tutti (per verificare le firme)
    public_key = Column(String) 
    # La chiave privata è CIFRATA con AES (mai in chiaro!)
    encrypted_private_key = Column(String)
    
    # Saldo del portafoglio (Coin)
    balance = Column(Float, default=100.0) 

    files = relationship("UserFile", back_populates="owner")
    # Relazione: transazioni inviate e ricevute
    sent_transactions = relationship("Transaction", foreign_keys="Transaction.sender_id", back_populates="sender")
    received_transactions = relationship("Transaction", foreign_keys="Transaction.receiver_id", back_populates="receiver")


class UserFile(Base):
    __tablename__ = "user_files"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String)
    file_path = Column(String)
    owner_id = Column(Integer, ForeignKey("users.id"))
    owner = relationship("User", back_populates="files")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    
    sender_id = Column(Integer, ForeignKey("users.id"))
    receiver_id = Column(Integer, ForeignKey("users.id"))
    amount = Column(Float)
    
    # L'hash della transazione (ID univoco crittografico)
    transaction_hash = Column(String, unique=True)
    
    # La firma digitale dell'utente (prova che l'ha fatta lui)
    signature = Column(String)

    sender = relationship("User", foreign_keys=[sender_id], back_populates="sent_transactions")
    receiver = relationship("User", foreign_keys=[receiver_id], back_populates="received_transactions")
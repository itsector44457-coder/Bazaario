ALTER TABLE kyc_documents
  ADD COLUMN IF NOT EXISTS cloudinary_public_id TEXT;

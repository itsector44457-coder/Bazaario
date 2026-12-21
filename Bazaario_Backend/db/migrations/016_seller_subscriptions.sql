-- Create subscription_plans table
CREATE TABLE IF NOT EXISTS subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  price DECIMAL(12,2) NOT NULL DEFAULT 999.00,
  billing_cycle VARCHAR(20) DEFAULT 'one_time',
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create seller_subscriptions table
CREATE TABLE IF NOT EXISTS seller_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID REFERENCES users(id),
  shop_id UUID REFERENCES shops(id) ON DELETE SET NULL,
  plan_id UUID REFERENCES subscription_plans(id),
  payu_txn_id TEXT UNIQUE,
  payu_order_id TEXT,
  amount DECIMAL(12,2),
  status VARCHAR(30) DEFAULT 'pending',
  payment_response JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add subscription_active column to shops
ALTER TABLE shops ADD COLUMN IF NOT EXISTS subscription_active BOOLEAN DEFAULT FALSE;

-- Seed default plan
INSERT INTO subscription_plans(name, price, billing_cycle, description)
VALUES ('Bazaario Seller Plan', 999.00, 'one_time', 'One-time seller onboarding fee')
ON CONFLICT DO NOTHING;

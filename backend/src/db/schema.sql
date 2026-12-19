CREATE TABLE IF NOT EXISTS scenarios (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(120) NOT NULL CHECK (char_length(trim(name)) >= 2),
  description VARCHAR(500) NOT NULL DEFAULT '',
  workload JSONB NOT NULL,
  results JSONB NOT NULL,
  service_model VARCHAR(10) NOT NULL CHECK (service_model IN ('IaaS', 'PaaS', 'SaaS')),
  deployment_model VARCHAR(12) NOT NULL CHECK (deployment_model IN ('Public', 'Private', 'Hybrid', 'Community')),
  recommended_option VARCHAR(60) NOT NULL,
  cheapest_monthly_cost NUMERIC(14, 2) NOT NULL CHECK (cheapest_monthly_cost >= 0),
  peak_rps NUMERIC(12, 2) NOT NULL CHECK (peak_rps >= 0),
  sla_breach_count INTEGER NOT NULL CHECK (sla_breach_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios (created_at DESC);

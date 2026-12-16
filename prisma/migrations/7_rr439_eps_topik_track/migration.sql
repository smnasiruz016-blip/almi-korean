-- RR-439: the EPS-TOPIK track. Additive only: one new enum value, nothing else changes.
-- IF NOT EXISTS makes a second run a no-op.
ALTER TYPE "TopikTrack" ADD VALUE IF NOT EXISTS 'EPS_TOPIK';

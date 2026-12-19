-- V202612190007__dynamic_ai_monthly_subscription_by_longest_course.sql
-- Dynamic user-scoped AI subscription:
--  1. Monthly unit price (default 100,000 VND / month), configurable by SYS_ADMIN.
--  2. AI orders allow plan_id IS NULL (dynamic 1..N months bounded by the user's longest remaining active course)
--     and snapshot the user's active served courses in order_items.

CREATE TABLE IF NOT EXISTS ai_pricing_settings (
  singleton         boolean     PRIMARY KEY DEFAULT true CHECK (singleton = true),
  monthly_price_vnd bigint      NOT NULL DEFAULT 100000 CHECK (monthly_price_vnd > 0),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE ai_pricing_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_pricing_settings_select ON ai_pricing_settings;
CREATE POLICY ai_pricing_settings_select ON ai_pricing_settings FOR SELECT TO e9x_app
  USING (true);

DROP POLICY IF EXISTS ai_pricing_settings_insert ON ai_pricing_settings;
CREATE POLICY ai_pricing_settings_insert ON ai_pricing_settings FOR INSERT TO e9x_app
  WITH CHECK (e9x_is_sys_admin());

DROP POLICY IF EXISTS ai_pricing_settings_update ON ai_pricing_settings;
CREATE POLICY ai_pricing_settings_update ON ai_pricing_settings FOR UPDATE TO e9x_app
  USING (e9x_is_sys_admin())
  WITH CHECK (e9x_is_sys_admin());

REVOKE ALL ON ai_pricing_settings FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE ON ai_pricing_settings TO e9x_app;

INSERT INTO ai_pricing_settings (singleton, monthly_price_vnd)
VALUES (true, 100000)
ON CONFLICT (singleton) DO NOTHING;

-- Allow dynamic AI subscription orders without a static plan_id (while keeping COURSE & license orders strictly checked)
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_plan_or_license_ck;
ALTER TABLE orders ADD CONSTRAINT orders_plan_or_license_ck CHECK (
     (plan_kind = 'AI'     AND license_id IS NULL)
  OR (plan_kind = 'COURSE' AND ((plan_id IS NULL) <> (license_id IS NULL)))
);

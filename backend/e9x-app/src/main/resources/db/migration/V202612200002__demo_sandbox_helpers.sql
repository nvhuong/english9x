-- ==============================================================================
-- V202612200002: Local / Demo Sandbox Self-Service Helpers (Active ONLY when
-- Spring profile 'e2e' AND e9x.demo.enabled=true are explicitly enabled; never
-- invoked in production). Operates strictly on e9x_current_user() (caller's own
-- account & caller's own PENDING_PAYMENT order).
-- ==============================================================================

CREATE OR REPLACE FUNCTION identity_demo_verify_own_email()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := e9x_current_user();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated';
  END IF;
  UPDATE users
     SET email_verified_at = COALESCE(email_verified_at, now())
   WHERE id = v_uid;
  DELETE FROM email_verifications WHERE user_id = v_uid;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION identity_demo_verify_own_email() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION identity_demo_verify_own_email() TO e9x_app;

CREATE OR REPLACE FUNCTION billing_demo_confirm_own_order(p_code text, p_bank_ref text)
RETURNS TABLE (
  order_id uuid,
  user_id uuid,
  plan_kind text,
  course_ids uuid[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := e9x_current_user();
  v_order orders%ROWTYPE;
  v_now timestamptz := now();
  v_base timestamptz;
  v_until timestamptz;
  v_cids uuid[] := ARRAY[]::uuid[];
  v_cid uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated';
  END IF;

  SELECT * INTO v_order
    FROM orders o
   WHERE o.code = btrim(p_code)
     AND o.user_id = v_uid
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_order.status <> 'PENDING_PAYMENT' THEN
    RAISE EXCEPTION 'order_not_pending';
  END IF;

  UPDATE orders
     SET status = 'CONFIRMED',
         confirmed_at = v_now,
         bank_ref = COALESCE(NULLIF(btrim(p_bank_ref), ''), 'VIETQR-SANDBOX')
   WHERE id = v_order.id
     AND status = 'PENDING_PAYMENT';

  IF v_order.plan_kind = 'AI' THEN
    SELECT MAX(ae.valid_until) INTO v_base
      FROM ai_entitlements ae
     WHERE ae.user_id = v_uid
       AND ae.valid_until > v_now;
    v_base := COALESCE(v_base, v_now);
    v_until := (v_base AT TIME ZONE 'Asia/Ho_Chi_Minh' + make_interval(months => v_order.plan_months)) AT TIME ZONE 'Asia/Ho_Chi_Minh';
    INSERT INTO ai_entitlements(user_id, valid_from, valid_until, source_order_id)
    VALUES (v_uid, v_now, v_until, v_order.id);
  ELSE
    IF v_order.all_courses THEN
      SELECT COALESCE(array_agg(c.id ORDER BY c.code), ARRAY[]::uuid[])
        INTO v_cids
        FROM courses c
       WHERE c.owner_org_id IS NULL
         AND c.status = 'PUBLISHED';
    ELSE
      SELECT COALESCE(array_agg(oi.course_id ORDER BY oi.course_code), ARRAY[]::uuid[])
        INTO v_cids
        FROM order_items oi
       WHERE oi.order_id = v_order.id;
    END IF;

    v_until := (v_now AT TIME ZONE 'Asia/Ho_Chi_Minh' + make_interval(months => v_order.plan_months)) AT TIME ZONE 'Asia/Ho_Chi_Minh';
    FOREACH v_cid IN ARRAY v_cids LOOP
      INSERT INTO entitlements(user_id, course_id, valid_from, valid_until, source_order_id)
      VALUES (v_uid, v_cid, v_now, v_until, v_order.id);
    END LOOP;
  END IF;

  RETURN QUERY SELECT v_order.id, v_uid, v_order.plan_kind, v_cids;
END;
$$;

REVOKE ALL ON FUNCTION billing_demo_confirm_own_order(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION billing_demo_confirm_own_order(text, text) TO e9x_app;

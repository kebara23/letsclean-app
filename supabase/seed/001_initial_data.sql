-- LETS Clean — datos iniciales de desarrollo
-- Ejecutar DESPUÉS de las migraciones 001 y 002
--
-- ANTES DE EJECUTAR:
-- 1. Crea un usuario en Supabase → Authentication → Users → Add user
-- 2. Usa el MISMO email abajo en v_user_email (Auto Confirm activado)
-- 3. Ejecuta este script en SQL Editor (o: npm run setup:seed)

DO $$
DECLARE
  -- ⚠️ CAMBIAR solo si usaste otro email en Auth
  v_user_email TEXT := 'admin@letsclean.dev';
  v_user_name TEXT := 'Admin User';

  v_auth_user_id UUID;
  v_property_id UUID;
  v_room_type_standard UUID;
  v_room_101 UUID;
  v_room_102 UUID;
  v_daily_plan_id UUID;
  v_checklist_id UUID;
BEGIN
  SELECT id INTO v_auth_user_id
  FROM auth.users
  WHERE email = v_user_email
  LIMIT 1;

  IF v_auth_user_id IS NULL THEN
    RAISE EXCEPTION
      'No existe usuario Auth con email %. Créalo primero en Authentication → Users (Auto Confirm ON).',
      v_user_email;
  END IF;

  IF EXISTS (SELECT 1 FROM properties WHERE name = 'Sample Hotel') THEN
    RAISE NOTICE 'Seed ya aplicado (Sample Hotel existe). Nada que hacer.';
    RETURN;
  END IF;

  INSERT INTO properties (name, location, timezone)
  VALUES ('Sample Hotel', 'San Jose, Costa Rica', 'America/Costa_Rica')
  RETURNING id INTO v_property_id;

  INSERT INTO users (id, name, email)
  VALUES (v_auth_user_id, v_user_name, v_user_email)
  ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name, email = EXCLUDED.email;

  INSERT INTO user_properties (user_id, property_id, role, active)
  VALUES (v_auth_user_id, v_property_id, 'admin', true);

  INSERT INTO user_module_access (user_id, property_id, module, enabled)
  VALUES (v_auth_user_id, v_property_id, 'clean', true);

  INSERT INTO rooms (property_id, room_number, floor, type, status)
  VALUES (v_property_id, '101', '1', 'Standard', 'active')
  RETURNING id INTO v_room_101;

  INSERT INTO rooms (property_id, room_number, floor, type, status)
  VALUES (v_property_id, '102', '1', 'Standard', 'active')
  RETURNING id INTO v_room_102;

  INSERT INTO rooms (property_id, room_number, floor, type, status)
  VALUES (v_property_id, '201', '2', 'Deluxe', 'active');

  INSERT INTO room_types (property_id, name, standard_clean_time_minutes, requires_inspection, is_vip_default)
  VALUES (v_property_id, 'Standard', 30, true, false)
  RETURNING id INTO v_room_type_standard;

  INSERT INTO room_types (property_id, name, standard_clean_time_minutes, requires_inspection, is_vip_default)
  VALUES
    (v_property_id, 'Deluxe', 45, true, false),
    (v_property_id, 'Suite', 60, true, true);

  INSERT INTO daily_plans (property_id, date, status)
  VALUES (v_property_id, CURRENT_DATE, 'open')
  RETURNING id INTO v_daily_plan_id;

  INSERT INTO room_tasks (property_id, daily_plan_id, room_id, type, assigned_to, status, priority)
  VALUES
    (v_property_id, v_daily_plan_id, v_room_101, 'checkout', v_auth_user_id, 'pending', 0),
    (v_property_id, v_daily_plan_id, v_room_102, 'stayover', v_auth_user_id, 'pending', 0);

  INSERT INTO checklists (property_id, room_type_id, name, is_default)
  VALUES (v_property_id, v_room_type_standard, 'Standard Checkout Clean', true)
  RETURNING id INTO v_checklist_id;

  INSERT INTO checklist_items (checklist_id, section, label, is_required, sort_order)
  VALUES
    (v_checklist_id, 'Bathroom', 'Clean toilet', true, 1),
    (v_checklist_id, 'Bathroom', 'Clean shower', true, 2),
    (v_checklist_id, 'Bathroom', 'Restock towels', true, 3),
    (v_checklist_id, 'Bedroom', 'Make bed', true, 4),
    (v_checklist_id, 'Bedroom', 'Vacuum floor', true, 5),
    (v_checklist_id, 'General', 'Dust surfaces', true, 6),
    (v_checklist_id, 'General', 'Empty trash', true, 7);

  RAISE NOTICE 'Setup completo. Property ID: % | User ID: %', v_property_id, v_auth_user_id;
END $$;

# LETS Clean - Setup Guide

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   Create a `.env.local` file with:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Run database migrations:**
   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Run `supabase/migrations/001_core_tables.sql`
   - Run `supabase/migrations/002_clean_module_tables.sql`

4. **Start development server:**
   ```bash
   npm run dev
   ```

## Initial Data Setup

After running migrations, you'll need to seed initial data:

### 1. Create a Property
```sql
INSERT INTO properties (id, name, location, timezone)
VALUES (gen_random_uuid(), 'Sample Hotel', 'San Jose, Costa Rica', 'America/Costa_Rica');
```

### 2. Create a User (link to Supabase Auth user)
```sql
-- Replace 'your-auth-user-id' with actual Supabase Auth user ID
INSERT INTO users (id, name, email)
VALUES ('your-auth-user-id', 'Admin User', 'admin@example.com');
```

### 3. Link User to Property
```sql
-- Replace IDs with actual values
INSERT INTO user_properties (user_id, property_id, role, active)
VALUES ('your-user-id', 'your-property-id', 'admin', true);
```

### 4. Enable Clean Module
```sql
INSERT INTO user_module_access (user_id, property_id, module, enabled)
VALUES ('your-user-id', 'your-property-id', 'clean', true);
```

### 5. Create Rooms
```sql
-- Replace property_id with actual value
INSERT INTO rooms (property_id, room_number, floor, type, status)
VALUES 
  ('your-property-id', '101', '1', 'Standard', 'active'),
  ('your-property-id', '102', '1', 'Standard', 'active'),
  ('your-property-id', '201', '2', 'Deluxe', 'active');
```

### 6. Create Room Types
```sql
-- Replace property_id with actual value
INSERT INTO room_types (property_id, name, standard_clean_time_minutes, requires_inspection, is_vip_default)
VALUES 
  ('your-property-id', 'Standard', 30, true, false),
  ('your-property-id', 'Deluxe', 45, true, false),
  ('your-property-id', 'Suite', 60, true, true);
```

### 7. Create a Daily Plan
```sql
-- Replace property_id with actual value
INSERT INTO daily_plans (property_id, date, status)
VALUES ('your-property-id', CURRENT_DATE, 'open');
```

### 8. Create Room Tasks
```sql
-- Replace IDs with actual values
INSERT INTO room_tasks (property_id, daily_plan_id, room_id, type, assigned_to, status, priority)
VALUES 
  ('your-property-id', 'your-daily-plan-id', 'your-room-id-1', 'checkout', 'your-user-id', 'pending', 0),
  ('your-property-id', 'your-daily-plan-id', 'your-room-id-2', 'stayover', 'your-user-id', 'pending', 0);
```

### 9. Create Checklists
```sql
-- Replace IDs with actual values
INSERT INTO checklists (property_id, room_type_id, name, is_default)
VALUES ('your-property-id', 'your-room-type-id', 'Standard Checkout Clean', true);
```

### 10. Create Checklist Items
```sql
-- Replace checklist_id with actual value
INSERT INTO checklist_items (checklist_id, section, label, is_required, sort_order)
VALUES 
  ('your-checklist-id', 'Bathroom', 'Clean toilet', true, 1),
  ('your-checklist-id', 'Bathroom', 'Clean shower', true, 2),
  ('your-checklist-id', 'Bathroom', 'Restock towels', true, 3),
  ('your-checklist-id', 'Bedroom', 'Make bed', true, 4),
  ('your-checklist-id', 'Bedroom', 'Vacuum floor', true, 5),
  ('your-checklist-id', 'General', 'Dust surfaces', true, 6),
  ('your-checklist-id', 'General', 'Empty trash', true, 7);
```

## Testing the Application

1. **Login:** Navigate to `/login` (placeholder - configure Supabase Auth)
2. **Master Overview:** After login, you'll be redirected to `/master`
3. **LETS Clean Module:** Click on "LETS Clean" or navigate to `/clean`
4. **Role-based Views:**
   - Attendants: `/clean/attendant/today`
   - Supervisors: `/clean/supervisor/today`
   - Managers: `/clean/manager/dashboard`

## Authentication Setup

The app uses Supabase Auth. To fully enable authentication:

1. Configure Supabase Auth providers in your Supabase dashboard
2. Update the login page to use Supabase Auth methods
3. Ensure user sync between Supabase Auth and the `users` table

## Troubleshooting

### "Missing Supabase environment variables"
- Ensure `.env.local` exists with correct values
- Restart the development server after adding env vars

### "Unauthorized" errors
- Check that user exists in `users` table
- Verify `user_properties` entry exists
- Confirm `user_module_access` is enabled

### Database connection issues
- Verify Supabase URL and keys are correct
- Check Supabase project is active
- Ensure RLS policies allow your user access

## Next Steps

- [ ] Configure Supabase Auth
- [ ] Add photo upload functionality
- [ ] Implement real-time updates
- [ ] Add more comprehensive seed data
- [ ] Set up production environment
- [ ] Configure CI/CD pipeline


-- Core tables for LETS ecosystem

-- Properties
CREATE TABLE IF NOT EXISTS properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT,
  timezone TEXT DEFAULT 'America/Costa_Rica',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rooms
CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_number TEXT NOT NULL,
  floor TEXT,
  type TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'out_of_order', 'out_of_service')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(property_id, room_number)
);

-- Users (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User-Property relationships with roles
CREATE TABLE IF NOT EXISTS user_properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('attendant', 'supervisor', 'manager', 'gm', 'admin')),
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, property_id)
);

-- Module access control
CREATE TABLE IF NOT EXISTS user_module_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  module TEXT NOT NULL CHECK (module IN ('clean', 'go', 'rooms', 'track', 'energy', 'manage')),
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, property_id, module)
);

-- Module settings (JSONB for flexibility)
CREATE TABLE IF NOT EXISTS module_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(property_id, module, key)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_rooms_property_id ON rooms(property_id);
CREATE INDEX IF NOT EXISTS idx_user_properties_user_id ON user_properties(user_id);
CREATE INDEX IF NOT EXISTS idx_user_properties_property_id ON user_properties(property_id);
CREATE INDEX IF NOT EXISTS idx_user_module_access_user_property ON user_module_access(user_id, property_id);
CREATE INDEX IF NOT EXISTS idx_module_settings_property_module ON module_settings(property_id, module);

-- Enable Row Level Security (RLS)
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_module_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE module_settings ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies (can be refined later)
-- For now, allow authenticated users to read their own data
CREATE POLICY "Users can view their own data" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can view their property associations" ON user_properties
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view properties they have access to" ON properties
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = properties.id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view rooms in their properties" ON rooms
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = rooms.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view their module access" ON user_module_access
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view module settings for their properties" ON module_settings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = module_settings.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );


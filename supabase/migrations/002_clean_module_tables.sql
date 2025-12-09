-- LETS Clean module tables

-- Room Types
CREATE TABLE IF NOT EXISTS room_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  standard_clean_time_minutes INTEGER NOT NULL,
  requires_inspection BOOLEAN DEFAULT TRUE,
  is_vip_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(property_id, name)
);

-- Daily Plans
CREATE TABLE IF NOT EXISTS daily_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(property_id, date)
);

-- Room Tasks
CREATE TABLE IF NOT EXISTS room_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  daily_plan_id UUID NOT NULL REFERENCES daily_plans(id) ON DELETE CASCADE,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('checkout', 'stayover', 'arrival', 'deep_clean', 'special')),
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'ready_for_inspection', 'approved', 'redo')),
  priority INTEGER DEFAULT 0,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Checklists
CREATE TABLE IF NOT EXISTS checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_default BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Checklist Items
CREATE TABLE IF NOT EXISTS checklist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id UUID NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
  section TEXT NOT NULL,
  label TEXT NOT NULL,
  is_required BOOLEAN DEFAULT TRUE,
  sort_order INTEGER DEFAULT 0
);

-- Task Checklist Responses
CREATE TABLE IF NOT EXISTS task_checklist_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_task_id UUID NOT NULL REFERENCES room_tasks(id) ON DELETE CASCADE,
  checklist_item_id UUID NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
  completed BOOLEAN NOT NULL,
  comment TEXT,
  photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_task_id, checklist_item_id)
);

-- Inspections
CREATE TABLE IF NOT EXISTS inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_task_id UUID NOT NULL REFERENCES room_tasks(id) ON DELETE CASCADE,
  inspector_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  comments TEXT,
  status TEXT NOT NULL CHECK (status IN ('approved', 'redo')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Issues (maintenance/damage reports)
CREATE TABLE IF NOT EXISTS issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_task_id UUID REFERENCES room_tasks(id) ON DELETE SET NULL,
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Lost and Found
CREATE TABLE IF NOT EXISTS lost_and_found (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  reported_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  photo_url TEXT,
  found_at TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'stored' CHECK (status IN ('stored', 'returned', 'donated', 'discarded')),
  resolution_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Amenity Standards
CREATE TABLE IF NOT EXISTS amenity_standards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  standard_qty INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(property_id, room_type_id, name)
);

-- Amenity Movements
CREATE TABLE IF NOT EXISTS amenity_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  amenity_name TEXT NOT NULL,
  date DATE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('usage', 'purchase', 'adjustment')),
  qty INTEGER NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_room_types_property_id ON room_types(property_id);
CREATE INDEX IF NOT EXISTS idx_daily_plans_property_date ON daily_plans(property_id, date);
CREATE INDEX IF NOT EXISTS idx_room_tasks_daily_plan ON room_tasks(daily_plan_id);
CREATE INDEX IF NOT EXISTS idx_room_tasks_room_id ON room_tasks(room_id);
CREATE INDEX IF NOT EXISTS idx_room_tasks_assigned_to ON room_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_room_tasks_status ON room_tasks(status);
CREATE INDEX IF NOT EXISTS idx_checklists_room_type ON checklists(room_type_id);
CREATE INDEX IF NOT EXISTS idx_checklist_items_checklist ON checklist_items(checklist_id);
CREATE INDEX IF NOT EXISTS idx_task_checklist_responses_task ON task_checklist_responses(room_task_id);
CREATE INDEX IF NOT EXISTS idx_inspections_room_task ON inspections(room_task_id);
CREATE INDEX IF NOT EXISTS idx_issues_room_task ON issues(room_task_id);
CREATE INDEX IF NOT EXISTS idx_lost_and_found_room ON lost_and_found(room_id);
CREATE INDEX IF NOT EXISTS idx_amenity_standards_room_type ON amenity_standards(room_type_id);
CREATE INDEX IF NOT EXISTS idx_amenity_movements_property_date ON amenity_movements(property_id, date);

-- Enable RLS
ALTER TABLE room_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_checklist_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE lost_and_found ENABLE ROW LEVEL SECURITY;
ALTER TABLE amenity_standards ENABLE ROW LEVEL SECURITY;
ALTER TABLE amenity_movements ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Clean module
CREATE POLICY "Users can view room types in their properties" ON room_types
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = room_types.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view daily plans in their properties" ON daily_plans
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = daily_plans.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view room tasks in their properties" ON room_tasks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = room_tasks.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view checklists in their properties" ON checklists
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = checklists.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view checklist items" ON checklist_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM checklists
      JOIN user_properties ON user_properties.property_id = checklists.property_id
      WHERE checklists.id = checklist_items.checklist_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view task checklist responses" ON task_checklist_responses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM room_tasks
      JOIN user_properties ON user_properties.property_id = room_tasks.property_id
      WHERE room_tasks.id = task_checklist_responses.room_task_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view inspections in their properties" ON inspections
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = inspections.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view issues in their properties" ON issues
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = issues.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view lost and found in their properties" ON lost_and_found
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = lost_and_found.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view amenity standards in their properties" ON amenity_standards
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = amenity_standards.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );

CREATE POLICY "Users can view amenity movements in their properties" ON amenity_movements
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_properties
      WHERE user_properties.property_id = amenity_movements.property_id
      AND user_properties.user_id = auth.uid()
      AND user_properties.active = TRUE
    )
  );


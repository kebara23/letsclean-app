# LETS - Hospitality Management Ecosystem

A modular SaaS ecosystem for hospitality management, built with Next.js 14, TypeScript, Supabase, and Shadcn/UI.

## Project Structure

```
/app
  /api              # API routes
  /clean            # LETS Clean module
    /attendant      # Attendant views
    /supervisor     # Supervisor views
    /manager        # Manager views
  /master           # LETS Master shell
  /login            # Authentication
/components         # React components
  /ui               # Shadcn UI components
  master-layout.tsx # Shared layout component
/lib
  /core             # Core infrastructure
    auth.ts         # Authentication helpers
    property.ts     # Property context & access
    supabaseClient.ts
  /clean            # LETS Clean domain logic
    queries.ts      # Data queries
  /types            # TypeScript types
    database.ts     # Database types
/supabase
  /migrations       # SQL migrations
```

## Routes

### LETS Master
- `/master` - Main overview and module access

### LETS Clean
- `/clean/attendant/today` - Attendant's task list for today
- `/clean/attendant/tasks/[taskId]` - Task detail with checklist
- `/clean/supervisor/today` - Supervisor overview (Kanban)
- `/clean/supervisor/inspections` - Tasks ready for inspection
- `/clean/supervisor/inspections/[taskId]` - Inspection detail
- `/clean/manager/dashboard` - Manager dashboard with KPIs
- `/clean/manager/config` - Configuration (room types, checklists, amenities)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Setup

Run the SQL migrations in `supabase/migrations/`:

1. `001_core_tables.sql` - Core tables (properties, rooms, users, etc.)
2. `002_clean_module_tables.sql` - LETS Clean module tables

You can run these in your Supabase SQL editor or via the Supabase CLI.

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Database Schema

### Core Tables
- `properties` - Hotel properties
- `rooms` - Room inventory
- `users` - User accounts (extends Supabase auth)
- `user_properties` - User-property relationships with roles
- `user_module_access` - Module access control
- `module_settings` - Module-specific settings

### LETS Clean Tables
- `room_types` - Room type definitions
- `daily_plans` - Daily cleaning plans
- `room_tasks` - Individual cleaning tasks
- `checklists` - Cleaning checklists
- `checklist_items` - Checklist items
- `task_checklist_responses` - Task completion responses
- `inspections` - Quality inspections
- `issues` - Maintenance/damage reports
- `lost_and_found` - Lost and found items
- `amenity_standards` - Standard amenity quantities
- `amenity_movements` - Amenity usage tracking

## Authentication

Currently uses Supabase Auth. The app expects:
1. Supabase Auth users to exist
2. Corresponding entries in the `users` table
3. `user_properties` entries for property access
4. `user_module_access` entries for module permissions

## Role-Based Access

Roles (from `user_properties.role`):
- `attendant` - Housekeeping staff
- `supervisor` - Housekeeping supervisor
- `manager` - Property manager
- `gm` - General manager
- `admin` - System administrator

## TODOs & Limitations

### Authentication
- [ ] Implement full Supabase Auth integration
- [ ] Add login/logout flows
- [ ] Add session management

### Features
- [ ] Property selector dropdown (currently placeholder)
- [ ] Room type management UI
- [ ] Checklist editor UI
- [ ] Amenity management UI
- [ ] Photo upload for issues/lost & found
- [ ] Real-time updates for task status
- [ ] Advanced analytics and charts
- [ ] Mobile app optimizations

### Data
- [ ] Seed data scripts
- [ ] Data import/export
- [ ] Backup strategies

### Security
- [ ] Enhanced RLS policies
- [ ] API route authentication
- [ ] Input validation and sanitization

## Tech Stack

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Supabase** - Backend (PostgreSQL + Auth)
- **Shadcn/UI** - UI component library
- **Tailwind CSS** - Styling
- **TanStack Query** - Data fetching
- **date-fns** - Date utilities

## Design System

- **Primary Color**: Deep forest green
- **Accent Color**: Soft gold
- **Background**: Warm off-white/cream
- **Components**: Rounded corners, subtle shadows, generous whitespace

## License

Proprietary - All rights reserved


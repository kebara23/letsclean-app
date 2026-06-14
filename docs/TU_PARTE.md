# Solo lo que debes hacer tú (Supabase en la nube)

## Forma recomendada: wizard en terminal

En la terminal de Cursor, desde la carpeta del proyecto:

```bash
npm run setup
```

El script te preguntará paso a paso y **automáticamente**:

- Guardará `.env.local`
- Probará la conexión con Supabase
- Ejecutará migraciones SQL (si pegas la Database URI)
- Creará el usuario Auth (si pegas la service_role key)
- Insertará datos de ejemplo (hotel, habitaciones, tareas)

### Qué debes tener listo antes de `npm run setup`

| Dato | Dónde encontrarlo en Supabase |
|------|-------------------------------|
| **Project URL** | Settings → API |
| **Anon public key** | Settings → API |
| **Service role key** *(opcional)* | Settings → API — automatiza creación de usuario |
| **Database URI** *(opcional)* | Settings → Database → Connection string → URI |

### Verificar al terminar

```bash
npm run setup:check
```

Reinicia el dev server si acabas de crear `.env.local`:

```bash
npm run dev
```

Luego entra en `/login` con el email y contraseña que configuraste.

---

## Alternativa: wizard web

Abre `/setup` en el navegador (menos automático; copias SQL manualmente).

---

## Checklist manual (si omites pasos en el wizard)

### 1. Crear proyecto Supabase (~5 min)

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**
2. Espera estado **Active**

### 2. Conectar credenciales

Usa `npm run setup` o el wizard web en `/setup`.

### 3. Migraciones SQL

En Supabase SQL Editor, en orden:

1. `supabase/migrations/001_core_tables.sql`
2. `supabase/migrations/002_clean_module_tables.sql`

### 4. Usuario Auth + seed

Con `npm run setup` esto es automático. Manualmente:

- Authentication → Users → Add user
- Ejecuta `supabase/seed/001_initial_data.sql` con tu UUID

---

## Si algo falla

| Problema | Solución |
|----------|----------|
| Siempre va a `/setup` | Falta `.env.local` o reinicia `npm run dev` |
| Error de conexión PostgreSQL | Revisa Database URI; escapa caracteres especiales en la contraseña |
| Tablas faltantes | Vuelve a ejecutar `npm run setup` con Database URI |
| Login falla | Verifica email/contraseña del paso Auth |
| `setup:check` falla | `npm run dev` debe estar corriendo |

ALTER TABLE support_tasks
  ADD COLUMN assigned_admin_id UUID REFERENCES users(id) ON DELETE SET NULL;

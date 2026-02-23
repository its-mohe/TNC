-- Allow admin users to insert profiles for other users (e.g. when a profile row doesn't exist yet)
CREATE POLICY "profiles_insert_admin"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin_user());

-- Allow admin users to update any profile (not just their own)
CREATE POLICY "profiles_update_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (is_admin_user())
  WITH CHECK (is_admin_user());

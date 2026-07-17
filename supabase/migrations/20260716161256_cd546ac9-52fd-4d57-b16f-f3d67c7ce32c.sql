
CREATE POLICY "perfume_images_select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'perfume-images');
CREATE POLICY "perfume_images_admin_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'perfume-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "perfume_images_admin_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'perfume-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "perfume_images_admin_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'perfume-images' AND public.has_role(auth.uid(), 'admin'));

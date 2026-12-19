INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'admission-documents',
  'admission-documents',
  false,
  10485760,
  ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

DROP POLICY IF EXISTS "Applicants can upload admission documents" ON storage.objects;
CREATE POLICY "Applicants can upload admission documents"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'admission-documents'
    AND (storage.foldername(name))[1] = 'admissions'
  );

DROP POLICY IF EXISTS "Authenticated users can read admission documents" ON storage.objects;
CREATE POLICY "Authenticated users can read admission documents"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'admission-documents'
    AND auth.role() = 'authenticated'
  );

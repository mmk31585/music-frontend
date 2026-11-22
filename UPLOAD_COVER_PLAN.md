# Track + Cover Upload Plan (Frontend)

## Overview

Users can now upload a track **and its cover image in a single multipart request**. The backend validates, stores, and links both assets to a draft, then returns URLs for both. The cover is saved independently of the ML service — if `moja-ml-service` is down, the cover is still stored and catalog enrichment (Deezer → MusicBrainz → Last.fm) provides a fallback cover URL.

## Backend contract

### Endpoint

`POST /api/v1/uploads/drafts/:draftId/file`

- Auth: Bearer JWT (authenticated user)
- Content-Type: `multipart/form-data`
- Fields:
  - `audio` (required) — audio file (mp3, ogg, flac, wav, m4a, aac; max 200 MB)
  - `cover` (optional) — cover image (jpg, jpeg, png, webp; max 10 MB)

### Behavior

1. Audio is validated (MIME via magic bytes + extension), stored, and attached to the draft.
2. If `cover` is present, it is validated as an image (MIME + extension + max 10 MB), stored, and linked via `ingestion_draft_assets` (`asset_type = 'cover'`).
3. Image dimensions (width/height) are extracted from the cover header and returned.
4. Both `fileUrl` (audio) and `coverUrl` are returned in the response.
5. Draft lifecycle remains: `pending` → (admin review) → `accepted`/`rejected` → finalized into a track.
6. Cover analysis/update process:
   - ML service: if reachable, cover optimization job is enqueued (non-blocking).
   - If ML service is down: catalog enrichment fallback (Deezer → MusicBrainz → Last.fm) populates cover URL without blocking upload.
   - On admin accept → finalize: cover is linked to the track via `tracks.cover_asset_id` → `media_assets`.

### Response (200 OK)

```json
{
  "success": true,
  "message": "file uploaded",
  "data": {
    "draftId": "draft_<userId>_<n>",
    "fileUrl": "https://.../uploads/listener/<userId>/audio/<ts>.mp3",
    "fileSize": 4523012,
    "coverUrl": "https://.../uploads/listener/<userId>/covers/<ts>.jpg",
    "coverSize": 234567,
    "imageWidth": 1200,
    "imageHeight": 1200
  }
}
```

If no cover is provided, `coverUrl` is `""` and `imageWidth`/`imageHeight` are `null`.

### Errors

| Status | Meaning |
|--------|---------|
| 401 | Not authenticated |
| 400 | No `audio` field; invalid audio MIME/extension; cover too large; invalid cover MIME/extension |
| 413 | File exceeds 200 MB hard limit |
| 500 | Storage failure |

## Frontend integration

### Multipart upload (recommended for files < ~4 MB)

```ts
const form = new FormData()
form.append('audio', audioFile)
if (coverFile) form.append('cover', coverFile)

const res = await api.post(`/uploads/drafts/${draftId}/file`, form, {
  headers: { 'Content-Type': 'multipart/form-data' },
})
// res.data.fileUrl, res.data.coverUrl, res.data.imageWidth, res.data.imageHeight
```

### Presigned direct upload (files > ~4 MB)

For large audio files, use the existing presigned flow:
1. `POST /api/v1/admin/ingestion/upload-url` → get `key` + `uploadUrl`
2. `PUT` audio directly to S3/Blob
3. `POST /api/v1/admin/ingestion/upload-complete` → draft created
4. Cover can still be sent via `POST /api/v1/uploads/drafts/:draftId/file` with `cover` field only (audio already stored)

### Cover-only update (replace cover on existing draft)

```ts
const form = new FormData()
form.append('cover', coverFile)
await api.post(`/uploads/drafts/${draftId}/file`, form, {
  headers: { 'Content-Type': 'multipart/form-data' },
})
```

### Reading draft with cover

`GET /api/v1/uploads/drafts/:draftId` returns the draft with `coverUrl`, `coverPath`, `coverMediaId` populated from `ingestion_draft_assets`.

## OpenAPI contract

The `openapi.json` (pinned at `frontend/contracts/openapi.json`) should be regenerated after backend changes. The new `cover` form field and response fields (`coverUrl`, `coverSize`, `imageWidth`, `imageHeight`) will appear in the `UploadDraftFile` operation.

## Notes

- Cover upload is available to **authenticated listeners** (not admin-only).
- If the ML service is unavailable, the upload still succeeds — cover is stored, and enrichment runs asynchronously in the background.
- Persian filename handling: filenames are sanitized server-side; no frontend sanitization needed.
- RTL layout: upload progress UI should use logical properties (`margin-inline-start`, `padding-inline-end`, etc.) for Persian locale support.

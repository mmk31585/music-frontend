/**
 * Persian (Farsi) translations for backend messages.
 *
 * The backend returns English messages in API responses.
 * This map translates them to Persian before showing to the user.
 *
 * Usage:
 *   import { translateMessage } from '@/utils/message-translations'
 *   toast.error(translateMessage('Invalid refresh token'))
 */

const messageMap: Record<string, string> = {
  'album created successfully': 'آلبوم با موفقیت ساخته شد',
  'album deleted successfully': 'آلبوم با موفقیت حذف شد',
  // ── Albums ────────────────────────────────────────────────────────
  'album not found': 'آلبوم یافت نشد',
  'album updated successfully': 'آلبوم با موفقیت به‌روزرسانی شد',
  'already a member': 'شما قبلاً عضو هستید',
  'artist created successfully': 'هنرمند با موفقیت ساخته شد',
  'artist deleted successfully': 'هنرمند با موفقیت حذف شد',
  // ── Artists ───────────────────────────────────────────────────────
  'artist not found': 'هنرمند یافت نشد',
  'artist updated successfully': 'هنرمند با موفقیت به‌روزرسانی شد',

  'club not found': 'باشگاه یافت نشد',
  'description exceeds 400 runes': 'توضیحات بیش از ۴۰۰ نویسه است',
  'draft id is required': 'شناسه پیش‌نویس الزامی است',
  'draft not found': 'پیش‌نویس یافت نشد',
  'email already exists': 'این ایمیل قبلاً ثبت شده است',
  'end_at must be in the future when publishing': 'تاریخ پایان باید در آینده باشد',
  'failed to delete draft': 'حذف پیش‌نویس با خطا مواجه شد',
  'final metadata saved and draft accepted': 'متادیتای نهایی ذخیره و پیش‌نویس تأیید شد',
  // ── Featured ────────────────────────────────────────────────────────
  'featured track created': 'مورد ویژه با موفقیت ساخته شد',
  'featured track deleted': 'مورد ویژه با موفقیت حذف شد',

  'featured track not found': 'مورد ویژه یافت نشد',
  'featured track updated': 'مورد ویژه با موفقیت به‌روزرسانی شد',
  // ── Media / Upload ────────────────────────────────────────────────
  'file not found': 'فایل یافت نشد',
  'file too large': 'حجم فایل بیش از حد مجاز است',

  forbidden: 'شما مجوز این کار را ندارید',
  'ingestion approved successfully': 'درخواست ورود با موفقیت تأیید شد',
  // ── Ingestion ─────────────────────────────────────────────────────
  'ingestion not found': 'درخواست ورود یافت نشد',
  'ingestion rejected successfully': 'درخواست ورود رد شد',

  // ── Generic ───────────────────────────────────────────────────────
  'internal server error': 'خطای داخلی سرور',
  'invalid credentials': 'نام کاربری یا رمز عبور اشتباه است',
  'invalid file type': 'نوع فایل مجاز نیست',
  // ── Validation ────────────────────────────────────────────────────
  'invalid input': 'ورودی نامعتبر است',

  'invalid media url': 'نشانی رسانه نامعتبر است',
  // ── Auth ──────────────────────────────────────────────────────────
  'invalid refresh token': 'دوباره وارد شوید',
  'invalid request body': 'درخواست نامعتبر است',
  'invalid status': 'وضعیت نامعتبر است',
  'invalid track id': 'شناسه آهنگ نامعتبر است',

  'live featured cap reached': "سقف موارد ویژه فعال به اتمام رسیده است",
  'lyrics already exist': 'متن آهنگ قبلاً برای این زبان ثبت شده است',
  'lyrics created successfully': 'متن آهنگ با موفقیت ذخیره شد',
  'lyrics deleted successfully': 'متن آهنگ با موفقیت حذف شد',

  // ── Lyrics ────────────────────────────────────────────────────────
  'lyrics not found': 'متن آهنگ یافت نشد',
  'lyrics updated successfully': 'متن آهنگ با موفقیت به‌روزرسانی شد',
  'not a member': 'شما عضو نیستید',

  'not found': 'یافت نشد',
  // ── Social ────────────────────────────────────────────────────────
  'party not found': 'گوش دادن گروهی یافت نشد',
  'playlist created successfully': 'لیست پخش با موفقیت ساخته شد',
  'playlist deleted successfully': 'لیست پخش با موفقیت حذف شد',

  // ── Playlists ─────────────────────────────────────────────────────
  'playlist not found': 'لیست پخش یافت نشد',
  'playlist updated successfully': 'لیست پخش با موفقیت به‌روزرسانی شد',
  'priority must be 0..1000': 'اولویت باید بین ۰ تا ۱۰۰۰ باشد',
  'registration disabled': 'ثبت‌نام فعلاً غیرفعال است',
  'request cancelled': 'درخواست لغو شد',
  'request timeout': 'زمان درخواست به پایان رسید',
  'room not found': 'اتاق یافت نشد',
  'start_at must be before end_at': 'تاریخ شروع باید قبل از تاریخ پایان باشد',
  'title exceeds 120 runes': 'عنوان بیش از ۱۲۰ نویسه است',
  'token expired': 'نشست شما منقضی شده است، دوباره وارد شوید',
  'too many requests': 'تعداد درخواست‌ها بیش از حد مجاز است',
  'track audio not found': 'فایل صوتی این آهنگ یافت نشد',
  'track created successfully': 'آهنگ با موفقیت ساخته شد',
  'track deleted successfully': 'آهنگ با موفقیت حذف شد',
  'track is not discoverable': 'این آهنگ قابل اكتشف نیست',
  'track is private': 'این آهنگ خصوصی است',
  // ── Tracks ────────────────────────────────────────────────────────
  'track not found': 'آهنگ یافت نشد',

  'track updated successfully': 'آهنگ با موفقیت به‌روزرسانی شد',
  unauthorized: 'شما دسترسی ندارید',
  'upload failed': 'آپلود با خطا مواجه شد',
  'username already taken': 'این نام کاربری قبلاً انتخاب شده است',
  'user not found': 'کاربر یافت نشد',
  'you do not have permission to delete this draft': 'شما مجوز حذف این پیش‌نویس را ندارید',
}

/**
 * Translate an English message to Persian (Farsi).
 * Falls back to the original message if no translation exists.
 */
export function translateMessage(msg: null | string | undefined): null | string | undefined {
  if (!msg) return msg
  return messageMap[msg.toLowerCase()] ?? msg
}

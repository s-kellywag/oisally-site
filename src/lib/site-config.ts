// Site-wide settings that identify accounts. Set them in .env (see .env.example);
// the fallbacks are placeholders so the site builds without any account.
export const BOOKING_URL: string =
  import.meta.env.PUBLIC_BOOKING_URL || 'https://calendar.example/book';
export const CONTACT_FORM_KEY: string =
  import.meta.env.PUBLIC_CONTACT_FORM_KEY || 'YOUR_WEB3FORMS_ACCESS_KEY';

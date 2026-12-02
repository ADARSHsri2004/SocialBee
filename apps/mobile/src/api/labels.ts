import type { PostCategory } from '@socialbee/shared';

export const categoryLabel: Record<PostCategory, string> = {
  general: 'General',
  academic: 'Academic',
  clubs: 'Clubs',
  placements: 'Placements',
  lost_found: 'Lost & found',
};
// Must match COLLEGE_EMAIL_DOMAIN on the API, which is what actually enforces it.
export const COLLEGE_DOMAIN = process.env.EXPO_PUBLIC_COLLEGE_DOMAIN ?? '@iiitbh.ac.in';

import { redirect } from 'next/navigation';

// Superseded by the Home timeline (/app/home), which carries the same hybrid
// feed as the mobile app. Kept as a redirect so old links still land.
export default function SocialFeedPage() {
  redirect('/app/home');
}

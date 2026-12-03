import { redirect } from 'next/navigation';

// The community feed is the Home timeline now; one surface, not two.
export default function CommunityPage() {
  redirect('/app/home');
}

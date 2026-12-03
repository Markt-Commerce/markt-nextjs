import { redirect } from 'next/navigation';

// Buyers' own requests are the Requests tab itself now (as on mobile).
export default function MyRequestsPage() {
  redirect('/app/requests');
}

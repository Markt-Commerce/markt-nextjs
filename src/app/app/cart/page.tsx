import { redirect } from 'next/navigation';

// The cart is the first tab of Orders, as on mobile (its cart tab redirects too).
export default function CartPage() {
  redirect('/app/orders');
}

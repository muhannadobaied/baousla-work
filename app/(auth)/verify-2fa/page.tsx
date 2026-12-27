import { redirect } from 'next/navigation';

export default function Verify2FARedirectPage() {
  redirect('/login');
}

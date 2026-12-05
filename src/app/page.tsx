import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export default function RootPage() {
  const sessionCookie = cookies().get('actipass_session');

  if (!sessionCookie?.value) {
    redirect('/login');
  }

  try {
    const session = JSON.parse(sessionCookie.value);
    if (session.role === 'OFFICER' || session.role === 'ADMIN') {
      redirect('/officer');
    }
    redirect('/student');
  } catch (e) {
    redirect('/login');
  }
}

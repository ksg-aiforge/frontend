import { Button } from '@/ui/button';
import { SmartLink } from '@/ui/smart-link';
import { Title } from '@/ui/title';

// Stub for the mock «Выйти»: there is no auth yet. Not a Dealmate port.
export default function LoggedOut() {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <Title order={2}>Вы вышли</Title>
      <Button component={SmartLink} href="/tenders">Войти снова</Button>
    </main>
  );
}

import { PermainanProvider } from '@/context/PermainanContext';
import Aplikasi from '@/components/Aplikasi';

export default function Halaman() {
  return (
    <PermainanProvider>
      <Aplikasi />
    </PermainanProvider>
  );
}

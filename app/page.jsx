import { PermainanProvider } from '@/context/PermainanContext';
import { VoiceProvider } from '@/context/VoiceContext';
import Aplikasi from '@/components/Aplikasi';

export default function Halaman() {
  return (
    <PermainanProvider>
      <VoiceProvider>
        <Aplikasi />
      </VoiceProvider>
    </PermainanProvider>
  );
}

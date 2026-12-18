import BottomNav from "@/components/BottomNav";
import { SoundProvider } from "@/components/SoundEngine";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SoundProvider>
      <main className="container">{children}</main>
      <BottomNav />
    </SoundProvider>
  );
}

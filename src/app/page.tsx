import HeroSection from "@/components/home/HeroSection";
import BandHistory from "@/components/home/BandHistory";
import BandMembersShowcase from "@/components/home/BandMembersShowcase";
import RadioDial from "@/components/home/RadioDial";
import ClosingSection from "@/components/home/ClosingSection";
import EnterOverlay from "@/components/layout/EnterOverlay";

export default function HomePage() {
  return (
    <div className="relative has-player">
      <EnterOverlay />
      <HeroSection />
      <BandHistory />
      <BandMembersShowcase />
      <RadioDial />
      <ClosingSection />
    </div>
  );
}

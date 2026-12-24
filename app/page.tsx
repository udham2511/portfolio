import CreativeProcess from "@/components/CreativeProcess";
import Experiments from "@/components/Experiments";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import SelectedWorks from "@/components/SelectedWorks";

export default function Home() {
  return (
    <>
      <main>
        <Hero />
        {/* "About" anchor for the hero nav; the section itself is untouched */}
        <div id="about">
          <CreativeProcess />
        </div>
        <SelectedWorks />
        <Experiments />
      </main>
      <Footer />
    </>
  );
}

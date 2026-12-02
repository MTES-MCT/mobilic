import React from "react";
import { MobilicHeader } from "../common/Header";
import { Footer } from "./footer";
import { WebinarListSection } from "./sections/WebinarListSection";
import { IntroSection } from "./sections/IntroSection";
import { TalkingAboutUsSection } from "./sections/TalkingAboutUsSection";
import { usePageTitle } from "../common/UsePageTitle";
import { VideoSection } from "./sections/VideoSection";
import { Main } from "../common/semantics/Main";
import { useWebinars } from "./useWebinars";
import { AdminSection } from "./sections/AdminSection";
import { SoftwareSection } from "./sections/SoftwareSection";

export const Landing = () => {
  usePageTitle("Accueil - Mobilic");
  const { hasWebinars } = useWebinars();
  return (
    <>
      <MobilicHeader />
      <Main maxWidth={false}>
        <IntroSection />
        <VideoSection />
        <AdminSection />
        <SoftwareSection />
        <WebinarListSection />
        <TalkingAboutUsSection grayBackground={hasWebinars} />
      </Main>
      <Footer />
    </>
  );
};

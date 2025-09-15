"use client";

import Image from "next/image";
import HomeHeader from "../components/home-header";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, SquareKanban } from "lucide-react";
import Link from "next/link";
import ShinyText from "@/components/shiny-text";

export const HomeView = () => {
  return (
    <div className="h-screen w-full relative">
      <HomeHeader
        beamWidth={2}
        beamHeight={15}
        beamNumber={12}
        lightColor="#ede22f"
        speed={2}
        noiseIntensity={1.75}
        scale={0.2}
        rotation={0}
      />
      <div className="absolute top-0 left-0 flex flex-col z-10 w-full h-full justify-center items-center gap-8">
        <div className="text-white font-medium bg-white/5 px-8 py-2 backdrop-blur-md rounded-full border border-white/20 flex gap-2">
          <Image src="/logo.svg" alt="logo" width={30} height={30} />
          noodle.ai
        </div>
        <h1 className="text-white font-extrabold text-5xl text-center leading-tight">
          <ShinyText
            text="AI agent that understand you"
            disabled={false}
            speed={3}
          />{" "}
          <br />
          <ShinyText text="small but powerful!" disabled={false} speed={3} />
        </h1>
        <p>Developed by Mert Arinci</p>
        <div className="flex gap-4">
          <Button
            variant="secondary"
            className="rounded-full !px-6 !py-6 text-base font-medium"
          >
            <Link
              href="/login"
              className="flex justify-center items-center gap-2"
            >
              Get Started <ArrowUpRight className="size-5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

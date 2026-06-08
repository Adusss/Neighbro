import type React from "react";
import Layout from "./Layout";

const SplashScreen: React.FC = () => {
  return (
    <Layout>
      <div className="relative z-1200 flex h-screen w-full items-center justify-center overflow-hidden">
        <div className="absolute inset-0" />

        <div className="relative z-10 flex flex-col items-center px-6 text-center">
          <div className="mb-8 flex h-60 w-60 items-center justify-center">
            <img alt="" src="/icons/icon-512x512-maskable.png" />
          </div>
          <h1 className="font-extrabold text-5xl text-black tracking-tight">Neighbro</h1>
          <p className="mt-4 font-medium text-gray-800 text-lg">Welcome to the neighborhood!</p>
          <p className="mt-2 max-w-xs text-gray-600 text-sm leading-relaxed">
            Find events, new friends, neighbors and more near you.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default SplashScreen;

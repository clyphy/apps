import React from 'react';

const SplashScreen: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-brand-dark">
      <div className="text-center">
        <div className="relative w-48 h-48 mb-4">
           {/* Enhanced glow on the icon itself, and a more vibrant ping */}
           <div className="absolute inset-0 bg-brand-green opacity-30 rounded-full animate-ping [animation-duration:2s]"></div>
           <svg className="relative w-full h-full text-brand-teal animate-glow" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L2 22h20L12 2zm-1.04 18l-3.72-6.45 1.76-.99 2.94 5.12 4.24-7.33 1.76 1-5.98 8.65z"/>
           </svg>
        </div>
        {/* More dramatic pulse for the title */}
        <h1 className="text-4xl sm:text-5xl font-bold text-brand-light animate-[pulse_2s_infinite_ease-in-out]">
          Mountain Fortune
        </h1>
        <p className="text-brand-teal mt-2 text-lg">Journey to the Heart of Turtle Mountain's Riches...</p>
      </div>
    </div>
  );
};

export default SplashScreen;
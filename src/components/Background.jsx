import React from 'react';

// Fond animé : mesh-gradient mouvant subtil + grain (le grain est dans index.css).
export default function Background() {
  return (
    <>
      <div className="fixed inset-0 -z-10 overflow-hidden bg-void-900">
        <div
          className="absolute -top-1/3 -left-1/4 h-[80vh] w-[80vh] rounded-full blur-[120px] opacity-25 animate-mesh-drift"
          style={{ background: 'radial-gradient(circle, #9EFF00 0%, transparent 65%)' }}
        />
        <div
          className="absolute top-1/4 -right-1/4 h-[70vh] w-[70vh] rounded-full blur-[120px] opacity-20 animate-mesh-drift"
          style={{
            background: 'radial-gradient(circle, #00E5FF 0%, transparent 65%)',
            animationDelay: '-8s',
          }}
        />
        <div
          className="absolute -bottom-1/4 left-1/3 h-[60vh] w-[60vh] rounded-full blur-[120px] opacity-[0.18] animate-mesh-drift"
          style={{
            background: 'radial-gradient(circle, #FF2EA6 0%, transparent 65%)',
            animationDelay: '-16s',
          }}
        />
      </div>
      <div className="noise-overlay" />
    </>
  );
}

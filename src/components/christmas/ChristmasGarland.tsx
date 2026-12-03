"use client";

import React from "react";

interface ChristmasGarlandProps {
  className?: string;
}

export default function ChristmasGarland({ className = "" }: ChristmasGarlandProps) {
  return (
    <img
      src="/noel/the-creative-idea-MURTs40FhO0-unsplash.svg"
      alt=""
      aria-hidden="true"
      className={`christmas-garland ${className}`}
    />
  );
}

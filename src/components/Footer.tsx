"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Heart, Camera, Info, Envelope, ShieldCheckered, Play, Bell, Snowflake } from '@phosphor-icons/react';
import DownloadApkButton from "./DownloadApkButton";

export default function Footer() {
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const check =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (check) setIsStandalone(true);
  }, []);

  // Use CSS visibility instead of conditional return to avoid hydration mismatch.
  // Server always renders the footer; client hides it via style when standalone.
  return (
    <footer
      className="relative w-full bg-brand-dark border-t border-brand-border mt-auto transition-colors duration-300 christmas-footer-garland"
      style={isStandalone ? { display: "none" } : undefined}
    >
      <div className="mx-auto px-4 sm:px-8 md:px-12 lg:px-[4%] py-12 space-y-12">
        
        {/* Top Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">

          {/* Brand Info */}
          <div className="space-y-4">
            <h2 className="inline-flex items-center gap-1.5 text-xl font-black tracking-wider text-foreground">
              <span>
                CHILL<span className="text-brand-primary">ERS</span>
              </span>
              <Snowflake className="h-4 w-4 text-sky-300/80" weight="duotone" aria-hidden="true" />
            </h2>
            <p className="text-xs text-brand-text-muted font-light leading-relaxed max-w-xs">
              L{"'"}expérience ultime du streaming gratuit. Films, séries, anime — accès instantané, zéro pub.
            </p>
            <p className="text-[10px] text-zinc-300 font-medium italic leading-relaxed">
              Chillers ne stocke aucun fichier. Tout contenu est hébergé par des tiers non affiliés. À des fins éducatives uniquement.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-foreground">Liens</h3>
            <ul className="space-y-2 text-xs text-brand-text-muted font-medium">
              <li>
                <Link href="/about" className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors">
                  <Info className="h-3.5 w-3.5" />
                  À Propos
                </Link>
              </li>
              <li>
                <Link href="/contact" className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors">
                  <Envelope className="h-3.5 w-3.5" />
                  Contact
                </Link>
              </li>
              <li>
                <button
                  onClick={() => window.dispatchEvent(new Event("open-donation"))}
                  className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors text-left"
                >
                  <Heart className="h-3.5 w-3.5 text-red-500 fill-red-500/20" />
                  Faire un don (Orange / MoMo)
                </button>
              </li>
              <li>
                <Link href="/privacy" className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors">
                  <ShieldCheckered className="h-3.5 w-3.5" />
                  Politique de confidentialité
                </Link>
              </li>
              <li>
                <Link href="/notifications" className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors">
                  <Bell className="h-3.5 w-3.5" />
                  Notifications
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-foreground">Catégories</h3>
            <ul className="space-y-2 text-xs text-brand-text-muted font-medium">
              <li>
                <Link
                  href={{ pathname: "/categories", query: { genre: "Action & Adventure" } }}
                  className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                  Action &amp; Adventure
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: "/categories", query: { genre: "Sci-Fi & Cyberpunk" } }}
                  className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                  Sci-Fi &amp; Cyberpunk
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: "/categories", query: { genre: "Anime" } }}
                  className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                  Anime Blockbusters
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: "/categories", query: { genre: "Documentary" } }}
                  className="flex min-h-6 items-center gap-2 hover:text-brand-primary transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                  Documentaires
                </Link>
              </li>
            </ul>
          </div>

          {/* Application Android */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-foreground">App Mobile</h3>
            <p className="text-xs text-brand-text-muted font-light">
              Emportez Chillers partout. Téléchargements, lecteur optimisé et P2P.
            </p>
            <div className="pt-1">
              <DownloadApkButton variant="compact" />
            </div>
          </div>

          {/* Support / Donate */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-foreground">Soutenir</h3>
            <p className="text-xs text-brand-text-muted font-light">
              Le projet vit grâce à vos dons. Orange Money &amp; Mobile Money acceptés.
            </p>
            <Link
              href="/support"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D81B60] text-white text-xs font-bold hover:bg-[#C2185B] transition-all shadow-lg shadow-brand-primary/30"
            >
              <Heart className="h-4 w-4" />
              Nous soutenir
            </Link>
          </div>

          {/* Socials & Newsletter Info — these don't have real URLs yet, so use
              <button type="button"> that no-ops cleanly instead of <a href="#">. */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-foreground">Join the Chill</h3>
            <p className="text-xs text-brand-text-muted font-light">
              Follow us on social channels to keep up with premier releases.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                aria-label="𝕏 (X / Twitter)"
                className="h-8 w-8 rounded-full bg-brand-card border border-brand-border hover:border-brand-primary flex items-center justify-center text-brand-text-muted hover:text-brand-primary transition-all"
              >
                𝕏
              </button>
              <button
                type="button"
                aria-label="f (Facebook)"
                className="h-8 w-8 rounded-full bg-brand-card border border-brand-border hover:border-brand-primary flex items-center justify-center text-brand-text-muted hover:text-brand-primary transition-all"
              >
                f
              </button>
              <button
                type="button"
                aria-label="Instagram"
                className="h-8 w-8 rounded-full bg-brand-card border border-brand-border hover:border-brand-primary flex items-center justify-center text-brand-text-muted hover:text-brand-primary transition-all"
              >
                <Camera className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="▶ (YouTube)"
                className="h-8 w-8 rounded-full bg-brand-card border border-brand-border hover:border-brand-primary flex items-center justify-center text-brand-text-muted hover:text-brand-primary transition-all"
              >
                ▶
              </button>
            </div>
          </div>

        </div>

        {/* Bottom Rights & Policy Row */}
        <div className="border-t border-brand-border pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-brand-text-muted/80 font-semibold">
          <span>&copy; {new Date().getFullYear()} Chillers. No rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/about" className="flex items-center gap-1.5 hover:text-brand-primary transition-colors">
              <Info className="h-3 w-3" />
              À Propos
            </Link>
            <span>•</span>
            <Link href="/contact" className="flex items-center gap-1.5 hover:text-brand-primary transition-colors">
              <Envelope className="h-3 w-3" />
              Contact
            </Link>
            <span>•</span>
            <Link href="/privacy" className="flex items-center gap-1.5 hover:text-brand-primary transition-colors">
              <ShieldCheckered className="h-3 w-3" />
              Confidentialité
            </Link>
          </div>
        </div>

      </div>
    </footer>
  );
}

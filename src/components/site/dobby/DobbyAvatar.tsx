"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

/* Dobby himself, carried over unchanged from the previous site: he blinks at
   irregular intervals and moves his mouth while an answer is streaming.
   Colours come from the --dobby-* variables in globals.css. */
export function DobbyAvatar({
  size = 56,
  talking = false,
}: {
  size?: number;
  talking?: boolean;
}) {
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const schedule = () => {
      // irregular blinking reads as alive; a fixed interval reads as a machine
      timeout = setTimeout(
        () => {
          setBlink(true);
          setTimeout(() => setBlink(false), 130);
          schedule();
        },
        2200 + Math.random() * 3200
      );
    };
    schedule();
    return () => clearTimeout(timeout);
  }, []);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden
      className="overflow-visible"
    >
      {/* ears */}
      <motion.g
        animate={{ rotate: talking ? [0, -6, 4, 0] : 0 }}
        transition={{ duration: 0.9, repeat: talking ? Infinity : 0 }}
        style={{ originX: "32px", originY: "34px" }}
      >
        <ellipse
          cx="11"
          cy="26"
          rx="7.5"
          ry="14"
          fill="var(--dobby-skin)"
          stroke="var(--dobby-line)"
          strokeWidth="2"
          transform="rotate(-24 11 26)"
        />
        <ellipse
          cx="53"
          cy="26"
          rx="7.5"
          ry="14"
          fill="var(--dobby-skin)"
          stroke="var(--dobby-line)"
          strokeWidth="2"
          transform="rotate(24 53 26)"
        />
      </motion.g>

      {/* body */}
      <path
        d="M20 50c0-6 5.4-9 12-9s12 3 12 9v4H20z"
        fill="var(--dobby-cloth)"
        stroke="var(--dobby-line)"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* head */}
      <ellipse
        cx="32"
        cy="30"
        rx="17"
        ry="16"
        fill="var(--dobby-skin)"
        stroke="var(--dobby-line)"
        strokeWidth="2"
      />

      {/* eyes */}
      <g>
        {/* ry is animated only — passing it as an attribute too makes framer
            hand SVG an undefined value on the first paint */}
        <motion.ellipse
          cx="25.5"
          cy="29"
          rx="4.2"
          fill="var(--dobby-line)"
          initial={{ ry: 5 }}
          animate={{ ry: blink ? 0.5 : 5 }}
          transition={{ duration: 0.1 }}
        />
        <motion.ellipse
          cx="38.5"
          cy="29"
          rx="4.2"
          fill="var(--dobby-line)"
          initial={{ ry: 5 }}
          animate={{ ry: blink ? 0.5 : 5 }}
          transition={{ duration: 0.1 }}
        />
        {!blink && (
          <>
            <circle cx="27" cy="27" r="1.5" fill="#fff" />
            <circle cx="40" cy="27" r="1.5" fill="#fff" />
          </>
        )}
      </g>

      {/* blush */}
      <ellipse cx="19.5" cy="35" rx="3" ry="1.8" fill="var(--dobby-blush)" opacity="0.75" />
      <ellipse cx="44.5" cy="35" rx="3" ry="1.8" fill="var(--dobby-blush)" opacity="0.75" />

      {/* mouth */}
      {talking ? (
        <motion.ellipse
          cx="32"
          cy="38.5"
          rx="3"
          fill="var(--dobby-line)"
          initial={{ ry: 1 }}
          animate={{ ry: [1, 2.6, 1.2] }}
          transition={{ duration: 0.45, repeat: Infinity }}
        />
      ) : (
        <path
          d="M28.5 37.5c1.4 1.8 5.6 1.8 7 0"
          stroke="var(--dobby-line)"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
}


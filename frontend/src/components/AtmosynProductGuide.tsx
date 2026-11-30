"use client";

import React from "react";

/**
 * Product & Architecture Information Section (#section-about).
 * Concisely explains:
 * 1. What ATMOSYN is
 * 2. How Firebase AI Logic Hybrid Inference works
 * 3. Why on-device and cloud inference complement each other
 * 4. How environmental information is interpreted
 * 5. The limitations of AI-generated guidance
 */
export default function AtmosynProductGuide() {
  return (
    <section
      id="section-about"
      aria-labelledby="heading-product-architecture"
      className="rounded-2xl bg-[#152535] border border-[#284257] p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#284257] pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#56D6C5]">
            Platform Architecture &amp; Methodology
          </span>
          <h2
            id="heading-product-architecture"
            className="text-xl sm:text-2xl font-bold text-[#EAF2F5] mt-0.5"
          >
            How ATMOSYN Hybrid Environmental Intelligence Works
          </h2>
        </div>
        <span className="self-start md:self-auto rounded-full bg-[#1B2F42] border border-[#284257] px-3 py-1 text-xs font-mono text-[#8BCB88]">
          Firebase AI Logic • CAMS Global Grounded
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* 1. What ATMOSYN Is */}
        <article className="rounded-xl bg-[#101D2A] border border-[#284257] p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#56D6C5]">
              01 • Product Purpose
            </span>
            <span className="text-xs font-mono text-[#A6BEC9]">Platform</span>
          </div>
          <h3 className="text-base font-bold text-[#EAF2F5]">
            What ATMOSYN Is
          </h3>
          <p className="text-xs sm:text-sm text-[#A6BEC9] leading-relaxed">
            ATMOSYN is an adaptive environmental intelligence platform built for
            urban residents, families, and planners across Lagos, Abuja,
            Nairobi, and Accra. It pairs deterministic atmospheric analytics
            with hybrid generative AI to make air-quality telemetry clear and
            actionable.
          </p>
        </article>

        {/* 2. How Hybrid AI Works */}
        <article className="rounded-xl bg-[#101D2A] border border-[#284257] p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#56D6C5]">
              02 • Hybrid Inference
            </span>
            <span className="text-xs font-mono text-[#56D6C5]">
              PREFER_ON_DEVICE
            </span>
          </div>
          <h3 className="text-base font-bold text-[#EAF2F5]">
            How Firebase Hybrid AI Works
          </h3>
          <p className="text-xs sm:text-sm text-[#A6BEC9] leading-relaxed">
            ATMOSYN initializes the Firebase AI Logic Web SDK with{" "}
            <code className="text-[#56D6C5]">
              InferenceMode.PREFER_ON_DEVICE
            </code>{" "}
            and follows the official{" "}
            <code className="text-[#56D6C5]">
              model.initializeDeviceModel()
            </code>{" "}
            lifecycle. Every response inspects{" "}
            <code className="text-[#56D6C5]">
              result.response.inferenceSource
            </code>{" "}
            to report <strong className="text-[#8BCB88]">ON_DEVICE</strong> or{" "}
            <strong className="text-[#56D6C5]">IN_CLOUD</strong> truthfully.
          </p>
        </article>

        {/* 3. Why On-Device and Cloud Inference Are Useful */}
        <article className="rounded-xl bg-[#101D2A] border border-[#284257] p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8BCB88]">
              03 • Dual Execution
            </span>
            <span className="text-xs font-mono text-[#8BCB88]">
              Nano + Cloud
            </span>
          </div>
          <h3 className="text-base font-bold text-[#EAF2F5]">
            Why On-Device &amp; Cloud Complement Each Other
          </h3>
          <p className="text-xs sm:text-sm text-[#A6BEC9] leading-relaxed">
            On-device inference with{" "}
            <strong className="text-[#EAF2F5]">Gemini Nano</strong> provides
            zero-marginal-cost local generation on capable desktop Chrome
            devices, while{" "}
            <strong className="text-[#EAF2F5]">
              Cloud Gemini (gemini-3.5-flash-lite)
            </strong>{" "}
            guarantees universal reach and handles large multi-city comparison
            contexts on any device.
          </p>
        </article>

        {/* 4. How Environmental Information Is Interpreted */}
        <article className="rounded-xl bg-[#101D2A] border border-[#284257] p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#56D6C5]">
              04 • Grounded Analytics
            </span>
            <span className="text-xs font-mono text-[#A6BEC9]">
              CAMS Global
            </span>
          </div>
          <h3 className="text-base font-bold text-[#EAF2F5]">
            How Environmental Data Is Interpreted
          </h3>
          <p className="text-xs sm:text-sm text-[#A6BEC9] leading-relaxed">
            Before generating insights, ATMOSYN retrieves verified current
            observations and future hourly forecasts from FastAPI (
            <code className="text-[#56D6C5]">/api/v1/air-quality</code>) and
            embeds the structured snapshot into a single-turn JSON schema
            prompt so the model never invents readings or timestamps.
          </p>
        </article>

        {/* 5. Limitations of AI-Generated Guidance */}
        <article className="rounded-xl bg-[#101D2A] border border-[#284257] p-5 space-y-2 md:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              05 • Safety &amp; Scientific Boundaries
            </span>
            <span className="text-xs font-mono text-amber-300">
              Non-Medical • ~45 km Grid
            </span>
          </div>
          <h3 className="text-base font-bold text-[#EAF2F5]">
            Limitations of Atmospheric Models &amp; AI Guidance
          </h3>
          <p className="text-xs sm:text-sm text-[#A6BEC9] leading-relaxed">
            Open-Meteo CAMS Global outputs represent regional atmospheric model
            grid cells (~0.4° / ~45 km spatial resolution, 3-hourly native
            temporal resolution interpolated to hourly timestamps) rather than
            physical roadside sensor stations or indoor air monitors. Localized
            traffic corridors, diesel generators, or open burning can create
            higher micro-exposures. All ATMOSYN health guidance is strictly
            general environmental information and must never be used as medical
            diagnosis or clinical treatment advice.
          </p>
        </article>
      </div>
    </section>
  );
}


"use client";

import React, { useCallback, useRef, useState } from "react";

export default function ClientApp() {
  const [prompt, setPrompt] = useState("Ultra-realistic portrait photo of a human, 85mm lens, f1.8, natural light, detailed skin texture, photorealistic, high dynamic range, 8k");
  const [negativePrompt, setNegativePrompt] = useState("blurry, low-res, cartoon, painting, oversaturated, extra fingers, deformed, watermark, text");
  const [steps, setSteps] = useState(4);
  const [guidance, setGuidance] = useState(0);
  const [seed, setSeed] = useState(0);
  const [status, setStatus] = useState("Idle");
  const [progress, setProgress] = useState(0);
  const [imageURL, setImageURL] = useState(null);
  const abortRef = useRef(null);
  

  const cancelGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }, []);

  const doGenerate = useCallback(async (signal) => {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        prompt,
        negative_prompt: negativePrompt || undefined,
        num_inference_steps: Number(steps) || 4,
        guidance_scale: Number(guidance) || 0,
        seed: Number(seed) || undefined,
      }),
      signal,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Generation failed");
    }
    const data = await res.json();
    return data?.imageUrl;
  }, [guidance, negativePrompt, prompt, seed, steps]);

  const handleGenerate = useCallback(async () => {
    setImageURL(null);
    setProgress(0);
    setStatus("Contacting generator...");

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      setStatus("Generating...");
      const url = await doGenerate(controller.signal);
      if (!url) throw new Error("No image returned");
      setImageURL(url);
      setStatus("Done");
      setProgress(100);
    } catch (err) {
      if (err?.name === 'AbortError') {
        setStatus("Cancelled");
      } else {
        console.error(err);
        setStatus("Error: " + (err?.message || String(err)));
      }
    } finally {
      abortRef.current = null;
    }
  }, [doGenerate]);

  const downloadImage = useCallback(() => {
    if (!imageURL) return;
    const a = document.createElement("a");
    a.href = imageURL;
    a.download = "ultra-realistic.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [imageURL]);

  return (
    <div className="container">
      <div className="header">
        <div className="title">Ultra Realistic Image Generator</div>
        <div className="small">Cloud inference (fast, realistic)</div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="controls">
          <div style={{ gridColumn: "1 / -1" }}>
            <div className="label">Prompt</div>
            <textarea className="textarea" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <div className="label">Negative prompt (optional)</div>
            <input className="input" value={negativePrompt} onChange={(e) => setNegativePrompt(e.target.value)} />
          </div>

          <div>
            <div className="label">Steps</div>
            <input className="number" type="number" min={1} max={8} value={steps} onChange={(e) => setSteps(e.target.value)} />
            <div className="small">Lower is faster. 4 is good with FLUX.1 schnell.</div>
          </div>

          <div>
            <div className="label">Guidance scale</div>
            <input className="number" type="number" step="0.5" min={0} max={10} value={guidance} onChange={(e) => setGuidance(e.target.value)} />
            <div className="small">0-1 for photorealism with fast models.</div>
          </div>

          <div>
            <div className="label">Seed (0 for random)</div>
            <input className="number" type="number" min={0} max={4294967295} value={seed} onChange={(e) => setSeed(e.target.value)} />
          </div>

          <div className="row" style={{ alignItems: "flex-end" }}>
            <button className="button" onClick={handleGenerate} disabled={status === "Generating..." || status === "Loading model (first time only)..."}>Generate</button>
            <button className="button" style={{ background: "#64748b" }} onClick={cancelGeneration} disabled={!abortRef.current}>Cancel</button>
            <button className="button" style={{ background: "#16a34a" }} onClick={downloadImage} disabled={!imageURL}>Download</button>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <div className="label">Status</div>
          <div className="small" style={{ marginBottom: 8 }}>{status}</div>
          <div className="progress"><div style={{ width: `${progress}%` }} /></div>
        </div>
      </div>

      <div className="preview">
        <div className="image-wrapper" style={{ minHeight: 300 }}>
          {imageURL ? (
            <img className="preview-img" src={imageURL} alt="Generated" />
          ) : (
            <div className="small" style={{ color: "#cbd5e1" }}>Your image will appear here</div>
          )}
        </div>
      </div>

      <div className="footer">Runs entirely in your browser using WebGPU (no server keys required).</div>
    </div>
  );
}

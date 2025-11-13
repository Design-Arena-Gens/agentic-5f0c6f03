export const runtime = 'edge';

export async function POST(req) {
  try {
    const { prompt, negative_prompt, num_inference_steps, guidance_scale, seed } = await req.json();

    if (!prompt || typeof prompt !== 'string') {
      return new Response(JSON.stringify({ error: 'Missing prompt' }), { status: 400, headers: { 'content-type': 'application/json' } });
    }

    const apiKey = process.env.FAL_KEY || process.env.FAL_API_KEY || process.env.FAL_TOKEN;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Server missing FAL_KEY' }), { status: 500, headers: { 'content-type': 'application/json' } });
    }

    const payload = {
      prompt,
      image_size: '1024x1024',
      ...(negative_prompt ? { negative_prompt } : {}),
      ...(num_inference_steps ? { num_inference_steps: Math.max(1, Math.min(50, Number(num_inference_steps))) } : {}),
      ...(guidance_scale !== undefined ? { guidance_scale: Number(guidance_scale) } : {}),
      ...(seed ? { seed: Number(seed) } : {}),
    };

    const res = await fetch('https://fal.run/fal-ai/flux/schnell', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': `Key ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text();
      return new Response(JSON.stringify({ error: 'Generation failed', details: text }), { status: 500, headers: { 'content-type': 'application/json' } });
    }

    const data = await res.json();
    // FAL returns outputs.images[0].url for image endpoints
    const imageUrl = data?.images?.[0]?.url || data?.image?.url || data?.output?.[0]?.url || null;

    if (!imageUrl) {
      return new Response(JSON.stringify({ error: 'No image URL returned', raw: data }), { status: 500, headers: { 'content-type': 'application/json' } });
    }

    return new Response(JSON.stringify({ imageUrl }), { status: 200, headers: { 'content-type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: e?.message || 'Unknown error' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
}

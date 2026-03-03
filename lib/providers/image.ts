export type ImageGenInput = {
  prompt: string;
  aspectRatio?: "16:9" | "4:3" | "1:1";
};

type ReplicatePrediction = {
  status?: string;
  output?: unknown;
  urls?: { get?: string };
};

export async function generateImage(input: ImageGenInput): Promise<string | null> {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) return null;

  const model = process.env.REPLICATE_MODEL ?? "black-forest-labs/flux-schnell";
  const aspectRatio = input.aspectRatio ?? "16:9";

  const url = `https://api.replicate.com/v1/models/${model}/predictions`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      input: {
        prompt: input.prompt,
        aspect_ratio: aspectRatio
      }
    }),
    cache: "no-store"
  });

  if (!res.ok) {
    throw new Error(`Replicate error: ${res.status}`);
  }

  const prediction = (await res.json()) as ReplicatePrediction;

  // Newer Replicate models often return synchronous output; if not, poll.
  let status: string | undefined = prediction.status;
  let output: unknown = prediction.output;
  const getUrl: string | undefined = prediction.urls?.get;

  const maxPolls = 20;
  let polls = 0;
  while (!output && getUrl && status && ["starting", "processing"].includes(status)) {
    await new Promise((r) => setTimeout(r, 1500));
    const r2 = await fetch(getUrl, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store"
    });
    const p2 = (await r2.json()) as ReplicatePrediction;
    status = p2.status;
    output = p2.output;
    polls++;
    if (polls >= maxPolls) break;
  }

  if (!output) return null;
  if (Array.isArray(output)) return (output[0] as string) ?? null;
  if (typeof output === "string") return output;
  return null;
}


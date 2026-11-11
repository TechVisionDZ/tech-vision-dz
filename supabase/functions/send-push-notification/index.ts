import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { timingSafeEqualString } from "./_shared/secrets.ts";

const FIREBASE_PROJECT_ID = "tech-vision-dz-48d6c";
const FIREBASE_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-push-webhook-secret",
};

const encoder = new TextEncoder();

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function encodeJson(value: unknown): string {
  return base64Url(encoder.encode(JSON.stringify(value)));
}

function pemToBytes(pem: string): Uint8Array {
  const base64 = pem
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");

  const binary = atob(base64);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function getFirebaseAccessToken(
  clientEmail: string,
  privateKeyPem: string,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  const header = encodeJson({
    alg: "RS256",
    typ: "JWT",
  });

  const claim = encodeJson({
    iss: clientEmail,
    scope: FIREBASE_SCOPE,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  });

  const unsignedJwt = `${header}.${claim}`;

  const privateKey = await crypto.subtle.importKey(
    "pkcs8",
    pemToBytes(privateKeyPem),
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256",
    },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    encoder.encode(unsignedJwt),
  );

  const assertion = `${unsignedJwt}.${base64Url(
    new Uint8Array(signature),
  )}`;

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  const result = await response.json();

  if (!response.ok || !result.access_token) {
    throw new Error("Firebase OAuth authentication failed");
  }

  return result.access_token as string;
}

async function sendFirebaseMessage(
  accessToken: string,
  job: {
    title: string;
    excerpt: string | null;
    slug: string;
  },
): Promise<void> {
  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          topic: "news",
          data: {
            title: job.title,
            body: job.excerpt || "تم نشر مقال جديد على Tech Vision DZ",
            channel_id: "techvision_news_channel",
            article_slug: job.slug,
          },
          android: {
            priority: "HIGH",
          },
        },
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Firebase HTTP ${response.status}: ${errorText}`);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const webhookSecret = Deno.env.get("PUSH_WEBHOOK_SECRET");
  const suppliedSecret = req.headers.get("x-push-webhook-secret");

  if (!timingSafeEqualString(suppliedSecret, webhookSecret)) {
    return json({ error: "Unauthorized" }, 401);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const firebaseServiceAccountRaw = Deno.env.get(
      "FIREBASE_SERVICE_ACCOUNT",
    );

    if (!supabaseUrl || !serviceRoleKey || !firebaseServiceAccountRaw) {
      return json({ error: "Missing server configuration" }, 500);
    }

    const serviceAccount = JSON.parse(firebaseServiceAccountRaw);

    if (
      serviceAccount.project_id !== FIREBASE_PROJECT_ID ||
      !serviceAccount.client_email ||
      !serviceAccount.private_key
    ) {
      return json({ error: "Invalid Firebase service account" }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Authenticate with Firebase before claiming queue entries.
    const accessToken = await getFirebaseAccessToken(
      serviceAccount.client_email,
      serviceAccount.private_key,
    );

    // Atomically claim up to 20 notification jobs.
    const { data: claimed, error: claimError } = await supabase.rpc(
      "claim_push_notification_queue",
    );

    if (claimError) {
      console.error("Queue claim failed:", claimError.message);
      return json({ error: "Could not claim notification queue" }, 500);
    }

    const jobs = (claimed ?? []) as Array<{
      article_id: string;
      title: string;
      excerpt: string | null;
      slug: string;
    }>;

    if (jobs.length === 0) {
      return json({
        success: true,
        sent: 0,
        failed: 0,
        message: "No pending notifications.",
      });
    }

    let sent = 0;
    let failed = 0;

    for (const job of jobs) {
      try {
        await sendFirebaseMessage(accessToken, job);

        const { error: updateError } = await supabase
          .from("push_notification_queue")
          .update({
            status: "sent",
            last_error: null,
            updated_at: new Date().toISOString(),
          })
          .eq("article_id", job.article_id);

        if (updateError) {
          throw new Error(
            `Delivery succeeded but queue update failed: ${updateError.message}`,
          );
        }

        sent++;
      } catch (error) {
        failed++;

        const message = error instanceof Error
          ? error.message
          : "Unknown delivery error";

        console.error(
          `Push delivery failed for article ${job.article_id}:`,
          message,
        );

        const { error: updateError } = await supabase
          .from("push_notification_queue")
          .update({
            status: "failed",
            last_error: message.slice(0, 2000),
            updated_at: new Date().toISOString(),
          })
          .eq("article_id", job.article_id);

        if (updateError) {
          console.error("Could not update failed job:", updateError.message);
        }
      }
    }

    return json({
      success: failed === 0,
      processed: jobs.length,
      sent,
      failed,
    });
  } catch (error) {
    console.error("Push worker error:", error);

    return json({
      error: "Push notification worker failed",
    }, 500);
  }
});

interface CampaignPreviewProps {
  /** Raw campaign HTML, exactly as it will be sent to subscribers. */
  html: string
}

// Newsletter campaign HTML is authored content, not trusted markup: it reaches
// the database through an editor (and, historically, through imports), and it
// is the same string that is mailed out. Rendering it directly into the admin
// document would put it on the application origin, where a crafted campaign
// could reach the admin's Supabase session.
//
// A fully sandboxed iframe removes that possibility: `sandbox=""` grants
// neither `allow-scripts` nor `allow-same-origin`, so the preview runs in an
// opaque origin where no script executes and nothing of this origin (cookies,
// localStorage, sessionStorage, the parent document) is reachable. `srcDoc`
// keeps the preview self-contained — no extra network request, no URL to leak.
export function CampaignPreview({ html }: CampaignPreviewProps) {
  return (
    <div className="admin-campaign-preview">
      <iframe
        className="admin-campaign-preview__frame"
        title="معاينة النشرة البريدية"
        sandbox=""
        srcDoc={html}
      />
    </div>
  )
}

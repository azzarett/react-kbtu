export function MuseumOfflineNotice({ subject }: { subject: string }) {
  return (
    <div className="feedback" role="status">
      <p>You’re offline. Reconnect to load {subject}.</p>
      <a className="textlink" href={`${import.meta.env.BASE_URL}offline.html`}>Open the offline guide →</a>
    </div>
  )
}

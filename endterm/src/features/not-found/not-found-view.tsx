import { Link } from 'react-router-dom'
export default function NotFoundView() {
  return (
    <section className="container page">
      <p className="eyebrow">404</p>
      <h1 className="page-title">Page not found</h1>
      <Link className="button" to="/prints">
        Back to the print archive
      </Link>
    </section>
  )
}

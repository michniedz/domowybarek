export default function PageIntro({ eyebrow, title, lead }) {
  return (
    <section className="page-intro">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-title">{title}</h1>
      <p className="page-lead">{lead}</p>
    </section>
  )
}

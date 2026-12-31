/** Site-wide Organization + Person JSON-LD for PropertyTrue. */

export const ORGANIZATION_ID = "https://propertytrue.com/#organization";
export const PERSON_ID = "https://propertytrue.com/#justin-nassie";

export const ENTITY_GRAPH = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: "PropertyTrue",
      alternateName: ["Property True", "PropertyTrue.com"],
      url: "https://propertytrue.com/",
      logo: {
        "@type": "ImageObject",
        url: "https://propertytrue.com/assets/PropertyTrue-Logo-Dark.svg",
      },
      description:
        "PropertyTrue is Justin Nassie's real estate investment brand. He is a Costa Mesa investor working across Orange County and the Inland Empire, California.",
      areaServed: [
        {
          "@type": "AdministrativeArea",
          name: "Orange County, CA",
        },
        {
          "@type": "AdministrativeArea",
          name: "Inland Empire, CA",
        },
      ],
      founder: { "@id": PERSON_ID },
      email: "justin@brandastic.com",
    },
    {
      "@type": "Person",
      "@id": PERSON_ID,
      name: "Justin Nassie",
      jobTitle: "Founder",
      url: "https://propertytrue.com/about.html",
      image: "https://propertytrue.com/assets/justin-nassie.jpg",
      worksFor: { "@id": ORGANIZATION_ID },
      homeLocation: {
        "@type": "Place",
        name: "Costa Mesa, CA",
      },
    },
  ],
};

export function entityJsonLdScript() {
  return `<script type="application/ld+json" id="propertytrue-entity">${JSON.stringify(ENTITY_GRAPH)}</script>`;
}

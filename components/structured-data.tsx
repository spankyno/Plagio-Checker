import {
  SITE_URL,
  SITE_NAME,
  SITE_DESCRIPTION,
  AUTHOR_NAME,
  AUTHOR_URL,
  BLOG_URL,
  AITOR_HUB_URL,
  CONTACT_URL,
} from "@/lib/seo";

export function StructuredData() {
  const person = {
    "@type": "Person",
    name: AUTHOR_NAME,
    url: AUTHOR_URL,
  };

  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (aplicación web)",
    inLanguage: "es",
    isAccessibleForFree: true,
    author: person,
    creator: person,
    publisher: person,
    offers: [
      {
        "@type": "Offer",
        name: "Sin registro",
        price: "0",
        priceCurrency: "EUR",
        description: "1 comprobación de plagio e IA al día, sin necesidad de crear cuenta.",
      },
      {
        "@type": "Offer",
        name: "Registrado",
        price: "0",
        priceCurrency: "EUR",
        description: "3 comprobaciones al día con una cuenta gratuita.",
      },
      {
        "@type": "Offer",
        name: "Pro",
        price: "10",
        priceCurrency: "EUR",
        description: "Comprobaciones ilimitadas de plagio e IA, facturación anual.",
      },
    ],
    sameAs: [BLOG_URL, AITOR_HUB_URL],
    contactPoint: {
      "@type": "ContactPoint",
      url: CONTACT_URL,
      contactType: "customer support",
      availableLanguage: "Spanish",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

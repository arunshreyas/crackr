# Schema.org Structured Data Templates

## 1. WebSite Schema
```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Crackrr",
  "url": "https://crackrr.in",
  "description": "AI-assisted JEE exam preparation and practice platform.",
  "publisher": {
    "@type": "Organization",
    "name": "Crackrr",
    "url": "https://crackrr.in"
  }
}
```

## 2. SoftwareApplication Schema
```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Crackrr",
  "applicationCategory": "EducationalApplication",
  "operatingSystem": "All",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "INR"
  }
}
```

## 3. BreadcrumbList Schema
```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": "https://crackrr.in"
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": "Practice",
      "item": "https://crackrr.in/practice"
    }
  ]
}
```

## 4. FAQPage Schema
```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What is Crackrr?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Crackrr is an adaptive learning platform for JEE exam preparation..."
      }
    }
  ]
}
```
